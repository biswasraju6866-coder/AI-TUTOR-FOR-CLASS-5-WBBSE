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
  skipGreeting?: boolean;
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

interface WakeLockSentinelLike {
  release: () => Promise<void>;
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
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isTutorSpeaking, setIsTutorSpeaking] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveError, setLiveError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const healthyTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  // Generation counter guarantees stale sockets NEVER interfere with newer sessions or cause ON/OFF loops
  const connectGenRef = useRef<number>(0);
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

  const userTurnBufferRef = useRef('');
  const tutorTurnBufferRef = useRef('');

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  const acquireWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (nav.wakeLock && document.visibilityState === 'visible') {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // Wake Lock optional on unsupported browsers
    }
  }, []);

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
      connectGenRef.current += 1;

      if (isIntentional) {
        intentionalDisconnectRef.current = true;
        reconnectAttemptsRef.current = 0;
        setIsReconnecting(false);
        releaseWakeLock();
      }

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (healthyTimerRef.current !== null) {
        window.clearTimeout(healthyTimerRef.current);
        healthyTimerRef.current = null;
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
          wsRef.current.onopen = null;
          wsRef.current.onmessage = null;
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
    [stopQueuedOutputAudio, releaseWakeLock]
  );

  const disconnect = useCallback(() => {
    teardownConnection(true);
    setStatus('idle');
    setIsReconnecting(false);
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
      const startAt =
        nextStartTimeRef.current <= now + 0.008 ? now + 0.065 : nextStartTimeRef.current;
      nextStartTimeRef.current = startAt + audioBuffer.duration;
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

  // Forward ref to break circular dependency between connectInternal and scheduleReconnect
  const connectInternalRef = useRef<
    (config: LiveSessionConfig, isAutoReconnect: boolean) => Promise<boolean>
  >(async () => false);

  const scheduleReconnect = useCallback(
    (fatal = false, fallbackVoice = false) => {
      // Never auto-reconnect if user intentionally paused, app is backgrounded, or fatal error occurred
      if (intentionalDisconnectRef.current || fatal || document.hidden) {
        setIsReconnecting(false);
        setStatus('idle');
        releaseWakeLock();
        return;
      }

      // Deduplicate: if a reconnect is already scheduled, don't stack another one!
      if (reconnectTimerRef.current !== null) return;

      const cfg = lastConfigRef.current;
      if (!cfg || reconnectAttemptsRef.current >= 2) {
        setIsReconnecting(false);
        setLiveError('Live voice paused to save stability. Tap Wake Up Aalo whenever ready.');
        setStatus('idle');
        releaseWakeLock();
        return;
      }

      reconnectAttemptsRef.current += 1;
      const attempt = reconnectAttemptsRef.current;
      const delayMs = attempt === 1 ? 1800 : 4200;
      setIsReconnecting(true);

      const nextCfg: LiveSessionConfig = {
        ...cfg,
        voiceName: fallbackVoice ? 'Kore' : cfg.voiceName,
        skipGreeting: true,
      };

      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        if (!intentionalDisconnectRef.current && !document.hidden) {
          connectInternalRef.current(nextCfg, true);
        }
      }, delayMs);
    },
    [releaseWakeLock]
  );

  const connectInternal = useCallback(
    async (config: LiveSessionConfig, isAutoReconnect: boolean): Promise<boolean> => {
      teardownConnection(false);
      const myGen = connectGenRef.current;

      intentionalDisconnectRef.current = false;
      lastConfigRef.current = config;
      if (!isAutoReconnect) {
        reconnectAttemptsRef.current = 0;
        setIsReconnecting(false);
      }

      setLiveError(null);
      setStatus('connecting');

      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

        const outputCtx = new AudioContextClass({ sampleRate: 24000 });
        if (outputCtx.state === 'suspended') {
          await outputCtx.resume().catch(() => {});
        }
        if (myGen !== connectGenRef.current) {
          outputCtx.close().catch(() => {});
          return false;
        }
        outputCtxRef.current = outputCtx;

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
          if (myGen !== connectGenRef.current) {
            micStream.getTracks().forEach((t) => t.stop());
            return false;
          }
          micStreamRef.current = micStream;
          setMicAvailable(true);
        } catch {
          setMicAvailable(false);
        }

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/live`);
        wsRef.current = ws;

        ws.onopen = () => {
          if (myGen !== connectGenRef.current) return;
          ws.send(JSON.stringify({ type: 'start', config }));
          heartbeatRef.current = window.setInterval(() => {
            if (myGen === connectGenRef.current && ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(JSON.stringify({ type: 'ping' }));
              } catch {
                // ignore
              }
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          if (myGen !== connectGenRef.current) return;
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
            code?: number;
            fatal?: boolean;
          };
          try {
            msg = JSON.parse(event.data as string);
          } catch {
            return;
          }

          if (msg.type === 'pong') return;

          if (msg.type === 'ready') {
            setIsReconnecting(false);
            setStatus('live');
            acquireWakeLock();

            // ONLY reset reconnect attempts after 20 seconds of rock-solid connection!
            // This guarantees an instant close can NEVER trigger an endless ON/OFF loop!
            if (healthyTimerRef.current !== null) {
              window.clearTimeout(healthyTimerRef.current);
            }
            healthyTimerRef.current = window.setTimeout(() => {
              if (myGen === connectGenRef.current) {
                reconnectAttemptsRef.current = 0;
              }
            }, 20000);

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

                const silentGain = inputCtx.createGain();
                silentGain.gain.value = 0;
                source.connect(processor);
                processor.connect(silentGain);
                silentGain.connect(inputCtx.destination);

                processor.onaudioprocess = (ev) => {
                  if (myGen !== connectGenRef.current) return;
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
            setIsReconnecting(false);
            setLiveError(msg.message || 'Live Tutor paused. Tap Reconnect to continue.');
            setStatus('error');
            releaseWakeLock();
            return;
          }

          if (msg.type === 'closed') {
            if (msg.fatal) {
              // If a custom voice failed with 1007/1008, retry once cleanly with Kore; never loop!
              if (config.voiceName !== 'Kore' && reconnectAttemptsRef.current === 0) {
                scheduleReconnect(false, true);
              } else {
                setIsReconnecting(false);
                setLiveError('Live voice paused. Tap Reconnect to resume.');
                setStatus('idle');
                releaseWakeLock();
              }
            } else {
              scheduleReconnect(false, false);
            }
          }
        };

        ws.onerror = () => {
          if (myGen !== connectGenRef.current) return;
          if (!intentionalDisconnectRef.current) {
            setIsReconnecting(false);
            setLiveError('Could not connect to Live Tutor. Tap Reconnect to try again.');
            setStatus('error');
            releaseWakeLock();
          }
        };

        ws.onclose = () => {
          if (myGen !== connectGenRef.current) return;
          if (heartbeatRef.current !== null) {
            window.clearInterval(heartbeatRef.current);
            heartbeatRef.current = null;
          }
          if (healthyTimerRef.current !== null) {
            window.clearTimeout(healthyTimerRef.current);
            healthyTimerRef.current = null;
          }
          scheduleReconnect(false, false);
        };

        return true;
      } catch (err) {
        if (myGen !== connectGenRef.current) return false;
        setIsReconnecting(false);
        setLiveError(
          err instanceof Error ? err.message : 'Tap once to wake up Aalo Live Tutor.'
        );
        setStatus('error');
        releaseWakeLock();
        return false;
      }
    },
    [
      teardownConnection,
      scheduleOutputPcmChunk,
      stopQueuedOutputAudio,
      emitAudioLevelThrottled,
      acquireWakeLock,
      releaseWakeLock,
      scheduleReconnect,
    ]
  );

  useEffect(() => {
    connectInternalRef.current = connectInternal;
  }, [connectInternal]);

  // Handle installed mobile/PWA foreground & background transitions cleanly without ON/OFF flapping!
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (outputCtxRef.current?.state === 'suspended') {
          outputCtxRef.current.resume().catch(() => {});
        }
        if (inputCtxRef.current?.state === 'suspended') {
          inputCtxRef.current.resume().catch(() => {});
        }
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          acquireWakeLock();
        }
      } else {
        // Cancel any pending reconnect timer while app is in background
        if (reconnectTimerRef.current !== null) {
          window.clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
          setIsReconnecting(false);
        }
        releaseWakeLock();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [acquireWakeLock, releaseWakeLock]);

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
    isReconnecting,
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
