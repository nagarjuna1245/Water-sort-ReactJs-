import React from 'react';
import envLagoon from '../../assets/gameplay/environment-lagoon.webp';

/**
 * The painted lagoon the whole board lives inside, plus the ambient bubbles that
 * keep it alive. The image is re-balanced for tall phones, so the two log
 * platforms land where the reference puts them.
 */

export const ENV_W = 768;
export const ENV_H = 1376;

/** Zoom ceiling past a plain cover-crop, so the logs are wide enough for bottles. */
export const ENV_ZOOM = 1.14;

/**
 * Log platform geometry, as fractions of the source image.
 * `base` is where a bottle's footprint belongs, `faceBottom` where that plank's
 * front face ends — the lower row has to clear it, not just the seating edge.
 */
export const LOGS = [
  { cx: 0.505, width: 0.76, base: 0.4106, faceBottom: 0.4593 },
  { cx: 0.505, width: 0.78, base: 0.6831, faceBottom: 0.7333 },
];

/** Fraction of a log's own width the bottle row may occupy. */
export const LOG_BAND_FILL = 0.88;

const BUBBLES = [
  { left: 8, size: 13, delay: 0, dur: 15 },
  { left: 21, size: 8, delay: 4.5, dur: 18 },
  { left: 34, size: 17, delay: 9, dur: 21 },
  { left: 63, size: 9, delay: 2.2, dur: 16.5 },
  { left: 78, size: 15, delay: 7.4, dur: 19.5 },
  { left: 91, size: 7, delay: 12, dur: 17 },
];

export const GameEnvironment = ({ view }) => (
  <div className="gp-env" aria-hidden="true">
    <img
      className="gp-env-img"
      src={envLagoon}
      alt=""
      draggable={false}
      style={
        view
          ? {
              width: view.w,
              height: view.h,
              transform: `translate3d(${view.x.toFixed(2)}px, ${view.y.toFixed(2)}px, 0)`,
            }
          : undefined
      }
    />
    <div className="gp-env-bubbles">
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="gp-bubble"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size * 1.18,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
          }}
        />
      ))}
    </div>
  </div>
);

export default GameEnvironment;
