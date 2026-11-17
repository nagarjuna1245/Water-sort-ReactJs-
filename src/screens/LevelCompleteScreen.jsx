import React, { useEffect, useMemo, useCallback, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound, playWinSound } from '../utils/audio';
import levelCompleteImg from '../assets/level_complete_card_clean.jpg';
import './LevelCompleteScreen.css';

/**
 * Counts 0 → target dynamically with ease-out cubic curve
 */
const AnimatedCount = ({ target, delay = 500, duration = 650 }) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf;
    const start = setTimeout(() => {
      let t0;
      const step = (t) => {
        if (t0 === undefined) t0 = t;
        const p = Math.min(1, (t - t0) / duration);
        setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(start); if (raf) cancelAnimationFrame(raf); };
  }, [target, delay, duration]);
  return <>{value}</>;
};

/**
 * 3D Golden Star Vector Component
 * 100% clean vector geometry with 3D faceted bevels and specular shine.
 * Eliminates all square box artifacts, crop lines, and JPEG compression haze.
 */
const Star3D = ({ isCenter = false, earned = true }) => {
  const idPrefix = isCenter ? 'star-c' : 'star-s';
  return (
    <svg
      viewBox="0 0 100 100"
      className={`lcp-star-svg ${isCenter ? 'is-center-star' : ''} ${earned ? 'is-earned' : 'is-unearned'}`}
      aria-hidden="true"
    >
      <defs>
        {/* Outer golden bevel gradient */}
        <linearGradient id={`${idPrefix}-bevel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF59D" />
          <stop offset="30%" stopColor="#FFC107" />
          <stop offset="75%" stopColor="#E65100" />
          <stop offset="100%" stopColor="#7E2600" />
        </linearGradient>

        {/* Facet gradients for realistic 3D lighting */}
        <linearGradient id={`${idPrefix}-fl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDE7" />
          <stop offset="100%" stopColor="#FFE082" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-fr`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="100%" stopColor="#FFB300" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-mr`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFA000" />
          <stop offset="100%" stopColor="#E65100" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-ml`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFECB3" />
          <stop offset="100%" stopColor="#FFB300" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-br`} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#BF360C" />
          <stop offset="100%" stopColor="#E65100" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-bl`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#FF8F00" />
          <stop offset="100%" stopColor="#F57C00" />
        </linearGradient>

        <filter id={`${idPrefix}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#5C2000" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Golden Beveled Outer Base */}
      <path
        d="M50 4 L62.5 33.5 L94 36.5 L70.5 58 L77.5 89 L50 73 L22.5 89 L29.5 58 L6 36.5 L37.5 33.5 Z"
        fill={`url(#${idPrefix}-bevel)`}
        filter={`url(#${idPrefix}-glow)`}
        stroke="#7A2800"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* 10 Facets of the 3D Star Body */}
      {/* 1. Top Point Left */}
      <polygon points="50,8 50,52 38.5,35" fill={`url(#${idPrefix}-fl)`} />
      {/* 2. Top Point Right */}
      <polygon points="50,8 50,52 61.5,35" fill={`url(#${idPrefix}-fr)`} />
      {/* 3. Top Right Point Top */}
      <polygon points="90,38 50,52 61.5,35" fill={`url(#${idPrefix}-fr)`} />
      {/* 4. Top Right Point Bottom */}
      <polygon points="90,38 50,52 69,57" fill={`url(#${idPrefix}-mr)`} />
      {/* 5. Bottom Right Point Top */}
      <polygon points="75,85 50,52 69,57" fill={`url(#${idPrefix}-mr)`} />
      {/* 6. Bottom Right Point Bottom */}
      <polygon points="75,85 50,52 50,71" fill={`url(#${idPrefix}-br)`} />
      {/* 7. Bottom Left Point Bottom */}
      <polygon points="25,85 50,52 50,71" fill={`url(#${idPrefix}-bl)`} />
      {/* 8. Bottom Left Point Top */}
      <polygon points="25,85 50,52 31,57" fill={`url(#${idPrefix}-bl)`} />
      {/* 9. Top Left Point Bottom */}
      <polygon points="10,38 50,52 31,57" fill={`url(#${idPrefix}-ml)`} />
      {/* 10. Top Left Point Top */}
      <polygon points="10,38 50,52 38.5,35" fill={`url(#${idPrefix}-fl)`} />

      {/* Specular White Highlight Glints on Central Ridges */}
      <path
        d="M50 8 L50 52 M50 8 L38.5 35 M50 8 L61.5 35 M50 52 L10 38"
        stroke="rgba(255, 255, 255, 0.78)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="50" cy="18" r="3.2" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};

export const LevelCompleteScreen = ({
  level:     propLevel,
  movesUsed: propMoves,
  bestMoves: propBestMoves,
  stars:     propStars,
  reward:    propReward,
  onNextLevel,
  onRetry,
  onHome,
  onClose,
}) => {
  const { difficulty = 'normal', levelId = '1' } = useParams();
  const navigate  = useNavigate();
  const location  = useLocation();
  const { levelStars, bestMoves, soundEnabled } = usePlayer();

  const numLevel    = propLevel ?? (parseInt(levelId, 10) || 1);
  const nextLevel   = numLevel + 1;
  const movesUsed   = propMoves ?? location.state?.moves ?? 5;
  const starsEarned = propStars ?? location.state?.stars ?? (levelStars?.[difficulty]?.[numLevel] ?? 3);
  const savedBest   = bestMoves?.[difficulty]?.[numLevel];
  const best        = propBestMoves ?? savedBest ?? movesUsed;

  const reward = useMemo(() => {
    if (propReward !== undefined) return propReward;
    if (location.state?.reward !== undefined) return location.state.reward;
    const base = 50;
    const bonus = starsEarned >= 3 ? 25 : starsEarned === 2 ? 10 : 0;
    return base + bonus;
  }, [propReward, location.state, starsEarned]);

  useEffect(() => {
    playWinSound?.(soundEnabled);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((fn, fallback) => () => {
    playTapSound?.(soundEnabled);
    fn ? fn() : fallback();
  }, [soundEnabled]);

  const handleNext    = go(onNextLevel, () => navigate(`/game/${difficulty}/${nextLevel}`));
  const handleRetry   = go(onRetry,     () => navigate(`/game/${difficulty}/${numLevel}`));
  const handleHome    = go(onHome,      () => navigate('/'));
  const handleClose   = go(onClose,     () => navigate('/levels'));

  return (
    <div className="lcp-root">
      {/* 3D Master Board Container (strictly preserving 696:1024 aspect ratio, responsive across all phones) */}
      <div className="lcp-board-wrapper">
        {/* Seamless 3D Background Artwork */}
        <img
          src={levelCompleteImg}
          alt="Level Complete"
          className="lcp-bg-image"
          draggable={false}
        />

        {/* ── ANIMATED 3D STARS WITH STAGGERED ENTRANCES ── */}
        <div className="lcp-stars-stage" aria-label={`${starsEarned} of 3 stars earned`}>
          {/* Star 1: Left */}
          <div className={`lcp-star-slot lcp-star-slot-1 ${starsEarned >= 1 ? 'is-earned' : 'is-unearned'}`}>
            <Star3D isCenter={false} earned={starsEarned >= 1} />
            {starsEarned >= 1 && <span className="lcp-star-burst" aria-hidden="true" />}
          </div>

          {/* Star 2: Center (Grand Elevated Star) */}
          <div className={`lcp-star-slot lcp-star-slot-2 ${starsEarned >= 2 ? 'is-earned' : 'is-unearned'}`}>
            <Star3D isCenter={true} earned={starsEarned >= 2} />
            {starsEarned >= 2 && (
              <>
                <span className="lcp-star-sunbeams" aria-hidden="true" />
                <span className="lcp-star-burst lcp-burst-center" aria-hidden="true" />
              </>
            )}
          </div>

          {/* Star 3: Right */}
          <div className={`lcp-star-slot lcp-star-slot-3 ${starsEarned >= 3 ? 'is-earned' : 'is-unearned'}`}>
            <Star3D isCenter={false} earned={starsEarned >= 3} />
            {starsEarned >= 3 && <span className="lcp-star-burst" aria-hidden="true" />}
          </div>
        </div>

        {/* ── DYNAMIC ANIMATED STATS VALUES OVERLAY ── */}
        <div className="lcp-stat-overlay lcp-stat-moves">
          <span className="lcp-val-text">
            <AnimatedCount target={movesUsed} delay={450} duration={500} />
          </span>
        </div>

        <div className="lcp-stat-overlay lcp-stat-best">
          <span className="lcp-val-text">
            <AnimatedCount target={best} delay={550} duration={500} />
          </span>
        </div>

        <div className="lcp-stat-overlay lcp-stat-reward">
          <span className="lcp-val-text lcp-reward-text">
            +<AnimatedCount target={reward} delay={650} duration={650} />
          </span>
        </div>

        {/* ── INTERACTIVE TOUCH BUTTONS ── */}

        {/* 1. Close Button (Top-Right Purple X) */}
        <button
          className="lcp-hit-btn lcp-btn-close"
          onClick={handleClose}
          aria-label="Close"
          type="button"
        />

        {/* 2. Main Next Level Button — Sleek, compact 3D candy button matching the lower buttons */}
        <button
          className="lcp-btn-next-3d"
          onClick={handleNext}
          aria-label="Next Level"
          type="button"
        >
          <svg viewBox="0 0 24 24" className="lcp-next-play-icon" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="#FFFFFF" />
          </svg>
          <span className="lcp-next-label">Next Level</span>
          <span className="lcp-btn-gloss" aria-hidden="true" />
        </button>

        {/* 3. Retry Button (Purple Pill) */}
        <button
          className="lcp-hit-btn lcp-btn-retry"
          onClick={handleRetry}
          aria-label="Retry Level"
          type="button"
        />

        {/* 4. Home Button (Cyan-Blue Pill) */}
        <button
          className="lcp-hit-btn lcp-btn-home"
          onClick={handleHome}
          aria-label="Main Menu"
          type="button"
        />

        {/* ── CELEBRATION CONFETTI & PARTICLES ── */}
        <div className="lcp-confetti-stage" aria-hidden="true">
          <span className="lcp-confetti cf-1" />
          <span className="lcp-confetti cf-2" />
          <span className="lcp-confetti cf-3" />
          <span className="lcp-confetti cf-4" />
          <span className="lcp-confetti cf-5" />
          <span className="lcp-confetti cf-6" />
          <span className="lcp-confetti cf-7" />
          <span className="lcp-confetti cf-8" />
        </div>

        {/* Ambient Subtle Specular Sheen */}
        <div className="lcp-sheen-sweep" aria-hidden="true" />
      </div>
    </div>
  );
};

export default LevelCompleteScreen;