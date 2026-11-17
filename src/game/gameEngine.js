/**
 * Water Sort Puzzle — Core Game Engine
 * Pure functional game mechanics: move validation, liquid transfer, win checking, and hint generation.
 */

export const MAX_CAPACITY = 4;

/**
 * Checks if a move from source to target is valid according to Water Sort rules:
 * 1. Source is not empty.
 * 2. Destination is not full (< 4).
 * 3. Destination is empty OR top color of destination matches top color of source.
 */
export const canPour = (source, target) => {
  if (!source || source.length === 0) return false;
  if (!target || target.length >= MAX_CAPACITY) return false;
  if (target.length === 0) return true;
  return target[target.length - 1] === source[source.length - 1];
};

/**
 * Calculates how many consecutive units of the same top color can be poured from source to target.
 */
export const calcUnitsToPour = (source, target) => {
  if (!canPour(source, target)) return 0;

  const topColor = source[source.length - 1];
  let consecutive = 0;
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] === topColor) consecutive++;
    else break;
  }

  const availableSpace = MAX_CAPACITY - target.length;
  return Math.min(consecutive, availableSpace);
};

/**
 * Immutably performs a pour move from fromIdx to toIdx on containers array.
 * Returns { nextContainers, transferUnits, color } or null if invalid.
 */
export const executePour = (containers, fromIdx, toIdx) => {
  if (fromIdx === toIdx) return null;
  const source = containers[fromIdx];
  const target = containers[toIdx];

  const units = calcUnitsToPour(source, target);
  if (units <= 0) return null;

  const color = source[source.length - 1];

  // Exactly two glasses change, so exactly two arrays get a new identity. A
  // blanket copy of every bottle handed fresh references to the whole board and
  // forced all twelve-plus canvases to repaint on every single pour.
  const nextContainers = containers.slice();
  nextContainers[fromIdx] = source.slice(0, source.length - units);
  nextContainers[toIdx] = target.concat(new Array(units).fill(color));

  return {
    nextContainers,
    transferUnits: units,
    color,
    fromIdx,
    toIdx,
  };
};

/**
 * Checks if a tube is completed: either completely empty,
 * OR has exactly MAX_CAPACITY units of the identical color.
 */
export const isTubeComplete = (tube) => {
  if (!tube || tube.length === 0) return true;
  if (tube.length !== MAX_CAPACITY) return false;
  const color = tube[0];
  return tube.every(c => c === color);
};

/**
 * Checks if the entire level is solved:
 * Every non-empty container contains only one color and is full (capacity 4). Empty containers are valid.
 */
export const checkPuzzleSolved = (containers) => {
  if (!containers || containers.length === 0) return false;
  for (const tube of containers) {
    if (!isTubeComplete(tube)) return false;
  }
  return true;
};

/**
 * Stable key for a board, so the search below visits each arrangement once.
 */
const canonical = (tubes) => tubes.map(t => t.join(',')).sort().join('|');

/**
 * Search a board for a winning line. Returns
 *   'solved'   — a sequence of legal pours reaches the finished board,
 *   'locked'   — every reachable board was explored and none is finished,
 *   'unproven' — the node budget ran out first.
 *
 * Boards are compared as a multiset of bottles (`canonical`), which is sound
 * because the rules never care which bottle holds what. It also makes pouring a
 * single-color bottle into an empty one a self-evident no-op: the multiset is
 * unchanged, so the search simply ignores it. 'locked' is therefore a real proof,
 * not a guess — only 'unproven' leaves anything open.
 */
export const probeSolvability = (containers, nodeBudget = 4000) => {
  const start = containers.map(t => [...t]);
  const seen = new Set([canonical(start)]);
  const stack = [start];
  let used = 0;

  while (stack.length) {
    if (++used > nodeBudget) return 'unproven';
    const st = stack.pop();
    if (checkPuzzleSolved(st)) return 'solved';

    for (let i = 0; i < st.length; i++) {
      const src = st[i];
      if (src.length === 0 || isTubeComplete(src)) continue;

      for (let j = 0; j < st.length; j++) {
        if (i === j) continue;
        const tgt = st[j];
        if (!canPour(src, tgt)) continue;
        if (calcUnitsToPour(src, tgt) <= 0) continue;

        const next = executePour(st, i, j);
        if (!next) continue;
        const key = canonical(next.nextContainers);
        if (seen.has(key)) continue;
        seen.add(key);
        stack.push(next.nextContainers);
      }
    }
  }
  return 'locked';
};

