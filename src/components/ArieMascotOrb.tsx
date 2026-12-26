import React, { useEffect, useRef, useState } from 'react';

export type AgentThemeId = 'coral' | 'mint' | 'cyan' | 'violet' | 'frost';

export type MascotMood =
  | 'idle'
  | 'typing'
  | 'reading'
  | 'speaking'
  | 'frozen'
  | 'wink';

interface ThemePalette {
  label: string;
  sphereGradient: string;
  glowColor: string;
  accentHex: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
}

export const AGENT_THEME_PALETTES: Record<AgentThemeId, ThemePalette> = {
  coral: {
    label: 'Coral Hangat',
    sphereGradient:
      'radial-gradient(circle at 68% 24%, #FFE18A 0%, #FFB054 26%, #FF785A 58%, #F45379 88%, #D93D6B 100%)',
    glowColor: 'rgba(255, 118, 92, 0.42)',
    accentHex: '#FF785A',
    accentText: 'text-orange-300',
    accentBorder: 'border-orange-400/35',
    accentBg: 'bg-orange-500/15',
  },
  mint: {
    label: 'Aurora Mint',
    sphereGradient:
      'radial-gradient(circle at 68% 24%, #D9FFEA 0%, #6EF0B8 28%, #22C58B 62%, #0E8F79 92%, #0A6A60 100%)',
    glowColor: 'rgba(34, 197, 139, 0.4)',
    accentHex: '#22C58B',
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-400/35',
    accentBg: 'bg-emerald-500/15',
  },
  cyan: {
    label: 'Neon Cyan',
    sphereGradient:
      'radial-gradient(circle at 68% 24%, #E0FAFF 0%, #6CE5FF 28%, #22B8F0 62%, #1D6DF0 92%, #1E44B8 100%)',
    glowColor: 'rgba(34, 184, 240, 0.42)',
    accentHex: '#38BDF8',
    accentText: 'text-sky-300',
    accentBorder: 'border-sky-400/35',
    accentBg: 'bg-sky-500/15',
  },
  violet: {
    label: 'Violet Malam',
    sphereGradient:
      'radial-gradient(circle at 68% 24%, #FFE1FA 0%, #E08BFF 28%, #A855F7 62%, #6D28D9 92%, #4C1D95 100%)',
    glowColor: 'rgba(168, 85, 247, 0.42)',
    accentHex: '#C084FC',
    accentText: 'text-violet-300',
    accentBorder: 'border-violet-400/35',
    accentBg: 'bg-violet-500/15',
  },
  frost: {
    label: 'Kristal Beku',
    sphereGradient:
      'radial-gradient(circle at 68% 24%, #FFFFFF 0%, #D9F6FF 26%, #93DBFF 58%, #4BA3E3 86%, #2C67A8 100%)',
    glowColor: 'rgba(125, 211, 252, 0.55)',
    accentHex: '#7DD3FC',
    accentText: 'text-cyan-200',
    accentBorder: 'border-cyan-300/45',
    accentBg: 'bg-cyan-400/15',
  },
};

const FROZEN_GRADIENT =
  'radial-gradient(circle at 65% 22%, #FFFFFF 0%, #E3F9FF 25%, #8BD8FA 56%, #3E91CE 86%, #24538A 100%)';

interface ArieMascotOrbProps {
  theme: AgentThemeId;
  mood: MascotMood;
  frozen?: boolean;
  caretRatio?: number;
  size?: 'sm' | 'md' | 'lg';
  pointerOffset?: { x: number; y: number } | null;
  onTap?: () => void;
}

