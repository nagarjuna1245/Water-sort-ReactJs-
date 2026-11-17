/**
 * Fast-Tap Touch Utility for Ultra-Responsive Mobile Controls
 * Eliminates the 100-300ms mobile touch-to-click browser delay.
 * 
 * Provides:
 * - Instant execution on pointerup (< 14px tolerance to allow drag-cancellation)
 * - Or instant execution on pointerdown for stationary game pieces (0ms latency)
 * - Safe debounce against duplicate synthetic click events
 * - Full desktop mouse and keyboard accessibility (Enter / Space)
 */

export const fastTap = (callback, { onDown = false, tolerance = 14 } = {}) => {
  if (!callback) return {};

  let startX = 0;
  let startY = 0;
  let isDown = false;
  let lastTriggered = 0;

  const trigger = (e) => {
    const now = Date.now();
    if (now - lastTriggered < 300) return;
    lastTriggered = now;
    callback(e);
  };

  if (onDown) {
    return {
      onPointerDown: (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        trigger(e);
      },
      onClick: (e) => {
        trigger(e);
      },
    };
  }

  return {
    onPointerDown: (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      isDown = true;
      startX = e.clientX;
      startY = e.clientY;
    },
    onPointerUp: (e) => {
      if (!isDown) return;
      isDown = false;
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (dx < tolerance && dy < tolerance) {
        trigger(e);
      }
    },
    onPointerCancel: () => {
      isDown = false;
    },
    onClick: (e) => {
      trigger(e);
    },
  };
};

