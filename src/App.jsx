import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { HeartsProvider } from './context/HeartsContext';
import { initAdaptivePerformance } from './utils/performanceController';
import { watchPageVisibility } from './utils/visibility';
import HomeScreen from './screens/HomeScreen';
import LevelSelectScreen from './screens/LevelSelectScreen';
import GameplayScreen from './screens/GameplayScreen';
import LevelCompleteScreen from './screens/LevelCompleteScreen';
import InstructionsScreen from './screens/InstructionsScreen';
import ShopBottlesScreen from './screens/ShopBottlesScreen';
import ShopTubesScreen from './screens/ShopTubesScreen';
import DailyRewardsScreen from './screens/DailyRewardsScreen';
import SettingsScreen from './screens/SettingsScreen';
import ProfileScreen from './screens/ProfileScreen';

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ 
          padding: '40px', 
          textAlign: 'center', 
          fontFamily: 'Inter, sans-serif',
          color: '#333'
        }}>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.toString()}</p>
          <button 
            onClick={() => window.location.reload()}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              background: '#635BFF',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Reload App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

/* Lightweight theme→background map. Only the bg color is needed at the app shell
   level. The full THEMES_CATALOG (20 KB, 40 themes + 40 bottles + 40 tubes) is
   loaded only when the shop screens actually need it. */
const THEME_BG = {
  Classic:'#F8FAFF',Forest:'#F0FDF4',Ocean:'#F0F9FF',Sunset:'#FFF7ED',
  Space:'#FAF5FF',Winter:'#F8FAFC',Sakura:'#FFF1F2',Desert:'#FEFCE8',
  Emerald:'#ECFDF5',Amethyst:'#F5F3FF',Ruby:'#FFF1F2',Sapphire:'#EFF6FF',
  Amber:'#FFFBEB',Coral:'#FFF5F5',Lavender:'#FDF4FF',Mint:'#F0FDFA',
  Lemon:'#FEFCE8',Volcano:'#FFF1F1',Cyberpunk:'#FAF5FF',Matcha:'#F7FEE7',
  Peach:'#FFF7ED',Aurora:'#F0FDF4',Midnight:'#F1F5F9',Gold:'#FFFBEB',
  Galaxy:'#FAF5FF',Oasis:'#F0FDFA',Blossom:'#FDF2F8',Monochrome:'#F8FAFC',
  SunsetBeach:'#FFF7ED',Prism:'#F8FAFF',Rainforest:'#F0FDF4',Candy:'#FFF1F2',
  Coffee:'#FEFCE8',Iceberg:'#F0F9FF',Velvet:'#FAF5FF',Autumn:'#FFF7ED',
  Lagoon:'#ECFEFF',Twilight:'#FAF5FF',CosmicRose:'#FFF1F2',Infinity:'#F8FAFF',
};
// Dynamic theme background from inline map
const getThemeBg = (themeId) => THEME_BG[themeId] || '#F8FAFF';

/**
 * The only component that listens to the player context at this level: it owns
 * the shell's background colour and nothing else. Centered Mobile Device Frame
 * (Desktop max width 440px, full viewport on mobile); the active screen arrives
 * as an untouched children element, so a theme or coin change cannot re-render it.
 */
const ThemedViewport = ({ children }) => {
  const { currentTheme } = usePlayer();
  const bg = getThemeBg(currentTheme);
  return (
    <div className="app-container">
      <main className="mobile-device-shell" style={{ backgroundColor: bg }}>
        <div className="mobile-screen-content" style={{ backgroundColor: bg }}>
          {children}
        </div>
      </main>
    </div>
  );
};

const AppShell = () => {
  useEffect(() => {
    const stopAdaptivePerf = initAdaptivePerformance();
    const stopVisibilityWatch = watchPageVisibility();
    return () => {
      stopAdaptivePerf();
      stopVisibilityWatch();
    };
  }, []);

  /* The screen tree is handed in as `children` rather than rendered here, so
     nothing in this component reads the player context. A coin tick or a move
     counter bump repaints the shell's background and stops there — it used to
     re-create <Routes>, which re-rendered the whole active screen, board and
     all, on every single pour. */
  return (
    <ThemedViewport>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/instructions" element={<InstructionsScreen />} />
        <Route path="/levels" element={<LevelSelectScreen />} />
        <Route path="/game/:difficulty/:levelId" element={<GameplayScreen />} />
        <Route path="/complete/:difficulty/:levelId" element={<LevelCompleteScreen />} />
        <Route path="/shop/bottles" element={<ShopBottlesScreen />} />
        <Route path="/shop/tubes" element={<ShopTubesScreen />} />
        <Route path="/rewards" element={<DailyRewardsScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/profile" element={<ProfileScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemedViewport>
  );
};

export const App = () => {
  return (
    <ErrorBoundary>
      <PlayerProvider>
        <HeartsProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </HeartsProvider>
      </PlayerProvider>
    </ErrorBoundary>
  );
};

export default App;
