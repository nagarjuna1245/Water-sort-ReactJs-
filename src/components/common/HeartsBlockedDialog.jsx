import React, { useEffect, useState } from 'react';
import { useHearts } from '../../context/HeartsContext';
import { formatCountdown, msUntilNextHeart } from '../../game/hearts';
import './HeartsBlockedDialog.css';

const HEART_PATH = 'M16 28.8C16 28.8 1.6 19.7 1.6 10.6C1.6 5.4 5.7 1.6 10.5 1.6C13.4 1.6 15.3 3.2 16 4.3C16.7 3.2 18.6 1.6 21.5 1.6C26.3 1.6 30.4 5.4 30.4 10.6C30.4 19.7 16 28.8 16 28.8Z';

/**
 * Shown instead of opening a level when timed play has no heart to pay with. It
 * states the wait and offers the way out the tank itself cannot give: switch the
 * clock off, which plays the normal game free of hearts.
 */
export const HeartsBlockedDialog = ({ open, onClose, onPlayWithoutTimer }) => {
  const { hearts, nextHeartAt, settle } = useHearts();
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    settle();
    setRemaining(msUntilNextHeart({ hearts, nextHeartAt }));
    const id = setInterval(() => {
      const msLeft = (nextHeartAt ?? Date.now()) - Date.now();
      if (msLeft <= 0) settle();
      else setRemaining(msLeft);
    }, 1000);
    return () => clearInterval(id);
  }, [open, hearts, nextHeartAt, settle]);

  if (!open || hearts > 0) return null;

  return (
    <div className="hb-veil" role="dialog" aria-modal="true" aria-label="No hearts left" onClick={onClose}>
      <div className="hb-panel" onClick={(e) => e.stopPropagation()}>
        <svg className="hb-defs" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="hbSpent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6C7AA3" />
              <stop offset="55%" stopColor="#414E73" />
              <stop offset="100%" stopColor="#272F4B" />
            </linearGradient>
          </defs>
        </svg>

        <svg className="hb-heart" viewBox="0 0 32 30" aria-hidden="true">
          <path d={HEART_PATH} fill="url(#hbSpent)" stroke="rgba(255,255,255,0.35)" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="10.6" cy="8.4" rx="4.4" ry="2.9" transform="rotate(-32 10.6 8.4)" fill="#FFFFFF" opacity="0.18" />
        </svg>

        <p className="hb-title">No Hearts Left</p>
        <p className="hb-copy">
          Timed play needs a heart to open a level. Your next heart arrives in
          {' '}<b className="hb-clock">{formatCountdown(remaining)}</b>.
        </p>

        <button type="button" className="hb-btn hb-btn-primary" onClick={onPlayWithoutTimer}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.6" fill="none" stroke="#FFFFFF" strokeWidth="2.6" />
            <path d="M8.2 15.8 L15.8 8.2" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span>Play without Timer</span>
        </button>
        <button type="button" className="hb-btn hb-btn-ghost" onClick={onClose}>
          <span>Wait for a Heart</span>
        </button>
      </div>
    </div>
  );
};

export default HeartsBlockedDialog;
