import React from 'react';

/**
 * The gameplay icon family: hand-authored geometry on a 24x24 grid, filled with
 * `currentColor` so a single CSS rule restyles every glyph, and given depth by
 * the emboss drop-shadow the buttons apply. No icon library, no emoji.
 */

const ARC = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const GEAR_TEETH = [0, 45, 90, 135, 180, 225, 270, 315];

const GLYPHS = {
  gear: (
    <g>
      {GEAR_TEETH.map((a) => (
        <rect
          key={a}
          x="10.55"
          y="0.9"
          width="2.9"
          height="7.8"
          rx="1.2"
          transform={`rotate(${a} 12 12)`}
        />
      ))}
      <circle cx="12" cy="12" r="7.4" />
      <circle cx="12" cy="12" r="3.6" fill="rgba(15,23,42,0.32)" />
    </g>
  ),

  pause: (
    <g>
      <rect x="6.1" y="4.2" width="4.5" height="15.6" rx="2.25" />
      <rect x="13.4" y="4.2" width="4.5" height="15.6" rx="2.25" />
    </g>
  ),

  play: (
    <path d="M8.6 5.4 L18 12 L8.6 18.6 Z" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="round" />
  ),

  close: (
    <g {...ARC} strokeWidth="3.5">
      <path d="M6.6 6.6 L17.4 17.4" />
      <path d="M17.4 6.6 L6.6 17.4" />
    </g>
  ),

  plus: (
    <g {...ARC} strokeWidth="3.5">
      <path d="M12 4.6 V19.4" />
      <path d="M4.6 12 H19.4" />
    </g>
  ),

  undo: (
    <g>
      <path d="M19 12.4 A7 7 0 1 0 8.5 18.5" {...ARC} strokeWidth="3.3" />
      <path d="M0 0 L-5.2 -3.6 L-5.2 3.6 Z" transform="translate(8.5 18.5) rotate(30)" />
    </g>
  ),

  restart: (
    <g>
      <path d="M5 12.4 A7 7 0 1 1 15.5 18.5" {...ARC} strokeWidth="3.3" />
      <path d="M0 0 L-5.2 -3.6 L-5.2 3.6 Z" transform="translate(15.5 18.5) rotate(150)" />
    </g>
  ),

  skip: (
    <g>
      <path d="M4.2 6 L11 12 L4.2 18 Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M13 6 L19.8 12 L13 18 Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
    </g>
  ),

  droplet: (
    <path d="M12 2.6 C12 2.6 5.1 10.1 5.1 14.6 A6.9 6.9 0 0 0 18.9 14.6 C18.9 10.1 12 2.6 12 2.6 Z" />
  ),

  'droplet-plus': (
    <g>
      <path d="M9.6 2.4 C9.6 2.4 3.4 9.4 3.4 13.5 A6.2 6.2 0 0 0 15.8 13.5 C15.8 9.4 9.6 2.4 9.6 2.4 Z" />
      <g {...ARC} strokeWidth="3">
        <path d="M18.4 14.6 V21" />
        <path d="M15.1 17.8 H21.3" />
      </g>
    </g>
  ),

  grid: (
    <g>
      <rect x="3.6" y="3.6" width="7.4" height="7.4" rx="2.4" />
      <rect x="13" y="3.6" width="7.4" height="7.4" rx="2.4" />
      <rect x="3.6" y="13" width="7.4" height="7.4" rx="2.4" />
      <rect x="13" y="13" width="7.4" height="7.4" rx="2.4" />
    </g>
  ),

  home: (
    <path
      d="M12 3.2 L20.8 11 H18 V20.4 H13.6 V15 H10.4 V20.4 H6 V11 H3.2 Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  ),

  volume: (
    <g>
      <path d="M4 9.2 H7.3 L12.4 5 V19 L7.3 14.8 H4 Z" />
      <path d="M15.4 8.6 A4.9 4.9 0 0 1 15.4 15.4" {...ARC} strokeWidth="2.6" />
      <path d="M18.2 5.8 A8.6 8.6 0 0 1 18.2 18.2" {...ARC} strokeWidth="2.6" />
    </g>
  ),

  music: (
    <g>
      <path d="M9.8 17.2 V5.8 L19.4 3.8 V15.2" {...ARC} strokeWidth="2.8" />
      <ellipse cx="7.2" cy="17.6" rx="3.5" ry="2.9" />
      <ellipse cx="16.8" cy="15.6" rx="3.5" ry="2.9" />
    </g>
  ),

  sparkle: (
    <path d="M12 2.4 L14.3 9.7 L21.6 12 L14.3 14.3 L12 21.6 L9.7 14.3 L2.4 12 L9.7 9.7 Z" />
  ),

  flag: (
    <g>
      <path d="M6.4 3.2 V21" {...ARC} strokeWidth="3" />
      <path d="M6.4 4.2 H18.6 L15.4 8.4 L18.6 12.6 H6.4 Z" />
    </g>
  ),
};

export const GameIcon = ({ name, className = '' }) => {
  const glyph = GLYPHS[name];
  if (!glyph) return null;
  return (
    <svg
      className={`gi ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {glyph}
    </svg>
  );
};

export default GameIcon;
