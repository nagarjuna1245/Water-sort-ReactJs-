/**
 * Move grading for the live praise popups.
 *
 * Everything is derived from the player's own tempo: how long the gap since the
 * last landed pour was, how many fast moves have chained, and how much water
 * actually moved. No randomness, so the same play always reads the same.
 */

/** A pour landed inside this many ms counts as keeping the pace up. */
export const FAST_MS = 3200;

/** A settled tube holds this many units of one colour. */
const FULL = 4;

export const isTubeComplete = (layers) =>
  Array.isArray(layers) && layers.length === FULL && layers.every((c) => c === layers[0]);

/** Chain grows while the player keeps moving fast; any pause restarts it. */
export const nextStreak = (streak, gapMs) => (gapMs < FAST_MS ? streak + 1 : 1);

/**
 * @returns {{text: string, tier: string}} the word to flash and its colour ramp
 */
export const gradeMove = ({ streak, units, completed, solved }) => {
  if (solved) return { text: 'SOLVED!', tier: 'perfect' };
  if (completed) return { text: 'PERFECT!', tier: 'perfect' };
  if (streak >= 8) return { text: 'UNSTOPPABLE!', tier: 'legend' };
  if (streak >= 5) return { text: 'AMAZING!', tier: 'amazing' };
  if (streak >= 3) return { text: 'GREAT!', tier: 'great' };
  if (streak >= 2) return { text: 'NICE!', tier: 'nice' };
  return units >= 2 ? { text: 'GOOD MOVE!', tier: 'good' } : { text: 'GOOD!', tier: 'good' };
};
