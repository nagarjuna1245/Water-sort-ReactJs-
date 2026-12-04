import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { GameTube } from '../components/containers/GameTube';
import GameIcon from '../components/gameplay/GameIcons';
import {
  GameEnvironment,
  ENV_W,
  ENV_H,
  ENV_ZOOM,
  LOGS,
  LOG_BAND_FILL,
} from '../components/gameplay/GameEnvironment';
import { VIEW_W, VIEW_H } from '../game/glassGeometry';
import { generateLevel } from '../game/levelGenerator';
import { getLevelTimeLimit } from '../game/levelTimer';
import { usePageHidden } from '../utils/visibility';
import { getAdaptiveDpr } from '../utils/performanceController';
import { MAX_CAPACITY, canPour, calcUnitsToPour, executePour, checkPuzzleSolved, findHint } from '../game/gameEngine';
import { gradeMove, isTubeComplete, nextStreak } from '../game/moveFeedback';
import { createPourAnimator } from '../game/pourAnimator';
import LevelTimer from '../components/gameplay/LevelTimer';
import LevelFailedOverlay from '../components/gameplay/LevelFailedOverlay';
import MoveFeedback from '../components/gameplay/MoveFeedback';
import {
  playDropSound,
  playPourSound,
  playWinSound,
  playTapSound,
  playErrorSound,
  playPurchaseSound
} from '../utils/audio';
import { usePlayer } from '../context/PlayerContext';
import { useHearts } from '../context/HeartsContext';
import coinPillClean from '../assets/gameplay/gp_coin_pill_clean.png';
import levelPlaqueClean from '../assets/gameplay/gp_level_plaque_clean.png';
import settingsBtn3d from '../assets/gameplay/gp_btn_settings.png';
import pauseBtn3d from '../assets/gameplay/gp_btn_pause.png';
import hintPillClean from '../assets/gameplay/gp_hint_pill_clean.png';
import bottomDockClean from '../assets/gameplay/gp_bottom_dock_clean.png';

/* ─────────────────────────────────────────────────────────────
   Memoized tube wrapper: isolates per-tube renders from the
   parent state (toast, modals, feedback) that has nothing to do
   with the individual glass. Without this every state change in
   GameplayScreen re-renders ALL tubes simultaneously.
   ─────────────────────────────────────────────────────────────
*/
const TubeWrapper = React.memo(function TubeWrapper({
  idx, layers, isSelected, isHintSource, isHintTarget, isFlying,
  isShaking, onTap, layout, containerType, currentBottle, currentTube, tubesRef,
}) {
  return (
    <div
      className={[
        'gameplay-tube-wrapper',
        isSelected ? 'is-selected' : '',
        isHintSource ? 'hint-source' : '',
        isHintTarget ? 'hint-target' : '',
      ].join(' ')}
      role="button"
      tabIndex={0}
      aria-label={`Bottle ${idx + 1}, ${layers.length} of ${MAX_CAPACITY} layers`}
      onClick={() => onTap(idx)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap(idx);
        }
      }}
    >
      <GameTube
        index={idx}
        kind={containerType}
        skin={currentBottle === 'default' ? 'ocean' : currentBottle}
        styleType={currentTube}
        layers={layers}
        cssW={layout.size}
        cssH={layout.height}
        selected={isSelected}
        shaking={isShaking}
        registry={tubesRef}
      />
      <div
        className={`container-touch-shadow ${isSelected ? 'active' : ''} ${isFlying ? 'is-airborne' : ''}`}
      />
    </div>
  );
});

const balancedRows = (count) => {
  if (count <= 4) return [count];
  if (count <= 10) {
    const top = Math.ceil(count / 2);
    return [top, count - top];
  }
  const rows = count <= 15 ? 3 : 4;
  const base = Math.floor(count / rows);
  const rem = count % rows;
  return Array.from({ length: rows }, (_, i) => base + (i < rem ? 1 : 0));
};

/** How far a row may grow before the next extra bottle opens up the row below. */
const ROW_CAP = 6;

/** Hard limit on bottles bought with Add Tube, so one level can never grow past this. */
const EXTRA_TUBES_MAX = 8;

/**
 * Row sizes for a board. The level's own bottles keep their balanced layout;
 * extras bought with Add Tube fill the top row first, then the next row down,
 * so a new glass appears beside the ones already on screen instead of landing
 * in a fresh bottom row that rebalances everything above it.
 */
const layoutRows = (count, startCount = count) => {
  if (count <= startCount) return balancedRows(count);

  const rows = balancedRows(startCount);
  let left = count - startCount;
  for (let r = 0; r < rows.length && left > 0; r++) {
    const take = Math.min(Math.max(0, ROW_CAP - rows[r]), left);
    rows[r] += take;
    left -= take;
  }
  while (left > 0) {
    const take = Math.min(ROW_CAP, left);
    rows.push(take);
    left -= take;
  }
  return rows;
};

const lerp = (a, b, p) => a + (b - a) * p;

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** Share of the play window the two log surfaces may claim vertically. */
const LOG_SPAN_FILL = 0.52;

/** How far past the control bar the second log must fall to leave the shot. */
const SOLO_HIDE_MARGIN = 12;

/** Ceiling on how far the crop may close in to hide that plank. */
const ENV_ZOOM_SOLO = 1.35;

/** Longest a bottle may stand, so a wide log never turns it into a tower. */
const UNIT_MAX = 1.45;