export function ArieMascotOrb({
  theme,
  mood,
  frozen = false,
  caretRatio = 0.5,
  size = 'lg',
  pointerOffset = null,
  onTap,
}: ArieMascotOrbProps) {
  const effectiveMood: MascotMood = frozen ? 'frozen' : mood;
  const palette = AGENT_THEME_PALETTES[theme];

  // Auto-blink state ("matanya kedip-kedip")
  const [blinking, setBlinking] = useState(false);
  // Idle natural gaze: noleh kiri/kanan, nunduk, lirik-lirik
  const [autoGaze, setAutoGaze] = useState<{ x: number; y: number; tilt: number }>({
    x: 0.42,
    y: 0.36,
    tilt: -5,
  });
  // Reading sweep horizontal position
  const [readPhase, setReadPhase] = useState(0);
  // Tap bounce & wink feedback
  const [tapped, setTapped] = useState(false);
  const tapTimerRef = useRef<number | null>(null);

  // Periodic natural blinking (with occasional double blink)
  useEffect(() => {
    let cancelled = false;
    let t1 = 0;
    let t2 = 0;
    let t3 = 0;

    const scheduleBlink = () => {
      const waitMs = frozen ? 3600 + Math.random() * 2400 : 2100 + Math.random() * 2600;
      t1 = window.setTimeout(() => {
        if (cancelled) return;
        setBlinking(true);
        const holdMs = frozen ? 220 : 125;
        t2 = window.setTimeout(() => {
          if (cancelled) return;
          setBlinking(false);
          // Occasional double blink when awake
          if (!frozen && Math.random() < 0.28) {
            t3 = window.setTimeout(() => {
              if (cancelled) return;
              setBlinking(true);
              window.setTimeout(() => {
                if (!cancelled) setBlinking(false);
              }, 115);
            }, 130);
          }
          scheduleBlink();
        }, holdMs);
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [frozen]);

  // Idle expressive head moves: noleh kiri, kanan, nunduk, lirik-lirik
  useEffect(() => {
    if (effectiveMood !== 'idle' && effectiveMood !== 'frozen') return;

    const poses = frozen
      ? [
          { x: -0.22, y: 0.35, tilt: -3 },
          { x: 0.24, y: 0.42, tilt: 3 },
          { x: 0, y: 0.52, tilt: 0 },
        ]
      : [
          { x: 0.55, y: 0.34, tilt: -6 }, // look right (like screenshot 2!)
          { x: -0.58, y: 0.22, tilt: 6 }, // noleh kiri
          { x: 0.05, y: 0.72, tilt: 1 }, // nunduk ke arah input
          { x: 0.78, y: -0.18, tilt: -7 }, // lirik kanan atas
          { x: -0.74, y: 0.14, tilt: 5 }, // lirik kiri
          { x: 0.28, y: 0.52, tilt: -3 }, // ramah ke pengguna
        ];

    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % poses.length;
      setAutoGaze(poses[idx]);
    }, frozen ? 2800 : 1950);

    return () => window.clearInterval(interval);
  }, [effectiveMood, frozen]);

  // Automatic horizontal eye scan when reading / thinking
  useEffect(() => {
    if (effectiveMood !== 'reading') return;
    let frame = 0;
    const interval = window.setInterval(() => {
      frame += 0.26;
      setReadPhase(frame);
    }, 85);
    return () => window.clearInterval(interval);
  }, [effectiveMood]);

  // Determine target gaze vector (-1..1)
  let gx = autoGaze.x;
  let gy = autoGaze.y;
  let tilt = autoGaze.tilt;

  if (effectiveMood === 'typing') {
    // Nunduk ke bawah sambil mengikuti ketikan kiri -> kanan
    const clamped = Math.max(0, Math.min(1, caretRatio));
    gx = -0.62 + clamped * 1.24;
    gy = 0.76;
    tilt = gx * 7;
  } else if (effectiveMood === 'reading') {
    // Lirik kiri-kanan otomatis seperti membaca baris teks
    gx = Math.sin(readPhase) * 0.78;
    gy = 0.18 + Math.cos(readPhase * 0.5) * 0.18;
    tilt = gx * 6;
  } else if (effectiveMood === 'speaking') {
    gx = Math.sin(Date.now() * 0.002) * 0.16;
    gy = -0.06;
    tilt = -4;
  } else if (pointerOffset && !frozen) {
    gx = Math.max(-0.9, Math.min(0.9, pointerOffset.x));
    gy = Math.max(-0.55, Math.min(0.85, pointerOffset.y));
    tilt = gx * 7;
  }

  const dims =
    size === 'sm'
      ? { box: 'w-14 h-14', eyeW: 'w-[5px]', eyeH: 'h-[11px]', smileW: 'w-4 h-2.5', gap: 'gap-2.5' }
      : size === 'md'
      ? { box: 'w-24 h-24', eyeW: 'w-[9px]', eyeH: 'h-[20px]', smileW: 'w-7 h-4', gap: 'gap-4' }
      : { box: 'w-36 h-36 sm:w-40 sm:h-40', eyeW: 'w-[12px]', eyeH: 'h-[27px]', smileW: 'w-9 h-5', gap: 'gap-5' };

  const faceOffsetX = gx * (size === 'sm' ? 6 : size === 'md' ? 12 : 21);
  const faceOffsetY = gy * (size === 'sm' ? 5 : size === 'md' ? 10 : 18);
  const headShiftX = gx * (size === 'sm' ? 2 : 5);
  const headShiftY = gy * (size === 'sm' ? 2 : 5);
  const isWinking = tapped || effectiveMood === 'wink';

  const handleClick = () => {
    setTapped(true);
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => setTapped(false), 650);
    onTap?.();
  };

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    };
  }, []);

  const eyeHeightClass = blinking ? 'scale-y-[0.14]' : 'scale-y-100';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Ambient radial glow beneath/behind orb */}
      <div
        className={`pointer-events-none absolute rounded-full blur-3xl transition-all duration-500 ${
          frozen ? 'arie-ice-pulse w-52 h-52 sm:w-60 sm:h-60' : 'w-44 h-44 sm:w-52 sm:h-52'
        }`}
        style={{
          background: frozen ? 'rgba(103, 212, 255, 0.55)' : palette.glowColor,
        }}
        aria-hidden="true"
      />

      {/* Frozen icy crystal halo ring when keyboard is frozen */}
      {frozen && (
        <div
          className="pointer-events-none absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border border-cyan-200/50 bg-cyan-300/10 backdrop-blur-[2px] arie-ice-pulse flex items-center justify-center"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full opacity-80"
            fill="none"
          >
            <polygon
              points="100,4 108,28 100,22 92,28"
              fill="#E0F7FF"
              fillOpacity="0.9"
            />
            <polygon
              points="100,196 108,172 100,178 92,172"
              fill="#BAE6FD"
              fillOpacity="0.85"
            />
            <polygon
              points="4,100 28,92 22,100 28,108"
              fill="#E0F7FF"
              fillOpacity="0.9"
            />
            <polygon
              points="196,100 172,92 178,100 172,108"
              fill="#BAE6FD"
              fillOpacity="0.85"
            />
            <circle
              cx="100"
              cy="100"
              r="88"
              stroke="url(#frostRingGrad)"
              strokeWidth="1.8"
              strokeDasharray="10 8 3 8"
            />
            <defs>
              <linearGradient id="frostRingGrad" x1="0" y1="0" x2="200" y2="200">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.9" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      )}

      {/* Main interactive spherical mascot */}
      <button
        type="button"
        onClick={handleClick}
        aria-label={frozen ? 'Arie Agen dalam efek beku' : 'Maskot Arie Agen'}
        className={`relative z-10 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 transition-transform duration-300 ${
          frozen ? 'arie-orb-shiver' : 'arie-orb-float'
        } ${tapped ? 'scale-95' : 'hover:scale-[1.04] active:scale-95'} ${dims.box}`}
        style={{
          background: frozen ? FROZEN_GRADIENT : palette.sphereGradient,
          boxShadow: frozen
            ? 'inset -12px -18px 34px rgba(17, 62, 112, 0.55), inset 10px 14px 26px rgba(255, 255, 255, 0.85), 0 18px 50px rgba(56, 189, 248, 0.4)'
            : `inset -10px -16px 32px rgba(90, 20, 42, 0.24), inset 8px 12px 24px rgba(255, 255, 255, 0.35), 0 18px 50px ${palette.glowColor}`,
          transform: `translate3d(${headShiftX}px, ${headShiftY}px, 0) rotate(${tilt}deg)`,
        }}
      >
        {/* Subtle specular highlight tracking opposite gaze */}
        <span
          className="pointer-events-none absolute top-[12%] left-[18%] w-[36%] h-[22%] rounded-full bg-white/35 blur-md transition-transform duration-500"
          style={{
            transform: `translate3d(${-gx * 8}px, ${-gy * 5}px, 0) rotate(-22deg)`,
          }}
          aria-hidden="true"
        />

        {/* Frozen ice-glaze sheen overlay */}
        {frozen && (
          <span
            className="pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(135deg,rgba(255,255,255,0.52)_0%,transparent_42%,rgba(125,211,252,0.38)_100%)] border border-white/55"
            aria-hidden="true"
          />
        )}

        {/* Face group — rotates & shifts smoothly for 3D head-turn illusion */}
        <span
          className="absolute inset-0 flex flex-col items-center justify-center transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${faceOffsetX}px, ${faceOffsetY}px, 0) rotate(${tilt * 0.45}deg) scaleX(${
              1 - Math.abs(gx) * 0.1
            })`,
          }}
        >
          {/* Eyes */}
          <span className={`flex items-center ${dims.gap}`}>
            {/* Left eye */}
            <span
              className={`${dims.eyeW} ${dims.eyeH} rounded-full origin-center transition-transform duration-100 ${
                frozen ? 'bg-[#0C2D4D]' : 'bg-[#1D1214]'
              } ${eyeHeightClass}`}
              style={{
                transform: isWinking ? 'scaleY(0.16) scaleX(1.15)' : undefined,
              }}
            />
            {/* Right eye */}
            <span
              className={`${dims.eyeW} ${dims.eyeH} rounded-full origin-center transition-transform duration-100 ${
                frozen ? 'bg-[#0C2D4D]' : 'bg-[#1D1214]'
              } ${eyeHeightClass}`}
            />
          </span>

          {/* Mouth / Smile (turns into slight chilly 'o' / gentle shiver line when frozen) */}
          <span
            className={`mt-1.5 flex items-center justify-center transition-all duration-200 ${dims.smileW}`}
          >
            {frozen ? (
              <svg viewBox="0 0 36 16" className="w-full h-full overflow-visible">
                <path
                  d="M6 9 Q11 4 15 9 T24 9 T30 9"
                  fill="none"
                  stroke="#0C2D4D"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </svg>
            ) : effectiveMood === 'reading' ? (
              <svg viewBox="0 0 36 18" className="w-full h-full overflow-visible">
                <path
                  d="M10 10 Q18 14 26 9"
                  fill="none"
                  stroke="#1D1214"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
              </svg>
            ) : effectiveMood === 'speaking' ? (
              <svg viewBox="0 0 36 20" className="w-full h-full overflow-visible">
                <path
                  d="M5 5 Q18 22 31 5"
                  fill="#1D1214"
                  stroke="#1D1214"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 36 18" className="w-full h-full overflow-visible">
                <path
                  d="M6 5 Q18 20 30 5"
                  fill="none"
                  stroke="#1D1214"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </span>
        </span>
      </button>
    </div>
  );
}
