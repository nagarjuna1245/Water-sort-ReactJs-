import React, { useState, useId, useRef, useMemo, useCallback, useLayoutEffect, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { useHearts } from '../context/HeartsContext';
import { HeartsBlockedDialog } from '../components/common/HeartsBlockedDialog';
import { playTapSound } from '../utils/audio';
import lagoonMap from '../assets/levels/environment-lagoon-map-clean.webp';
import { usePrefetchOnIdle } from '../utils/prefetch';
import { loadGameplay } from '../utils/routeLoaders';
import './LevelSelectScreen.css';

/* ─────────────────────────────────────────────
   Purple gear — chunky rounded settings icon
───────────────────────────────────────────── */
const GearIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <g fill="#FFFFFF">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x="10.5" y="1.4" width="3" height="6.4" rx="1.5" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="6.6" />
    </g>
    <circle cx="12" cy="12" r="2.7" fill="#1B62C4" />
    <ellipse cx="9.6" cy="8.6" rx="2.6" ry="1.5" fill="#FFFFFF" opacity="0.4" transform="rotate(-30 9.6 8.6)" />
  </svg>
);

/* ─────────────────────────────────────────────
   Chunky rounded back arrow
───────────────────────────────────────────── */
const BackArrowIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M14.8 5 L8 12 L14.8 19 M8.6 12 L19 12"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* ─────────────────────────────────────────────
   Level node — a bottle standing on a 3D plinth
───────────────────────────────────────────── */
const BODY_PATH =
  'M38 21 C38 29 17 31.5 17 44 L17 81 C17 93.5 30.5 100 50 100 C69.5 100 83 93.5 83 81 L83 44 C83 31.5 62 29 62 21 Z';

const STAR_PATH =
  'M0 -7 L2.05 -2.25 L6.8 -1.65 L3.3 1.65 L4.2 6.3 L0 4.05 L-4.2 6.3 L-3.3 1.65 L-6.8 -1.65 L-2.05 -2.25 Z';

/* Every node draws the same paint servers, so they are declared once in a
   zero-size sprite and referenced by every cell instead of being rebuilt deep
   inside each bottle. Fewer nodes is what buys the tap-to-paint budget on a
   low-end phone. clipPath stays per-cell: cross-root clip references are
   unreliable outside Blink and an unclipped bottle would show. */
const BottlePaintDefs = () => (
  <svg className="lsdef-sprite" aria-hidden="true" focusable="false">
    <defs>
      {/* Lit from the upper left and deepening to the lower right, so the
          water reads as a volume inside the glass rather than a flat fill. */}
      <radialGradient id="ls-liquid" cx="34%" cy="22%" r="92%">
        <stop offset="0%" stopColor="#8AF2FF" />
        <stop offset="42%" stopColor="#2CBFF6" />
        <stop offset="100%" stopColor="#0863AE" />
      </radialGradient>
      {/* Bright left edge, dark terminator, then a cool rim light on the far
          side — the three bands that make a cylinder look solid. */}
      <linearGradient id="ls-glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
        <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.1" />
        <stop offset="56%" stopColor="#093F6E" stopOpacity="0.06" />
        <stop offset="84%" stopColor="#062F55" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#CFF3FF" stopOpacity="0.4" />
      </linearGradient>
      <linearGradient id="ls-lockliq" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#E4E4F4" />
        <stop offset="100%" stopColor="#A9ABCE" />
      </linearGradient>
      <linearGradient id="ls-star" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFE885" />
        <stop offset="100%" stopColor="#FFB02E" />
      </linearGradient>
      <linearGradient id="ls-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F8DCA8" />
        <stop offset="100%" stopColor="#C48C4A" />
      </linearGradient>
      <linearGradient id="ls-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#AE7B3E" />
        <stop offset="100%" stopColor="#66401A" />
      </linearGradient>
      <linearGradient id="ls-top-lk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D2D5E4" />
        <stop offset="100%" stopColor="#9BA1BD" />
      </linearGradient>
      <linearGradient id="ls-side-lk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#878DA9" />
        <stop offset="100%" stopColor="#565B78" />
      </linearGradient>
      {/* Darkens both ends of the plinth's side band so the disc turns. */}
      <linearGradient id="ls-curve" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#2A1608" stopOpacity="0.55" />
        <stop offset="26%" stopColor="#2A1608" stopOpacity="0" />
        <stop offset="68%" stopColor="#2A1608" stopOpacity="0" />
        <stop offset="100%" stopColor="#2A1608" stopOpacity="0.6" />
      </linearGradient>
      {/* Warm halo, because the water behind the frontier node is already cyan.
          The bright band sits at 78% of the radius — exactly where the plinth's
          own edge covers the disc — so what shows is light spilled on the water,
          not a second flat oval painted behind the base. */}
      <radialGradient id="ls-glow">
        <stop offset="0%" stopColor="#FFF6D2" stopOpacity="0.5" />
        <stop offset="60%" stopColor="#FFD24A" stopOpacity="0.5" />
        <stop offset="78%" stopColor="#FFB02E" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#FFB02E" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
);

