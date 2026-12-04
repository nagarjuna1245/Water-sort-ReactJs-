/**
 * Hearts live on their own storage key so the existing player blob is never
 * touched, and on their own wall-clock schedule: `nextHeartAt` is an absolute
 * timestamp, so closing the tab, sleeping the device or refreshing the page
 * cannot cheat, delay or reset a regeneration.
 */

export const MAX_HEARTS = 5;

const STORAGE_KEY = 'waterSortHearts';

const toInt = (value, fallback) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? n : fallback;
};

/**
 * The refill ladder, in minutes measured from the moment the tank hits zero:
 * 1 heart at 2, 2 hearts at 5, 3 at 11, 4 at 17 and a full tank at 30. Every
 * later step is the gap between two rungs, so refilling from 4 takes 13 minutes,
 * from 3 takes 6, from 2 takes 6, from 1 takes 3 and from empty takes 2.
 */
export const HEART_REGEN_MINUTES = [2, 5, 11, 17, 30];

/** How long the next heart (the one after `hearts`) takes, in ms. */
export const regenDelay = (hearts) => {
  const at = Math.min(Math.max(toInt(hearts, 0), 0), MAX_HEARTS - 1);
  const minutes = HEART_REGEN_MINUTES[at] - (at === 0 ? 0 : HEART_REGEN_MINUTES[at - 1]);
  return minutes * 60 * 1000;
};

/**
 * Catch a schedule up to `now`: every whole interval that elapsed while the app
 * was away credits one heart, each at its own step of the ladder, capped at the
 * maximum. The timer only ever draws this number — it is never the source of
 * truth.
 */
export const resolveHearts = (state, now = Date.now()) => {
  const start = Math.min(MAX_HEARTS, Math.max(0, toInt(state?.hearts, MAX_HEARTS)));
  if (start >= MAX_HEARTS) return { hearts: MAX_HEARTS, nextHeartAt: null };

  let hearts = start;
  let nextHeartAt = Number(state?.nextHeartAt);
  if (!Number.isFinite(nextHeartAt)) nextHeartAt = now + regenDelay(hearts);

  while (hearts < MAX_HEARTS && now >= nextHeartAt) {
    hearts += 1;
    nextHeartAt += regenDelay(hearts);
  }

  return hearts >= MAX_HEARTS
    ? { hearts: MAX_HEARTS, nextHeartAt: null }
    : { hearts, nextHeartAt };
};

/**
 * Spend one heart. Every step of the ladder is measured from the moment the
 * heart was lost, so the countdown always shows the wait for the next one.
 */
export const spendHeart = (state, now = Date.now()) => {
  const settled = resolveHearts(state, now);
  if (settled.hearts <= 0) return settled;
  const hearts = settled.hearts - 1;
  return { hearts, nextHeartAt: now + regenDelay(hearts) };
};

export const msUntilNextHeart = ({ hearts, nextHeartAt }, now = Date.now()) => {
  if (hearts >= MAX_HEARTS || !Number.isFinite(nextHeartAt)) return null;
  return Math.max(0, nextHeartAt - now);
};

/** MM:SS while a refill is under an hour away, HH:MM:SS above it. */
export const formatCountdown = (ms) => {
  const total = Math.max(0, Math.ceil((ms ?? 0) / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
};

export const loadHearts = () => {
  if (typeof window === 'undefined') return { hearts: MAX_HEARTS, nextHeartAt: null };
  let saved = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (err) {
    console.warn('Hearts save unreadable, starting with a full tank:', err);
  }
  return resolveHearts(saved);
};

export const saveHearts = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Hearts save failed:', err);
  }
};
