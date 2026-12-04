import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { useHearts } from '../context/HeartsContext';
import { playTapSound } from '../utils/audio';
import { HeartsBlockedDialog } from '../components/common/HeartsBlockedDialog';
import { usePrefetchOnIdle } from '../utils/prefetch';
import { loadLevelSelect } from '../utils/routeLoaders';
import home3dArtwork from '../assets/home_screen_3d.jpg';
import './HomeScreen.css';

/* ═══════════════════════════════════════════════
   3D TOP HUD ICONS
   ═══════════════════════════════════════════════ */

/** 3D Gold Coin with embossed star */
const CoinIcon3D = () => (
  <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true">
    <circle cx="18" cy="19.5" r="16" fill="#8C3500" />
    <circle cx="18" cy="18" r="16" fill="#FFA800" stroke="#662000" strokeWidth="1.2" />
    <circle cx="18" cy="18" r="13.5" fill="url(#hCoinGold)" stroke="#FFF696" strokeWidth="1" />
    <polygon
      points="18,9 20.4,14.5 26.5,15.2 21.9,19.2 23.2,25 18,22 12.8,25 14.1,19.2 9.5,15.2 15.6,14.5"
      fill="#FFE866"
      stroke="#8C3500"
      strokeWidth="1.2"
    />
    <ellipse cx="13" cy="11.5" rx="4.5" ry="2" fill="#FFFFFF" opacity="0.75" transform="rotate(-28 13 11.5)" />
    <defs>
      <radialGradient id="hCoinGold" cx="35%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#FFF9B8" />
        <stop offset="40%" stopColor="#FFCA18" />
        <stop offset="85%" stopColor="#E68200" />
        <stop offset="100%" stopColor="#8C3500" />
      </radialGradient>
    </defs>
  </svg>
);

/** 3D Green Plus (+) Button */
const GreenPlus3D = () => (
  <svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
    <circle cx="14" cy="15.5" r="12" fill="#0A5E10" />
    <circle cx="14" cy="14" r="12" fill="url(#hPlusGreen)" stroke="#4ADE80" strokeWidth="1.2" />
    <path d="M14 8 V20 M8 14 H20" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    <defs>
      <linearGradient id="hPlusGreen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#86EFAC" />
        <stop offset="35%" stopColor="#22C55E" />
        <stop offset="100%" stopColor="#15803D" />
      </linearGradient>
    </defs>
  </svg>
);

/** 3D Red Heart Icon */
const HeartIcon3D = () => (
  <svg viewBox="0 0 32 32" width="28" height="28" fill="none" aria-hidden="true">
    <path
      d="M16 28 C16 28 4 20 4 11 A6.5 6.5 0 0 1 16 7.5 A6.5 6.5 0 0 1 28 11 C28 20 16 28 16 28 Z"
      fill="url(#hHeartRed)"
      stroke="#7F1D1D"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <ellipse cx="10" cy="10" rx="3.5" ry="2" fill="rgba(255,255,255,0.7)" transform="rotate(-30 10 10)" />
    <defs>
      <radialGradient id="hHeartRed" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFA4A4" />
        <stop offset="40%" stopColor="#EF4444" />
        <stop offset="85%" stopColor="#B91C1C" />
        <stop offset="100%" stopColor="#7F1D1D" />
      </radialGradient>
    </defs>
  </svg>
);

/**
 * SCREEN 1 — HOME SCREEN
 * Pixel-perfect 3D Master Artwork with high-contrast, crystal-clear HUD.
 */