const LevelBottle = ({ num, unlocked, stars, current }) => {
  const uid = useId().replace(/:/g, '');
  const topFace = unlocked ? 'url(#ls-top)' : 'url(#ls-top-lk)';
  const band = unlocked ? 'url(#ls-side)' : 'url(#ls-side-lk)';
  /* One dark contour for the whole object: it separates the pale glass from the
     pale water, which is what makes the node read as a solid thing standing in
     the scene instead of a decal stuck onto the picture. */
  const edge = unlocked ? '#0A4E85' : '#54588A';
  const numY = unlocked ? 50 : 42;
  return (
    <svg viewBox="0 0 100 134" className="lsbottle-svg" aria-hidden="true">
      <defs>
        <clipPath id={`bodyClip-${uid}`}>
          <path d={BODY_PATH} />
        </clipPath>
      </defs>

      {/* ── plinth: bottom disc, side band, lit top face, contact shadow ── */}
      {current && <ellipse cx="50" cy="112" rx="50" ry="17" fill="url(#ls-glow)" />}
      <ellipse cx="50" cy="117" rx="39" ry="12" fill={band} />
      <rect x="11" y="105" width="78" height="12" fill={band} />
      {unlocked && <rect x="11" y="105" width="78" height="12" fill="url(#ls-curve)" />}
      <ellipse cx="50" cy="105" rx="39" ry="12" fill={topFace} />
      {/* The front lip catches the light — that arc is what separates a disc
          standing in water from a flat oval painted on it. */}
      <path d="M11 105 A39 12 0 0 0 89 105" fill="none" stroke={unlocked ? '#FFE6B8' : '#DCE0F0'} strokeWidth="1.8" opacity="0.6" />
      {unlocked && <ellipse cx="50" cy="102" rx="28" ry="7.6" fill="#FFFFFF" opacity="0.16" />}
      <ellipse cx="50" cy="105" rx="22" ry="6.4" fill="#2A1608" opacity="0.32" />

      {/* ── the bottle standing on it ── */}
      <g>
        {/* The far side of the glass: the same silhouette pushed away from the
            light, so the contour thickens on the shadow side. */}
        <path d={BODY_PATH} transform="translate(4 4.2)" fill={edge} />
        <rect x="30.5" y="3.5" width="39" height="9" rx="4.5" transform="translate(4 4.2)" fill={edge} />

        {/* glass back tint */}
        <path d={BODY_PATH} fill={unlocked ? '#CFF3FF' : '#EDECF8'} fillOpacity={unlocked ? 0.5 : 0.96} />

        {/* interior */}
        <g clipPath={`url(#bodyClip-${uid})`}>
          {unlocked ? (
            <>
              <rect x="17" y="33" width="66" height="67" fill="url(#ls-liquid)" />
              <ellipse cx="50" cy="96" rx="30" ry="6" fill="#075A9E" opacity="0.42" />
              <ellipse cx="50" cy="33" rx="33" ry="4.6" fill="#B4F1FF" />
              <ellipse cx="50" cy="33" rx="33" ry="4.6" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.8" />
            </>
          ) : (
            <>
              <rect x="17" y="33" width="66" height="67" fill="url(#ls-lockliq)" opacity="0.92" />
              <ellipse cx="50" cy="33" rx="33" ry="4.4" fill="#FAFAFF" opacity="0.9" />
            </>
          )}
        </g>

        {/* glass volume + contour */}
        <path d={BODY_PATH} fill="url(#ls-glass)" stroke={edge} strokeWidth="3" strokeLinejoin="round" />

        {/* neck */}
        <path d="M38 9.5 L38 21 L62 21 L62 9.5" fill={unlocked ? '#CFF3FF' : '#F1F0FA'} fillOpacity={unlocked ? 0.55 : 0.96} stroke={edge} strokeWidth="3" strokeLinejoin="round" />

        {/* thick glass rim */}
        <rect x="30.5" y="3.5" width="39" height="9" rx="4.5" fill={unlocked ? '#EAFBFF' : '#F5F4FC'} stroke={edge} strokeWidth="2.6" />
        <rect x="34.5" y="5.6" width="31" height="3" rx="1.5" fill="#FFFFFF" opacity="0.9" />

        {/* specular streak down the lit side */}
        <rect x="24" y="41" width="6" height="43" rx="3" fill="#FFFFFF" opacity="0.48" />

        {/* extruded level number: the same silhouette in a dark tone, pushed
            below the lit face so the glyph stands off the glass */}
        <text
          x="50"
          y={numY + 4.4}
          textAnchor="middle"
          dominantBaseline="middle"
          className={unlocked ? 'lsnum-x' : 'lsnum-x lsnum-x--l'}
          fill={unlocked ? '#0B4A7C' : '#6E7297'}
          stroke={unlocked ? '#0B4A7C' : '#6E7297'}
        >
          {num}
        </text>
        <text x="50" y={numY} textAnchor="middle" dominantBaseline="middle" className={unlocked ? 'lsnum-u' : 'lsnum-l'}>
          {num}
        </text>

        {/* unlocked: three gold stars · locked: padlock */}
        {unlocked ? (
          <g>
            {[35.5, 50, 64.5].map((cx, i) => (
              <path
                key={i}
                d={STAR_PATH}
                transform={`translate(${cx} 74)`}
                fill={i < stars ? 'url(#ls-star)' : '#FFFFFF'}
                fillOpacity={i < stars ? 1 : 0.5}
                stroke={i < stars ? '#D07A08' : '#C9D6E6'}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            ))}
          </g>
        ) : (
          <g transform="translate(50 68)">
            <path d="M-6 -3 L-6 -7.5 C-6 -12 -3 -14.8 0 -14.8 C3 -14.8 6 -12 6 -7.5 L6 -3" fill="none" stroke="#8B8FC0" strokeWidth="3.6" strokeLinecap="round" />
            <rect x="-10" y="-4" width="20" height="15.5" rx="4.6" fill="#8B8FC0" />
            <circle cx="0" cy="2.6" r="2.3" fill="#EDEEFB" />
          </g>
        )}
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────
   MAIN SCREEN
───────────────────────────────────────────── */
const PAGE_SIZE = 30;
const COLUMNS = 5;
/* Rows of the offscreen tail mounted per frame. Two keeps every append inside
   one 16 ms budget; five was a visible hitch while the grid was already moving. */
const TAIL_BATCH = 2;

/* Each node is a heavy SVG, so appending a page must never re-render the
   cells that are already on screen. */
const LevelCell = React.memo(function LevelCell({ num, unlocked, stars, current, shake, onTap }) {
  return (
    <button
      className={[
        'lslevel-cell',
        unlocked ? 'lslevel-cell--unlocked' : 'lslevel-cell--locked',
        current ? 'lslevel-cell--current' : '',
        shake ? 'lslevel-cell--shake' : '',
      ].filter(Boolean).join(' ')}
      onClick={() => onTap(num)}
      aria-label={`Level ${num}${unlocked ? '' : ' (locked)'}`}
    >
      <LevelBottle num={num} unlocked={unlocked} stars={stars} current={current} />
    </button>
  );
});

export const LevelSelectScreen = () => {
  const navigate = useNavigate();
  const {
    coins,
    currentDifficulty,
    unlockedLevels,
    levelStars,
    soundEnabled,
    timerEnabled,
    toggleTimer,
  } = usePlayer();
  const { hasHearts } = useHearts();

  /* The map is on screen, so warm exactly one thing: the level the next tap
     opens. Nothing else — no further screen and no artwork — is preloaded. */
  usePrefetchOnIdle([loadGameplay], []);

  const difficulty = currentDifficulty || 'normal';
  const unlocked = unlockedLevels[difficulty] || [1];
  const starsMap = levelStars[difficulty] || {};

  const [lockedShake, setLockedShake] = useState(null);
  const [heartsBlocked, setHeartsBlocked] = useState(false);

  /* The empty-tank escape hatch: turn the clock off and play without hearts. */
  const handlePlayWithoutTimer = () => {
    toggleTimer();
    setHeartsBlocked(false);
    playTapSound(soundEnabled);
  };

  /* What the grid holds without asking anybody to wait: every level the player
     has reached, and never less than one page. So a new player gets levels 1-30
     free and the loading symbol starts past 30, while a player deep in the game
     scrolls through all of their unlocked levels with no symbol at all — the
     fetch only begins the moment the grid would show a level they have not
     reached. */
  const unlockedSet = useMemo(() => new Set(unlocked), [unlocked]);
  const highestUnlocked = unlocked.reduce((max, n) => Math.max(max, n), 1);
  /* Rounded up to a full row so the frontier never sits on a ragged line of two
     bottles — the endless grid would read as having an end. */
  const initialVisible = Math.max(
    PAGE_SIZE,
    Math.ceil(highestUnlocked / COLUMNS) * COLUMNS
  );
  const [visibleCount, setVisibleCount] = useState(initialVisible);
  /* The grid is sold as endless and every one of those levels is real DOM, so the
     scroll range is bounded a long way past anyone's curiosity: forty pages. */
  const maxVisible = Math.max(initialVisible, PAGE_SIZE * 40);
  const gridRef = useRef(null);

  /* A bottle is ~26 SVG nodes, so mounting the whole grid on the tap frame is what
     makes Play -> Level Select stutter on a weak phone. Only the batch that fills
     the viewport (one page = 6 rows) paints first; the offscreen tail then hydrates
     a few rows per frame, so no single frame owns a long task the phone cannot
     afford. The tail stays mounted, which keeps scrolling able to reach level 31+. */
  const [mountedCount, setMountedCount] = useState(() =>
    /* A player past page one gets scrolled to their frontier level on arrival, and
       that jump needs the full grid height to exist. Batching the tail first would
       show page one for a few frames before it snaps, so those players keep the
       single-commit mount; everyone else — the ones tapping Play over and over —
       pays for one screen of bottles only. */
    highestUnlocked > PAGE_SIZE ? initialVisible : PAGE_SIZE
  );
  useEffect(() => {
    if (mountedCount >= visibleCount) return undefined;
    const id = requestAnimationFrame(() =>
      setMountedCount(c => Math.min(c + TAIL_BATCH, visibleCount))
    );
    return () => cancelAnimationFrame(id);
  }, [mountedCount, visibleCount]);
  const gridReady = mountedCount >= visibleCount;

  useEffect(() => setVisibleCount(c => Math.max(c, initialVisible)), [initialVisible]);

  const levels = useMemo(() => Array.from({ length: visibleCount }, (_, i) => i + 1), [visibleCount]);

  const scrollRead = useRef(0);
  const ignoreScrollUntil = useRef(0);
  const handleGridScroll = (e) => {
    const el = e.currentTarget;
    // Height reads happen once a frame instead of once per scroll event.
    if (scrollRead.current) return;
    scrollRead.current = requestAnimationFrame(() => {
      scrollRead.current = 0;
      if (performance.now() < ignoreScrollUntil.current) return;
      if (mountedCount < visibleCount || visibleCount >= maxVisible) return;
      if (el.scrollHeight - el.scrollTop - el.clientHeight >= el.clientHeight * 0.4) return;
      setVisibleCount(prev => Math.min(prev + PAGE_SIZE, maxVisible));
    });
  };

  const shakeTimer = useRef(0);
  useEffect(() => () => {
    clearTimeout(shakeTimer.current);
    if (scrollRead.current) cancelAnimationFrame(scrollRead.current);
  }, []);

  // Jump straight to the newest unlocked level when it is beyond page one.
  const jumpedToNewest = useRef(false);
  useLayoutEffect(() => {
    const el = gridRef.current;
    /* Runs once the tail has mounted, because that is the first moment the grid is
       tall enough to scroll. Guarded so a later page append cannot yank the player
       back to the frontier while they are browsing. */
    if (!gridReady || jumpedToNewest.current) return;
    jumpedToNewest.current = true;
    if (!el || highestUnlocked <= PAGE_SIZE) return;
    const row = Math.floor((highestUnlocked - 1) / COLUMNS);
    /* Rows are as tall as the bottles need on a shallow viewport, so the real row
       height is measured rather than assumed to be a quarter of the grid. */
    const first = el.firstElementChild;
    const rowH = first ? first.getBoundingClientRect().height : el.clientHeight / 4;
    el.scrollTop = Math.max(0, row * rowH - el.clientHeight / 2);
    ignoreScrollUntil.current = performance.now() + 400;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridReady]);

  const handleLevelTap = useCallback((num) => {
    if (!unlockedSet.has(num)) {
      setLockedShake(num);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setLockedShake(null), 480);
      return;
    }
    if (timerEnabled && !hasHearts) {
      /* Hearts pay for the timed game, so an empty tank stops the level from
         opening and says why — switching the clock off is the way to keep playing. */
      playTapSound(soundEnabled);
      setHeartsBlocked(true);
      return;
    }
    playTapSound(soundEnabled);
    navigate(`/game/${difficulty}/${num}`);
  }, [unlockedSet, soundEnabled, navigate, difficulty, hasHearts, timerEnabled]);

  return (
    <div className="lscreen">
      <div className="lsstage">
        <img className="lsbg" src={lagoonMap} alt="" aria-hidden="true" draggable={false} decoding="async" />

        {/* ═══ TOP HUD ═══ */}
        <div className="lshud">
          <span className="lscoin-count">{coins}</span>
          <button
            className="lscoin-plus"
            onClick={() => { playTapSound(soundEnabled); navigate('/shop/bottles'); }}
            aria-label="Get more coins"
          />

          <button
            className="lscircle-btn lssettings-btn"
            onClick={() => { playTapSound(soundEnabled); navigate('/settings'); }}
            aria-label="Settings"
          >
            <GearIcon />
          </button>

          {/* ═══ BACK BUTTON (below coin HUD, left) ═══
              Kept inside the HUD layer: .lsmain covers the whole stage and paints
              above a sibling of it, so the button out there could not be tapped. */}
          <button
            className="lscircle-btn lsback-btn"
            onClick={() => { playTapSound(soundEnabled); navigate('/'); }}
            aria-label="Back to Home"
            type="button"
          >
            <BackArrowIcon />
          </button>
        </div>

        {/* ═══ MAIN COLUMN ═══ */}
        <div className="lsmain">
          {/* ── 5 × 4 level grid ── */}
          <div className="lsgrid-wrap">
            <BottlePaintDefs />
            <div className="lsdeco lsdeco-bubbles-1" aria-hidden="true">
              <span /><span /><span />
            </div>
            <div className="lsdeco lsdeco-bubbles-2" aria-hidden="true">
              <span /><span /><span />
            </div>

            <div
              ref={gridRef}
              className="lsgrid"
              onScroll={handleGridScroll}
              style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}
            >
              {levels.slice(0, mountedCount).map((num) => (
                <LevelCell
                  key={num}
                  num={num}
                  unlocked={unlockedSet.has(num)}
                  stars={starsMap[num] || 0}
                  current={num === highestUnlocked}
                  shake={lockedShake === num}
                  onTap={handleLevelTap}
                />
              ))}
            </div>
          </div>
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

export default LevelSelectScreen;
