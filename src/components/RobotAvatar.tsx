import React, { useEffect, useRef, useState } from 'react';
import type { AvatarMood } from '../types/tutor';

interface RobotAvatarProps {
  mood: AvatarMood;
  audioLevel: number; // 0 to 1 real-time voice amplitude
  bubbleText: string;
  studentName?: string;
  onAvatarClick?: () => void;
}

export const RobotAvatar: React.FC<RobotAvatarProps> = ({
  mood,
  audioLevel,
  bubbleText,
  studentName,
  onAvatarClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [hovered, setHovered] = useState(false);

  // Subtle pointer gaze tracking
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 340));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 340));
      setGaze({ x: nx * 5.5, y: ny * 3.8 });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // Natural blinking loop
  useEffect(() => {
    let timeoutId = 0;
    const schedule = () => {
      const wait = 2600 + Math.random() * 3200;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 150);
      }, wait);
    };
    schedule();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const talkOpen = mood === 'speaking' ? Math.max(0.22, Math.min(1, audioLevel * 1.45)) : 0;
  const eyeX = mood === 'thinking' ? 3.5 : gaze.x;
  const eyeY = mood === 'thinking' ? -2.8 : gaze.y;

  const displayBubble =
    mood === 'idle' && studentName
      ? `${bubbleText.replace(/!$/, '')}, ${studentName}!`
      : bubbleText;

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-2xl overflow-hidden select-none p-4 pt-5 pb-4 flex flex-col items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 65% 32%, #2B1F6E 0%, #17124A 52%, #0E0B30 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.16), 0 10px 24px rgba(30, 27, 75, 0.28)',
      }}
    >
      {/* Subtle floating holographic study cards in background (echoing reference image 2) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-3 top-10 w-16 h-11 rounded-xl border border-indigo-300/25 bg-indigo-400/10 backdrop-blur-xs p-2 flex items-end gap-1">
          <span className="w-2 h-3 rounded-sm bg-sky-300/70" />
          <span className="w-2 h-5 rounded-sm bg-violet-300/75" />
          <span className="w-2 h-7 rounded-sm bg-cyan-300/80" />
          <span className="w-2 h-4 rounded-sm bg-pink-300/70" />
        </div>
        <div className="absolute left-4 bottom-8 w-14 h-9 rounded-xl border border-sky-300/20 bg-sky-400/10 flex items-center justify-center">
          <div className="w-8 h-1.5 rounded-full bg-sky-200/60" />
        </div>
        <div className="absolute right-3 top-14 w-11 h-11 rounded-xl border border-violet-300/25 bg-violet-400/10 flex items-center justify-center">
          <div className="w-5 h-5 rounded-full border-2 border-cyan-300/75 border-t-transparent animate-spin [animation-duration:6s]" />
        </div>
      </div>

      {/* Crisp Floating Speech Bubble */}
      <div className="relative z-10 mb-1.5 max-w-[92%]">
        <div className="relative bg-white text-indigo-950 font-display text-xs sm:text-sm font-semibold px-4 py-1.5 rounded-full shadow-[0_6px_20px_rgba(124,58,237,0.35)] truncate">
          {displayBubble}
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 rounded-[2px]"
          />
        </div>
      </div>

      {/* Interactive Cute 3D Floating Robot SVG */}
      <button
        type="button"
        onClick={onAvatarClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        aria-label="Tap Aalo Robot Tutor to hear or stop voice"
        className="relative z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-3xl transition-transform duration-200"
        style={{
          transform: hovered ? 'scale(1.03)' : 'scale(1)',
        }}
      >
        <svg
          width="196"
          height="186"
          viewBox="0 0 220 210"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <defs>
            {/* Pearl white 3D glossy head & body gradient */}
            <radialGradient id="robotShell" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#EEF2FF" />
              <stop offset="88%" stopColor="#C7D2FE" />
              <stop offset="100%" stopColor="#A5B4FC" />
            </radialGradient>

            {/* Dark curved visor glass screen */}
            <linearGradient id="visorBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B1F3B" />
              <stop offset="50%" stopColor="#0C0F24" />
              <stop offset="100%" stopColor="#070917" />
            </linearGradient>

            {/* Glowing purple antenna & ear accents */}
            <radialGradient id="violetOrb" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="45%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4C1D95" />
            </radialGradient>

            <linearGradient id="visorGlow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>

            <filter id="cyanBloom" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="softDrop" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#1E1B4B" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Animated floating group */}
          <g
            style={{
              transform: `translateY(${
                mood === 'speaking'
                  ? -4 - talkOpen * 5
                  : mood === 'happy'
                  ? -7
                  : 0
              }px)`,
              transition: 'transform 180ms ease-out',
            }}
          >
            {/* Listening pulse waves when mic is active */}
            {mood === 'listening' && (
              <g opacity="0.7">
                <circle
                  cx="110"
                  cy="20"
                  r="18"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle cx="110" cy="20" r="27" stroke="#A78BFA" strokeWidth="1.5" opacity="0.6" />
              </g>
            )}

            {/* Antenna stem & glowing violet orb */}
            <path
              d="M110 46 L110 24"
              stroke="#C7D2FE"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <circle
              cx="110"
              cy="19"
              r={mood === 'thinking' || mood === 'speaking' ? 9.5 : 8}
              fill="url(#violetOrb)"
              filter="url(#cyanBloom)"
            />

            {/* Floating Body & Cute Hovering Arms */}
            <g filter="url(#softDrop)">
              {/* Left pointing/waving arm */}
              <g
                style={{
                  transformOrigin: '72px 146px',
                  transform:
                    mood === 'speaking'
                      ? `rotate(${-14 - talkOpen * 16}deg)`
                      : mood === 'happy'
                      ? 'rotate(-26deg)'
                      : 'rotate(-6deg)',
                  transition: 'transform 160ms ease-out',
                }}
              >
                <rect
                  x="44"
                  y="138"
                  width="32"
                  height="16"
                  rx="8"
                  fill="url(#robotShell)"
                />
                <circle cx="46" cy="146" r="5" fill="#67E8F9" opacity={mood === 'speaking' ? 0.95 : 0.45} />
              </g>

              {/* Right cozy arm */}
              <g
                style={{
                  transformOrigin: '148px 146px',
                  transform: mood === 'happy' ? 'rotate(24deg)' : 'rotate(8deg)',
                  transition: 'transform 200ms ease-out',
                }}
              >
                <rect
                  x="144"
                  y="138"
                  width="32"
                  height="16"
                  rx="8"
                  fill="url(#robotShell)"
                />
              </g>

              {/* Torso capsule */}
              <path
                d="M78 134 C78 128, 142 128, 142 134 L137 166 C135 178, 85 178, 83 166 Z"
                fill="url(#robotShell)"
              />
              {/* Glowing violet collar ring */}
              <ellipse cx="110" cy="133" rx="28" ry="6" fill="#6366F1" opacity="0.85" />
              {/* Cute chest badge */}
              <rect
                x="96"
                y="144"
                width="28"
                height="16"
                rx="6"
                fill="#1E1B4B"
                stroke="#818CF8"
                strokeWidth="1.5"
              />
              <text
                x="110"
                y="155"
                textAnchor="middle"
                fill="#67E8F9"
                fontSize="9"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                AI
              </text>
            </g>

            {/* Ear Headphones (left & right glowing purple rings like reference image 2) */}
            <g>
              <rect x="35" y="72" width="16" height="36" rx="8" fill="#4338CA" />
              <rect x="38" y="77" width="8" height="26" rx="4" fill="#818CF8" />
              <rect x="169" y="72" width="16" height="36" rx="8" fill="#4338CA" />
              <rect x="174" y="77" width="8" height="26" rx="4" fill="#818CF8" />
            </g>

            {/* Glossy Pearl-White Rounded Helmet Head */}
            <g filter="url(#softDrop)">
              <rect
                x="46"
                y="42"
                width="128"
                height="94"
                rx="44"
                fill="url(#robotShell)"
              />
              {/* Top specular glossy highlight */}
              <ellipse cx="96" cy="54" rx="34" ry="8" fill="#FFFFFF" opacity="0.72" />

              {/* Curved Dark Glass Visor Screen */}
              <rect
                x="60"
                y="56"
                width="100"
                height="66"
                rx="26"
                fill="url(#visorBg)"
                stroke="#818CF8"
                strokeWidth="2"
                strokeOpacity="0.45"
              />
              {/* Soft glass glare on visor */}
              <path
                d="M74 63 C92 59, 122 59, 142 63"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Expressive Glowing Face (Tracks Mouse + Blinks + Talks!) */}
              <g
                transform={`translate(${eyeX}, ${eyeY})`}
                filter="url(#cyanBloom)"
              >
                {/* Left & Right Eyes */}
                {isBlinking ? (
                  <>
                    <line x1="82" y1="84" x2="96" y2="84" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" />
                    <line x1="124" y1="84" x2="138" y2="84" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" />
                  </>
                ) : mood === 'listening' ? (
                  <>
                    <rect x="83" y="74" width="11" height="20" rx="5.5" fill="url(#visorGlow)" />
                    <rect x="126" y="74" width="11" height="20" rx="5.5" fill="url(#visorGlow)" />
                  </>
                ) : (
                  /* Signature cheerful curved smiling eyes matching BOTH reference images! */
                  <>
                    <path
                      d="M80 86 C83 76, 95 76, 98 86"
                      stroke="url(#visorGlow)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M122 86 C125 76, 137 76, 140 86"
                      stroke="url(#visorGlow)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </>
                )}

                {/* Cute rosy-cyan cheeks when happy or speaking */}
                {(mood === 'happy' || mood === 'speaking') && (
                  <>
                    <ellipse cx="75" cy="95" rx="5" ry="3" fill="#F472B6" opacity="0.6" />
                    <ellipse cx="145" cy="95" rx="5" ry="3" fill="#F472B6" opacity="0.6" />
                  </>
                )}

                {/* Animated Mouth (Cute smile -> Voice-reactive talking mouth!) */}
                {mood === 'speaking' ? (
                  <ellipse
                    cx="110"
                    cy="102"
                    rx={8 + talkOpen * 5}
                    ry={3 + talkOpen * 7}
                    fill="#67E8F9"
                  />
                ) : mood === 'thinking' ? (
                  <circle cx="110" cy="102" r="4" fill="#A5B4FC" />
                ) : (
                  <path
                    d="M101 99 C105 106, 115 106, 119 99"
                    stroke="url(#visorGlow)"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
              </g>
            </g>

            {/* Celebration sparkles when happy */}
            {mood === 'happy' && (
              <g fill="#FDE047">
                <circle cx="48" cy="40" r="3.5" />
                <circle cx="174" cy="44" r="4" />
                <circle cx="164" cy="24" r="2.5" />
              </g>
            )}
          </g>

          {/* Soft floating floor shadow */}
          <ellipse
            cx="110"
            cy="194"
            rx={44 + talkOpen * 8}
            ry="8"
            fill="#6366F1"
            opacity="0.34"
          />
        </svg>
      </button>

      {/* Subtle audio level bars when speaking */}
      <div className="relative z-10 h-4 flex items-center justify-center gap-1 mt-0.5">
        {mood === 'speaking' ? (
          [0.5, 0.9, 1, 0.75, 0.55].map((mult, idx) => (
            <span
              key={idx}
              className="w-1.5 rounded-full bg-cyan-300 transition-all duration-75"
              style={{
                height: `${Math.max(4, Math.round((audioLevel * mult + 0.2) * 14))}px`,
              }}
            />
          ))
        ) : (
          <span className="text-[11px] font-medium text-indigo-200/80">
            Tap Aalo to hear voice
          </span>
        )}
      </div>
    </div>
  );
};
