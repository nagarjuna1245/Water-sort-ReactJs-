import React, { useEffect, useRef, useState } from 'react';
import { useHearts } from '../../context/HeartsContext';
import { formatCountdown, msUntilNextHeart } from '../../game/hearts';

const HEART_PATH = 'M16 28.8C16 28.8 1.6 19.7 1.6 10.6C1.6 5.4 5.7 1.6 10.5 1.6C13.4 1.6 15.3 3.2 16 4.3C16.7 3.2 18.6 1.6 21.5 1.6C26.3 1.6 30.4 5.4 30.4 10.6C30.4 19.7 16 28.8 16 28.8Z';

const SPARKS = [
  { tx: -3.6, ty: -3 },
  { tx: 0, ty: -4.6 },
  { tx: 3.6, ty: -3 },
  { tx: -4.6, ty: 0.6 },
  { tx: 4.6, ty: 0.6 },
  { tx: 0, ty: 3.6 },
];

/**
 * HOME PAGE ONLY: the centered top HUD — one heart, the number, and the refill
 * countdown on its own line while the tank is short. Nothing else about hearts
 * exists on any other screen.
 */
export const HeartsPanel = ({ nudge = 0 }) => {
  const {
    hearts,
    maxHearts,
    nextHeartAt,
    isFull,
    lossPending,
    clearLossPending,
    settle,
  } = useHearts();

  const [remaining, setRemaining] = useState(() => msUntilNextHeart({ hearts, nextHeartAt }));
  const [gained, setGained] = useState(false);
  const [lost, setLost] = useState(false);
  const [nudged, setNudged] = useState(false);
  const previousHearts = useRef(hearts);

  /* The interval only paints the number. Every value comes from Date.now(),
     so the tick can be skipped, throttled or slept through and still be right. */
  useEffect(() => {
    if (isFull) {
      setRemaining(null);
      return undefined;
    }
    setRemaining(msUntilNextHeart({ hearts, nextHeartAt }));
    const id = setInterval(() => {
      const msLeft = (nextHeartAt ?? Date.now()) - Date.now();
      if (msLeft <= 0) settle();
      else setRemaining(msLeft);
    }, 1000);
    return () => clearInterval(id);
  }, [hearts, nextHeartAt, isFull, settle]);

  useEffect(() => {
    const before = previousHearts.current;
    previousHearts.current = hearts;
    if (hearts <= before) return undefined;
    setGained(true);
    const id = setTimeout(() => setGained(false), 1000);
    return () => clearTimeout(id);
  }, [hearts]);

  useEffect(() => {
    if (!lossPending) return undefined;
    setLost(true);
    const id = setTimeout(() => {
      setLost(false);
      clearLossPending();
    }, 900);
    return () => clearTimeout(id);
  }, [lossPending, clearLossPending]);

  useEffect(() => {
    if (!nudge) return undefined;
    setNudged(true);
    const id = setTimeout(() => setNudged(false), 620);
    return () => clearTimeout(id);
  }, [nudge]);

  return (
    <div className="home-hearts-slot">
      <div
        className={`home-hearts${nudged ? ' is-nudge' : ''}`}
        role="status"
        aria-live="polite"
        aria-label={`Hearts ${hearts} of ${maxHearts}`}
      >
        <svg className="hh-defs" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="hhFullFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFB3C7" />
              <stop offset="38%" stopColor="#FF4E7B" />
              <stop offset="100%" stopColor="#C9184A" />
            </linearGradient>
            <linearGradient id="hhEmptyFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C6A92" />
              <stop offset="55%" stopColor="#3A4667" />
              <stop offset="100%" stopColor="#242C45" />
            </linearGradient>
            <linearGradient id="hhShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#4A0718" stopOpacity="0.42" />
            </linearGradient>
          </defs>
        </svg>

        <span className="hh-row">
          <span className={`hh-mark${hearts === 0 ? ' is-spent' : ''}${gained ? ' is-gain' : ''}${lost ? ' is-loss' : ''}`}>
            <svg viewBox="0 0 32 30" aria-hidden="true">
              <path d={HEART_PATH} className="hh-body" />
              <path d={HEART_PATH} className="hh-shade" />
              <ellipse className="hh-gloss" cx="10.6" cy="8.4" rx="4.4" ry="2.9" transform="rotate(-32 10.6 8.4)" />
            </svg>
            {gained && (
              <span className="hh-sparks" aria-hidden="true">
                {SPARKS.map((s, i) => (
                  <i key={i} style={{ '--tx': s.tx, '--ty': s.ty }} />
                ))}
              </span>
            )}
          </span>

          <span className="hh-count">{hearts}</span>
        </span>

        {!isFull && (
          <span className="hh-note">
            <b className="hh-clock">{formatCountdown(remaining)}</b>
          </span>
        )}
      </div>
    </div>
  );
};

export default HeartsPanel;
