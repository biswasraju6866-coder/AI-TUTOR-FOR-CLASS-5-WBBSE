import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceName } from '../types/tutor';

export type SpeechTone = 'caring' | 'teaching' | 'celebrating' | 'gentle';

interface UseTutorVoiceOptions {
  voiceName: VoiceName;
  languageLabel: string;
  bcp47: string;
}

interface SpeakOptions {
  tone?: SpeechTone;
  onEnd?: () => void;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function useTutorVoice({ voiceName, languageLabel, bcp47 }: UseTutorVoiceOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const rafRef = useRef<number>(0);
  const pulseTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const vadRafRef = useRef<number>(0);
  const recognitionRef = useRef<unknown>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const clientAudioCacheRef = useRef<Map<string, { audioBase64: string; mimeType: string }>>(new Map());

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (pulseTimerRef.current) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (vadRafRef.current) {
      cancelAnimationFrame(vadRafRef.current);
      vadRafRef.current = 0;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    const rec = recognitionRef.current as { stop?: () => void } | null;
    if (rec?.stop) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setAudioLevel(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioElRef.current) {
      try {
        audioElRef.current.onended = null;
        audioElRef.current.pause();
        audioElRef.current.src = '';
      } catch {
        // ignore
      }
      audioElRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    clearTimers();
    if (utteranceRef.current) {
      utteranceRef.current.onend = null;
      utteranceRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    }
    setIsSpeaking(false);
    setIsLoadingSpeech(false);
    setAudioLevel(0);
  }, [clearTimers]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [stopSpeaking, stopListening]);

  const startSyntheticPulse = useCallback(() => {
    clearTimers();
    let phase = 0;
    pulseTimerRef.current = window.setInterval(() => {
      phase += 0.42;
      const level = 0.24 + Math.abs(Math.sin(phase) * Math.cos(phase * 0.65)) * 0.56;
      setAudioLevel(level);
    }, 60);
  }, [clearTimers]);

  const fallbackBrowserSpeak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false);
        setVoiceError('Audio playback is unavailable in this browser.');
        onEnd?.();
        return;
      }

      const synth = window.speechSynthesis;
      const wasActive = synth.speaking || synth.pending;
      if (wasActive) {
        synth.cancel();
      }

      const startNow = () => {
        const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices();
        const langPrefix = (bcp47 || 'en').split('-')[0].toLowerCase();
        const matched =
          voices.find((v) => v.lang.toLowerCase() === (bcp47 || '').toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
          voices[0];

        const utterance = new SpeechSynthesisUtterance(text);
        if (matched) {
          utterance.voice = matched;
          utterance.lang = matched.lang;
        } else {
          utterance.lang = bcp47 || 'en-IN';
        }
        utterance.rate = 0.96;
        utterance.pitch = 1.03;
        utteranceRef.current = utterance;

        utterance.onstart = () => {
          setIsSpeaking(true);
          startSyntheticPulse();
        };

        utterance.onend = () => {
          clearTimers();
          utteranceRef.current = null;
          setIsSpeaking(false);
          setAudioLevel(0);
          onEnd?.();
        };

        utterance.onerror = () => {
          clearTimers();
          utteranceRef.current = null;
          setIsSpeaking(false);
          setAudioLevel(0);
          onEnd?.();
        };

        synth.resume();
        synth.speak(utterance);
      };

      if (wasActive) {
        window.setTimeout(startNow, 70);
      } else {
        startNow();
      }
    },
    [bcp47, clearTimers, startSyntheticPulse]
  );

  const playAudioBase64 = useCallback(
    async (audioBase64: string, mimeType: string, onEnd?: () => void) => {
      const url = base64ToBlobUrl(audioBase64, mimeType);
      objectUrlRef.current = url;

      const audio = new Audio(url);
      audio.preload = 'auto';
      audioElRef.current = audio;

      let analyser: AnalyserNode | null = null;
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
            audioCtxRef.current = new AudioContextClass();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') {
            await Promise.race([
              ctx.resume(),
              new Promise((resolve) => window.setTimeout(resolve, 180)),
            ]);
          }
          if (ctx.state === 'running') {
            const mediaSource = ctx.createMediaElementSource(audio);
            analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.72;
            mediaSource.connect(analyser);
            analyser.connect(ctx.destination);
          }
        }
      } catch {
        analyser = null;
      }

      audio.onended = () => {
        clearTimers();
        if (objectUrlRef.current === url) {
          URL.revokeObjectURL(url);
          objectUrlRef.current = null;
        }
        audioElRef.current = null;
        setIsSpeaking(false);
        setAudioLevel(0);
        onEnd?.();
      };

      audio.onerror = () => {
        clearTimers();
        audioElRef.current = null;
        setIsSpeaking(false);
        setAudioLevel(0);
        onEnd?.();
      };

      await audio.play();
      setIsLoadingSpeech(false);
      setIsSpeaking(true);

      if (analyser) {
        const activeAnalyser = analyser;
        const dataArray = new Uint8Array(activeAnalyser.frequencyBinCount);
        const tick = () => {
          if (!audioElRef.current || audioElRef.current.paused || audioElRef.current.ended) return;
          activeAnalyser.getByteTimeDomainData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const v = (dataArray[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / dataArray.length);
          setAudioLevel(Math.min(1, Math.max(0.12, rms * 4.4)));
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } else {
        startSyntheticPulse();
      }
    },
    [clearTimers, startSyntheticPulse]
  );

  const speak = useCallback(
    async (text: string, options?: SpeakOptions) => {
      const cleaned = text.replace(/[*#_`~>|]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cleaned) {
        options?.onEnd?.();
        return;
      }

      const tone = options?.tone || 'caring';
      stopSpeaking();
      setVoiceError(null);

      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
            audioCtxRef.current = new AudioContextClass();
          }
          if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
      } catch {
        // ignore
      }

      const cacheKey = `${voiceName}::${languageLabel}::${tone}::${cleaned}`;
      const cached = clientAudioCacheRef.current.get(cacheKey);
      if (cached) {
        try {
          await playAudioBase64(cached.audioBase64, cached.mimeType, options?.onEnd);
          return;
        } catch {
          // Fall through
        }
      }

      setIsLoadingSpeech(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/tutor/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            voiceName,
            languageLabel,
            tone,
          }),
          signal: controller.signal,
        });

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || 'Cloud voice temporarily busy');
        }

        if (controller.signal.aborted) return;

        const mimeType = data.mimeType || 'audio/wav';
        if (clientAudioCacheRef.current.size > 40) {
          const first = clientAudioCacheRef.current.keys().next().value;
          if (first) clientAudioCacheRef.current.delete(first);
        }
        clientAudioCacheRef.current.set(cacheKey, {
          audioBase64: data.audioBase64,
          mimeType,
        });

        await playAudioBase64(data.audioBase64, mimeType, options?.onEnd);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setIsLoadingSpeech(false);
        fallbackBrowserSpeak(cleaned, options?.onEnd);
      }
    },
    [voiceName, languageLabel, stopSpeaking, playAudioBase64, fallbackBrowserSpeak]
  );

  // Automated Hands-Free Voice Input with Silence Auto-Detection (auto-stops 1.6s after student finishes talking!)
  const startListening = useCallback(
    async (
      onTranscript: (text: string) => void,
      options?: { autoStopOnSilence?: boolean; onNoSpeech?: () => void }
    ) => {
      const autoStopOnSilence = options?.autoStopOnSilence ?? true;
      stopSpeaking();
      stopListening();
      setVoiceError(null);

      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = stream;

          const mimeType = MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
          const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
          const chunks: BlobPart[] = [];
          let detectedVoice = false;

          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunks.push(ev.data);
          };

          recorder.onstop = async () => {
            if (vadRafRef.current) {
              cancelAnimationFrame(vadRafRef.current);
              vadRafRef.current = 0;
            }
            if (micStreamRef.current) {
              micStreamRef.current.getTracks().forEach((t) => t.stop());
              micStreamRef.current = null;
            }
            setIsRecording(false);
            setAudioLevel(0);

            if (chunks.length === 0 || (autoStopOnSilence && !detectedVoice)) {
              options?.onNoSpeech?.();
              return;
            }

            setIsTranscribing(true);
            const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
            const reader = new FileReader();
            reader.onloadend = async () => {
              const result = reader.result as string;
              const base64 = result.split(',')[1];
              if (!base64) {
                setIsTranscribing(false);
                options?.onNoSpeech?.();
                return;
              }
              try {
                const res = await fetch('/api/tutor/transcribe', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    audioBase64: base64,
                    mimeType: blob.type || 'audio/webm',
                    languageLabel,
                  }),
                });
                const data = (await res.json()) as { transcript?: string; error?: string };
                setIsTranscribing(false);
                const cleanText = (data.transcript || '').trim();
                if (cleanText) {
                  onTranscript(cleanText);
                } else {
                  options?.onNoSpeech?.();
                }
              } catch {
                setIsTranscribing(false);
                setVoiceError('Could not hear clearly. Try speaking again or typing below.');
                options?.onNoSpeech?.();
              }
            };
            reader.readAsDataURL(blob);
          };

          mediaRecorderRef.current = recorder;
          recorder.start();
          setIsRecording(true);

          // Real-time Voice Activity & Silence Detection (hands-free auto-stop!)
          try {
            const AudioContextClass =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (AudioContextClass) {
              if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
                audioCtxRef.current = new AudioContextClass();
              }
              const ctx = audioCtxRef.current;
              if (ctx.state === 'suspended') await ctx.resume();

              const micSource = ctx.createMediaStreamSource(stream);
              const analyser = ctx.createAnalyser();
              analyser.fftSize = 256;
              micSource.connect(analyser);

              const dataArray = new Uint8Array(analyser.frequencyBinCount);
              const startedAt = performance.now();
              let lastVoiceAt = startedAt;

              const monitor = (now: number) => {
                if (recorder.state !== 'recording') return;
                analyser.getByteTimeDomainData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) {
                  const v = (dataArray[i] - 128) / 128;
                  sum += v * v;
                }
                const rms = Math.sqrt(sum / dataArray.length);
                setAudioLevel(Math.min(1, rms * 5.5));

                if (rms > 0.022) {
                  detectedVoice = true;
                  lastVoiceAt = now;
                }

                // Auto-stop 1.6s after student finishes speaking, or 10s max idle wait
                if (autoStopOnSilence) {
                  if (detectedVoice && now - lastVoiceAt > 1600) {
                    recorder.stop();
                    return;
                  }
                  if (!detectedVoice && now - startedAt > 9500) {
                    recorder.stop();
                    return;
                  }
                }
                vadRafRef.current = requestAnimationFrame(monitor);
              };
              vadRafRef.current = requestAnimationFrame(monitor);
            }
          } catch {
            // Recording still works manually even if VAD analyser is unavailable
          }

          return;
        }
      } catch {
        // Fall through to Web Speech API
      }

      const SpeechRecognitionCtor =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

      if (!SpeechRecognitionCtor) {
        setVoiceError('Microphone access was blocked or unavailable. You can type your question below.');
        return;
      }

      const recognition = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      let gotResult = false;
      recognition.lang = bcp47 || 'en-IN';
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript;
        if (text) {
          gotResult = true;
          onTranscript(text);
        }
      };
      recognition.onerror = () => {
        setIsRecording(false);
        setVoiceError('Microphone permission denied or no speech detected.');
      };
      recognition.onend = () => {
        setIsRecording(false);
        if (!gotResult) options?.onNoSpeech?.();
      };
      recognitionRef.current = recognition;
      setIsRecording(true);
      recognition.start();
    },
    [bcp47, languageLabel, stopSpeaking, stopListening]
  );

  return {
    isSpeaking,
    isLoadingSpeech,
    isRecording,
    isTranscribing,
    audioLevel,
    voiceError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
