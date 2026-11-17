import React from 'react';
import GameIcon from './GameIcons';

/** Rising bubbles behind the slab — the lagoon keeps moving while you sulk. */
const BUBBLES = [
  { left: 8, size: 16, delay: 0, dur: 6.5 },
  { left: 22, size: 9, delay: 1.9, dur: 5.4 },
  { left: 37, size: 22, delay: 0.9, dur: 7.6 },
  { left: 61, size: 12, delay: 2.6, dur: 6.1 },
  { left: 76, size: 26, delay: 0.3, dur: 8.2 },
  { left: 90, size: 10, delay: 1.4, dur: 5.8 },
];

/**
 * The time-out scene: a sad droplet leaning on an overturned hourglass.
 * Everything is shaded from one light source (top-left) so the illustration sits
 * in the same 3D world as the extruded panel it stands on.
 */
const FailScene = () => (
  <svg className="gp-fail-scene-art" viewBox="0 0 168 132" aria-hidden="true">
    <defs>
      <radialGradient id="fl-drop" cx="0.34" cy="0.24" r="0.88">
        <stop offset="0" stopColor="#F2FDFF" />
        <stop offset="0.42" stopColor="#7ED8F6" />
        <stop offset="0.82" stopColor="#2A9BD1" />
        <stop offset="1" stopColor="#1272A6" />
      </radialGradient>
      <linearGradient id="fl-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E7B473" />
        <stop offset="0.5" stopColor="#C0812F" />
        <stop offset="1" stopColor="#8A5312" />
      </linearGradient>
      <linearGradient id="fl-glass" x1="0.2" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#EAFBFF" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#9FE4FA" stopOpacity="0.75" />
        <stop offset="1" stopColor="#3FA9D8" stopOpacity="0.85" />
      </linearGradient>
      <linearGradient id="fl-sand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFE9A8" />
        <stop offset="1" stopColor="#F2B23C" />
      </linearGradient>
    </defs>

    {/* contact shadows */}
    <ellipse cx="84" cy="122" rx="62" ry="9" fill="rgba(4,34,58,0.42)" />
    <ellipse cx="46" cy="121" rx="26" ry="5.5" fill="rgba(4,34,58,0.35)" />

    {/* overturned hourglass, tipped away from the droplet */}
    <g transform="rotate(24 120 92)">
      <rect x="98" y="34" width="44" height="10" rx="5" fill="url(#fl-wood)" stroke="#6E3D14" strokeWidth="2.4" />
      <rect x="98" y="104" width="44" height="10" rx="5" fill="url(#fl-wood)" stroke="#6E3D14" strokeWidth="2.4" />
      <path d="M104 44 H136 C136 62 124 68 122 74 C124 80 136 86 136 104 H104 C104 86 116 80 118 74 C116 68 104 62 104 44 Z"
        fill="url(#fl-glass)" stroke="#EAFBFF" strokeWidth="2.6" />
      <path d="M108 46 H132 C132 58 124 64 121 69 Z" fill="url(#fl-sand)" opacity="0.95" />
      <path d="M107 102 H133 C132 90 126 84 120 82 C114 84 108 90 107 102 Z" fill="url(#fl-sand)" />
      <path d="M112 52 L118 60 L113 66" stroke="#FFFFFF" strokeWidth="2.2" fill="none" opacity="0.75" strokeLinecap="round" />
      {/* the crack that did it */}
      <path d="M126 58 L131 64 L127 69 L133 75" stroke="#0E4C72" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="112" cy="52" rx="5" ry="9" fill="#FFFFFF" opacity="0.4" transform="rotate(-24 112 52)" />
    </g>
    {/* spilled grains still falling */}
    <circle cx="140" cy="112" r="2.6" fill="url(#fl-sand)" />
    <circle cx="147" cy="104" r="2" fill="url(#fl-sand)" />
    <circle cx="134" cy="118" r="1.8" fill="url(#fl-sand)" />

    {/* droplet mascot */}
    <g>
      <path d="M46 20 C46 20 18 58 18 78 A28 28 0 0 0 74 78 C74 58 46 20 46 20 Z"
        fill="url(#fl-drop)" stroke="#F0FCFF" strokeWidth="3.4" />
      <path d="M31 50 C25 60 22 68 23 76 C25 87 32 94 41 97 C29 96 20 86 20 75 C20 65 25 57 31 50 Z"
        fill="#FFFFFF" opacity="0.5" />
      <ellipse cx="36" cy="45" rx="7" ry="4.4" fill="#FFFFFF" opacity="0.75" transform="rotate(-34 36 45)" />
      {/* worried brows: inner ends ride high, never angry */}
      <path d="M28 60 Q34 54 41 56" stroke="#0E4C72" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M64 60 Q58 54 51 56" stroke="#0E4C72" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <ellipse cx="35" cy="70" rx="4.2" ry="5" fill="#0E3F5E" />
      <ellipse cx="57" cy="70" rx="4.2" ry="5" fill="#0E3F5E" />
      <circle cx="36.4" cy="68" r="1.5" fill="#FFFFFF" />
      <circle cx="58.4" cy="68" r="1.5" fill="#FFFFFF" />
      <ellipse cx="27" cy="79" rx="5" ry="3.2" fill="#FF8FA3" opacity="0.5" />
      <ellipse cx="65" cy="79" rx="5" ry="3.2" fill="#FF8FA3" opacity="0.5" />
      <path d="M38 89 Q46 82 54 89" stroke="#0E3F5E" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      {/* one tear, sliding */}
      <path d="M35 76 Q32 84 35 87 Q38 84 35 76 Z" fill="#9FE4FA" opacity="0.95" />
    </g>

    {/* ambient droplets */}
    <circle cx="90" cy="26" r="4" fill="#BEEBFF" opacity="0.8" />
    <circle cx="12" cy="34" r="3" fill="#BEEBFF" opacity="0.7" />
    <circle cx="158" cy="46" r="5" fill="#BEEBFF" opacity="0.6" />
  </svg>
);

