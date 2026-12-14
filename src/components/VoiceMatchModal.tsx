import React, { useRef, useState } from 'react';
import { CheckCircle2, Loader2, Mic, Square, Upload, Volume2, X } from 'lucide-react';

interface VoiceMatchResult {
  matchedVoiceId: string;
  matchedVoiceName: string;
  voiceAnalysis: string;
  voiceStyleInstruction: string;
}

interface VoiceMatchModalProps {
  currentVoiceId: string;
  currentVoiceName?: string;
  currentVoiceAnalysis?: string;
  onApplyMatchedVoice: (result: VoiceMatchResult) => void;
  onClose: () => void;
}

export const VoiceMatchModal: React.FC<VoiceMatchModalProps> = ({
  currentVoiceId,
  currentVoiceName,
  currentVoiceAnalysis,
  onApplyMatchedVoice,
  onClose,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VoiceMatchResult | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const analyzeAudioBlob = async (blob: Blob) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Could not read audio file.'));
        reader.readAsDataURL(blob);
      });
      const base64 = dataUrl.split(',')[1];
      const res = await fetch('/api/tutor/match-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
        }),
      });
      const data = (await res.json()) as VoiceMatchResult & { error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Could not analyze voice right now.');
      }
      setResult(data);
      onApplyMatchedVoice(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to match voice.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        if (chunks.length > 0) {
          analyzeAudioBlob(new Blob(chunks, { type: mimeType || 'audio/webm' }));
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError('Microphone permission was blocked. You can upload a short voice clip instead!');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="neu-card rounded-3xl max-w-md w-full p-6 bg-[#EEF3F9] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              My Voice Studio · আমার ভয়েস
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Record or upload 5–10 seconds of your voice (speaking warmly in বাংলা or English) — Aalo
              will analyze your tone & match the closest live voice and speaking style!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice studio"
            className="p-1.5 rounded-xl neu-btn text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Voice Summary */}
        <div className="neu-inset rounded-2xl p-3.5 text-xs space-y-1">
          <p className="font-bold text-indigo-800 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-sky-600" />
            Active Tutor Voice: {result?.matchedVoiceName || currentVoiceName || currentVoiceId}
          </p>
          {(result?.voiceAnalysis || currentVoiceAnalysis) && (
            <p className="text-slate-600 leading-relaxed">
              {result?.voiceAnalysis || currentVoiceAnalysis}
            </p>
          )}
        </div>

        {/* Record or Upload Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isAnalyzing}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-sm cursor-pointer disabled:opacity-60 ${
              isRecording
                ? 'bg-rose-500 hover:bg-rose-600 animate-pulse'
                : 'bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                Stop & Match
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Record Voice
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzing || isRecording}
            className="neu-btn inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold text-violet-800 cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4 text-violet-600" />
            Upload Audio
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) analyzeAudioBlob(file);
              e.target.value = '';
            }}
          />
        </div>

        {isAnalyzing && (
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-indigo-700 py-1">
            <Loader2 className="w-4 h-4 animate-spin" />
            Listening to your voice & matching closest Gemini Live voice…
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Matched & Activated: {result.matchedVoiceName}!</p>
              <p className="mt-0.5 leading-relaxed">
                Aalo is now speaking with your matched voice style.
              </p>
            </div>
          </div>
        )}

        {error && <p className="text-xs font-semibold text-rose-600 text-center">{error}</p>}

        <p className="text-[11px] text-slate-500 leading-relaxed text-center">
          Note: Aalo analyzes your real voice clip to pick the closest voice & replicate your warm
          speaking style. Exact 1-to-1 voice cloning requires a Tier-3 custom voice API plan.
        </p>
      </div>
    </div>
  );
};
