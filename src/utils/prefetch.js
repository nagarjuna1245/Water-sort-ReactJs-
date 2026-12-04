import { useEffect } from 'react';

/**
 * Runs route imports during browser idle time, after the current screen has
 * painted. Nothing here can delay a paint, and a chunk that arrives early
 * simply costs nothing when the player finally taps through.
 *
 * The prefetch is not cancelled when the screen unmounts: a player who moves on
 * usually comes back, and the download is a few tens of kilobytes.
 */
const onIdle = (fn) => {
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(fn, { timeout: 1200 });
  }
  return setTimeout(fn, 200);
};

export const usePrefetchOnIdle = (loaders, deps = []) => {
  useEffect(() => {
    onIdle(() => loaders.forEach((load) => load()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};