/** Widest a bottle may get, as a multiple of its height unit. */
const BOTTLE_WIDE_MAX = 1.35;

/** Tallest a bottle may stand, as a multiple of its own width unit. */
const BOTTLE_TALL_MAX = 1.35;

const LOG_SPAN = (LOGS[1].base - LOGS[0].base) * ENV_H;

/**
 * Seat the rows on the painted log platforms.
 *
 * The artwork decides the pitch between the two logs; the viewport decides how
 * much room the bottles have. So the crop is scaled until the log pair plus a
 * row of bottles fits between the HUD and the control bar, then slid vertically
 * to balance the leftover space. Bottle size comes last, against whichever edge
 * binds — the width of the log it stands on, or the height still free. One
 * solver covers 360x800 through 430x932 and the wide desktop shell too.
 *
 * A board short enough for one row has no use for the second log, so there the
 * crop closes in until that plank falls out of frame instead of sitting empty.
 */
const computeBoard = (count, W, H, topBound, bottomBound, startCount = count) => {
  const rows = layoutRows(count, startCount);
  const n = rows.length;
  const solo = n === 1;

  const available = Math.max(140, bottomBound - topBound);
  const clear = Math.max(10, available * 0.06);
  const pad = Math.max(8, available * 0.04);

  const sCover = Math.max(W / ENV_W, H / ENV_H);
  const sFit = (available * LOG_SPAN_FILL) / LOG_SPAN;

  // A lone row sits mid-window. Reaching that line needs two things the cover
  // crop alone can't do: enough height for the upper log to slide down to it,
  // and enough span for the second log to land behind the control bar.
  const anchor = topBound + available * 0.5;
  const sSolo = Math.min(
    Math.max(
      anchor / (LOGS[0].base * ENV_H),
      (bottomBound + SOLO_HIDE_MARGIN - anchor) / LOG_SPAN
    ),
    sCover * ENV_ZOOM_SOLO
  );
  const s = solo
    ? Math.max(sCover, sSolo)
    : Math.max(sCover, Math.min(sCover * ENV_ZOOM, sFit));

  const visW = ENV_W * s;
  const visH = ENV_H * s;
  const offX = (W - visW) / 2;

  // A short board rides the upper log; longer ones spread down across both.
  const at = (key, k) => (solo ? LOGS[0][key] : lerp(LOGS[0][key], LOGS[1][key], k / (n - 1)));
  const centers = rows.map((_, k) => offX + at('cx', k) * visW);
  const bands = rows.map((_, k) => at('width', k) * visW * LOG_BAND_FILL);

  // The artwork fixes the pitch between the two log surfaces; two or more rows
  // share it, so a row may never grow taller than the gap it has to live in.
  const stack = solo ? 0 : LOG_SPAN * s;
  const pitch = n > 1 ? stack / (n - 1) : Infinity;
  const byWidth = Math.min(...bands.map((band, k) => ((band / rows[k]) * 0.86) / VIEW_W));
  const room = solo ? anchor - topBound - clear : available - clear - pad - stack;
  const byHeight = Math.max(VIEW_W, room) / VIEW_H;
  // A two-row board is the one gap that crosses a painted plank face, so the
  // lower row must clear that face's real bottom edge as well as its
  // neighbour's neck.
  const byPitch =
    (n === 2
      ? pitch - (LOGS[0].faceBottom - LOGS[0].base) * visH - Math.max(14, pitch * 0.1)
      : pitch - 6) /
    VIEW_H;
  // Height answers to the artwork; width answers to the log it stands on. Letting
  // a bottle fill its plank makes it read much larger without touching the pitch.
  // A busy row is the exception: five slim bottles must not become five needles.
  const wide = clamp(byWidth, 0.34, UNIT_MAX);
  const unit = clamp(Math.min(byHeight, byPitch, wide * BOTTLE_TALL_MAX), 0.34, UNIT_MAX);
  const unitW = clamp(Math.min(byWidth, unit * BOTTLE_WIDE_MAX), 0.34, UNIT_MAX);

  const size = VIEW_W * unitW;
  const height = VIEW_H * unit;
  const gapW = Math.max(3, Math.round(size * 0.16));

  // A lone row hangs its bottles off the upper log, so it is the row's middle —
  // not its baseline — that belongs at the window's middle.
  const first = solo
    ? Math.min(bottomBound - pad, Math.max(topBound + clear + height, topBound + (available + height) / 2))
    : topBound + Math.max(clear, (available - stack - height) / 2) + height;
  const offY = Math.min(0, Math.max(H - visH, first - at('base', 0) * visH));
  const baselines = rows.map((_, k) => offY + at('base', k) * visH);

  return {
    rows,
    baselines,
    centers,
    size,
    height,
    gapW,
    env: { x: offX, y: offY, w: visW, h: visH },
  };
};

/**
 * SCREEN 3 — GAMEPLAY (premium tropical reference skin)
 * 100% dynamic board: the level configuration decides bottle count, colors and
 * layout; the wooden platform and bottle scale re-flow around it.
 * Features:
 * - Tilt + gravity-fed stream pour driven by the real bottle state
 * - Undo / Restart / Add Tube / Skip control panel with resource badges
 * - Pause menu overlay with live audio settings
 * - Intelligent hint finder with persistent hint counter
 * - Real-time par-moves star rating shown on the wooden banner
 * - Instant win detection with navigation to Level Complete
 */
