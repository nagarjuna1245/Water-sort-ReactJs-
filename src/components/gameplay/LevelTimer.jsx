import React, { useEffect, useRef, useState } from 'react';
import { formatCountdown, urgencyOf } from '../../game/levelTimer';

/** How often the countdown is re-read. The deadline, not this loop, decides failure. */
const TICK_MS = 200;

/** Glossy stopwatch face that matches the HUD's other 3D icons. */
const StopwatchIcon = () => (
  <svg viewBox="0 0 32 32" className="gp-timer-icon" aria-hidden="true">
    <defs>
      <linearGradient id="timer-case" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#9FD8F5" />
      </linearGradient>
      <radialGradient id="timer-face" cx="0.38" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.6" stopColor="#EAF8FF" />
        <stop offset="1" stopColor="#BEE7FA" />
      </radialGradient>
    </defs>
    <rect x="13.6" y="0.8" width="4.8" height="4.6" rx="1.6" fill="url(#timer-case)" stroke="#5AA9CE" strokeWidth="1" />
    <rect x="22.4" y="3.4" width="3.6" height="2.8" rx="1.2" fill="url(#timer-case)" stroke="#5AA9CE" strokeWidth="0.9" transform="rotate(38 24 5)" />
    <circle cx="16" cy="18.6" r="12" fill="url(#timer-case)" stroke="#5AA9CE" strokeWidth="1.6" />
    <circle cx="16" cy="18.6" r="9.4" fill="url(#timer-face)" stroke="#7CC4E8" strokeWidth="1.2" />
    <path d="M16 9.2 V11.6 M25.4 18.6 H23 M16 28 V25.6 M6.6 18.6 H9" stroke="#3E8DB4" strokeWidth="1.5" strokeLinecap="round" />
    <path className="gp-timer-hand" d="M16 18.6 L20.6 14.6" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="18.6" r="1.9" fill="#2E6F8E" />
    <ellipse cx="12" cy="13" rx="4.6" ry="2.6" fill="#FFFFFF" opacity="0.6" transform="rotate(-32 12 13)" />
  </svg>
);

/**
 * The countdown capsule.
 *
 * It owns its own clock loop on purpose: the board renders fourteen canvas
 * bottles, and a five-times-a-second parent re-render to repaint four digits
 * would cost far more than the digits are worth. Only this component updates.
 *
 * `deadlineRef` holds a real wall-clock deadline, so a throttled background tab,
 * a dropped frame or a slow device can never buy extra time. Pausing stores the
 * milliseconds still owed and re-arms the deadline on resume, which keeps the
 * remaining time exactly where the player left it.
 */
export const LevelTimer = ({ limitSeconds, runId, paused, onExpire }) => {
  const deadlineRef = useRef(Date.now() + limitSeconds * 1000);
  const owedRef = useRef(limitSeconds * 1000);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const [secondsLeft, setSecondsLeft] = useState(limitSeconds);

  // A fresh attempt: new level, retry, or restart all land here.
  useEffect(() => {
    owedRef.current = limitSeconds * 1000;
    deadlineRef.current = Date.now() + owedRef.current;
    expiredRef.current = false;
    setSecondsLeft(limitSeconds);
  }, [runId, limitSeconds]);

  useEffect(() => {
    if (paused) {
      owedRef.current = Math.max(0, deadlineRef.current - Date.now());
      return undefined;
    }
    deadlineRef.current = Date.now() + owedRef.current;
    return undefined;
  }, [paused, runId]);

  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => {
      const left = (deadlineRef.current - Date.now()) / 1000;
      setSecondsLeft(Math.max(0, Math.ceil(left)));
      if (left <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        clearInterval(id);
        onExpireRef.current();
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [paused, runId]);

  const urgency = urgencyOf(secondsLeft);

  return (
    <div
      className={`gp-timer is-${urgency}`}
      role="timer"
      aria-label={`Time left ${formatCountdown(secondsLeft)}`}
    >
      <StopwatchIcon />
      <span className="gp-timer-text">{formatCountdown(secondsLeft)}</span>
    </div>
  );
};

export default LevelTimer;
