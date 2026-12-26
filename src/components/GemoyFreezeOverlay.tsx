import React from 'react';
import { Snowflake, X } from 'lucide-react';

export interface GemoyFreezeMeta {
  id: number;
  label: string;
  bodyGradient: [string, string];
  scarfColor: string;
  puffLeft: string;
  expression: 'slip' | 'hop' | 'drop' | 'spin' | 'peek';
  animClass: string;
}

export const GEMOY_FREEZE_ANIMATIONS: GemoyFreezeMeta[] = [
  {
    id: 0,
    label: 'Gelinding Jatuh',
    bodyGradient: ['#FFF4E6', '#FFD0B5'],
    scarfColor: '#38BDF8',
    puffLeft: '72%',
    expression: 'slip',
    animClass: 'gemoy-anim-0',
  },
  {
    id: 1,
    label: 'Lompat Kepleset',
    bodyGradient: ['#E8FFF6', '#9DF2D0'],
    scarfColor: '#F472B6',
    puffLeft: '58%',
    expression: 'hop',
    animClass: 'gemoy-anim-1',
  },
  {
    id: 2,
    label: 'Jatuh Mochi Es',
    bodyGradient: ['#F0F9FF', '#BAE6FD'],
    scarfColor: '#FB923C',
    puffLeft: '44%',
    expression: 'drop',
    animClass: 'gemoy-anim-2',
  },
  {
    id: 3,
    label: 'Putar Pusing Salju',
    bodyGradient: ['#F5EEFF', '#D8B4FE'],
    scarfColor: '#2DD4BF',
    puffLeft: '42%',
    expression: 'spin',
    animClass: 'gemoy-anim-3',
  },
  {
    id: 4,
    label: 'Intip Nyemplung',
    bodyGradient: ['#FFF9DB', '#FFE08A'],
    scarfColor: '#60A5FA',
    puffLeft: '26%',
    expression: 'peek',
    animClass: 'gemoy-anim-4',
  },
];