export const GameplayScreen = () => {
  const { difficulty = 'normal', levelId = '1' } = useParams();
  const navigate = useNavigate();

  const {
    coins,
    currentBottle,
    currentTube,
    containerType,
    soundEnabled,
    musicEnabled,
    timerEnabled,
    hintCount,
    recordLevelStart,
    recordMove,
    recordUndo,
    useHint,
    completeLevel,
    toggleSound,
    toggleMusic,
    dailyChallenges,
    watchAdDaily,
  } = usePlayer();
  const { consumeHeart, hasHearts } = useHearts();

  /* Backgrounded means paused: a countdown may not run down a player who is not
     looking at the board. */
  const pageHidden = usePageHidden();

  const numLevelId = parseInt(levelId, 10) || 1;
  const levelConfig = useMemo(() => generateLevel(numLevelId, difficulty), [numLevelId, difficulty]);
  const startCount = levelConfig.containers.length;
  const timeLimit = useMemo(() => getLevelTimeLimit(levelConfig), [levelConfig]);

  // Gameplay State
  const [containers, setContainers] = useState(() => JSON.parse(JSON.stringify(levelConfig.containers)));
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [moves, setMoves] = useState(0);
  const [undoStack, setUndoStack] = useState([]);
  const [hintPair, setHintPair] = useState(null);
  const [pending, setPending] = useState(null); // move armed for animation
  const [isPouring, setIsPouring] = useState(false);
  const [shakeIdx, setShakeIdx] = useState(null);
  const [isWon, setIsWon] = useState(false);
  const [isFailed, setIsFailed] = useState(false);

  /**
   * One attempt has exactly one terminal state. `statusRef` is the arbiter both
   * the win commit and the timeout consult, so LEVEL COMPLETE and LEVEL FAILED
   * can never both fire for the same attempt. `timerRun` re-seeds the countdown:
   * every restart, retry and level change bumps it and the capsule starts fresh.
   */
  const statusRef = useRef('playing');
  const pouringRef = useRef(false);
  const timeoutWaitRef = useRef(false);
  /* The win jump is delayed a beat so the celebration lands first. Held in a ref
     because a queued navigation that outlives the screen would drag the player
     into LEVEL COMPLETE from whatever screen they moved to. */
  const winNavTimer = useRef(0);
  const [timerRun, setTimerRun] = useState(0);

  /** Clean slate for a new attempt: no terminal state, a full clock. */
  const resetAttempt = () => {
    statusRef.current = 'playing';
    pouringRef.current = false;
    timeoutWaitRef.current = false;
    lastMoveAtRef.current = 0;
    streakRef.current = 0;
    setFeedback(null);
    setIsFailed(false);
    setTimerRun((n) => n + 1);
  };

  // Control-panel resources (badges)
  const [undoLeft, setUndoLeft] = useState(5);
  const [skipsLeft, setSkipsLeft] = useState(1);

  // Modals & Overlays
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showRestartModal, setShowRestartModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Live praise word: graded from the player's own tempo on every landed pour
  const [feedback, setFeedback] = useState(null);
  const lastMoveAtRef = useRef(0);
  const streakRef = useRef(0);

  // Board metrics drive container sizing; the tube registry and the overlay
  // canvas are the only things the animator touches to draw.
  const screenRef = useRef(null);
  const hudRef = useRef(null);
  const barRef = useRef(null);
  const boardRef = useRef(null);
  const overlayRef = useRef(null);
  const tubesRef = useRef(new Map());
  const containersRef = useRef(containers);
  const ceilingRef = useRef(0);
  const [viewport, setViewport] = useState({ w: 0, h: 0, top: 0, bottom: 0 });

  useEffect(() => {
    containersRef.current = containers;
  }, [containers]);

  useEffect(() => {
    const measure = () => {
      const el = screenRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const hud = hudRef.current?.getBoundingClientRect();
        const bar = barRef.current?.getBoundingClientRect();
        const u = parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 5;
        // The play area is whatever the HUD and the control bar leave behind.
        const top = hud ? hud.bottom - r.top + 3.6 * u : r.height * 0.2;
        const bottom = bar ? bar.top - r.top - 10 : r.height * 0.86;
        ceilingRef.current = r.top + top;
        setViewport({ w: r.width, h: r.height, top, bottom });
      }
      const cv = overlayRef.current;
      if (cv) {
        // Same tier-aware cap the bottle canvases use: a full-screen overlay at
        // 2.5x is the most expensive buffer on exactly the phones that can't
        // afford it.
        const dpr = getAdaptiveDpr();
        const w = Math.max(1, Math.round(cv.clientWidth * dpr));
        const h = Math.max(1, Math.round(cv.clientHeight * dpr));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
      }
    };
    measure();
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(onResize);
      [screenRef, hudRef, barRef].forEach((ref) => ref.current && observer.observe(ref.current));
    }
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, []);

  /**
   * The single animation entry point: `animatePour(src, dst, amount, color)`
   * resolves once the tube is physically back in its slot. It never writes
   * `containers` — the caller commits the move afterwards.
   */
  const soundRef = useRef({ soundEnabled, musicEnabled });
  soundRef.current = { soundEnabled, musicEnabled };
  const animator = useMemo(
    () =>
      createPourAnimator({
        getTube: (i) => tubesRef.current.get(i),
        getOverlay: () => overlayRef.current,
        getCeiling: () => ceilingRef.current,
        readContainers: () => containersRef.current,
        hooks: {
          onFlowStart: () => playPourSound(soundRef.current.soundEnabled),
          onSplash: () => playDropSound(soundRef.current.soundEnabled),
        },
      }),
    []
  );

  const layout = useMemo(
    () =>
      computeBoard(
        containers.length,
        viewport.w || 390,
        viewport.h || 844,
        viewport.top || 152,
        viewport.bottom || 700,
        startCount
      ),
    [containers.length, viewport, startCount]
  );

  const rowSlices = useMemo(() => {
    const slices = [];
    let cursor = 0;
    for (const n of layout.rows) {
      slices.push({ start: cursor, items: containers.slice(cursor, cursor + n) });
      cursor += n;
    }
    return slices;
  }, [layout.rows, containers]);

  // Initialize level session
  useEffect(() => {
    setContainers(JSON.parse(JSON.stringify(levelConfig.containers)));
    setSelectedIdx(null);
    setMoves(0);
    setUndoStack([]);
    setHintPair(null);
    setPending(null);
    setIsPouring(false);
    setShakeIdx(null);
    setIsWon(false);
    setUndoLeft(5);
    setSkipsLeft(1);
    setShowPauseModal(false);
    setShowRestartModal(false);
    resetAttempt();
    recordLevelStart(difficulty, numLevelId);
  }, [difficulty, numLevelId, levelConfig, recordLevelStart]);

  // Auto-clear toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Auto-clear invalid-move shake
  useEffect(() => {
    if (shakeIdx === null) return undefined;
    const timer = setTimeout(() => setShakeIdx(null), 420);
    return () => clearTimeout(timer);
  }, [shakeIdx]);

  const parMoves = levelConfig.parMoves || 10;

  const clearFeedback = useCallback(() => setFeedback(null), []);

  /**
   * Grade the pour that just landed and pin its word over the destination tube.
   * The clock is the only input that matters: chain quick moves and the words
   * climb GOOD → NICE → GREAT → AMAZING, a sealed tube or the solve reads
   * PERFECT / SOLVED.
   */
  const flashMoveFeedback = (mv) => {
    const now = performance.now();
    const gapMs = lastMoveAtRef.current ? now - lastMoveAtRef.current : Infinity;
    lastMoveAtRef.current = now;
    streakRef.current = nextStreak(streakRef.current, gapMs);

    const completed = mv.nextContainers.some(
      (layers, i) => isTubeComplete(layers) && !isTubeComplete(mv.before[i])
    );
    const grade = gradeMove({
      streak: streakRef.current,
      units: mv.units,
      completed,
      solved: mv.solved,
    });

    const slot = tubesRef.current.get(mv.toIdx)?.slot?.getBoundingClientRect();
    const screen = screenRef.current?.getBoundingClientRect();
    if (!slot || !screen) return;
    setFeedback({
      id: mv.newMoveCount,
      ...grade,
      streak: streakRef.current,
      x: clamp(slot.left + slot.width / 2 - screen.left, slot.width, screen.width - slot.width),
      y: Math.max(slot.top - screen.top - 6, 46),
    });
  };

  /**
   * Commit the move the animator just played out. This is the only place a pour
   * writes game state, and it runs after the tube is physically back in its slot.
   */
  const commitMove = (mv) => {
    pouringRef.current = false;
    setUndoStack((prev) => [...prev, mv.before]);
    setContainers(mv.nextContainers);
    setMoves(mv.newMoveCount);
    recordMove();
    setSelectedIdx(null);
    setHintPair(null);
    setIsPouring(false);
    setPending(null);
    flashMoveFeedback(mv);

    if (mv.solved) {
      statusRef.current = 'completed';
      setIsWon(true);
      playWinSound(soundEnabled);
      completeLevel({
        difficulty,
        levelId: numLevelId,
        moves: mv.newMoveCount,
        stars: mv.stars,
      });
      clearTimeout(winNavTimer.current);
      winNavTimer.current = setTimeout(() => {
        navigate(`/complete/${difficulty}/${numLevelId}`, {
          state: { moves: mv.newMoveCount, stars: mv.stars, parMoves },
        });
      }, 650);
      return;
    }

    // The clock ran out while this pour was in the air: judge it once the move
    // has landed instead of failing mid-flight.
    if (timeoutWaitRef.current) {
      timeoutWaitRef.current = false;
      failLevel();
    }
  };

  const failLevel = () => {
    if (statusRef.current !== 'playing') return;
    statusRef.current = 'failed';
    setSelectedIdx(null);
    setHintPair(null);
    setShakeIdx(null);
    setIsFailed(true);
    /* The one and only place a heart is spent: this function has already
       flipped the attempt's terminal state, so a re-render cannot charge twice.
       Hearts belong to the timed game — with the clock off the puzzle is free. */
    if (timerEnabled) consumeHeart();
    playErrorSound(soundEnabled);
  };

  /** Fired by the countdown the moment the real deadline is behind us. */
  const handleExpire = () => {
    if (statusRef.current !== 'playing') return;
    if (pouringRef.current) {
      timeoutWaitRef.current = true;
      return;
    }
    failLevel();
  };

  /**
   * Pour runner: `animatePour` drives every frame and resolves when the tube has
   * returned home, so the state commit below can never race the visuals.
   */
  useEffect(() => {
    if (!pending) return undefined;
    let aborted = false;
    // One frame of slack: the board has just switched to overflow:visible, and
    // the slot rectangles are measured from that settled layout.
    const raf = requestAnimationFrame(() => {
      animator.animatePour(pending.fromIdx, pending.toIdx, pending.units, pending.color).then(() => {
        if (!aborted) commitMove(pending);
      });
    });
    return () => {
      aborted = true;
      cancelAnimationFrame(raf);
      animator.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  /**
   * Nothing this screen owns may outlive it. Leaving mid-pour or before a win
   * jump stops the frame loop dead and drops the queued navigation, so no
   * interval, animation or timer keeps running once the board is gone.
   */
  useEffect(() => () => {
    clearTimeout(winNavTimer.current);
    animator.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Volatile state ref keeps handleTubeClick and UI callbacks reference-stable,
  // preventing cascading re-renders across all 12-16 container wrappers on every tap
  const gameStateRef = useRef({});
  gameStateRef.current = {
    containers,
    selectedIdx,
    moves,
    isWon,
    isFailed,
    showPauseModal,
    showRestartModal,
    soundEnabled,
    parMoves,
  };

  /** Arm a legal move: snapshots the result, then hands control to the animator. */
  const armPour = (fromIdx, toIdx) => {
    const s = gameStateRef.current;
    const result = executePour(s.containers, fromIdx, toIdx);
    if (!result) return;
    const newMoveCount = s.moves + 1;
    setShakeIdx(null);
    pouringRef.current = true;
    setIsPouring(true);
    setPending({
      fromIdx,
      toIdx,
      units: result.transferUnits,
      color: result.color,
      before: s.containers.slice(),
      nextContainers: result.nextContainers,
      newMoveCount,
      solved: checkPuzzleSolved(result.nextContainers),
      stars: newMoveCount <= s.parMoves ? 3 : newMoveCount <= s.parMoves + 3 ? 2 : 1,
    });
  };

  // Real-time Container Tap Interaction — 100% reference-stable for instant tap response
  const handleTubeClick = useCallback((index) => {
    const s = gameStateRef.current;
    if (pouringRef.current || s.isWon || s.isFailed || s.showPauseModal || s.showRestartModal) return;

    // Case 1: Nothing selected yet
    if (s.selectedIdx === null) {
      if (s.containers[index]?.length > 0) {
        setSelectedIdx(index);
        setHintPair(null);
        playDropSound(s.soundEnabled);
      }
      return;
    }

    // Case 2: User tapped the already selected container -> Deselect
    if (s.selectedIdx === index) {
      setSelectedIdx(null);
      playTapSound(s.soundEnabled);
      return;
    }

    // Case 3: User selected source and tapped destination
    const source = s.containers[s.selectedIdx];
    const target = s.containers[index];

    if (canPour(source, target) && calcUnitsToPour(source, target) > 0) {
      armPour(s.selectedIdx, index);
      return;
    }

    // Invalid tap: no liquid, no state change — shake + selection feedback only
    setShakeIdx(index);
    playErrorSound(s.soundEnabled);
    if (target?.length > 0) {
      setSelectedIdx(index);
      setHintPair(null);
    }
  }, []);

  // Undo last move (limited by badge count)
  const handleUndo = () => {
    if (undoStack.length === 0 || undoLeft <= 0 || isPouring || isWon || isFailed) return;
    const lastState = undoStack[undoStack.length - 1];
    const restored = [...lastState];
    while (restored.length < containers.length) {
      restored.push([]);
    }
    setContainers(restored);
    setUndoStack(prev => prev.slice(0, -1));
    setUndoLeft(prev => prev - 1);
    setMoves(m => Math.max(0, m - 1));
    setSelectedIdx(null);
    setHintPair(null);
    recordUndo();
    playTapSound(soundEnabled);
  };

  /**
   * Add an extra empty bottle. It joins the first row with room (top row first,
   * ROW_CAP each) and lands at that row's end, so the rows already on screen
   * keep their shape instead of rebalancing around a new bottom row. Only
   * EXTRA_TUBES_MAX of them exist per level; the button stops once they are spent.
   */
  const extraLeft = Math.max(0, EXTRA_TUBES_MAX - (containers.length - startCount));

  const handleAddTube = () => {
    if (isPouring || isWon || isFailed || extraLeft <= 0) return;
    setContainers((prev) => {
      if (prev.length - startCount >= EXTRA_TUBES_MAX) return prev;
      const before = layoutRows(prev.length, startCount);
      const after = layoutRows(prev.length + 1, startCount);
      let through = 0;
      for (let r = 0; r < after.length; r++) {
        through += after[r];
        if (after[r] > (before[r] ?? 0)) {
          const at = through - 1;
          return [...prev.slice(0, at), [], ...prev.slice(at)];
        }
      }
      return [...prev, []];
    });
    setSelectedIdx(null);
    setHintPair(null);
    playDropSound(soundEnabled);
  };

  // Skip the current puzzle and advance to the next level
  const handleSkip = () => {
    if (skipsLeft <= 0 || isPouring || isWon || isFailed) return;
    setSkipsLeft(prev => prev - 1);
    playTapSound(soundEnabled);
    navigate(`/game/${difficulty}/${numLevelId + 1}`);
  };

  // Confirm Restart
  const handleConfirmRestart = () => {
    animator.cancel();
    setContainers(JSON.parse(JSON.stringify(levelConfig.containers)));
    setSelectedIdx(null);
    setMoves(0);
    setUndoStack([]);
    setUndoLeft(5);
    setSkipsLeft(1);
    setHintPair(null);
    setPending(null);
    setIsPouring(false);
    setShakeIdx(null);
    setShowRestartModal(false);
    resetAttempt();
    playTapSound(soundEnabled);
  };

  // Hint Engine trigger
  const handleHint = () => {
    if (isPouring || isWon || isFailed) return;

    if (hintCount <= 0) {
      setToastMessage('No hints remaining');
      playErrorSound(soundEnabled);
      return;
    }

    const hint = findHint(containers);
    if (!hint) {
      setToastMessage('No available move.');
      playErrorSound(soundEnabled);
      return;
    }

    const success = useHint();
    if (success) {
      setHintPair([hint.fromIdx, hint.toIdx]);
      setSelectedIdx(hint.fromIdx);
      playDropSound(soundEnabled);
    }
  };

  /* Coin HUD plus: the daily bonus is a one-per-day grant, same flag the
     Daily Challenges screen uses, so it cannot be farmed by tapping. */
  const handleCoinPlusClick = () => {
    playTapSound(soundEnabled);
    if (dailyChallenges?.adWatchedToday) {
      setToastMessage('Daily bonus already claimed — back tomorrow');
      playErrorSound(soundEnabled);
      return;
    }
    watchAdDaily();
    setToastMessage('Daily bonus claimed: +50 coins');
    playPurchaseSound(soundEnabled);
  };

  const renderContainer = useCallback((layers, idx) => {
    const isSelected = selectedIdx === idx;
    const isHintSource = hintPair?.[0] === idx;
    const isHintTarget = hintPair?.[1] === idx;
    const isFlying = isPouring && pending?.fromIdx === idx;
    const isShaking = shakeIdx === idx && !isFlying;

    return (
      <TubeWrapper
        key={idx}
        idx={idx}
        layers={layers}
        isSelected={isSelected}
        isHintSource={isHintSource}
        isHintTarget={isHintTarget}
        isFlying={isFlying}
        isShaking={isShaking}
        onTap={handleTubeClick}
        layout={layout}
        containerType={containerType}
        currentBottle={currentBottle}
        currentTube={currentTube}
        tubesRef={tubesRef}
      />
    );
  }, [selectedIdx, hintPair, isPouring, pending, shakeIdx, handleTubeClick, layout, containerType, currentBottle, currentTube, tubesRef]);

  return (
    <div className="gameplay-screen-layout gp-screen" ref={screenRef}>
      {/* Painted lagoon: the log platforms live inside this artwork */}
      <GameEnvironment view={layout.env} />

      {/* ===== TOP HUD (3D Authentic Artwork) ===== */}
      <header className="gp-hud" ref={hudRef}>
        <div className="gp-hud-row1">
          {/* Left: 3D Wooden Coin Wallet */}
          <div className="gp-coin-hud" onClick={handleCoinPlusClick} role="button" tabIndex={0}>
            <img src={coinPillClean} alt="" className="gp-coin-pill-img" draggable={false} />
            <span className="gp-coin-amount">{coins}</span>
            <button
              className="gp-coin-plus-hit"
              aria-label="Get coins"
              onClick={(e) => { e.stopPropagation(); handleCoinPlusClick(); }}
              type="button"
            />
          </div>

          {/* Center: 3D Wooden Level Plaque */}
          <div className="gp-banner">
            <img src={levelPlaqueClean} alt="" className="gp-banner-plank-img" draggable={false} />
            <span className="gp-banner-title">Level {numLevelId}</span>
          </div>

          {/* Right: 3D Purple Settings Gear */}
          <button
            className="gp-disc-3d gp-disc-settings"
            aria-label="Settings"
            onClick={() => {
              playTapSound(soundEnabled);
              navigate('/settings');
            }}
            type="button"
          >
            <img src={settingsBtn3d} alt="Settings" draggable={false} />
          </button>
        </div>

        <div className="gp-hud-row2">
          {/* Left: 3D Hanging Pause Button with Ropes */}
          <button
            className="gp-disc-3d gp-disc-pause"
            aria-label="Pause"
            onClick={() => {
              playTapSound(soundEnabled);
              setShowPauseModal(true);
            }}
            type="button"
          >
            <img src={pauseBtn3d} alt="Pause" draggable={false} />
          </button>

          {/* Center: real-time level countdown (opt-in from Settings) */}
          {timerEnabled && !isWon && (
            <LevelTimer
              limitSeconds={timeLimit}
              runId={timerRun}
              paused={showPauseModal || showRestartModal || isFailed || pageHidden}
              onExpire={handleExpire}
            />
          )}

          {/* Right: 3D Hints Capsule with Glowing Bulb and Green Plus */}
          <button className="gp-hints-3d" aria-label="Use hint" onClick={handleHint} type="button">
            <img src={hintPillClean} alt="" className="gp-hints-img" draggable={false} />
            <span className="gp-hints-num">{hintCount}</span>
            <span
              className="gp-hints-plus-hit"
              aria-label="Get more hints"
              onClick={(e) => { e.stopPropagation(); handleHint(); }}
            />
          </button>
        </div>
      </header>

      {/* ===== GAME BOARD: each row is seated on a painted log ===== */}
      <div ref={boardRef} className={`gameplay-board-center gp-board ${isPouring ? 'is-pouring' : ''}`}>
        {rowSlices.map((slice, rowIdx) => {
          const rowW =
            slice.items.length * layout.size + (slice.items.length - 1) * layout.gapW;
          return (
            <div
              key={rowIdx}
              className="gp-row"
              style={{
                left: layout.centers[rowIdx] - rowW / 2,
                top: layout.baselines[rowIdx] - layout.height,
                gap: layout.gapW,
              }}
            >
              {slice.items.map((layers, localIdx) =>
                renderContainer(layers, slice.start + localIdx)
              )}
            </div>
          );
        })}
      </div>

      {/* Stream, droplets and splash for the pour in flight */}
      <canvas ref={overlayRef} className="pour-overlay-canvas" aria-hidden="true" />

      {/* ===== BOTTOM ACTION BAR (3D Carved Wooden Dock) ===== */}
      <nav className="gp-bottom-dock-3d" ref={barRef} aria-label="Game controls">
        <img src={bottomDockClean} alt="" className="gp-bottom-dock-bg" draggable={false} />

        {/* 1. Undo Button */}
        <button
          className="gp-dock-btn gp-btn-undo"
          onClick={handleUndo}
          disabled={undoStack.length === 0 || undoLeft <= 0 || isPouring || isWon || isFailed}
          aria-label={`Undo, ${undoLeft} left`}
          type="button"
        />

        {/* 2. Restart Button */}
        <button
          className="gp-dock-btn gp-btn-restart"
          onClick={() => {
            playTapSound(soundEnabled);
            setShowRestartModal(true);
          }}
          disabled={isPouring || isWon || isFailed}
          aria-label="Restart"
          type="button"
        />

        {/* 3. Add Tube Button */}
        <button
          className="gp-dock-btn gp-btn-add"
          onClick={handleAddTube}
          disabled={extraLeft <= 0 || isPouring || isWon || isFailed}
          aria-label={`Add Tube, ${extraLeft} left`}
          type="button"
        />

        {/* 4. Skip Button */}
        <button
          className="gp-dock-btn gp-btn-skip"
          onClick={handleSkip}
          disabled={skipsLeft <= 0 || isPouring || isWon || isFailed}
          aria-label={`Skip level, ${skipsLeft} left`}
          type="button"
        />

        {/* Golden Count Badge Numbers positioned exactly in badge circles */}
        <span className="gp-dock-badge gp-dock-badge-undo" aria-hidden="true">{undoLeft}</span>
        <span className="gp-dock-badge gp-dock-badge-add" aria-hidden="true">{extraLeft}</span>
        <span className="gp-dock-badge gp-dock-badge-skip" aria-hidden="true">{skipsLeft}</span>
      </nav>

      {/* Live praise word over the tube just poured into */}
      {feedback && (
        <MoveFeedback key={feedback.id} feedback={feedback} onExpire={clearFeedback} />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="gp-toast">{toastMessage}</div>
      )}

      {/* Restart Confirmation Modal */}
      {showRestartModal && (
        <div className="gp-modal-veil" onClick={() => setShowRestartModal(false)}>
          <div className="gp-modal" style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <div className="gp-modal-glow" />
            <h3 className="gp-modal-title center">Restart Level?</h3>
            <p className="gp-modal-desc">All progress on this level will be reset.</p>
            <div className="gp-modal-actions">
              <button
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  playTapSound(soundEnabled);
                  setShowRestartModal(false);
                }}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={handleConfirmRestart}
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
           PREMIUM 3D PAUSE MENU — Pixel-perfect wooden board with
           leaf decorations, stone base, 3D candy buttons, iOS-style
           toggle switches, and orange close button.
           ═══════════════════════════════════════════════════════════ */}
      {showPauseModal && (
        <div className="pm-veil" onClick={() => setShowPauseModal(false)}>
          <div className="pm-board" onClick={e => e.stopPropagation()}>

            {/* ── Decorative Leaves (Corners & Sides) ── */}
            <span className="pm-leaf pm-leaf-tl" aria-hidden="true" />
            <span className="pm-leaf pm-leaf-tr" aria-hidden="true" />
            <span className="pm-leaf pm-leaf-ml" aria-hidden="true" />
            <span className="pm-leaf pm-leaf-mr" aria-hidden="true" />
            <span className="pm-leaf pm-leaf-bl" aria-hidden="true" />
            <span className="pm-leaf pm-leaf-br" aria-hidden="true" />

            {/* ── Small White Flowers ── */}
            <span className="pm-flower pm-flower-bl" aria-hidden="true" />
            <span className="pm-flower pm-flower-br" aria-hidden="true" />

            {/* ── Stone Base ── */}
            <span className="pm-stone-base" aria-hidden="true" />

            {/* ── Wooden Banner "Paused" (Protruding Top) ── */}
            <div className="pm-banner">
              <span className="pm-banner-nail pm-nail-l" aria-hidden="true" />
              <span className="pm-banner-nail pm-nail-r" aria-hidden="true" />
              <h3 className="pm-banner-text">Paused</h3>
            </div>

            {/* ── Orange Close (X) Button ── */}
            <button
              className="pm-close-btn"
              onClick={() => setShowPauseModal(false)}
              aria-label="Close Pause Menu"
            >
              <svg viewBox="0 0 24 24" className="pm-close-x" aria-hidden="true">
                <path d="M6.4 6.4L17.6 17.6M17.6 6.4L6.4 17.6" stroke="#FFF" strokeWidth="3.8" strokeLinecap="round" fill="none" />
              </svg>
            </button>

            {/* ── Sound / Music Toggle Row ── */}
            <div className="pm-toggle-row">
              {/* Sound Toggle */}
              <div className="pm-toggle-item">
                <svg className="pm-toggle-icon" viewBox="0 0 24 24" fill="#6B4226" aria-hidden="true">
                  <path d="M4 9.2H7.3L12.4 5V19L7.3 14.8H4Z" />
                  <path d="M15.4 8.6A4.9 4.9 0 0 1 15.4 15.4" fill="none" stroke="#6B4226" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <div className="pm-toggle-label-group">
                  <span className="pm-toggle-label">Sound:</span>
                  <span className="pm-toggle-state">{soundEnabled ? 'ON' : 'OFF'}</span>
                </div>
                <button
                  className={`pm-switch ${soundEnabled ? 'pm-switch-on' : 'pm-switch-off'}`}
                  onClick={toggleSound}
                  aria-label={`Sound ${soundEnabled ? 'On' : 'Off'}`}
                >
                  <span className="pm-switch-thumb" />
                </button>
              </div>

              <div className="pm-toggle-divider" />

              {/* Music Toggle */}
              <div className="pm-toggle-item">
                <svg className="pm-toggle-icon" viewBox="0 0 24 24" fill="#6B4226" aria-hidden="true">
                  <path d="M9.8 17.2V5.8L19.4 3.8V15.2" fill="none" stroke="#6B4226" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  <ellipse cx="7.2" cy="17.6" rx="3.5" ry="2.9" />
                  <ellipse cx="16.8" cy="15.6" rx="3.5" ry="2.9" />
                </svg>
                <div className="pm-toggle-label-group">
                  <span className="pm-toggle-label">Music:</span>
                  <span className="pm-toggle-state">{musicEnabled ? 'ON' : 'OFF'}</span>
                </div>
                <button
                  className={`pm-switch ${musicEnabled ? 'pm-switch-on' : 'pm-switch-off'}`}
                  onClick={toggleMusic}
                  aria-label={`Music ${musicEnabled ? 'On' : 'Off'}`}
                >
                  <span className="pm-switch-thumb" />
                </button>
              </div>
            </div>

            {/* ── 4 Large 3D Candy Action Buttons ── */}
            <div className="pm-btn-stack">
              {/* Resume Game — Purple */}
              <button
                className="pm-action-btn pm-btn-purple"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setShowPauseModal(false);
                }}
              >
                <span className="pm-btn-gloss" aria-hidden="true" />
                <svg viewBox="0 0 24 24" className="pm-btn-icon" aria-hidden="true">
                  <path d="M7.5 4.5L19 12L7.5 19.5Z" fill="#FFF" stroke="#FFF" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                <span className="pm-btn-label">Resume Game</span>
              </button>

              {/* Restart Level — Orange */}
              <button
                className="pm-action-btn pm-btn-orange"
                onClick={() => {
                  setShowPauseModal(false);
                  handleConfirmRestart();
                }}
              >
                <span className="pm-btn-gloss" aria-hidden="true" />
                <svg viewBox="0 0 24 24" className="pm-btn-icon" aria-hidden="true">
                  <path d="M5.5 12.4A7 7 0 1 1 15.5 18.5" fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M0 0L-5-3.5L-5 3.5Z" transform="translate(15.5 18.5) rotate(150)" fill="#FFF" />
                </svg>
                <span className="pm-btn-label">Restart Level</span>
              </button>

              {/* Level Selection — Blue */}
              <button
                className="pm-action-btn pm-btn-blue"
                onClick={() => {
                  playTapSound(soundEnabled);
                  navigate('/levels');
                }}
              >
                <span className="pm-btn-gloss" aria-hidden="true" />
                <svg viewBox="0 0 24 24" className="pm-btn-icon" aria-hidden="true">
                  <rect x="3.8" y="3.8" width="7" height="7" rx="2" fill="#FFF" />
                  <rect x="13.2" y="3.8" width="7" height="7" rx="2" fill="#FFF" />
                  <rect x="3.8" y="13.2" width="7" height="7" rx="2" fill="#FFF" />
                  <rect x="13.2" y="13.2" width="7" height="7" rx="2" fill="#FFF" />
                </svg>
                <span className="pm-btn-label">Level Selection</span>
              </button>

              {/* Main Menu — Green */}
              <button
                className="pm-action-btn pm-btn-green"
                onClick={() => {
                  playTapSound(soundEnabled);
                  navigate('/');
                }}
              >
                <span className="pm-btn-gloss" aria-hidden="true" />
                <svg viewBox="0 0 24 24" className="pm-btn-icon" aria-hidden="true">
                  <path d="M12 3.2L20.8 11H18V20.4H13.6V15H10.4V20.4H6V11H3.2Z" fill="#FFF" stroke="#FFF" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
                <span className="pm-btn-label">Main Menu</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Time-out panel: covers the board, so the puzzle is unreachable */}
      {isFailed && (
        <LevelFailedOverlay
          levelId={numLevelId}
          onRetry={() => {
            /* An empty tank cannot fund another attempt, and the failure screen
               stays free of heart copy — Home is where the countdown lives.
               Only the timed mode spends hearts, so only it can run out. */
            if (timerEnabled && !hasHearts) {
              playTapSound(soundEnabled);
              navigate('/');
              return;
            }
            handleConfirmRestart();
          }}
          onHome={() => {
            playTapSound(soundEnabled);
            navigate('/');
          }}
        />
      )}
    </div>
  );
};

export default GameplayScreen;
