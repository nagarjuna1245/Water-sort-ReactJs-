import React from 'react';

/**
 * Premium glossy glass water-sort bottle (2D polished game asset style).
 * Transparent glass, thick rim, translucent liquid layers with glossy
 * highlights and subtle internal gradients.
 */
const GameBottle = ({
  layers = [],
  className = '',
  style = {},
  bottleId = 'bottle',
  width = 66,
  height = 144,
}) => {
  const clipId = `game-bottle-clip-${bottleId}`;
  const glossId = `game-bottle-gloss-${bottleId}`;

  // 3 equal liquid layers inside body (y: 36 to 126, height = 90)
  const layerHeight = 30;
  const bottomY = 126;

  return (
    <div className={`hero-bottle-item ${className}`} style={style}>
      <svg
        width={width}
        height={height}
        viewBox="0 0 66 144"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hero-bottle-svg"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M21 8 H45 C46.5 8 47 9.5 47 11 V26 C47 32 55 38 55 46 V114 C55 125 45 133 33 133 C21 133 11 125 11 114 V46 C11 38 19 32 19 26 V11 C19 9.5 19.5 8 21 8 Z" />
          </clipPath>

          <linearGradient id={glossId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
            <stop offset="26%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
          </linearGradient>

          <linearGradient id={`${glossId}-layer`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* soft shadow beneath the bottle */}
        <ellipse cx="33" cy="139" rx="21" ry="4" fill="rgba(59, 80, 160, 0.22)" />

        {/* transparent glass body */}
        <path
          d="M21 8 H45 C46.5 8 47 9.5 47 11 V26 C47 32 55 38 55 46 V114 C55 125 45 133 33 133 C21 133 11 125 11 114 V46 C11 38 19 32 19 26 V11 C19 9.5 19.5 8 21 8 Z"
          fill="rgba(233, 249, 255, 0.6)"
        />

        {/* liquid layers, clipped inside the glass */}
        <g clipPath={`url(#${clipId})`}>
          {layers.map((color, idx) => {
            const yPos = bottomY - (idx + 1) * layerHeight;
            return (
              <g key={idx}>
                <rect x="6" y={yPos} width="54" height={layerHeight + 1.5} fill={color} />
                {/* subtle internal gradient for translucent depth */}
                <rect x="6" y={yPos} width="54" height={layerHeight + 1.5} fill={`url(#${glossId}-layer)`} />
                {/* clean horizontal separation — curved meniscus */}
                <ellipse cx="33" cy={yPos + 1.2} rx="22" ry="2.6" fill="#FFFFFF" opacity="0.28" />
                {idx < layers.length - 1 && (
                  <line x1="12" y1={yPos} x2="54" y2={yPos} stroke="rgba(255, 255, 255, 0.4)" strokeWidth="1.2" />
                )}
              </g>
            );
          })}

          {/* internal glass refraction / reflection overlay */}
          <rect x="11" y="26" width="44" height="107" fill={`url(#${glossId})`} pointerEvents="none" />
        </g>

        {/* thick glass outline */}
        <path
          d="M21 8 H45 C46.5 8 47 9.5 47 11 V26 C47 32 55 38 55 46 V114 C55 125 45 133 33 133 C21 133 11 125 11 114 V46 C11 38 19 32 19 26 V11 C19 9.5 19.5 8 21 8 Z"
          stroke="#9FC9E8"
          strokeWidth="3"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M21 8 H45 C46.5 8 47 9.5 47 11 V26 C47 32 55 38 55 46 V114 C55 125 45 133 33 133 C21 133 11 125 11 114 V46 C11 38 19 32 19 26 V11 C19 9.5 19.5 8 21 8 Z"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          fill="none"
        />

        {/* thick glass rim at the neck */}
        <rect x="17" y="3" width="32" height="7" rx="3.5" fill="#FFFFFF" stroke="#8FB8DC" strokeWidth="2" />
        <rect x="19.5" y="4.6" width="27" height="2.2" rx="1.1" fill="#DCEEFB" opacity="0.9" />

        {/* white/cyan reflection stripes along edges */}
        <path d="M16.5 48 L16.5 112" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
        <circle cx="16.5" cy="40" r="1.8" fill="#FFFFFF" opacity="0.75" />
        <path d="M49.5 54 L49.5 108" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.4" />
      </svg>
    </div>
  );
};

export const WaterSortHero = () => {
  // Exact liquid sections per specification (arrays are bottom → top):
  // Left bottle:   blue bottom, pink/magenta middle, purple top
  const bottle1Layers = ['#3B82F6', '#EC4899', '#8B5CF6'];
  // Center bottle: blue bottom, yellow/golden middle, green top
  const bottle2Layers = ['#3B82F6', '#FACC15', '#22C55E'];
  // Right bottle:  orange bottom, cyan/turquoise middle, purple top
  const bottle3Layers = ['#F97316', '#06B6D4', '#8B5CF6'];

  return (
    <div className="water-sort-hero-container">
      {/* three staggered glass bottles, seated on the painted stone platform */}
      <div className="hero-bottles-row">
        <GameBottle
          bottleId="left"
          layers={bottle1Layers}
          className="hero-bottle-left"
          width={66}
          height={144}
        />
        <GameBottle
          bottleId="center"
          layers={bottle2Layers}
          className="hero-bottle-center"
          width={74}
          height={162}
        />
        <GameBottle
          bottleId="right"
          layers={bottle3Layers}
          className="hero-bottle-right"
          width={66}
          height={144}
        />
      </div>
    </div>
  );
};

export default WaterSortHero;
