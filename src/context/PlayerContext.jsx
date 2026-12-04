import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { updateAmbientMusic } from '../utils/audio';

const STORAGE_KEY = 'water_sort_player_data_v2';

const dayString = (offsetDays = 0) => {
  const now = new Date();
  if (offsetDays) now.setDate(now.getDate() + offsetDays);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalDateString = () => dayString(0);

/**
 * A day counts as played the moment the player opens a level, so the streak
 * moves during play instead of waiting for a win or a reward claim. A gap of
 * more than one day restarts it; yesterday keeps it running.
 */
const touchStreak = (streak, today = getLocalDateString()) => {
  if (streak.lastActiveDate === today) return streak;
  const carried = streak.lastActiveDate === dayString(-1) ? streak.currentStreak : 0;
  const currentStreak = carried + 1;
  return {
    currentStreak,
    bestStreak: Math.max(streak.bestStreak, currentStreak),
    lastActiveDate: today,
  };
};

const DEFAULT_STATE = {
  coins: 250,
  profile: {
    name: 'Water Sort Master',
    avatar: 'a01',
  },
  unlockedLevels: {
    normal: [1, 2, 3, 4, 5, 6],
    hard: [1],
  },
  completedLevels: {
    normal: [],
    hard: [],
  },
  levelStars: {
    normal: {},
    hard: {},
  },
  bestMoves: {
    normal: {},
    hard: {},
  },
  currentDifficulty: 'normal',
  currentTheme: 'Classic',
  ownedThemes: ['Classic'],
  currentBottle: 'default',
  ownedBottles: ['default'],
  currentTube: 'default',
  ownedTubes: ['default'],
  containerType: 'bottle', // 'tube' | 'bottle'
  soundEnabled: true,
  musicEnabled: true,
  timerEnabled: false,
  hintCount: 5,
  statistics: {
    levelsStarted: { normal: [], hard: [] },
    totalMoves: 0,
    totalHintsUsed: 0,
    totalUndos: 0,
  },
  dailyChallenges: {
    lastDate: '',
    levelsCompletedToday: 0,
    movesUnder15Achieved: false,
    completedLevel5Today: false,
    adWatchedToday: false,
    claimed: {},
  },
  dailyRewards: {
    claimedDays: [],
    lastClaimDate: '',
  },
  boosters: 0,
  undos: 0,
  chests: 0,
  streak: {
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: '',
  },
  achievements: {
    firstWin: false,
    tenLevels: false,
    fiftyLevels: false,
    hundredLevels: false,
    perfectSort: false,
    twentyStreak: false,
  },
};

const DIFFS = ['normal', 'hard'];

const uniqueIds = (ids) =>
  [...new Set((ids || []).map(Number).filter((n) => Number.isFinite(n) && n > 0))];

/**
 * Older saves kept raw "levels played / total wins" counters that ticked on every
 * remount, so the profile could never agree with the per-level records. The played
 * set replaces them: a level counts once, ever.
 */
const migrateStatistics = (saved, completedLevels) => ({
  totalMoves: saved.totalMoves || 0,
  totalHintsUsed: saved.totalHintsUsed || 0,
  totalUndos: saved.totalUndos || 0,
  levelsStarted: Object.fromEntries(
    DIFFS.map((key) => [key, uniqueIds(saved.levelsStarted?.[key] ?? completedLevels?.[key])])
  ),
});

/**
 * No screen writes currentDifficulty, so a save can point at a track the player
 * never played — and then the level map reads that empty track and shows earned
 * stars as blank and reached levels as locked. Follow the track that has
 * progress instead of the flag.
 */
const resolveDifficulty = (parsed) => {
  const scored = (key) =>
    (parsed.completedLevels?.[key]?.length || 0) +
    Object.keys(parsed.levelStars?.[key] || {}).length;
  const stored = parsed.currentDifficulty === 'hard' ? 'hard' : 'normal';
  if (scored(stored) > 0) return stored;
  const other = stored === 'hard' ? 'normal' : 'hard';
  return scored(other) > 0 ? other : 'normal';
};

const loadSavedData = () => {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    const completedLevels = { ...DEFAULT_STATE.completedLevels, ...(parsed.completedLevels || {}) };
    const safeCoins = Number.isFinite(parsed.coins) && parsed.coins >= 0 ? Math.floor(parsed.coins) : DEFAULT_STATE.coins;
    const safeHintCount = Number.isFinite(parsed.hintCount) && parsed.hintCount >= 0 ? Math.floor(parsed.hintCount) : DEFAULT_STATE.hintCount;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      coins: safeCoins,
      hintCount: safeHintCount,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
      unlockedLevels: { ...DEFAULT_STATE.unlockedLevels, ...(parsed.unlockedLevels || {}) },
      completedLevels,
      levelStars: { ...DEFAULT_STATE.levelStars, ...(parsed.levelStars || {}) },
      bestMoves: { ...DEFAULT_STATE.bestMoves, ...(parsed.bestMoves || {}) },
      statistics: migrateStatistics(parsed.statistics || {}, completedLevels),
      dailyChallenges: { ...DEFAULT_STATE.dailyChallenges, ...(parsed.dailyChallenges || {}) },
      dailyRewards: { ...DEFAULT_STATE.dailyRewards, ...(parsed.dailyRewards || {}) },
      streak: { ...DEFAULT_STATE.streak, ...(parsed.streak || {}) },
      achievements: { ...DEFAULT_STATE.achievements, ...(parsed.achievements || {}) },
      containerType: parsed.containerType === 'tube' && parsed.currentTube && parsed.currentTube !== 'default' ? 'tube' : 'bottle',
      currentDifficulty: resolveDifficulty(parsed),
    };
  } catch (err) {
    console.warn('Failed to parse localStorage data, safely restoring default state:', err);
    return DEFAULT_STATE;
  }
};

