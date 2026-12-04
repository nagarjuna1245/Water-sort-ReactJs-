import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound, playWinSound } from '../utils/audio';
import dailyRewards3dArt from '../assets/daily_rewards_3d.jpg';
import './DailyRewardsScreen.css';

const formatLocalDate = (now) => {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const formatCountdownToMidnight = (now) => {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
};

const CARD_HIT_POSITIONS = {
  1: { top: '46.8%', left: '7.2%', width: '21.5%', height: '15.6%' },
  2: { top: '46.8%', left: '29.5%', width: '21.5%', height: '15.6%' },
  3: { top: '46.8%', left: '51.8%', width: '21.5%', height: '15.6%' },
  4: { top: '46.8%', left: '74.1%', width: '21.5%', height: '15.6%' },
  5: { top: '63.2%', left: '18.2%', width: '21.5%', height: '14.5%' },
  6: { top: '63.2%', left: '40.5%', width: '21.5%', height: '14.5%' },
  7: { top: '63.2%', left: '62.8%', width: '21.5%', height: '14.5%' },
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

const GiftIcon3D = () => (
  <svg viewBox="0 0 32 32" className="dr3d-btn-icon" fill="none" aria-hidden="true">
    <path d="M16 8c-2.6-5.6-9.4-4.2-7.4 0M16 8c2.6-5.6 9.4-4.2 7.4 0" stroke="#FFD24A" strokeWidth="3" strokeLinecap="round" />
    <rect x="3" y="13" width="26" height="16" rx="3" fill="#E23B5B" stroke="#7A1026" strokeWidth="1.6" />
    <rect x="2" y="8" width="28" height="7" rx="2.5" fill="#F0506E" stroke="#7A1026" strokeWidth="1.6" />
    <rect x="13.2" y="8" width="5.6" height="21" fill="#FFD24A" stroke="#B07C00" strokeWidth="1.1" />
  </svg>
);

const CheckBadge3D = () => (
  <svg viewBox="0 0 24 24" className="dr3d-btn-icon" fill="none" aria-hidden="true">
    <circle cx="12" cy="12.8" r="10.5" fill="#14532D" />
    <circle cx="12" cy="11.5" r="10.5" fill="#FFFFFF" />
    <path d="M7.5 11.8l3 3 6-6.2" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ═══════════════════════════════════════════════
   MAIN DAILY REWARDS SCREEN
   ═══════════════════════════════════════════════ */
export const DailyRewardsScreen = () => {
  const navigate = useNavigate();
  const { coins = 750, streak, dailyRewards, claimDailyLoginReward, soundEnabled } = usePlayer();

  // Real-time clock so date rollover happens live at midnight
  const [now, setNow] = useState(() => new Date());
  const [justClaimed, setJustClaimed] = useState(false);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const today = formatLocalDate(now);
  const countdown = formatCountdownToMidnight(now);
  const claimedDays = useMemo(() => {
    const stored = dailyRewards?.claimedDays || [];
    if (stored.length >= 7 && dailyRewards?.lastClaimDate !== today) return [];
    return stored;
  }, [dailyRewards, today]);

  const claimedToday = dailyRewards?.lastClaimDate === today;
  const cycleComplete = claimedDays.length === 7;
  const todayCard = claimedToday
    ? Math.max(1, Math.min(claimedDays.length, 7))
    : Math.min(claimedDays.length + 1, 7);

  const alreadyCountedToday = streak?.lastActiveDate === today || claimedToday;
  const streakDisplay = (streak?.currentStreak || 0) + (alreadyCountedToday ? 0 : 1);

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

  useEffect(() => {
    if (!justClaimed) return;
    const t = setTimeout(() => setJustClaimed(false), 1600);
    return () => clearTimeout(t);
  }, [justClaimed]);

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

        {/* Current Day Label Overlay */}
        <div className="dr3d-day-banner" aria-hidden="true">
          <span className="dr3d-day-word">Day</span>
          <span className="dr3d-day-num">{todayCard}</span>
        </div>

        {/* Current Streak Overlay */}
        <div className="dr3d-streak-val" aria-hidden="true">
          <span>{streakDisplay} {streakDisplay === 1 ? 'Day' : 'Days'}</span>
        </div>

        {/* ── INTERACTIVE TOUCH HIT-AREAS ── */}

        {/* 1. Back Arrow Button */}
        <button
          className="dr3d-hit-btn dr3d-btn-back-arrow"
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

        {/* 3. Today's Card Hit-Area (Tracks current day in real-time) */}
        <button
          className="dr3d-hit-btn dr3d-btn-today-card"
          style={CARD_HIT_POSITIONS[todayCard]}
          onClick={handleClaim}
          aria-label={claimedToday ? 'Already claimed today' : `Claim Day ${todayCard} reward`}
          type="button"
        />

        {/* 4. Bottom 3D Claim Button */}
        <button
          className={`dr3d-hit-btn dr3d-btn-claim-main ${!claimedToday && !cycleComplete ? 'is-ready' : 'is-claimed'}`}
          onClick={() => {
            if (claimedToday || cycleComplete) {
              playTapSound(soundEnabled);
              return;
            }
            handleClaim();
          }}
          aria-label={claimedToday ? `Claimed today. Next reward in ${countdown}` : `Claim Day ${todayCard} reward`}
          type="button"
        >
          {claimedToday ? (
            <span className="dr3d-claim-done-label">
              <CheckBadge3D />
              <span>Claimed! Next in {countdown}</span>
            </span>
          ) : (
            <span className="dr3d-claim-active-label">
              <GiftIcon3D />
              <span>Claim Day {todayCard} Reward!</span>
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
