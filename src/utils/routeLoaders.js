/**
 * All screens are loaded in-memory in App.jsx for instant sub-70ms navigation.
 * Route loaders resolve immediately without network or chunk latency.
 */
export const loadLevelSelect = () => Promise.resolve();
export const loadGameplay = () => Promise.resolve();
export const loadLevelComplete = () => Promise.resolve();
export const loadInstructions = () => Promise.resolve();
export const loadShopBottles = () => Promise.resolve();
export const loadShopTubes = () => Promise.resolve();
export const loadDailyRewards = () => Promise.resolve();
export const loadSettings = () => Promise.resolve();
export const loadProfile = () => Promise.resolve();