const PlayerContext = createContext(null);

/**
 * Level curve: the first step costs 100 XP and every one after it 60 more, so
 * early progress comes fast and later levels take real play to earn.
 */
const MAX_LEVEL = 99;
const levelFromXp = (xp) => {
  let level = 1;
  let need = 100;
  let rest = Math.max(0, Math.floor(xp));
  while (level < MAX_LEVEL && rest >= need) {
    rest -= need;
    level += 1;
    need += 60;
  }
  return level;
};

export const PlayerProvider = ({ children }) => {
  const [data, setData] = useState(loadSavedData);

  // Sync state to LocalStorage. Debounced: a pour writes several times per
  // second, and each write used to stringify + persist the entire save.
  const dataRef = useRef(data);
  const pendingRef = useRef(null);

  const persistNow = useCallback(() => {
    pendingRef.current = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataRef.current));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }, []);

  useEffect(() => {
    dataRef.current = data;
    if (pendingRef.current) return;
    pendingRef.current = setTimeout(persistNow, 250);
  }, [data, persistNow]);

  useEffect(() => {
    const flush = () => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current);
        persistNow();
      }
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    window.addEventListener('pause', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('pause', flush);
      flush();
    };
  }, [persistNow]);

  // Ambient music controller
  useEffect(() => {
    updateAmbientMusic(data.musicEnabled);
  }, [data.musicEnabled]);

  // Check and process daily challenge reset, weekly reward cycle reset, and streak
  useEffect(() => {
    const syncDailyState = () => {
      const today = getLocalDateString();
      setData(prev => {
        let next = { ...prev };
        let updated = false;

        if (prev.dailyChallenges.lastDate !== today) {
          // Date changed! Reset daily challenges
          next.dailyChallenges = {
            lastDate: today,
            levelsCompletedToday: 0,
            movesUnder15Achieved: false,
            completedLevel5Today: false,
            adWatchedToday: false,
            claimed: {},
          };
          updated = true;
        }

        // After 7 days (1 week), reset the cycle on the next day to start from Day 1
        if ((prev.dailyRewards?.claimedDays?.length || 0) >= 7 && prev.dailyRewards?.lastClaimDate !== today) {
          next.dailyRewards = {
            ...prev.dailyRewards,
            claimedDays: [],
          };
          updated = true;
        }

        // A gap of more than one day breaks the run, so the next play restarts at 1.
        if (prev.streak.lastActiveDate
          && prev.streak.lastActiveDate !== today
          && prev.streak.lastActiveDate !== dayString(-1)) {
          next.streak = { ...prev.streak, currentStreak: 0 };
          updated = true;
        }

        return updated ? next : prev;
      });
    };

    syncDailyState();
    const intervalId = setInterval(syncDailyState, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncDailyState();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const addCoins = useCallback((amount) => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return;
    setData(prev => ({
      ...prev,
      coins: Math.max(0, Math.floor((Number.isFinite(prev.coins) ? prev.coins : 0) + val))
    }));
  }, []);

  const spendCoins = useCallback((amount) => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return;
    setData(prev => ({
      ...prev,
      coins: Math.max(0, Math.floor((Number.isFinite(prev.coins) ? prev.coins : 0) - val))
    }));
  }, []);

  const setProfileName = useCallback((name) => {
    const clean = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (!clean) return;
    setData(prev => (
      prev.profile.name === clean
        ? prev
        : { ...prev, profile: { ...prev.profile, name: clean } }
    ));
  }, []);

  const setProfileAvatar = useCallback((avatarId) => {
    setData(prev => (
      prev.profile.avatar === avatarId
        ? prev
        : { ...prev, profile: { ...prev.profile, avatar: avatarId } }
    ));
  }, []);

  const recordLevelStart = useCallback((difficulty, levelId) => {
    const diffKey = difficulty === 'hard' ? 'hard' : 'normal';
    const numId = parseInt(levelId, 10);
    if (!Number.isFinite(numId)) return;
    setData(prev => {
      const cur = prev.statistics.levelsStarted?.[diffKey] || [];
      const streak = touchStreak(prev.streak);
      const streakChanged = streak !== prev.streak;
      if (cur.includes(numId) && !streakChanged) return prev;
      return {
        ...prev,
        streak,
        statistics: {
          ...prev.statistics,
          levelsStarted: cur.includes(numId)
            ? prev.statistics.levelsStarted
            : { ...prev.statistics.levelsStarted, [diffKey]: [...cur, numId] },
        },
      };
    });
  }, []);

  const recordMove = useCallback(() => {
    setData(prev => ({
      ...prev,
      statistics: {
        ...prev.statistics,
        totalMoves: prev.statistics.totalMoves + 1
      }
    }));
  }, []);

  const recordUndo = useCallback(() => {
    setData(prev => ({
      ...prev,
      statistics: {
        ...prev.statistics,
        totalUndos: prev.statistics.totalUndos + 1
      }
    }));
  }, []);

  const useHint = useCallback(() => {
    let success = false;
    setData(prev => {
      if (prev.hintCount <= 0) return prev;
      success = true;
      return {
        ...prev,
        hintCount: prev.hintCount - 1,
        statistics: {
          ...prev.statistics,
          totalHintsUsed: prev.statistics.totalHintsUsed + 1
        }
      };
    });
    return success;
  }, []);

  const completeLevel = useCallback(({ difficulty = 'normal', levelId, moves, stars }) => {
    const numId = parseInt(levelId, 10);
    const nextId = numId + 1;
    const today = getLocalDateString();

    setData(prev => {
      const diffKey = difficulty === 'hard' ? 'hard' : 'normal';

      // 1. Unlocked levels
      const curUnlocked = prev.unlockedLevels[diffKey] || [1];
      const nextUnlocked = curUnlocked.includes(nextId) ? curUnlocked : [...curUnlocked, nextId];

      // 2. Completed levels
      const curCompleted = prev.completedLevels[diffKey] || [];
      const nextCompleted = curCompleted.includes(numId) ? curCompleted : [...curCompleted, numId];

      // 3. Stars (store best)
      const prevStars = prev.levelStars[diffKey]?.[numId] || 0;
      const bestStars = Math.max(prevStars, stars);
      const nextStarsObj = {
        ...prev.levelStars[diffKey],
        [numId]: bestStars
      };

      // 4. Best moves
      const prevBestMoves = prev.bestMoves[diffKey]?.[numId];
      const nextBestMoves = prevBestMoves ? Math.min(prevBestMoves, moves) : moves;
      const nextBestMovesObj = {
        ...prev.bestMoves[diffKey],
        [numId]: nextBestMoves
      };

      // 5. Total completed count across difficulties
      const totalCompletedCount = (nextCompleted.length) + (prev.completedLevels[diffKey === 'normal' ? 'hard' : 'normal']?.length || 0);

      // 6. Streak update
      const nextStreak = touchStreak(prev.streak, today);

      // 7. Achievements check
      const nextAchievements = {
        ...prev.achievements,
        firstWin: true,
        tenLevels: prev.achievements.tenLevels || totalCompletedCount >= 10,
        fiftyLevels: prev.achievements.fiftyLevels || totalCompletedCount >= 50,
        hundredLevels: prev.achievements.hundredLevels || totalCompletedCount >= 100,
        perfectSort: prev.achievements.perfectSort || stars === 3,
        twentyStreak: prev.achievements.twentyStreak || nextStreak.bestStreak >= 20,
      };

      // 8. Daily challenge progress
      const dailyLevels = prev.dailyChallenges.lastDate === today 
        ? prev.dailyChallenges.levelsCompletedToday + 1 
        : 1;
      const movesUnder15 = prev.dailyChallenges.movesUnder15Achieved || (moves < 15);
      const completedLvl5 = prev.dailyChallenges.completedLevel5Today || (numId === 5);

      const nextDaily = {
        ...prev.dailyChallenges,
        lastDate: today,
        levelsCompletedToday: dailyLevels,
        movesUnder15Achieved: movesUnder15,
        completedLevel5Today: completedLvl5,
      };

      // 9. A won level has by definition been played.
      const curStarted = prev.statistics.levelsStarted?.[diffKey] || [];
      const nextStarted = curStarted.includes(numId) ? curStarted : [...curStarted, numId];

      const baseReward = 50;
      const starBonus = stars >= 3 ? 25 : stars === 2 ? 10 : 0;
      const totalCoinReward = baseReward + starBonus;

      return {
        ...prev,
        coins: Math.max(0, Math.floor((Number.isFinite(prev.coins) ? prev.coins : 0) + totalCoinReward)),
        unlockedLevels: {
          ...prev.unlockedLevels,
          [diffKey]: nextUnlocked
        },
        completedLevels: {
          ...prev.completedLevels,
          [diffKey]: nextCompleted
        },
        levelStars: {
          ...prev.levelStars,
          [diffKey]: nextStarsObj
        },
        bestMoves: {
          ...prev.bestMoves,
          [diffKey]: nextBestMovesObj
        },
        statistics: {
          ...prev.statistics,
          levelsStarted: {
            ...prev.statistics.levelsStarted,
            [diffKey]: nextStarted,
          },
        },
        dailyChallenges: nextDaily,
        streak: nextStreak,
        achievements: nextAchievements,
      };
    });
  }, []);

  const buyTheme = useCallback((themeId, price) => {
    setData(prev => {
      if (prev.coins < price) return prev;
      return {
        ...prev,
        coins: prev.coins - price,
        ownedThemes: prev.ownedThemes.includes(themeId) ? prev.ownedThemes : [...prev.ownedThemes, themeId],
        currentTheme: themeId,
      };
    });
  }, []);

  const equipTheme = useCallback((themeId) => {
    setData(prev => ({
      ...prev,
      currentTheme: themeId
    }));
  }, []);

  const buyBottle = useCallback((bottleSkin, price) => {
    setData(prev => {
      if (prev.coins < price) return prev;
      const skinKey = bottleSkin.toLowerCase();
      const nextOwned = prev.ownedBottles.some(b => b.toLowerCase() === skinKey)
        ? prev.ownedBottles
        : [...prev.ownedBottles, skinKey];
      return {
        ...prev,
        coins: prev.coins - price,
        ownedBottles: nextOwned,
        currentBottle: skinKey,
        containerType: 'bottle',
      };
    });
  }, []);

  const equipBottle = useCallback((bottleSkin) => {
    setData(prev => ({
      ...prev,
      currentBottle: bottleSkin.toLowerCase(),
      containerType: 'bottle',
    }));
  }, []);

  const buyTube = useCallback((tubeStyle, price) => {
    setData(prev => {
      if (prev.coins < price) return prev;
      const styleKey = tubeStyle.toLowerCase();
      const nextOwned = prev.ownedTubes.some(t => t.toLowerCase() === styleKey)
        ? prev.ownedTubes
        : [...prev.ownedTubes, styleKey];
      return {
        ...prev,
        coins: prev.coins - price,
        ownedTubes: nextOwned,
        currentTube: styleKey,
        containerType: 'tube',
      };
    });
  }, []);

  const equipTube = useCallback((tubeStyle) => {
    setData(prev => ({
      ...prev,
      currentTube: tubeStyle.toLowerCase(),
      containerType: 'tube',
    }));
  }, []);

  const setContainerType = useCallback((type) => {
    setData(prev => ({
      ...prev,
      containerType: type === 'bottle' ? 'bottle' : 'tube',
    }));
  }, []);

  const claimDailyLoginReward = useCallback(() => {
    const today = getLocalDateString();
    setData(prev => {
      if (prev.dailyRewards.lastClaimDate === today) return prev;
      const stored = prev.dailyRewards.claimedDays || [];
      const claimedDays = stored.length >= 7 ? [] : stored;
      const day = claimedDays.length + 1;

      const next = {
        ...prev,
        dailyRewards: {
          claimedDays: [...claimedDays, day],
          lastClaimDate: today,
        },
        streak: touchStreak(prev.streak, today),
      };
      if (day === 1) next.coins = prev.coins + 50;
      if (day === 2) next.boosters = (prev.boosters || 0) + 1;
      if (day === 3) next.hintCount = prev.hintCount + 1;
      if (day === 4) next.coins = prev.coins + 75;
      if (day === 5) next.undos = (prev.undos || 0) + 1;
      if (day === 6) next.coins = prev.coins + 100;
      if (day === 7) next.chests = (prev.chests || 0) + 1;
      return next;
    });
  }, []);

  const watchAdDaily = useCallback(() => {
    setData(prev => {
      if (prev.dailyChallenges.adWatchedToday) return prev;
      return {
        ...prev,
        coins: prev.coins + 50,
        dailyChallenges: {
          ...prev.dailyChallenges,
          adWatchedToday: true,
        }
      };
    });
  }, []);

  const setDifficulty = useCallback((diff) => {
    setData(prev => ({
      ...prev,
      currentDifficulty: diff === 'hard' ? 'hard' : 'normal'
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setData(prev => ({
      ...prev,
      soundEnabled: !prev.soundEnabled
    }));
  }, []);

  const toggleMusic = useCallback(() => {
    setData(prev => ({
      ...prev,
      musicEnabled: !prev.musicEnabled
    }));
  }, []);

  const toggleTimer = useCallback(() => {
    setData(prev => ({
      ...prev,
      timerEnabled: !prev.timerEnabled
    }));
  }, []);

  /**
   * Refreshes the streak for today without requiring a level start.
   * Call this when opening any screen that displays the streak so it
   * always reflects the real current day.
   */
  const touchStreakNow = useCallback(() => {
    const today = getLocalDateString();
    setData(prev => {
      const next = touchStreak(prev.streak, today);
      if (next === prev.streak) return prev;
      return { ...prev, streak: next };
    });
  }, []);

  /**
   * Every profile number derives from the per-level records, so the screen cannot
   * disagree with itself the way the old additive counters did.
   */
  const stats = useMemo(() => {
    const completed = {
      normal: new Set(uniqueIds(data.completedLevels.normal)),
      hard: new Set(uniqueIds(data.completedLevels.hard)),
    };
    const played = {
      normal: new Set(uniqueIds(data.statistics.levelsStarted?.normal)),
      hard: new Set(uniqueIds(data.statistics.levelsStarted?.hard)),
    };
    completed.normal.forEach((id) => played.normal.add(id));
    completed.hard.forEach((id) => played.hard.add(id));

    const levelsCompleted = completed.normal.size + completed.hard.size;
    const levelsPlayed = played.normal.size + played.hard.size;
    /* The level map's frontier: the highest tile the player can open. The profile
       quotes the same number so the two screens can never disagree. */
    const highestLevel = Math.max(
      1,
      ...DIFFS.map((key) => (data.unlockedLevels[key] || []).reduce((m, n) => Math.max(m, Number(n) || 0), 0))
    );
    const starTotals = DIFFS.flatMap((key) => Object.values(data.levelStars[key] || {}).map((n) => Number(n) || 0));
    const starsEarned = starTotals.reduce((sum, n) => sum + n, 0);
    const totalMoves = data.statistics.totalMoves || 0;
    const xp = levelsCompleted * 100 + starsEarned * 25 + totalMoves;

    return {
      levelsCompleted,
      levelsPlayed,
      highestLevel,
      starsEarned,
      perfectLevels: starTotals.filter((n) => n === 3).length,
      winRate: levelsPlayed > 0 ? Math.round((levelsCompleted / levelsPlayed) * 100) : 0,
      totalMoves,
      totalHintsUsed: data.statistics.totalHintsUsed || 0,
      totalUndos: data.statistics.totalUndos || 0,
      xp,
      level: levelFromXp(xp),
    };
  }, [data.completedLevels, data.levelStars, data.statistics, data.unlockedLevels]);

  const contextValue = useMemo(() => ({
    ...data,
    stats,
    addCoins,
    spendCoins,
    setProfileName,
    setProfileAvatar,
    recordLevelStart,
    recordMove,
    recordUndo,
    useHint,
    completeLevel,
    buyTheme,
    equipTheme,
    buyBottle,
    equipBottle,
    buyTube,
    equipTube,
    setContainerType,
    claimDailyLoginReward,
    watchAdDaily,
    setDifficulty,
    toggleSound,
    toggleMusic,
    toggleTimer,
    touchStreakNow,
  }), [
    data,
    stats,
    addCoins,
    spendCoins,
    setProfileName,
    setProfileAvatar,
    recordLevelStart,
    recordMove,
    recordUndo,
    useHint,
    completeLevel,
    buyTheme,
    equipTheme,
    buyBottle,
    equipBottle,
    buyTube,
    equipTube,
    setContainerType,
    claimDailyLoginReward,
    watchAdDaily,
    setDifficulty,
    toggleSound,
    toggleMusic,
    toggleTimer,
    touchStreakNow,
  ]);

  return (
    <PlayerContext.Provider value={contextValue}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
