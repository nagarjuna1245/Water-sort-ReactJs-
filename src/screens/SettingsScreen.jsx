import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound, playWinSound } from '../utils/audio';
import { useGoBack } from '../utils/navigation';
import settings3dArt from '../assets/settings_3d.jpg';
import capsuleOnImg from '../assets/st_capsule_on.png';
import capsuleOffImg from '../assets/st_capsule_off.png';
import './SettingsScreen.css';

const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', name: 'Português', flag: '🇧🇷' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
];

/**
 * 3D SETTINGS SCREEN
 * Exact 3D master artwork with pixel-perfect overlays,
 * authentic 3D ON/OFF switch capsules, interactive modals,
 * and tactile mobile response.
 */
export const SettingsScreen = () => {
  const navigate = useNavigate();
  const {
    soundEnabled,
    musicEnabled,
    timerEnabled,
    toggleSound,
    toggleMusic,
    toggleTimer,
  } = usePlayer();

  const [activeModal, setActiveModal] = useState(null); // 'language' | 'privacy' | 'about' | null
  const [selectedLang, setSelectedLang] = useState('English');
  const [potionSparkle, setPotionSparkle] = useState(false);

  const tap = () => playTapSound(soundEnabled);
  const handleBack = () => {
    tap();
    navigate('/');
  };

  const handleToggleSound = () => {
    toggleSound();
    playTapSound(!soundEnabled);
  };

  const handleToggleMusic = () => {
    toggleMusic();
    playTapSound(soundEnabled);
  };

  const handleToggleTimer = () => {
    toggleTimer();
    playTapSound(soundEnabled);
  };

  const handlePotionClick = () => {
    playWinSound?.(soundEnabled);
    setPotionSparkle(true);
    setTimeout(() => setPotionSparkle(false), 900);
  };

  return (
    <div className="st3d-root">
      {/* 3D Scene Board Wrapper (strict 587:1024 mobile aspect ratio) */}
      <div className="st3d-board">
        {/* Exact Master 3D Background */}
        <img
          src={settings3dArt}
          alt="Settings"
          className="st3d-bg"
          draggable={false}
        />

        {/* ── TOP NAVIGATION BUTTONS ── */}

        {/* 1. Back Button (← top-left purple circle) */}
        <button
          className="st3d-btn-circle st3d-btn-back"
          onClick={handleBack}
          aria-label="Back"
          type="button"
        />

        {/* 2. Profile Button (top-right purple circle) */}
        <button
          className="st3d-btn-circle st3d-btn-profile"
          onClick={() => { tap(); navigate('/profile'); }}
          aria-label="Player Profile"
          type="button"
        />

        {/* ── 3D TOGGLE SWITCH CAPSULES ── */}

        {/* Toggle 1: Sound Effects (Row 1) */}
        <button
          className="st3d-toggle-capsule st3d-toggle-sound"
          onClick={handleToggleSound}
          aria-label={`Sound Effects: ${soundEnabled ? 'Enabled' : 'Disabled'}`}
          type="button"
        >
          <img
            src={soundEnabled ? capsuleOnImg : capsuleOffImg}
            alt={soundEnabled ? 'ON' : 'OFF'}
          />
        </button>

        {/* Toggle 2: Ambient Music (Row 2) */}
        <button
          className="st3d-toggle-capsule st3d-toggle-music"
          onClick={handleToggleMusic}
          aria-label={`Ambient Music: ${musicEnabled ? 'Enabled' : 'Disabled'}`}
          type="button"
        >
          <img
            src={musicEnabled ? capsuleOnImg : capsuleOffImg}
            alt={musicEnabled ? 'ON' : 'OFF'}
          />
        </button>

        {/* Toggle 3: Level Timer (Row 3) */}
        <button
          className="st3d-toggle-capsule st3d-toggle-timer"
          onClick={handleToggleTimer}
          aria-label={`Level Timer: ${timerEnabled ? 'Enabled' : 'Disabled'}`}
          type="button"
        >
          <img
            src={timerEnabled ? capsuleOnImg : capsuleOffImg}
            alt={timerEnabled ? 'ON' : 'OFF'}
          />
        </button>

        {/* ── INTERACTIVE ROW HIT-AREAS ── */}

        {/* Row 4: Language Selector */}
        <button
          className="st3d-row-hit st3d-row-lang"
          onClick={() => { tap(); setActiveModal('language'); }}
          aria-label={`Language: ${selectedLang}`}
          type="button"
        />

        {/* Row 5: Privacy Policy */}
        <button
          className="st3d-row-hit st3d-row-privacy"
          onClick={() => { tap(); setActiveModal('privacy'); }}
          aria-label="Privacy Policy"
          type="button"
        />

        {/* Row 6: About Water Sort */}
        <button
          className="st3d-row-hit st3d-row-about"
          onClick={() => { tap(); setActiveModal('about'); }}
          aria-label="About Water Sort"
          type="button"
        />

        {/* Row 7: Player Profile */}
        <button
          className="st3d-row-hit st3d-row-player"
          onClick={() => { tap(); navigate('/profile'); }}
          aria-label="Player Profile"
          type="button"
        />

        {/* Bottom Potion Bottle (Easter Egg) */}
        <button
          className="st3d-potion-hit"
          onClick={handlePotionClick}
          aria-label="Magic Water Bottle"
          type="button"
        />

        {/* Potion Sparkle Effect */}
        {potionSparkle && (
          <div className="st3d-potion-sparks" aria-hidden="true">
            <span className="st3d-spark p1">✨</span>
            <span className="st3d-spark p2">💧</span>
            <span className="st3d-spark p3">⭐</span>
          </div>
        )}
      </div>

      {/* ═══ INTERACTIVE POPUP MODALS ═══ */}
      {activeModal && (
        <div className="st3d-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="st3d-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Wooden Plaque Banner */}
            <div className="st3d-modal-banner">
              <span className="st3d-modal-title">
                {activeModal === 'language' && '🌍 Language'}
                {activeModal === 'privacy' && '🔒 Privacy Policy'}
                {activeModal === 'about' && 'ℹ️ About Water Sort'}
              </span>
            </div>

            {/* Close Button (X) */}
            <button
              className="st3d-modal-x"
              onClick={() => setActiveModal(null)}
              aria-label="Close"
              type="button"
            >
              <span className="st3d-modal-x-glyph" aria-hidden="true" />
            </button>

            {/* Language Selector Modal Body */}
            {activeModal === 'language' && (
              <div className="st3d-lang-list">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    className={`st3d-lang-item ${selectedLang === lang.name ? 'is-active' : ''}`}
                    onClick={() => {
                      tap();
                      setSelectedLang(lang.name);
                      setTimeout(() => setActiveModal(null), 250);
                    }}
                    type="button"
                  >
                    <span className="st3d-lang-flag">{lang.flag}</span>
                    <span className="st3d-lang-name">{lang.name}</span>
                    {selectedLang === lang.name && (
                      <span className="st3d-lang-check">✔</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Privacy Policy Modal Body */}
            {activeModal === 'privacy' && (
              <>
                <p className="st3d-modal-text">
                  Your privacy is fully protected. All game progress, coins, streak counts,
                  unlocked bottle shapes, and scores are stored exclusively on your device.
                </p>
                <p className="st3d-modal-text">
                  No personal data is collected, tracked, or sent to any remote servers.
                </p>
                <button
                  className="st3d-modal-btn"
                  onClick={() => { tap(); setActiveModal(null); }}
                  type="button"
                >
                  Got It!
                </button>
              </>
            )}

            {/* About Modal Body */}
            {activeModal === 'about' && (
              <>
                <p className="st3d-modal-text">
                  <strong>Water Sort Puzzle</strong> is a relaxing color-sorting logic game
                  featuring authentic 3D artwork, smooth fluid animations, and custom bottles.
                </p>
                <p className="st3d-modal-text">
                  Version <strong>1.0.0</strong> · Built with React & Web Audio.
                </p>
                <button
                  className="st3d-modal-btn"
                  onClick={() => { tap(); setActiveModal(null); }}
                  type="button"
                >
                  Awesome!
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsScreen;