export const HomeScreen = () => {
  const navigate = useNavigate();
  const { coins = 600, soundEnabled, timerEnabled, toggleTimer, currentDifficulty, unlockedLevels, dailyRewards } = usePlayer();
  const { hearts = 5, hasHearts } = useHearts();
  const [heartsBlocked, setHeartsBlocked] = useState(false);

  /* Hearts pay for the timed game; with the clock off the game is free. */
  const blockedByHearts = timerEnabled && !hasHearts;

  /* Prefetch level select on idle for instantaneous navigation */
  usePrefetchOnIdle([loadLevelSelect], []);

  const todayStr = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })();
  const rewardReady = dailyRewards?.lastClaimDate !== todayStr;

  const handleNav = (path) => {
    playTapSound(soundEnabled);
    navigate(path);
  };

  const handlePlayClick = () => {
    playTapSound(soundEnabled);
    navigate('/levels');
  };

  const handleContinueClick = () => {
    playTapSound(soundEnabled);
    const difficulty = currentDifficulty || 'normal';
    const unlocked = unlockedLevels?.[difficulty] || [1];
    const maxUnlocked = Math.max(...unlocked, 1);
    navigate(`/game/${difficulty}/${maxUnlocked}`);
  };

  const handlePlayWithoutTimer = () => {
    toggleTimer();
    setHeartsBlocked(false);
    playTapSound(soundEnabled);
  };

  const handleInstructionsClick = () => {
    playTapSound(soundEnabled);
    navigate('/instructions');
  };

  return (
    <div className="home-3d-root">
      {/* 3D Scene Board Wrapper (strict 596:1024 mobile aspect ratio) */}
      <div className="home-3d-board">
        {/* Exact Master 3D Artwork */}
        <img
          src={home3dArtwork}
          alt="Water Sort 3D"
          className="home-3d-bg"
          draggable={false}
        />

        {/* ── TOP HUD: COINS PILL (High-Visibility 3D) ── */}
        <button
          className="h3d-coin-pill"
          onClick={() => handleNav('/shop/bottles')}
          aria-label={`Coins: ${coins}, Open Shop`}
          type="button"
        >
          <CoinIcon3D />
          <span className="h3d-coin-num">{coins}</span>
          <GreenPlus3D />
        </button>

        {/* ── TOP HUD: HEARTS PILL (High-Visibility 3D) ── */}
        <button
          className="h3d-hearts-pill"
          onClick={() => handleNav('/levels')}
          aria-label={`Hearts: ${hearts}`}
          type="button"
        >
          <HeartIcon3D />
          <span className="h3d-hearts-num">{hearts}</span>
        </button>

        {/* Reward Ready Dot on Daily Gift button */}
        {rewardReady && <span className="h3d-gift-dot" aria-hidden="true" />}

        {/* ── INTERACTIVE TOUCH HIT-AREAS ── */}

        {/* 1. Daily Rewards Gift Button */}
        <button
          className="h3d-btn h3d-btn-rewards"
          onClick={() => handleNav('/rewards')}
          aria-label="Daily Rewards"
          type="button"
        />

        {/* 2. Settings Gear Button */}
        <button
          className="h3d-btn h3d-btn-settings"
          onClick={() => handleNav('/settings')}
          aria-label="Open Settings"
          type="button"
        />

        {/* 3. Primary "Play" Button */}
        <button
          className="h3d-btn h3d-btn-play"
          onClick={handlePlayClick}
          aria-label="Play Water Sort"
          type="button"
        />

        {/* 4. "Shop" Button */}
        <button
          className="h3d-btn h3d-btn-shop"
          onClick={() => handleNav('/shop/bottles')}
          aria-label="Open Shop"
          type="button"
        />

        {/* 5. "Continue" Button */}
        <button
          className="h3d-btn h3d-btn-continue"
          onClick={handleContinueClick}
          aria-label="Continue current level"
          type="button"
        />

        {/* 6. "Instructions" Button */}
        <button
          className="h3d-btn h3d-btn-instructions"
          onClick={handleInstructionsClick}
          aria-label="View Instructions"
          type="button"
        />

        {/* Gentle Ambient Rising Bubbles */}
        <div className="h3d-bubbles" aria-hidden="true">
          <span className="h3d-bubble b1" />
          <span className="h3d-bubble b2" />
          <span className="h3d-bubble b3" />
          <span className="h3d-bubble b4" />
          <span className="h3d-bubble b5" />
        </div>
      </div>

      <HeartsBlockedDialog
        open={heartsBlocked}
        onClose={() => setHeartsBlocked(false)}
        onPlayWithoutTimer={handlePlayWithoutTimer}
      />
    </div>
  );
};

export default HomeScreen;