/**
 * The time-out panel. It covers the board, so the puzzle is unreachable without
 * every handler needing a second guard.
 */
export const LevelFailedOverlay = ({ levelId, onRetry, onHome }) => (
  <div className="gp-fail-veil" role="dialog" aria-modal="true" aria-label="Level failed">
    <div className="gp-fail-aura" aria-hidden="true" />
    <div className="gp-fail-bubbles" aria-hidden="true">
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="gp-fail-bubble"
          style={{
            left: `${b.left}%`,
            width: `calc(${b.size / 3.05} * var(--u))`,
            height: `calc(${b.size / 3.05} * var(--u))`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
          }}
        />
      ))}
    </div>

    <div className="gp-fail-panel">
      <div className="gp-fail-banner">
        <svg className="gp-fail-leaf left" viewBox="0 0 40 30" aria-hidden="true">
          <path d="M36 4 Q20 0 8 12 Q2 20 8 26 Q22 22 30 12 Q36 8 36 4 Z" fill="#2E7D32" />
          <path d="M34 6 Q22 6 12 15 Q8 21 12 24 Q23 19 29 12 Q34 9 34 6 Z" fill="#4CAF50" />
        </svg>
        <svg className="gp-fail-leaf right" viewBox="0 0 40 30" aria-hidden="true">
          <path d="M4 4 Q20 0 32 12 Q38 20 32 26 Q18 22 10 12 Q4 8 4 4 Z" fill="#2E7D32" />
          <path d="M6 6 Q18 6 28 15 Q32 21 28 24 Q17 19 11 12 Q6 9 6 6 Z" fill="#4CAF50" />
        </svg>
        <span className="gp-fail-banner-text">LEVEL FAILED</span>
      </div>

      <FailScene />

      <p className="gp-fail-title">Time&apos;s Up!</p>
      <p className="gp-fail-note">Level {levelId} ran out the clock before the bottles were sorted.</p>

      <div className="gp-fail-actions">
        <button type="button" className="gp-fail-btn try" onClick={onRetry}>
          <GameIcon name="restart" />
          <span>Try Again</span>
        </button>
        <button type="button" className="gp-fail-btn home" onClick={onHome}>
          <GameIcon name="home" />
          <span>Home</span>
        </button>
      </div>
    </div>
  </div>
);

export default LevelFailedOverlay;
