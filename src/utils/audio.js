/**
 * Calming Web Audio synthesizer for water sounds & gentle UI feedback
 * Native browser Web Audio API — Zero external dependencies, pure relaxing tones.
 */

let audioCtx = null;
let ambientMusicNodes = null;
let ambientEnabled = false;
let userInteracted = false;

const startAmbientNodes = () => {
  if (ambientMusicNodes || !ambientEnabled || !userInteracted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(220, ctx.currentTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(329.63, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.015, ctx.currentTime + 1.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();

    ambientMusicNodes = { osc1, osc2, gain, ctx };
  } catch (e) {}
};

const createAudioContext = () => {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
};

const resumeAudioContext = () => {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
};

if (typeof window !== 'undefined') {
  // Construction costs several ms on low-end Android — pay it while idle.
  // Autoplay policy only gates resume(), which still happens in the gesture.
  const prewarm = () => createAudioContext();
  if (window.requestIdleCallback) window.requestIdleCallback(prewarm, { timeout: 2000 });
  else setTimeout(prewarm, 800);

  const onFirstTouch = () => {
    userInteracted = true;
    createAudioContext();
    resumeAudioContext();
    if (ambientEnabled && !ambientMusicNodes) {
      startAmbientNodes();
    }
    window.removeEventListener('pointerdown', onFirstTouch);
    window.removeEventListener('keydown', onFirstTouch);
    window.removeEventListener('touchstart', onFirstTouch);
  };
  window.addEventListener('pointerdown', onFirstTouch, { passive: true, once: true });
  window.addEventListener('keydown', onFirstTouch, { passive: true, once: true });
  window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });

  // Suspend audio context when tab/app is hidden to save mobile battery
  document.addEventListener('visibilitychange', () => {
    if (!audioCtx) return;
    if (document.hidden) {
      if (audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
    } else if (userInteracted && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  });
}

const getAudioContext = () => {
  const ctx = createAudioContext();
  if (ctx && ctx.state === 'suspended' && userInteracted) {
    resumeAudioContext();
  }
  return ctx;
};

// Pre-synthesized AudioBuffers for ultra-fast, zero-allocation button and drop feedback
let tapBuffer = null;
let dropBuffer = null;

const getTapBuffer = (ctx) => {
  if (tapBuffer) return tapBuffer;
  try {
    const sr = ctx.sampleRate || 44100;
    const dur = 0.05;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const decay = Math.log(40) / dur;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      d[i] = 0.04 * Math.sin(2 * Math.PI * 600 * t) * Math.exp(-t * decay);
    }
    tapBuffer = buf;
  } catch (e) {}
  return tapBuffer;
};

const getDropBuffer = (ctx) => {
  if (dropBuffer) return dropBuffer;
  try {
    const sr = ctx.sampleRate || 44100;
    const dur = 0.12;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const f0 = 820;
    const f1 = 340;
    const k = Math.log(f1 / f0) / dur;
    const decay = Math.log(80) / dur;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const phase = (f0 / k) * (Math.exp(k * t) - 1);
      d[i] = 0.08 * Math.sin(2 * Math.PI * phase) * Math.exp(-t * decay);
    }
    dropBuffer = buf;
  } catch (e) {}
  return dropBuffer;
};

// Gentle water drop sound (selection)
export const playDropSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const buf = getDropBuffer(ctx);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Frequency slide down to simulate a water droplet
    osc.frequency.setValueAtTime(820, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (e) {}
};

// Gentle water pour stream sound
export const playPourSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(560, ctx.currentTime + 0.14);
    osc.frequency.linearRampToValueAtTime(400, ctx.currentTime + 0.28);

    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.28);
  } catch (e) {}
};

// Serene victory chime
export const playWinSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);

      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
      gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + i * 0.1 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + i * 0.1);
      osc.stop(ctx.currentTime + i * 0.1 + 0.4);
    });
  } catch (e) {}
};

// Subtle button click - ultra lightweight via pre-synthesized buffer
export const playTapSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const buf = getTapBuffer(ctx);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);

    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (e) {}
};

// Joyful purchase chime
export const playPurchaseSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [587.33, 880.00]; // D5, A5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.09);

      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + i * 0.09);
      osc.stop(ctx.currentTime + i * 0.09 + 0.25);
    });
  } catch (e) {}
};

// Subtle soft error thud
export const playErrorSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (e) {}
};

// Ambient relaxing background music loop (Web Audio pad)
export const updateAmbientMusic = (enabled = true) => {
  ambientEnabled = Boolean(enabled);
  if (!ambientEnabled) {
    if (ambientMusicNodes) {
      /* The fading pad is dropped from the module the instant it starts to fade,
         and the timer stops the nodes it captured — not whatever happens to be
         stored when it fires. Reading the global here made a fast off→on within
         the 500ms fade see the dying pad as "already playing", start nothing, and
         then have the pending timeout silence the music for the rest of the run. */
      const nodes = ambientMusicNodes;
      ambientMusicNodes = null;
      try {
        const t = nodes.ctx.currentTime;
        nodes.gain.gain.cancelScheduledValues(t);
        nodes.gain.gain.setValueAtTime(nodes.gain.gain.value, t);
        nodes.gain.gain.linearRampToValueAtTime(0.0001, t + 0.5);
        setTimeout(() => {
          try {
            nodes.osc1.stop();
            nodes.osc2.stop();
          } catch (e) {}
        }, 500);
      } catch (e) {
        try {
          nodes.osc1.disconnect();
          nodes.osc2.disconnect();
        } catch (e2) {}
      }
    }
    return;
  }

  if (ambientMusicNodes) return; // already playing
  startAmbientNodes();
};
