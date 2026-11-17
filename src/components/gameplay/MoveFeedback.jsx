import React, { useEffect } from 'react';

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Ten sparks on a ring, thrown out with a little lift so they arc. */
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + 0.4;
  const d = 5.4 + (i % 3) * 1.8;
  return {
    tx: (Math.cos(a) * d).toFixed(2),
    ty: (Math.sin(a) * d * 0.78 - 1.4).toFixed(2),
    r: ((i * 47) % 70) - 35,
    delay: (i % 5) * 0.05,
    shape: i % 3,
  };
});

/**
 * The word that flashes over the tube a pour just landed in. The parent keys it
 * by move number, so every move replays the whole animation from frame zero.
 */
export const MoveFeedback = ({ feedback, onExpire }) => {
  const { text, tier, streak, x, y } = feedback;

  useEffect(() => {
    const timer = setTimeout(onExpire, 1450);
    return () => clearTimeout(timer);
  }, [feedback, onExpire]);

  const big = tier === 'perfect' || tier === 'legend';

  return (
    <div className={`mf-pop mf-${tier}${big ? ' mf-big' : ''}`} style={{ left: x, top: y }} role="status" aria-live="polite">
      <span className="mf-flash" aria-hidden="true" />
      {big && (
        <span className="mf-burst" aria-hidden="true">
          {RAYS.map((a) => (
            <i key={a} style={{ '--a': `${a}deg` }} />
          ))}
        </span>
      )}
      <span className="mf-sparks" aria-hidden="true">
        {SPARKS.map((s, i) => (
          <i
            key={i}
            className={`mf-sk-${s.shape}`}
            style={{ '--tx': s.tx, '--ty': s.ty, '--r': `${s.r}deg`, '--dl': `${s.delay}s` }}
          />
        ))}
      </span>
      <span className="mf-badge">
        <span className="mf-word">{text}</span>
        <i className="mf-shine" aria-hidden="true" />
      </span>
      {streak > 1 && <span className="mf-chain">x{streak} streak</span>}
    </div>
  );
};

export default MoveFeedback;
