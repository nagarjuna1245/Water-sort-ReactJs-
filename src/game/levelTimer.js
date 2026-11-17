/**
 * LEVEL TIMER — TIME BUDGET & FORMATTING
 *
 * The clock is budgeted per *expected move*, so a bigger puzzle always gets more
 * absolute time while becoming proportionally tighter: the seconds allowed for
 * each par move shrink as the difficulty tier climbs. Nothing keys off the level
 * number alone, which keeps the curve valid for the procedurally generated
 * levels past 50 too.
 */

/** Seconds granted for each move the puzzle is expected to take. */
const SECONDS_PER_MOVE = {
  BEGINNER: 9,
  EASY: 8,
  NORMAL: 7,
  MEDIUM: 6.5,
  HARD: 6,
  VERY_HARD: 5.5,
  EXPERT: 5,
  MASTER: 4.6,
  INFINITE: 4.2,
};

/** Extra seconds per spare bottle: shuffling needs thinking time, not moves. */
const SECONDS_PER_EMPTY_TUBE = 5;

/** Hard mode runs the same puzzles tighter. */
const HARD_FACTOR = 0.88;

const MIN_SECONDS = 60;
const MAX_SECONDS = 600;

/** Urgency bands, in seconds remaining. */
export const WARN_SECONDS = 30;
export const LOW_SECONDS = 10;
export const CRITICAL_SECONDS = 5;

export const getLevelTimeLimit = (level = {}) => {
  const parMoves = Math.max(1, level.parMoves || 12);
  const perMove = SECONDS_PER_MOVE[level.difficultyName] ?? 7;
  const emptyTubes = Math.max(0, level.emptyTubes ?? 0);
  const factor = level.difficulty === 'hard' ? HARD_FACTOR : 1;
  const seconds = Math.round((parMoves * perMove + emptyTubes * SECONDS_PER_EMPTY_TUBE) * factor);
  return Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, seconds));
};

export const formatCountdown = (secondsRemaining) => {
  const total = Math.max(0, Math.ceil(secondsRemaining));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};

/** 'normal' | 'warn' | 'low' | 'critical' — drives the capsule skin. */
export const urgencyOf = (secondsRemaining) => {
  if (secondsRemaining <= CRITICAL_SECONDS) return 'critical';
  if (secondsRemaining <= LOW_SECONDS) return 'low';
  if (secondsRemaining <= WARN_SECONDS) return 'warn';
  return 'normal';
};
