import { useCallback, useEffect, useRef, useState } from 'react';
import type { VisualReference, VoiceName } from '../types/tutor';

export type LiveConnectionState = 'idle' | 'connecting' | 'live' | 'error';

export interface LiveSessionConfig {
  studentName: string;
  studentMood?: string;
  languageLabel: string;
  languageInstruction: string;
  voiceName: VoiceName;
  voiceStyleInstruction?: string;
  subjectName: string;
  chapterTitle: string;
  chapterOverview?: string;
  chapterKeyPoints?: string[];
  termLabel: string;
  routineCycle?: number;
  routineProgressLabel?: string;
  nextRoutineStepLabel?: string;
  resumingFromPrevious?: boolean;
  completedChapters: string[];
  memoryNotes: string[];
  timeOfDay: string;
}

interface UseGeminiLiveTutorCallbacks {
  onUserTranscript: (text: string, isFinal: boolean) => void;
  onTutorTranscript: (text: string, isFinal: boolean) => void;
  onVisualsReceived: (visuals: VisualReference[], query?: string) => void;
  onMemoryUpdate: (studentName: string, memoryNote: string) => void;
  onChapterDone: (summary: string) => void;
}

function downsampleTo16k(buffer: Float32Array, inputRate: number): Float32Array {
  if (inputRate === 16000) return buffer;
  const ratio = inputRate / 16000;
  const outLength = Math.floor(buffer.length / ratio);
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(low + 1, buffer.length - 1);
    const frac = srcIdx - low;
    result[i] = buffer[low] * (1 - frac) + buffer[high] * frac;
  }
  return result;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return window.btoa(binary);
}

// Precomputed 256ms 16kHz PCM digital silence frame used during tutor speech echo tail
const SILENCE_16K_BASE64 = (() => {
  const zeros = new Float32Array(4096);
  const bytes = new Uint8Array(zeros.length * 2);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return typeof window !== 'undefined' ? window.btoa(binary) : '';
})();