export function pickRandomGemoyAnimIndex(prevIndex: number): number {
  const total = GEMOY_FREEZE_ANIMATIONS.length;
  if (total <= 1) return 0;
  let next = Math.floor(Math.random() * total);
  if (next === prevIndex) {
    next = (next + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }
  return next;
}

const ICE_SPARKLES = [
  { left: '6%', top: '18%', size: 10, dur: '2.8s', delay: '0s' },
  { left: '24%', top: '8%', size: 8, dur: '3.4s', delay: '0.4s' },
  { left: '46%', top: '14%', size: 9, dur: '3.1s', delay: '0.8s' },
  { left: '68%', top: '10%', size: 11, dur: '2.9s', delay: '0.2s' },
  { left: '84%', top: '22%', size: 8, dur: '3.5s', delay: '1.0s' },
];

interface GemoyFreezeOverlayProps {
  sessionKey: number;
  animIndex: number;
  secondsLeft: number;
  onUnfreeze: () => void;
}

function GemoyCharacterSvg({ meta }: { meta: GemoyFreezeMeta }) {
  const gradId = `gemoyBodyGrad-${meta.id}`;
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-[0_6px_12px_rgba(8,47,73,0.45)]">
      <defs>
        <radialGradient id={gradId} cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor={meta.bodyGradient[0]} />
          <stop offset="100%" stopColor={meta.bodyGradient[1]} />
        </radialGradient>
      </defs>

      {/* Cute stubby little arms waving */}
      <ellipse cx="11" cy="36" rx="5.5" ry="4" transform="rotate(-24 11 36)" fill={meta.bodyGradient[1]} />
      <ellipse cx="53" cy="34" rx="5.5" ry="4" transform="rotate(28 53 34)" fill={meta.bodyGradient[1]} />

      {/* Cute little feet */}
      <ellipse cx="23" cy="54" rx="6" ry="3.6" fill="#0F172A" fillOpacity="0.32" />
      <ellipse cx="41" cy="54" rx="6" ry="3.6" fill="#0F172A" fillOpacity="0.32" />

      {/* Round chubby mochi/snow body */}
      <circle cx="32" cy="33" r="21" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="1.5" />

      {/* Cozy mini scarf */}
      <path
        d="M15 44 Q32 50 49 44"
        fill="none"
        stroke={meta.scarfColor}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <rect x="38" y="45" width="5" height="9" rx="2.5" fill={meta.scarfColor} />

      {/* Soft glossy shine */}
      <ellipse cx="24" cy="20" rx="6.5" ry="3.2" transform="rotate(-20 24 20)" fill="white" fillOpacity="0.6" />

      {/* Rosy cheeks */}
      <circle cx="20" cy="35" r="3.4" fill="#FB7185" fillOpacity="0.52" />
      <circle cx="44" cy="35" r="3.4" fill="#FB7185" fillOpacity="0.52" />

      {/* Eyes & mouth change per animation! */}
      {meta.expression === 'spin' ? (
        <>
          <text x="20" y="32" fontSize="9" fontWeight="700" fill="#1E293B">
            @
          </text>
          <text x="36" y="32" fontSize="9" fontWeight="700" fill="#1E293B">
            @
          </text>
          <circle cx="32" cy="38" r="2.6" fill="#1E293B" />
        </>
      ) : meta.expression === 'hop' || meta.expression === 'peek' ? (
        <>
          <path d="M21 29 L26 32 L21 34" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M43 29 L38 32 L43 34" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 38 Q32 42 36 38" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="25" cy="30" rx="2.8" ry="4" fill="#1E293B" />
          <ellipse cx="39" cy="30" rx="2.8" ry="4" fill="#1E293B" />
          <circle cx="24" cy="28.5" r="1" fill="#FFFFFF" />
          <circle cx="38" cy="28.5" r="1" fill="#FFFFFF" />
          <path d="M28 37 Q32 41 36 37" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {/* Tiny cute crown/antenna snowflake bud on top */}
      <circle cx="32" cy="11" r="3" fill="#E0F7FF" />
    </svg>
  );
}

export function GemoyFreezeOverlay({
  sessionKey,
  animIndex,
  secondsLeft,
  onUnfreeze,
}: GemoyFreezeOverlayProps) {
  const meta = GEMOY_FREEZE_ANIMATIONS[animIndex % GEMOY_FREEZE_ANIMATIONS.length];

  return (
    <div
      key={sessionKey}
      className="absolute inset-0 z-20 rounded-[26px] backdrop-blur-[4px] bg-[linear-gradient(125deg,rgba(24,58,86,0.72)_0%,rgba(68,122,156,0.58)_42%,rgba(22,52,78,0.78)_100%)] border border-cyan-100/55 overflow-hidden select-none"
      role="status"
      aria-live="polite"
    >
      {/* Frosted glass ice-crack / spiderweb SVG lines */}
      <svg
        viewBox="0 0 420 110"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
        aria-hidden="true"
      >
        <path
          d="M420 0 L372 28 L342 14 M372 28 L360 56 M372 28 L402 48 M420 22 L386 38 M348 0 L368 18"
          stroke="#E0F7FF"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M168 110 L176 92 L182 86 L180 72 L192 58 L206 44 M182 86 L198 92 M176 92 L158 84"
          stroke="#F0F9FF"
          strokeWidth="1.6"
          strokeLinecap="square"
          fill="none"
        />
        <path
          d="M0 78 L36 74 L74 82 L112 78 M36 74 L24 102 M74 82 L88 108 M0 20 L28 32 L14 54"
          stroke="#BAE6FD"
          strokeWidth="1.2"
          fill="none"
        />
        <ellipse cx="145" cy="14" rx="110" ry="26" fill="#E0F2FE" fillOpacity="0.16" />
        <ellipse cx="305" cy="96" rx="95" ry="20" fill="#7DD3FC" fillOpacity="0.14" />
      </svg>

      {/* Soft twinkling snowflakes */}
      {ICE_SPARKLES.map((sp, i) => (
        <span
          key={i}
          className="pointer-events-none absolute text-cyan-50/90 arie-ice-pulse"
          style={{
            left: sp.left,
            top: sp.top,
            fontSize: `${sp.size}px`,
            animationDuration: sp.dur,
            animationDelay: sp.delay,
          }}
          aria-hidden="true"
        >
          ❄
        </span>
      ))}

      {/* Snow puff impact burst where gemoy falls */}
      <div
        className="pointer-events-none absolute bottom-1 w-12 h-5 rounded-full bg-white/60 blur-sm gemoy-puff"
        style={{ left: meta.puffLeft }}
        aria-hidden="true"
      />

      {/* Random cute playing & falling "sosok gemoy" mascot sprite */}
      <div
        className={`pointer-events-none absolute top-2 left-2 z-10 ${meta.animClass}`}
        aria-hidden="true"
      >
        <GemoyCharacterSvg meta={meta} />
      </div>

      {/* Quiet top-left countdown + random animation name */}
      <div className="pointer-events-none absolute top-2.5 left-3.5 z-20 flex items-center gap-1.5 text-[11px] font-semibold text-cyan-50 drop-shadow">
        <Snowflake className="w-3.5 h-3.5 text-cyan-100 arie-ice-pulse" />
        <span className="tabular-nums">Beku {secondsLeft}d</span>
        <span className="text-cyan-100/75 font-medium">· {meta.label}</span>
      </div>

      {/* Crisp circular close '×' button in top-right corner */}
      <button
        type="button"
        onClick={onUnfreeze}
        aria-label="Cairkan keyboard sekarang"
        className="absolute top-2.5 right-3 z-30 w-7 h-7 rounded-full bg-zinc-950/65 hover:bg-zinc-950/90 border border-white/25 text-zinc-100 flex items-center justify-center transition-colors shadow"
      >
        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
      </button>

      {/* Bottom 6-second auto-thaw drain progress bar */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-white/15">
        <div className="h-full w-full bg-gradient-to-r from-cyan-100 via-sky-300 to-cyan-200 arie-freeze-drain" />
      </div>
    </div>
  );
}
