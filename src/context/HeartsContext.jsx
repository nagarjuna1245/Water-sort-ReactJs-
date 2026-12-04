import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  MAX_HEARTS,
  loadHearts,
  resolveHearts,
  saveHearts,
  spendHeart,
} from '../game/hearts';

const HeartsContext = createContext(null);

export const HeartsProvider = ({ children }) => {
  /* Resolved during the first render, so a returning player sees the heart
     count and countdown for the real elapsed time — never a stale number. */
  const [schedule, setSchedule] = useState(loadHearts);
  /* In-memory only: lets Home animate the heart the last loss emptied. */
  const [lossPending, setLossPending] = useState(false);

  useEffect(() => {
    saveHearts(schedule);
  }, [schedule]);

  const settle = useCallback(() => {
    setSchedule((prev) => {
      const next = resolveHearts(prev);
      return next.hearts === prev.hearts && next.nextHeartAt === prev.nextHeartAt
        ? prev
        : next;
    });
  }, []);

  // A tab that was backgrounded (or a device that slept) recalculates on return.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') settle();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [settle]);

  const consumeHeart = useCallback(() => {
    setSchedule((prev) => spendHeart(prev));
    setLossPending(true);
  }, []);

  const clearLossPending = useCallback(() => setLossPending(false), []);

  const value = useMemo(() => ({
    hearts: schedule.hearts,
    maxHearts: MAX_HEARTS,
    nextHeartAt: schedule.nextHeartAt,
    hasHearts: schedule.hearts > 0,
    isFull: schedule.hearts >= MAX_HEARTS,
    lossPending,
    consumeHeart,
    clearLossPending,
    settle,
  }), [schedule, lossPending, consumeHeart, clearLossPending, settle]);

  return <HeartsContext.Provider value={value}>{children}</HeartsContext.Provider>;
};

export const useHearts = () => {
  const context = useContext(HeartsContext);
  if (!context) {
    throw new Error('useHearts must be used within a HeartsProvider');
  }
  return context;
};
