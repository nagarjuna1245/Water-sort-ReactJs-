import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown, Trophy, Flame, Lightbulb, RotateCcw, Gem, Palette,
  Droplets, FlaskConical, BarChart3, Pencil, Check,
} from '../components/common/GameGlyphs';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound } from '../utils/audio';
import { useGoBack } from '../utils/navigation';
import artEnv from '../assets/settings_environment_bg.webp';
import artBack from '../assets/profile/back-button.webp';
import artTitle from '../assets/profile/profile-plaque.webp';
import artCoin from '../assets/profile/coin-medallion.webp';
import artRocks from '../assets/profile/rocks.webp';
import artLeaf from '../assets/profile/leaf-monstera.webp';
import artHistory from '../assets/profile/history-plaque.webp';
import artWater from '../assets/profile/water-surface.webp';
import artLevels from '../assets/profile/icon-levels.webp';
import artStreak from '../assets/profile/icon-streak.webp';
import artMoves from '../assets/profile/icon-moves.webp';
import artCoins from '../assets/profile/icon-coins.webp';
import './ProfileScreen.css';

const art = (src, className) => (
  <img className={className} src={src} alt="" aria-hidden="true" draggable={false} decoding="async" />
);

const AVATAR_NAMES = [
  'Glasses', 'Rainbow Cap', 'Shades', 'Headset', 'Curly Hoodie',
  'Pink Cap', 'Ponytail', 'Purple Headset', 'Sun Hat', 'Beanie',
  'Short Crop', 'Cool Shades', 'Wavy Hoodie', 'Orange Hoodie', 'Star Cap',
];

/* Keys come back sorted, and the files are zero-padded, so a01 → a15 holds. */
const AVATARS = Object.entries(
  import.meta.glob('../assets/profile/avatars/*.webp', { eager: true, import: 'default' })
).map(([path, src], i) => ({
  id: `a${String(i + 1).padStart(2, '0')}`,
  name: AVATAR_NAMES[i] || `Avatar ${i + 1}`,
  src,
}));

const avatarSrc = (id) => (AVATARS.find((a) => a.id === id) || AVATARS[0]).src;