/**
 * Proven-solvable check used when a level is created, so nothing unplayable ever
 * reaches the player. The generous budget still finishes in a couple of
 * milliseconds on a desktop and only runs once per level generation.
 */
export const isBoardSolvable = (containers, nodeBudget = 200000) =>
  probeSolvability(containers, nodeBudget) === 'solved';

// A hint tap spends coins and must stay responsive, so the guard in findHint
// proves at most this many of the best-ranked moves before it commits.
const HINT_SEARCH_LIMIT = 6;
const HINT_SEARCH_BUDGET = 3000;

/**
 * Finds a recommended valid move from current state (Hint Engine).
 * Prioritizes:
 * 1. Completing a tube of single color.
 * 2. Combining matching colors into non-empty tubes.
 * 3. Pouring into an empty tube only if source is mixed.
 */
export const findHint = (containers) => {
  if (!containers || checkPuzzleSolved(containers)) return null;

  const validMoves = [];

  for (let i = 0; i < containers.length; i++) {
    const src = containers[i];
    if (src.length === 0) continue;
    // If tube is already fully sorted, don't move from it
    if (isTubeComplete(src)) continue;

    for (let j = 0; j < containers.length; j++) {
      if (i === j) continue;
      const tgt = containers[j];

      if (canPour(src, tgt)) {
        const units = calcUnitsToPour(src, tgt);
        const color = src[src.length - 1];

        // How much of the source's top run this move can actually relocate.
        let run = 0;
        for (let k = src.length - 1; k >= 0 && src[k] === color; k--) run++;
        const completesTarget =
          tgt.length + units === MAX_CAPACITY && (tgt.length === 0 || tgt.every(c => c === color));
        const emptiesSource = src.length === units;
        // Filling the last slot of a bottle that still holds other colors below
        // the arriving run jams it: the whole run has to be lifted back out again
        // before that bottle can ever be finished, and the hint then alternates
        // between the two bottles forever.
        const fillsFull = tgt.length + units === MAX_CAPACITY;
        const jamsTarget = fillsFull && tgt.length > 0 && !tgt.every(c => c === color);
        // Leaving half a run behind is the classic hint trap: the same unit is
        // poured straight back on the next tap, so the hint cycles forever
        // between two bottles and never finishes the level.
        const splitsRun = units < run && !completesTarget && !emptiesSource;

        // Quality heuristic:
        let score = 0;

        // Completes the target tube
        if (completesTarget) {
          score += 50;
        }
        // Moving to already matching colors is preferred over pouring into empty
        if (tgt.length > 0) {
          score += 30;
        }
        // Pouring a mono-colored tube into an empty tube is pointless
        const isSrcMono = src.every(c => c === color);
        if (tgt.length === 0 && isSrcMono) {
          score -= 100; // useless move
        }
        if (jamsTarget) {
          score -= 150;
        }
        if (splitsRun) {
          score -= 80;
        }

        // Emptying a tube so it becomes a free buffer
        if (src.length === units) {
          score += 20;
        }

        // Every legal move is kept: the ranking orders them, and the solvability
        // guard below decides. Discarding poor moves here used to leave the hint
        // with an empty list and a fallback that returned the first legal move it
        // found, ignoring quality entirely.
        validMoves.push({ fromIdx: i, toIdx: j, score });
      }
    }
  }

  if (validMoves.length === 0) return null;

  validMoves.sort((a, b) => b.score - a.score);

  // The ranking alone can still put a move first that locks the board, so leading
  // candidates are checked for a winning path and a proven-fatal one is skipped.
  // Checking is capped, so a tap on the hint button stays responsive on a low-end
  // phone; once the cap is hit the next candidate is offered unexamined, which is
  // still better than offering a move already known to lock the board.
  let searches = 0;
  for (const move of validMoves) {
    if (searches < HINT_SEARCH_LIMIT) {
      searches++;
      const poured = executePour(containers, move.fromIdx, move.toIdx);
      if (poured && probeSolvability(poured.nextContainers, HINT_SEARCH_BUDGET) === 'locked') {
        continue;
      }
    }
    return { fromIdx: move.fromIdx, toIdx: move.toIdx };
  }

  // Every candidate was proven fatal: the board is already lost, but a hint that
  // says nothing is worse than one that keeps the player moving.
  return { fromIdx: validMoves[0].fromIdx, toIdx: validMoves[0].toIdx };
};
