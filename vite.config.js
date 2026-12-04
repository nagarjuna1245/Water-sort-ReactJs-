import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    /* React and the router change far less often than the game does. Splitting
       them into their own chunk means an app update invalidates only the game
       code, so a phone that already has the framework re-downloads the part that
       actually changed.

       The screens are NOT code-split, and for this app that is the right call:
       they are static imports in App.jsx, so no navigation ever waits on a
       network round trip. The offline Android build ships every screen in one
       bundle anyway — splitting it would only add a fetch between taps.
       src/utils/routeLoaders.js is the leftover shim of that decision. */
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
  server: {
    port: 5173,
    host: true,
    warmup: {
      clientFiles: [
        './src/main.jsx',
        './src/App.jsx',
        './src/screens/HomeScreen.jsx',
        './src/screens/LevelSelectScreen.jsx',
        './src/screens/GameplayScreen.jsx',
        './src/screens/LevelCompleteScreen.jsx',
        './src/screens/InstructionsScreen.jsx',
        './src/screens/ShopBottlesScreen.jsx',
        './src/screens/ShopTubesScreen.jsx',
        './src/screens/DailyRewardsScreen.jsx',
        './src/screens/SettingsScreen.jsx',
        './src/screens/ProfileScreen.jsx',
      ],
    },
  },
})
