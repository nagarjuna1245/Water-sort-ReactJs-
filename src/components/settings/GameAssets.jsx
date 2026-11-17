import React from 'react';

import iconSound from '../../assets/settings/icons/sound-effects.webp';
import iconMusic from '../../assets/settings/icons/ambient-music.webp';
import iconLanguage from '../../assets/settings/icons/language.webp';
import iconPrivacy from '../../assets/settings/icons/privacy.webp';
import iconAbout from '../../assets/settings/icons/about.webp';
import iconPlayer from '../../assets/settings/icons/player-profile.webp';
import btnBack from '../../assets/settings/header/back-button.webp';
import btnProfile from '../../assets/settings/header/profile-button.webp';
import plaqueSettings from '../../assets/settings/header/settings-plaque.webp';
import plaquePreferences from '../../assets/settings/header/preferences-plaque.webp';
import arrowButton from '../../assets/settings/controls/arrow-button.webp';
import trackOn from '../../assets/settings/controls/toggle-track-on.webp';
import trackOff from '../../assets/settings/controls/toggle-track-off.webp';
import toggleKnob from '../../assets/settings/controls/toggle-knob.webp';
import chevronDown from '../../assets/settings/controls/chevron-down.webp';

export const ASSETS = {
  sound: iconSound,
  music: iconMusic,
  language: iconLanguage,
  privacy: iconPrivacy,
  about: iconAbout,
  player: iconPlayer,
  back: btnBack,
  profile: btnProfile,
  plaqueSettings,
  plaquePreferences,
  arrow: arrowButton,
  trackOn,
  trackOff,
  knob: toggleKnob,
  chevronDown,
};

const asset = (src, className) => (
  <img className={className} src={src} alt="" aria-hidden="true" draggable={false} />
);

/** Circular 3D game disc with its symbol baked in. */
export const GameIcon = ({ name }) => asset(ASSETS[name], 'st-icon');

/** Reusable right-facing navigation disc. */
export const GameArrowButton = () => asset(ASSETS.arrow, 'st-arrow');

/** Round 3D game button used in the header. */
export const GameRoundButton = ({ name, label, onClick }) => (
  <button type="button" className="st-round-btn" aria-label={label} onClick={onClick}>
    {asset(ASSETS[name], 'st-round-img')}
  </button>
);

/** Track + knob artwork; the knob slides so the state change stays animated. */
export const GameToggle = ({ on, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    className={`st-switch ${on ? 'is-on' : ''}`}
    onClick={onChange}
  >
    {asset(on ? ASSETS.trackOn : ASSETS.trackOff, 'st-switch-track')}
    {asset(ASSETS.knob, 'st-switch-knob')}
  </button>
);

/** Wooden sign with its title baked into the artwork. */
export const WoodenPlaque = ({ name, label, className = '' }) => (
  <span className={`st-plaque ${className}`}>
    <img className="st-plaque-img" src={ASSETS[name]} alt={label} draggable={false} />
  </span>
);

/** Blue glass pill holding the current language value. */
export const LanguageSelector = ({ value }) => (
  <span className="st-lang">
    <span className="st-lang-text">{value}</span>
    {asset(ASSETS.chevronDown, 'st-lang-chev')}
  </span>
);
