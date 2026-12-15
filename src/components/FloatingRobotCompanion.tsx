import React, { useEffect, useRef, useState } from 'react';
import {
  Coffee,
  Globe,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  Move,
  Radio,
  Smile,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/wbbseCurriculum';
import type { AvatarMood, StudentMood } from '../types/tutor';

interface FloatingRobotCompanionProps {
  mood: AvatarMood;
  audioLevel: number;
  bubbleText: string;
  studentName: string;
  studentMood?: StudentMood;
  isLive: boolean;
  isConnecting: boolean;
  isMicMuted: boolean;
  micAvailable: boolean;
  languageId: string;
  voiceDisplayName?: string;
  careBanner: string | null;
  onToggleLive: () => void;
  onToggleMicMute: () => void;
  onSelectLanguage: (id: string) => void;
  onSelectStudentMood: (mood: StudentMood) => void;
  onOpenVoiceStudio: () => void;
  onDismissCareBanner: () => void;
}

export const FloatingRobotCompanion: React.FC<FloatingRobotCompanionProps> = ({
  mood,
  audioLevel,
  bubbleText,
  studentName,
  studentMood,
  isLive,
  isConnecting,
  isMicMuted,
  micAvailable,
  languageId,
  voiceDisplayName,
  careBanner,
  onToggleLive,
  onToggleMicMute,
  onSelectLanguage,
  onSelectStudentMood,
  onOpenVoiceStudio,
  onDismissCareBanner,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 960, y: 420 };
    return {
      x: Math.max(24, window.innerWidth - 235),
      y: Math.max(96, window.innerHeight - 285),
    };
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [autoRoam, setAutoRoam] = useState(true);
  const [roamIdx, setRoamIdx] = useState(0);

  const dragOffsetRef = useRef({ dx: 0, dy: 0 });
  const pointerStartRef = useRef({ x: 0, y: 0 });
  const movedDuringDragRef = useRef(false);

  // Smooth autonomous roaming along the open right edge so Aalo floats naturally without ever blocking text or inputs
  useEffect(() => {
    if (!autoRoam || isDragging || isHovered) return;

    const waypoints = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const robotW = 204;
      const robotH = 236;
      if (w < 768) {
        return [
          { x: Math.max(12, w - robotW - 6), y: Math.max(82, h - robotH - 74) },
          { x: Math.max(12, w - robotW - 10), y: Math.max(88, h - robotH - 130) },
        ];
      }
      return [
        { x: w - robotW - 18, y: Math.max(96, h - robotH - 84) }, // Lower-right above input bar
        { x: w - robotW - 22, y: Math.max(96, Math.round(h * 0.22)) }, // Upper-right open margin
        { x: w - robotW - 20, y: Math.max(110, Math.round(h * 0.48)) }, // Mid-right open margin
      ];
    };

    const timer = window.setInterval(() => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      const pts = waypoints();
      setRoamIdx((prev) => {
        const next = (prev + 1) % pts.length;
        setPos(pts[next]);
        return next;
      });
    }, 10500);

    return () => window.clearInterval(timer);
  }, [autoRoam, isDragging, isHovered]);

  // Keep inside viewport on window resize
  useEffect(() => {
    const onResize = () => {
      setPos((p) => ({
        x: Math.min(Math.max(12, p.x), Math.max(12, window.innerWidth - 215)),
        y: Math.min(Math.max(76, p.y), Math.max(76, window.innerHeight - 245)),
      }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    movedDuringDragRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    dragOffsetRef.current = {
      dx: e.clientX - pos.x,
      dy: e.clientY - pos.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dist = Math.hypot(
      e.clientX - pointerStartRef.current.x,
      e.clientY - pointerStartRef.current.y
    );
    if (dist > 8) {
      movedDuringDragRef.current = true;
    }
    if (!movedDuringDragRef.current) return;
    const nextX = Math.min(
      Math.max(8, e.clientX - dragOffsetRef.current.dx),
      window.innerWidth - 205
    );
    const nextY = Math.min(
      Math.max(70, e.clientY - dragOffsetRef.current.dy),
      window.innerHeight - 235
    );
    setPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    if (isDragging) {
      setIsDragging(false);
      if (movedDuringDragRef.current) {
        // User placed Aalo manually — pause roaming so it stays where dragged
        setAutoRoam(false);
      }
    }
  };

  const cycleLanguage = () => {
    const basicLangs = LANGUAGE_OPTIONS.filter((l) => l.id !== 'custom');
    const curIdx = basicLangs.findIndex((l) => l.id === languageId);
    const next = basicLangs[(curIdx + 1) % basicLangs.length];
    onSelectLanguage(next.id);
  };

  const activeLang = LANGUAGE_OPTIONS.find((l) => l.id === languageId) ?? LANGUAGE_OPTIONS[0];
  const mouthOpen = mood === 'speaking' ? Math.min(1, Math.max(0.2, audioLevel * 1.4)) : 0;
  const ringScale = 1 + Math.min(0.28, audioLevel * 0.34);

  const glowColor =
    mood === 'listening'
      ? 'rgba(16, 185, 129, 0.36)'
      : mood === 'speaking'
      ? 'rgba(124, 58, 237, 0.42)'
      : mood === 'thinking'
      ? 'rgba(245, 158, 11, 0.36)'
      : 'rgba(56, 189, 248, 0.34)';

  // Suppress unused roamIdx warning
  void roamIdx;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        transition: isDragging
          ? 'none'
          : 'left 3.6s cubic-bezier(0.22, 1, 0.36, 1), top 3.6s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="fixed z-40 select-none touch-none flex flex-col items-center pointer-events-auto"
      aria-label="Aalo Floating AI Tutor Robot"
    >
      {/* Care Reminder Bubble (only appears during 20-min care break) */}
      {careBanner && (
        <div className="mb-2 max-w-[230px] rounded-2xl bg-amber-50/95 backdrop-blur-md border border-amber-200 px-3 py-2 shadow-lg flex items-start gap-1.5">
          <p className="text-[11px] font-semibold text-amber-950 leading-snug flex-1">
            {careBanner}
          </p>
          <button
            type="button"
            onClick={onDismissCareBanner}
            aria-label="Close care reminder"
            className="text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Floating Speech Bubble */}
      <div className="relative mb-1 px-3.5 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-[0_8px_24px_rgba(79,70,229,0.22)] border border-white text-xs font-bold text-slate-800 whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          {isLive && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          )}
          {bubbleText}
          {studentName && mood === 'idle' ? `, ${studentName}!` : ''}
        </span>
        <span
          aria-hidden="true"
          className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-white"
        />
      </div>

      {/* LARGE Floating 3D Pearl-White & Violet Robot (Zero Background Box!) */}
      <div
        onClick={() => {
          if (movedDuringDragRef.current) return;
          // If asleep, tap wakes Aalo up once; if ALREADY Live, tapping only toggles controls (NEVER accidentally turns Live OFF!)
          if (!isLive && !isConnecting) {
            onToggleLive();
          } else {
            setDockOpen((v) => !v);
          }
        }}
        title={
          isLive
            ? 'Aalo is Live! Drag to move, tap to show controls.'
            : 'Tap to Wake Up Aalo Live!'
        }
        className={`relative w-[198px] h-[206px] flex items-center justify-center ${
          isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab hover:scale-105'
        } transition-transform duration-300`}
      >
        {/* Reactive Halo Glow behind floating robot */}
        <div
          aria-hidden="true"
          className="absolute w-36 h-36 rounded-full blur-2xl pointer-events-none transition-transform duration-150"
          style={{
            background: glowColor,
            transform: `scale(${ringScale})`,
          }}
        />

        {/* Animated Floating SVG Robot */}
        <svg
          viewBox="0 0 220 230"
          className="relative w-full h-full drop-shadow-[0_18px_26px_rgba(79,70,229,0.28)] animate-[robotFloat_3.2s_ease-in-out_infinite]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fltPearlBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#F1F5FD" />
              <stop offset="100%" stopColor="#D7E2F7" />
            </linearGradient>
            <linearGradient id="fltVioletAccent" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
            <linearGradient id="fltScreenGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B1948" />
              <stop offset="100%" stopColor="#0D0B28" />
            </linearGradient>
            <radialGradient id="fltHoverGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
              <stop offset="60%" stopColor="#8B5CF6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Glowing Hover Ring Beneath Robot */}
          <ellipse cx="110" cy="212" rx="44" ry="11" fill="url(#fltHoverGlow)" />

          {/* Glowing Antenna */}
          <line x1="110" y1="30" x2="110" y2="14" stroke="#7C3AED" strokeWidth="5" strokeLinecap="round" />
          <circle
            cx="110"
            cy="11"
            r={mood === 'listening' ? 8.5 : 7}
            fill={mood === 'listening' ? '#10B981' : mood === 'speaking' ? '#38BDF8' : '#8B5CF6'}
          />
          <circle cx="107.5" cy="9" r="2.2" fill="#FFFFFF" opacity="0.85" />

          {/* Left & Right Glowing Earphones */}
          <rect x="26" y="64" width="18" height="38" rx="9" fill="url(#fltVioletAccent)" />
          <rect x="30" y="70" width="8" height="26" rx="4" fill="#A5F3FC" opacity={isLive ? '0.95' : '0.6'} />
          <rect x="176" y="64" width="18" height="38" rx="9" fill="url(#fltVioletAccent)" />
          <rect x="182" y="70" width="8" height="26" rx="4" fill="#A5F3FC" opacity={isLive ? '0.95' : '0.6'} />

          {/* Cute Rounded Pearl-White Head */}
          <rect x="38" y="30" width="144" height="104" rx="46" fill="url(#fltPearlBody)" stroke="#FFFFFF" strokeWidth="3" />
          {/* Gloss highlight on forehead */}
          <ellipse cx="92" cy="44" rx="28" ry="7" fill="#FFFFFF" opacity="0.85" />

          {/* Dark Glossy Visor Face Screen */}
          <rect x="52" y="48" width="116" height="70" rx="28" fill="url(#fltScreenGrad)" stroke="#6366F1" strokeWidth="2.5" />

          {/* Expressive Glowing Cyan/White Eyes */}
          {mood === 'happy' || mood === 'speaking' ? (
            <>
              <path
                d="M73 82 Q84 68 95 82"
                fill="none"
                stroke="#67E8F9"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M125 82 Q136 68 147 82"
                fill="none"
                stroke="#67E8F9"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </>
          ) : mood === 'thinking' ? (
            <>
              <circle cx="84" cy="79" r="9" fill="#FDE047" />
              <circle cx="87" cy="76" r="3" fill="#FFFFFF" />
              <circle cx="136" cy="79" r="9" fill="#FDE047" />
              <circle cx="139" cy="76" r="3" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <rect
                x="76"
                y="69"
                width="16"
                height={mood === 'listening' ? 24 : 20}
                rx="8"
                fill={mood === 'listening' ? '#34D399' : '#67E8F9'}
              />
              <circle cx="81" cy="74" r="3" fill="#FFFFFF" />
              <rect
                x="128"
                y="69"
                width="16"
                height={mood === 'listening' ? 24 : 20}
                rx="8"
                fill={mood === 'listening' ? '#34D399' : '#67E8F9'}
              />
              <circle cx="133" cy="74" r="3" fill="#FFFFFF" />
            </>
          )}

          {/* Rosy Cute Cheeks */}
          <ellipse cx="68" cy="96" rx="7" ry="4" fill="#F472B6" opacity="0.55" />
          <ellipse cx="152" cy="96" rx="7" ry="4" fill="#F472B6" opacity="0.55" />

          {/* Lip-Synced Animated Mouth */}
          {mood === 'speaking' ? (
            <ellipse
              cx="110"
              cy="101"
              rx={11 + mouthOpen * 6}
              ry={4 + mouthOpen * 9}
              fill="#38BDF8"
            />
          ) : (
            <path
              d="M97 99 Q110 110 123 99"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          )}

          {/* Collar Ring */}
          <rect x="86" y="132" width="48" height="10" rx="5" fill="url(#fltVioletAccent)" />

          {/* Floating Pear-Shaped Body */}
          <path
            d="M72 140 C66 178 82 198 110 198 C138 198 154 178 148 140 Z"
            fill="url(#fltPearlBody)"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />

          {/* Glowing Chest Core Badge */}
          <rect x="92" y="152" width="36" height="24" rx="10" fill="url(#fltVioletAccent)" />
          <text
            x="110"
            y="168"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="800"
            fontFamily="Fredoka, sans-serif"
          >
            AALO
          </text>

          {/* Cute Floating Arms (Left waves when speaking/happy!) */}
          <ellipse
            cx="54"
            cy={mood === 'speaking' || mood === 'happy' ? 148 : 162}
            rx="13"
            ry="20"
            transform={
              mood === 'speaking' || mood === 'happy'
                ? 'rotate(-36 54 148)'
                : 'rotate(16 54 162)'
            }
            fill="url(#fltPearlBody)"
            stroke="#E2E8F0"
            strokeWidth="2"
          />
          <ellipse
            cx="166"
            cy="162"
            rx="13"
            ry="20"
            transform="rotate(-16 166 162)"
            fill="url(#fltPearlBody)"
            stroke="#E2E8F0"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Hover / Tap Floating Quick Dock (Clean — disappears when not active so ZERO clutter!) */}
      <div
        className={`mt-1 flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-[0_10px_28px_rgba(30,41,59,0.18)] border border-white transition-all duration-200 ${
          isHovered || dockOpen || !isLive
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onToggleLive}
          disabled={isConnecting}
          title={isLive ? 'Pause Live Voice' : 'Start Live Voice'}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white cursor-pointer whitespace-nowrap ${
            isLive ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {isConnecting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Radio className={`w-3.5 h-3.5 ${isLive ? 'animate-pulse' : ''}`} />
          )}
          {isLive ? 'Live' : 'Talk'}
        </button>

        {isLive && micAvailable && (
          <button
            type="button"
            onClick={onToggleMicMute}
            title={isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
            aria-label={isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
            className={`p-1.5 rounded-xl cursor-pointer ${
              isMicMuted ? 'bg-rose-500 text-white' : 'bg-slate-100 text-emerald-700 hover:bg-slate-200'
            }`}
          >
            {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
        )}

        <button
          type="button"
          onClick={cycleLanguage}
          title={`Language: ${activeLang.label} (Click to switch)`}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-sky-50 text-sky-800 hover:bg-sky-100 text-[11px] font-bold whitespace-nowrap cursor-pointer"
        >
          <Globe className="w-3 h-3" />
          {activeLang.nativeLabel}
        </button>

        <button
          type="button"
          onClick={onOpenVoiceStudio}
          title={voiceDisplayName ? `Matched Voice: ${voiceDisplayName}` : 'Use My Voice'}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-violet-50 text-violet-800 hover:bg-violet-100 text-[11px] font-bold whitespace-nowrap cursor-pointer"
        >
          <UserCheck className="w-3.5 h-3.5" />
          My Voice
        </button>

        <button
          type="button"
          onClick={() => setAutoRoam((v) => !v)}
          title={autoRoam ? 'Roaming ON (Click to keep still)' : 'Roaming OFF (Click to let Aalo roam)'}
          aria-label="Toggle roaming"
          className={`p-1.5 rounded-xl cursor-pointer ${
            autoRoam ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
          }`}
        >
          <Move className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tiny Hover/Tap Care Mood Row */}
      {(isHovered || dockOpen) && (
        <div className="mt-1 flex items-center gap-1 px-2 py-1 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-white">
          {(
            [
              { id: 'happy' as StudentMood, Icon: Smile, label: 'Happy', color: 'text-emerald-600' },
              { id: 'tired' as StudentMood, Icon: Coffee, label: 'Tired', color: 'text-amber-600' },
              { id: 'confused' as StudentMood, Icon: HelpCircle, label: 'Stuck', color: 'text-sky-600' },
              { id: 'motivated' as StudentMood, Icon: Sparkles, label: 'Boost', color: 'text-violet-600' },
            ]
          ).map(({ id, Icon, label, color }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectStudentMood(id)}
              title={`Feeling ${label}`}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                studentMood === id ? 'bg-indigo-600 text-white' : `hover:bg-slate-100 ${color}`
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