const Chevron = () => (
  <svg className="pf-chev" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* Shows the live value immediately, then rolls from the old number to the new
   one whenever PlayerContext changes while the screen is open. */
const useCountUp = (target, { duration = 600 } = {}) => {
  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);
  const firstRef = useRef(true);

  useEffect(() => {
    const from = fromRef.current;
    fromRef.current = target;
    if (firstRef.current) { firstRef.current = false; return; }
    if (from === target) { setDisplay(target); return; }

    let raf;
    let start;
    const step = (t) => {
      if (start === undefined) start = t;
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
};

const StatValue = ({ value, className }) => {
  const shown = useCountUp(value);
  return <span className={className}>{shown.toLocaleString()}</span>;
};

const RANKS = [
  { at: 1, label: 'Sprout' },
  { at: 3, label: 'Tide Caller' },
  { at: 6, label: 'Lagoon Scout' },
  { at: 10, label: 'Reef Explorer' },
  { at: 16, label: 'Wave Rider' },
  { at: 25, label: 'Storm Sorter' },
  { at: 40, label: 'Lagoon Legend' },
];

const rankFor = (level) => RANKS.reduce((r, x) => (level >= x.at ? x : r), RANKS[0]).label;

const NameDialog = ({ initial, onClose, onSave }) => {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <div className="pf-veil" role="dialog" aria-modal="true" aria-label="Change player name" onClick={onClose}>
      <div className="pf-dialog" onClick={(e) => e.stopPropagation()}>
        <p className="pf-dialog-title">Player Name</p>
        <form
          className="pf-dialog-form"
          onSubmit={(e) => { e.preventDefault(); onSave(inputRef.current.value); }}
        >
          <input
            ref={inputRef}
            className="pf-dialog-input"
            type="text"
            defaultValue={initial}
            maxLength={18}
            placeholder="Your name"
            aria-label="Player name"
          />
          <button type="submit" className="pf-dialog-btn pf-dialog-save">Save</button>
        </form>
        <button type="button" className="pf-dialog-btn pf-dialog-cancel" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};

const AvatarDialog = ({ current, onClose, onPick }) => (
  <div className="pf-veil" role="dialog" aria-modal="true" aria-label="Choose avatar" onClick={onClose}>
    <div className="pf-dialog" onClick={(e) => e.stopPropagation()}>
      <p className="pf-dialog-title">Choose Avatar</p>
      <div className="pf-avatar-grid">
        {AVATARS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`pf-avatar-tile ${current === a.id ? 'is-picked' : ''}`}
            aria-label={a.name}
            aria-pressed={current === a.id}
            onClick={() => onPick(a.id)}
          >
            <img src={a.src} alt="" draggable={false} />
            {current === a.id && <Check size={14} strokeWidth={3.4} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button type="button" className="pf-dialog-btn pf-dialog-cancel" onClick={onClose}>Close</button>
    </div>
  </div>
);

/**
 * PROFILE — tropical lagoon skin built from the supplied 3D game art.
 * Every number is wired to PlayerContext; only the artwork is static.
 */
export const ProfileScreen = () => {
  const navigate = useNavigate();
  const {
    stats, streak, coins, soundEnabled, ownedThemes, ownedBottles, ownedTubes,
    profile, setProfileName, setProfileAvatar, touchStreakNow,
  } = usePlayer();
  const [dialog, setDialog] = useState(null);

  const tap = () => playTapSound(soundEnabled);
  const handleBack = () => {
    tap();
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate('/settings');
    }
  };

  // Refresh streak the moment this screen is viewed so it reflects today.
  useEffect(() => { touchStreakNow(); }, [touchStreakNow]);

  const winRate = stats.winRate;
  const activeAvatar = AVATARS.some((a) => a.id === profile.avatar) ? profile.avatar : AVATARS[0].id;

  const primaryStats = [
    { id: 'level', label: 'Level Reached', value: stats.highestLevel, art: artLevels, tone: 'pf-card-purple', delay: 250 },
    { id: 'streak', label: 'Best Streak', value: streak.bestStreak || 0, suffix: 'd', art: artStreak, tone: 'pf-card-amber', delay: 380 },
    { id: 'moves', label: 'Total Moves', value: stats.totalMoves, art: artMoves, tone: 'pf-card-blue', delay: 510 },
    { id: 'coins', label: 'Coins', value: coins, art: artCoins, tone: 'pf-card-green', delay: 640 },
  ];

  const history = [
    { label: 'Hints Used', value: stats.totalHintsUsed, icon: Lightbulb, tone: 'pf-tile-amber' },
    { label: 'Undos Used', value: stats.totalUndos, icon: RotateCcw, tone: 'pf-tile-teal' },
    { label: 'Highest Level', value: stats.highestLevel, icon: Gem, tone: 'pf-tile-purple' },
    { label: 'Themes Owned', value: ownedThemes.length, icon: Palette, tone: 'pf-tile-pink' },
    { label: 'Bottles Owned', value: ownedBottles.length, icon: Droplets, tone: 'pf-tile-green' },
    { label: 'Tubes Owned', value: ownedTubes.length, icon: FlaskConical, tone: 'pf-tile-blue' },
  ];

  return (
    <div className="pf-root">
      {art(artEnv, 'pf-env')}
      <div className="pf-dim" aria-hidden="true" />

      <div className="pf-stage">
        {/* ═══ HEADER ═══ */}
        <header className="pf-hud">
          <button
            type="button"
            className="pf-back"
            aria-label="Back"
            onClick={handleBack}
          >
            {art(artBack, 'pf-back-img')}
          </button>

          {art(artTitle, 'pf-title')}

          <div className="pf-coin">
            {art(artCoin, 'pf-coin-img')}
            <StatValue className="pf-coin-value" value={coins} />
          </div>
        </header>

        {/* ═══ HERO ═══ */}
        <section className="pf-hero">
          {art(artWater, 'pf-hero-water')}
          {art(artLeaf, 'pf-hero-leaf pf-hero-leaf-l')}
          {art(artLeaf, 'pf-hero-leaf pf-hero-leaf-r')}

          <div className="pf-hero-top">
            <div className="pf-avatar-wrap">
              <button
                type="button"
                className="pf-avatar-btn"
                aria-label="Change avatar"
                onClick={() => { tap(); setDialog('avatar'); }}
              >
                {art(avatarSrc(activeAvatar), 'pf-avatar')}
              </button>
              {art(artRocks, 'pf-avatar-rocks')}
              <span className="pf-avatar-edit" aria-hidden="true">
                <Pencil size={11} strokeWidth={3} color="#FFFFFF" />
              </span>
            </div>

            <div className="pf-identity">
              <button
                type="button"
                className="pf-name-btn"
                aria-label="Change player name"
                onClick={() => { tap(); setDialog('name'); }}
              >
                <h2 className="pf-name">{profile.name}</h2>
                <Pencil size={13} strokeWidth={2.8} className="pf-name-pen" aria-hidden="true" />
              </button>
              <span className="pf-rank">
                <Crown size={13} strokeWidth={2.8} color="#FFF6E2" fill="#FFF6E2" />
                {rankFor(stats.level)}
              </span>
              <div className="pf-pills">
                <span className="pf-pill pf-pill-purple">
                  <Trophy size={13} strokeWidth={2.6} color="#FFFFFF" />
                  <StatValue value={winRate} />% Win
                </span>
                <span className={`pf-pill pf-pill-orange ${streak.currentStreak > 0 ? 'is-live' : ''}`}>
                  <Flame size={13} strokeWidth={2.6} color="#FFFFFF" />
                  <StatValue value={streak.currentStreak || 0} />d streak
                </span>
              </div>
            </div>
          </div>

          <div className="pf-winbar-row">
            <div className="pf-winbar">
              <div key={winRate} className="pf-winbar-fill" style={{ '--wr': `${winRate}%` }} />
            </div>
            <span className="pf-winbar-label">
              Win rate
              <BarChart3 size={13} strokeWidth={2.8} color="#124866" />
            </span>
          </div>
        </section>

        {/* ═══ STAT GRID ═══ */}
        <section className="pf-grid">
          {primaryStats.map((item) => (
            <div key={item.id} className={`pf-stat ${item.tone}`} style={{ '--gd': `${item.delay - 100}ms` }}>
              {art(item.art, 'pf-stat-icon')}
              <span className="pf-stat-value">
                <StatValue value={item.value} />
                {item.suffix || ''}
              </span>
              <span className="pf-stat-label">{item.label}</span>
              <Chevron />
            </div>
          ))}
        </section>

        {/* ═══ GAMEPLAY HISTORY ═══ */}
        <section className="pf-history">
          {art(artHistory, 'pf-history-plaque')}
          <div className="pf-history-card">
            {history.map((row) => {
              const RowIcon = row.icon;
              return (
                <div key={row.label} className="pf-history-row">
                  <span className={`pf-tile ${row.tone}`}>
                    <RowIcon size={13} strokeWidth={2.6} color="#FFFFFF" />
                  </span>
                  <span className="pf-history-label">{row.label}</span>
                  <StatValue className="pf-history-value" value={row.value} />
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {dialog === 'name' && (
        <NameDialog
          initial={profile.name}
          onClose={() => setDialog(null)}
          onSave={(value) => { setProfileName(value); tap(); setDialog(null); }}
        />
      )}
      {dialog === 'avatar' && (
        <AvatarDialog
          current={activeAvatar}
          onClose={() => setDialog(null)}
          onPick={(id) => { setProfileAvatar(id); tap(); }}
        />
      )}
    </div>
  );
};

export default ProfileScreen;
