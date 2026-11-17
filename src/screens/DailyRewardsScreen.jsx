import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound, playWinSound } from '../utils/audio';
import dailyRewards3dArt from '../assets/daily_rewards_3d.jpg';
import './DailyRewardsScreen.css';

const getLocalDateString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/* ═══════════════════════════════════════════════
   3D TOP HUD ICONS
   ═══════════════════════════════════════════════ */

/** 3D Gold Coin with embossed star */
const CoinIcon3D = () => (
  <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true">
    <circle cx="18" cy="19.5" r="16" fill="#8C3500" />
    <circle cx="18" cy="18" r="16" fill="#FFA800" stroke="#662000" strokeWidth="1.2" />
    <circle cx="18" cy="18" r="13.5" fill="url(#drCoinGold)" stroke="#FFF696" strokeWidth="1" />
    <polygon
      points="18,9 20.4,14.5 26.5,15.2 21.9,19.2 23.2,25 18,22 12.8,25 14.1,19.2 9.5,15.2 15.6,14.5"
      fill="#FFE866"
      stroke="#8C3500"
      strokeWidth="1.2"
    />
    <ellipse cx="13" cy="11.5" rx="4.5" ry="2" fill="#FFFFFF" opacity="0.75" transform="rotate(-28 13 11.5)" />
    <defs>
      <radialGradient id="drCoinGold" cx="35%" cy="30%" r="72%">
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
    <circle cx="14" cy="14" r="12" fill="url(#drPlusGreen)" stroke="#4ADE80" strokeWidth="1.2" />
    <path d="M14 8 V20 M8 14 H20" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    <defs>
      <linearGradient id="drPlusGreen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#86EFAC" />
        <stop offset="35%" stopColor="#22C55E" />
        <stop offset="100%" stopColor="#15803D" />
      </linearGradient>
    </defs>
  </svg>
);

/** 3D Gift icon for the ready-state claim button (emoji glyphs vary by font and overflow the pill) */
const GiftIcon3D = () => (
  <svg viewBox="0 0 32 32" width="21" height="21" fill="none" aria-hidden="true">
    <path d="M16 8c-2.6-5.6-9.4-4.2-7.4 0M16 8c2.6-5.6 9.4-4.2 7.4 0" stroke="#FFD24A" strokeWidth="3" strokeLinecap="round" />
    <rect x="3" y="13" width="26" height="16" rx="3" fill="#E23B5B" stroke="#7A1026" strokeWidth="1.6" />
    <rect x="2" y="8" width="28" height="7" rx="2.5" fill="#F0506E" stroke="#7A1026" strokeWidth="1.6" />
    <rect x="13.2" y="8" width="5.6" height="21" fill="#FFD24A" stroke="#B07C00" strokeWidth="1.1" />
  </svg>
);

/* ═══════════════════════════════════════════════
   MAIN DAILY REWARDS SCREEN
   ═══════════════════════════════════════════════ */
export const DailyRewardsScreen = () => {
  const navigate = useNavigate();
  const { coins = 750, streak, dailyRewards, claimDailyLoginReward, soundEnabled } = usePlayer();

  const today = getLocalDateString();
  const claimedDays = useMemo(() => {
    const stored = dailyRewards?.claimedDays || [];
    if (stored.length === 7 && dailyRewards?.lastClaimDate !== today) return [];
    return stored;
  }, [dailyRewards, today]);

  const todayCard = claimedDays.length + 1;
  const claimedToday = dailyRewards?.lastClaimDate === today;
  const cycleComplete = claimedDays.length === 7;
  const streakDisplay = (streak?.currentStreak || 0) + (claimedToday ? 0 : 1);

  const [justClaimed, setJustClaimed] = useState(false);

  const handleBack = () => {
    playTapSound(soundEnabled);
    navigate('/');
  };

  const handleClaim = () => {
    if (claimedToday || cycleComplete) return;
    playWinSound(soundEnabled);
    claimDailyLoginReward();
    setJustClaimed(true);
  };

  return (
    <div className="dr3d-root">
      {/* 3D Scene Board Wrapper (strict 582:1024 mobile aspect ratio) */}
      <div className="dr3d-board">
        {/* Exact Master 3D Artwork */}
        <img
          src={dailyRewards3dArt}
          alt="Daily Rewards 3D"
          className="dr3d-bg"
          draggable={false}
        />

        {/* ── TOP HUD: COIN PILL (Crystal Clear 3D) ── */}
        <button
          className="dr3d-coin-pill"
          onClick={() => { playTapSound(soundEnabled); navigate('/shop/bottles'); }}
          aria-label={`Coins: ${coins}, Open Shop`}
          type="button"
        >
          <CoinIcon3D />
          <span className="dr3d-coin-num">{coins}</span>
          <GreenPlus3D />
        </button>

        {/* Current Day Label Overlay (matches Day 2 in image or player's current day) */}
        <div className="dr3d-day-banner" aria-hidden="true">
          <span className="dr3d-day-word">Day</span>
          <span className="dr3d-day-num">{Math.min(todayCard, 7)}</span>
        </div>

        {/* Current Streak Overlay */}
        <div className="dr3d-streak-val" aria-hidden="true">
          <span>{streakDisplay} {streakDisplay === 1 ? 'Day' : 'Days'}</span>
        </div>

        {/* ── INTERACTIVE TOUCH HIT-AREAS ── */}

        {/* 1. Back Button (Top-Left Circular Purple Button) */}
        <button
          className="dr3d-hit-btn dr3d-btn-back"
          onClick={handleBack}
          aria-label="Back to home"
          type="button"
        />

        {/* 2. Close Button (Right 'X' Button) */}
        <button
          className="dr3d-hit-btn dr3d-btn-close"
          onClick={handleBack}
          aria-label="Close"
          type="button"
        />

        {/* 3. Today's Card Hit-Area (Allows tapping today's card to claim directly) */}
        <button
          className="dr3d-hit-btn dr3d-btn-today-card"
          onClick={handleClaim}
          aria-label={claimedToday ? "Already claimed today" : "Claim today's reward"}
          type="button"
        />

        {/* 4. Main Bottom Action Button */}
        <button
          className={`dr3d-hit-btn dr3d-btn-claim ${claimedToday ? 'is-claimed' : 'is-ready'}`}
          onClick={handleClaim}
          aria-label={claimedToday ? "Claimed Today!" : "Claim Reward"}
          type="button"
        >
          {!claimedToday && (
            <span className="dr3d-claim-active-label">
              <GiftIcon3D />
              <span>Claim Reward!</span>
            </span>
          )}
        </button>

        {/* Success burst sparkle animation when claimed */}
        {justClaimed && (
          <div className="dr3d-sparkle-burst" aria-hidden="true">
            <span className="dr-spark s1">✨</span>
            <span className="dr-spark s2">⭐</span>
            <span className="dr-spark s3">✨</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyRewardsScreen;