function pcm16Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(len / 2);
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function useGeminiLiveTutor(callbacks: UseGeminiLiveTutorCallbacks) {
  const [status, setStatus] = useState<LiveConnectionState>('idle');
  const [isTutorSpeaking, setIsTutorSpeaking] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveError, setLiveError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalDisconnectRef = useRef<boolean>(false);
  const reconnectAttemptsRef = useRef<number>(0);
  const lastConfigRef = useRef<LiveSessionConfig | null>(null);

  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const tutorSpeakingUntilRef = useRef<number>(0);
  const bargeInFramesRef = useRef<number>(0);

  const isMicMutedRef = useRef<boolean>(false);
  const isTutorSpeakingRef = useRef<boolean>(false);
  const lastAudioEmitMsRef = useRef<number>(0);
  const lastAudioLevelRef = useRef<number>(0);
  const callbacksRef = useRef(callbacks);

  // Live streaming transcript buffers for the current turn
  const userTurnBufferRef = useRef('');
  const tutorTurnBufferRef = useRef('');

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  const emitAudioLevelThrottled = useCallback((nextVal: number, force = false) => {
    const now = performance.now();
    if (
      force ||
      (now - lastAudioEmitMsRef.current >= 110 &&
        Math.abs(nextVal - lastAudioLevelRef.current) > 0.04)
    ) {
      lastAudioEmitMsRef.current = now;
      lastAudioLevelRef.current = nextVal;
      setAudioLevel(nextVal);
    }
  }, []);

  const stopQueuedOutputAudio = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    tutorSpeakingUntilRef.current = 0;
    bargeInFramesRef.current = 0;
    isTutorSpeakingRef.current = false;
    setIsTutorSpeaking(false);
    emitAudioLevelThrottled(0, true);
  }, [emitAudioLevelThrottled]);

  const teardownConnection = useCallback(
    (isIntentional: boolean) => {
      if (isIntentional) {
        intentionalDisconnectRef.current = true;
        reconnectAttemptsRef.current = 0;
      }

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (heartbeatRef.current !== null) {
        window.clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }

      stopQueuedOutputAudio();

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
          processorRef.current.onaudioprocess = null;
        } catch {
          // ignore
        }
        processorRef.current = null;
      }

      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }

      if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
        inputCtxRef.current.close().catch(() => {});
      }
      inputCtxRef.current = null;

      if (outputCtxRef.current && outputCtxRef.current.state !== 'closed') {
        outputCtxRef.current.close().catch(() => {});
      }
      outputCtxRef.current = null;

      if (wsRef.current) {
        try {
          wsRef.current.onclose = null;
          wsRef.current.onerror = null;
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }

      userTurnBufferRef.current = '';
      tutorTurnBufferRef.current = '';
    },
    [stopQueuedOutputAudio]
  );

  const disconnect = useCallback(() => {
    teardownConnection(true);
    setStatus('idle');
    setIsTutorSpeaking(false);
    emitAudioLevelThrottled(0, true);
  }, [teardownConnection, emitAudioLevelThrottled]);

  useEffect(() => {
    return () => {
      teardownConnection(true);
    };
  }, [teardownConnection]);

  const scheduleOutputPcmChunk = useCallback(
    (base64Pcm: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx || ctx.state === 'closed') return;

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const float32 = pcm16Base64ToFloat32(base64Pcm);
      if (float32.length === 0) return;

      // Compute chunk RMS for smooth avatar lip-sync (throttled to avoid React tree thrashing)
      let sum = 0;
      for (let i = 0; i < float32.length; i += 8) {
        sum += float32[i] * float32[i];
      }
      const rms = Math.sqrt(sum / Math.max(1, float32.length / 8));
      emitAudioLevelThrottled(Math.min(1, Math.max(0.18, rms * 4.0)));

      const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
      audioBuffer.copyToChannel(float32, 0);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      // 65ms initial jitter buffer prevents network micro-gaps/clicks; subsequent chunks chain gaplessly
      const startAt =
        nextStartTimeRef.current <= now + 0.008 ? now + 0.065 : nextStartTimeRef.current;
      nextStartTimeRef.current = startAt + audioBuffer.duration;
      // Hold anti-echo tail 420ms past last scheduled output sample
      tutorSpeakingUntilRef.current = nextStartTimeRef.current + 0.42;

      activeSourcesRef.current.add(source);
      if (!isTutorSpeakingRef.current) {
        isTutorSpeakingRef.current = true;
        setIsTutorSpeaking(true);
      }

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          isTutorSpeakingRef.current = false;
          setIsTutorSpeaking(false);
          emitAudioLevelThrottled(0, true);
        }
      };

      source.start(startAt);
    },
    [emitAudioLevelThrottled]
  );

  const connectInternal = useCallback(
    async (config: LiveSessionConfig, isAutoReconnect: boolean): Promise<boolean> => {
      teardownConnection(false);
      intentionalDisconnectRef.current = false;
      lastConfigRef.current = config;
      if (!isAutoReconnect) {
        reconnectAttemptsRef.current = 0;
      }

      setLiveError(null);
      setStatus('connecting');

      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

        // 24kHz Output Context for native Gemini Live audio playback
        const outputCtx = new AudioContextClass({ sampleRate: 24000 });
        if (outputCtx.state === 'suspended') {
          await outputCtx.resume();
        }
        outputCtxRef.current = outputCtx;

        // Request microphone with echo cancellation + noise suppression
        let micStream: MediaStream | null = null;
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
          });
          micStreamRef.current = micStream;
          setMicAvailable(true);
        } catch {
          setMicAvailable(false);
        }

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/live`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'start', config }));
          // Keep WebSocket alive across reverse proxies every 25s
          heartbeatRef.current = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(JSON.stringify({ type: 'ping' }));
              } catch {
                // ignore
              }
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          let msg: {
            type?: string;
            audio?: string;
            text?: string;
            visuals?: VisualReference[];
            query?: string;
            studentName?: string;
            memoryNote?: string;
            summary?: string;
            message?: string;
          };
          try {
            msg = JSON.parse(event.data as string);
          } catch {
            return;
          }

          if (msg.type === 'pong') return;

          if (msg.type === 'ready') {
            reconnectAttemptsRef.current = 0;
            setStatus('live');
            // Start streaming 16kHz PCM mic audio once Gemini Live is ready
            if (micStream && !processorRef.current) {
              try {
                const inputCtx = new AudioContextClass({ sampleRate: 16000 });
                if (inputCtx.state === 'suspended') {
                  inputCtx.resume().catch(() => {});
                }
                inputCtxRef.current = inputCtx;

                const source = inputCtx.createMediaStreamSource(micStream);
                const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                processorRef.current = processor;

                // Silent sink keeps onaudioprocess active in all browsers without local feedback
                const silentGain = inputCtx.createGain();
                silentGain.gain.value = 0;
                source.connect(processor);
                processor.connect(silentGain);
                silentGain.connect(inputCtx.destination);

                processor.onaudioprocess = (ev) => {
                  if (isMicMutedRef.current) return;
                  if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

                  const raw = ev.inputBuffer.getChannelData(0);
                  let sum = 0;
                  for (let i = 0; i < raw.length; i += 8) sum += raw[i] * raw[i];
                  const rms = Math.sqrt(sum / (raw.length / 8));

                  const outCtx = outputCtxRef.current;
                  const inEchoTail =
                    isTutorSpeakingRef.current ||
                    (outCtx !== null && outCtx.currentTime < tutorSpeakingUntilRef.current);

                  // Anti-echo self-interruption guard:
                  // While Aalo is speaking (plus 420ms acoustic tail), suppress leaked speaker echo
                  // so Aalo is never cut off mid-sentence. If the child speaks up clearly near the mic
                  // for 2+ consecutive frames (rms > 0.085), allow intentional barge-in!
                  if (inEchoTail) {
                    if (rms > 0.085) {
                      bargeInFramesRef.current += 1;
                    } else {
                      bargeInFramesRef.current = 0;
                    }
                    if (bargeInFramesRef.current < 2) {
                      if (SILENCE_16K_BASE64) {
                        wsRef.current.send(
                          JSON.stringify({ type: 'audio', audio: SILENCE_16K_BASE64 })
                        );
                      }
                      return;
                    }
                  } else {
                    bargeInFramesRef.current = 0;
                    emitAudioLevelThrottled(Math.min(1, rms * 5.0));
                  }

                  const pcm16k = downsampleTo16k(raw, inputCtx.sampleRate);
                  const base64 = float32ToPcm16Base64(pcm16k);
                  wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64 }));
                };
              } catch {
                // ignore mic pipeline failure
              }
            }
            return;
          }

          if (msg.type === 'audio' && msg.audio) {
            scheduleOutputPcmChunk(msg.audio);
            return;
          }

          if (msg.type === 'interrupted') {
            stopQueuedOutputAudio();
            if (tutorTurnBufferRef.current.trim()) {
              callbacksRef.current.onTutorTranscript(tutorTurnBufferRef.current.trim(), true);
              tutorTurnBufferRef.current = '';
            }
            return;
          }

          if (msg.type === 'inputTranscript' && msg.text) {
            userTurnBufferRef.current += msg.text;
            callbacksRef.current.onUserTranscript(userTurnBufferRef.current.trim(), false);
            return;
          }

          if (msg.type === 'outputTranscript' && msg.text) {
            if (userTurnBufferRef.current.trim()) {
              callbacksRef.current.onUserTranscript(userTurnBufferRef.current.trim(), true);
              userTurnBufferRef.current = '';
            }
            tutorTurnBufferRef.current += msg.text;
            callbacksRef.current.onTutorTranscript(tutorTurnBufferRef.current.trim(), false);
            return;
          }

          if (msg.type === 'turnComplete') {
            if (userTurnBufferRef.current.trim()) {
              callbacksRef.current.onUserTranscript(userTurnBufferRef.current.trim(), true);
              userTurnBufferRef.current = '';
            }
            if (tutorTurnBufferRef.current.trim()) {
              callbacksRef.current.onTutorTranscript(tutorTurnBufferRef.current.trim(), true);
              tutorTurnBufferRef.current = '';
            }
            return;
          }

          if (msg.type === 'visuals' && msg.visuals?.length) {
            callbacksRef.current.onVisualsReceived(msg.visuals, msg.query);
            return;
          }

          if (msg.type === 'memory') {
            callbacksRef.current.onMemoryUpdate(msg.studentName || '', msg.memoryNote || '');
            return;
          }

          if (msg.type === 'chapterDone') {
            callbacksRef.current.onChapterDone(msg.summary || '');
            return;
          }

          if (msg.type === 'error') {
            setLiveError(msg.message || 'Live Tutor connection hiccuped. Tap to reconnect.');
            setStatus('error');
            return;
          }

          if (msg.type === 'closed') {
            if (
              !intentionalDisconnectRef.current &&
              lastConfigRef.current &&
              reconnectAttemptsRef.current < 2
            ) {
              reconnectAttemptsRef.current += 1;
              const cfg = lastConfigRef.current;
              reconnectTimerRef.current = window.setTimeout(() => {
                connectInternal(cfg, true);
              }, 900);
            } else {
              setStatus('idle');
            }
          }
        };

        ws.onerror = () => {
          if (!intentionalDisconnectRef.current) {
            setLiveError('Could not connect to Live Tutor. Please tap Wake Up Aalo again.');
            setStatus('error');
          }
        };

        ws.onclose = () => {
          if (heartbeatRef.current !== null) {
            window.clearInterval(heartbeatRef.current);
            heartbeatRef.current = null;
          }
          if (
            !intentionalDisconnectRef.current &&
            lastConfigRef.current &&
            reconnectAttemptsRef.current < 2
          ) {
            reconnectAttemptsRef.current += 1;
            const cfg = lastConfigRef.current;
            reconnectTimerRef.current = window.setTimeout(() => {
              connectInternal(cfg, true);
            }, 900);
          } else {
            setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
          }
        };

        return true;
      } catch (err) {
        setLiveError(
          err instanceof Error ? err.message : 'Tap once to wake up Aalo Live Tutor.'
        );
        setStatus('error');
        return false;
      }
    },
    [teardownConnection, scheduleOutputPcmChunk, stopQueuedOutputAudio, emitAudioLevelThrottled]
  );

  const connect = useCallback(
    async (config: LiveSessionConfig): Promise<boolean> => connectInternal(config, false),
    [connectInternal]
  );

  const sendLiveText = useCallback((text: string, imageDataUrl?: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return false;
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    if (imageDataUrl) {
      const m = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (m) {
        imageMimeType = m[1];
        imageBase64 = m[2];
      }
    }
    wsRef.current.send(
      JSON.stringify({
        type: 'text',
        text,
        imageBase64,
        imageMimeType,
      })
    );
    return true;
  }, []);

  const updateLiveContext = useCallback((config: LiveSessionConfig) => {
    lastConfigRef.current = config;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'contextUpdate', config }));
  }, []);

  const toggleMicMute = useCallback(() => {
    setIsMicMuted((m) => !m);
  }, []);

  return {
    status,
    isLive: status === 'live',
    isConnecting: status === 'connecting',
    isTutorSpeaking,
    isMicMuted,
    micAvailable,
    audioLevel,
    liveError,
    connect,
    disconnect,
    sendLiveText,
    updateLiveContext,
    toggleMicMute,
    stopQueuedOutputAudio,
  };
}
