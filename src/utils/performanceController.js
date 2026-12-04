/**
 * Centralized Intelligent Automatic Performance System
 * 
 * Continuously measures actual runtime frame pacing (requestAnimationFrame),
 * detects sustained hardware capability and workload stress, and automatically
 * adapts non-essential visual effects (particles, blurs, shadows, canvas DPR)
 * to guarantee smooth 60fps gameplay across every Android device.
 * 
 * STRICT RULES:
 * - NO user-visible Low/Med/High/Ultra modes or settings toggles.
 * - Gameplay responsiveness, bottle interaction, and liquid pouring are protected at all times.
 * - Uses rolling-window frame timing + hysteresis + cooldowns to prevent rapid quality oscillation.
 * - Automatically pauses when screen is hidden to conserve battery.
 */

import { useState, useEffect } from 'react';

// Adaptation levels: 0 (maximum performance / leanest) to 4 (maximum visual fidelity)
export const PERF_LEVELS = {
  MINIMAL: 0,   // LOW: Lightweight shadows, 1.0x DPR, maximum CPU/GPU headroom
  LEAN: 1,      // LOW: Light decorative effects, 1.15x DPR, optimized materials
  BALANCED: 2,  // MEDIUM: Balanced visual quality, optimized shadows, 1.4x-1.5x DPR
  HIGH: 3,      // HIGH: High fidelity, selective backdrop-filter, 1.75x DPR
  PRISTINE: 4,  // HIGH: Maximum fidelity, rich effects, full ambient loops, up to 2.0x DPR
};

export const QUALITY_MODES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
};

// Internal controller state
class AdaptivePerformanceController {
  constructor() {
    this.isTouch =
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    
    // Allow capable mobile devices with fast GPUs to reach HIGH, while letting
    // runtime frame evaluation gracefully step down to MEDIUM or LOW when needed.
    this.maxLevel = PERF_LEVELS.PRISTINE;

    this.level = this.assessInitialBaseline();
    this.listeners = new Set();
    this.isMonitoring = false;
    this.rafId = null;

    // Frame timing metrics
    this.frameDeltas = [];
    this.framesSinceEval = 0;
    this.maxSamples = 60;
    this.lastTime = 0;
    this.consecutiveSlow = 0;
    this.lastLevelChangeTime = performance.now();
    
    // Cooldown timings (in milliseconds)
    this.downgradeCooldown = 3000;  // Must see sustained lag for 3s before normal downgrade
    this.emergencyCooldown = 1000;  // Severe spike (>38ms) allows quicker downgrade
    this.upgradeCooldown = 9000;    // Must sustain smooth frames for 9s before upgrading

    this.syncDomAttributes();
    this.initVisibilityListener();
  }

  /**
   * Safe initial hardware assessment with fallbacks for Android WebViews.
   * Starts with conservative, safe rendering.
   */
  assessInitialBaseline() {
    if (typeof window === 'undefined') return PERF_LEVELS.BALANCED;

    try {
      const memory = Number(navigator.deviceMemory) || 0; // GB
      const cores = Number(navigator.hardwareConcurrency) || 4;
      const dpr = window.devicePixelRatio || 1;
      const width = window.screen?.width || window.innerWidth || 360;
      const height = window.screen?.height || window.innerHeight || 640;
      const totalPixels = width * height * (dpr * dpr);

      // Probe WebGL capabilities safely
      let webglScore = 1;
      try {
        const testCanvas = document.createElement('canvas');
        testCanvas.width = 1;
        testCanvas.height = 1;
        const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
        if (gl) {
          const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
          const renderer = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : '';
          // Software renderers (SwiftShader, llvmpipe) mean weak GPU emulation
          if (/swiftshader|llvmpipe|softpipe/i.test(renderer)) {
            webglScore = 0;
          } else {
            webglScore = 2;
          }
          // Clean up WebGL context immediately
          const loseContext = gl.getExtension('WEBGL_lose_context');
          if (loseContext) loseContext.loseContext();
        } else {
          webglScore = 0; // No WebGL
        }
      } catch (e) {
        webglScore = 1;
      }

      // Very weak device (<=2GB RAM or <=2 cores or software WebGL) -> LOW
      if ((memory > 0 && memory <= 2) || cores <= 2 || webglScore === 0) {
        return PERF_LEVELS.LEAN;
      }

      // Modest device (3-4GB RAM or 4 cores or high-res screen on modest GPU) -> MEDIUM
      if ((memory > 0 && memory <= 4) || cores <= 4 || totalPixels > 3000000) {
        return PERF_LEVELS.BALANCED;
      }

      // Capable device (>=6GB RAM, modern GPU) -> HIGH
      return PERF_LEVELS.HIGH;
    } catch (e) {
      return PERF_LEVELS.BALANCED;
    }
  }

  /**
   * Set up page visibility listener to pause frame sampling and battery drain
   */
  initVisibilityListener() {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.stopMonitoring();
      } else {
        this.lastTime = performance.now();
        this.frameDeltas = [];
        this.startMonitoring();
      }
    });
  }

  /**
   * Synchronize non-blocking data attributes to document root
   * Allows CSS to adjust visual workload instantly on the GPU thread without React re-renders.
   */
  syncDomAttributes() {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const quality = this.getQualityMode();
    root.setAttribute('data-perf-quality', quality);
    root.setAttribute('data-perf', quality.toLowerCase());
    root.setAttribute('data-perf-level', String(this.level));
    root.setAttribute('data-perf-blur', this.level >= PERF_LEVELS.HIGH && !this.isTouch ? 'true' : 'false');
    root.setAttribute('data-perf-shadows', this.level >= PERF_LEVELS.BALANCED ? 'true' : 'false');
    root.setAttribute('data-perf-decor', this.level >= PERF_LEVELS.LEAN ? 'on' : 'off');
    root.style.setProperty('--shadow-blur', quality === 'HIGH' ? '12px' : quality === 'MEDIUM' ? '8px' : '4px');
  }

  getQualityMode() {
    if (this.level >= PERF_LEVELS.HIGH) return QUALITY_MODES.HIGH;
    if (this.level >= PERF_LEVELS.BALANCED) return QUALITY_MODES.MEDIUM;
    return QUALITY_MODES.LOW;
  }

  /**
   * Start the continuous lightweight frame pacing monitor
   */
  startMonitoring() {
    if (this.isMonitoring || typeof window === 'undefined') return;
    this.isMonitoring = true;
    this.lastTime = performance.now();
    this.frameDeltas = [];
    this.framesSinceEval = 0;

    const frameStep = (now) => {
      if (!this.isMonitoring) return;

      const delta = now - this.lastTime;
      this.lastTime = now;

      // Ignore stalls caused by browser tab pauses (> 200ms)
      if (delta > 0 && delta < 200) {
        this.frameDeltas.push(delta);
        if (this.frameDeltas.length > this.maxSamples) {
          this.frameDeltas.shift();
        }

        // Evaluate every 30 frames to avoid per-frame CPU overhead. Counted by
        // frames since the last run, not by buffer length: once the ring buffer
        // fills, its length stops changing, so a length test fires on every
        // frame and pays the full O(n) scan at 60fps — the opposite of the intent.
        this.framesSinceEval++;
        if (this.frameDeltas.length >= 30 && this.framesSinceEval >= 30) {
          this.framesSinceEval = 0;
          this.evaluatePerformance(now);
        }
      }

      this.rafId = requestAnimationFrame(frameStep);
    };

    this.rafId = requestAnimationFrame(frameStep);
  }

  stopMonitoring() {
    this.isMonitoring = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Real-time performance evaluation using rolling averages and hysteresis
   */
  evaluatePerformance(now) {
    if (this.frameDeltas.length < 20) return;

    let sum = 0;
    let slowCount = 0;
    let severeCount = 0;

    for (let i = 0; i < this.frameDeltas.length; i++) {
      const d = this.frameDeltas[i];
      sum += d;
      if (d > 22) slowCount++;     // >22ms = below ~45fps
      if (d > 38) severeCount++;   // >38ms = severe jank / below 26fps
    }

    const avg = sum / this.frameDeltas.length;
    const slowRatio = slowCount / this.frameDeltas.length;
    const timeSinceLastChange = now - this.lastLevelChangeTime;

    // 1. EMERGENCY DOWNGRADE: severe stutter detected
    if (severeCount >= 3 && this.level > PERF_LEVELS.MINIMAL && timeSinceLastChange > this.emergencyCooldown) {
      this.setLevel(Math.max(PERF_LEVELS.MINIMAL, this.level - 1), now);
      this.frameDeltas = [];
      return;
    }

    // 2. SUSTAINED DEGRADATION: frame times consistently > 20ms or > 20% slow frames
    if ((avg > 20 || slowRatio > 0.22) && this.level > PERF_LEVELS.MINIMAL) {
      if (timeSinceLastChange > this.downgradeCooldown) {
        this.setLevel(this.level - 1, now);
        this.frameDeltas = [];
      }
      return;
    }

    // 3. SUSTAINED SMOOTH PERFORMANCE: frame times pristine (< 17ms, zero severe frames)
    if (avg < 17.0 && slowRatio < 0.03 && severeCount === 0 && this.level < this.maxLevel) {
      if (timeSinceLastChange > this.upgradeCooldown) {
        this.setLevel(this.level + 1, now);
        this.frameDeltas = [];
      }
    }
  }

  setLevel(newLevel, now = performance.now()) {
    const clamped = Math.min(newLevel, this.maxLevel);
    if (clamped === this.level) return;
    this.level = clamped;
    this.lastLevelChangeTime = now;
    this.syncDomAttributes();
    this.notifyListeners();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    for (const listener of this.listeners) {
      try {
        listener(this.getMetrics());
      } catch (e) {}
    }
  }

  getMetrics() {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    let dprCap;
    switch (this.level) {
      case PERF_LEVELS.MINIMAL:  dprCap = 1.0; break;
      case PERF_LEVELS.LEAN:     dprCap = 1.15; break;
      case PERF_LEVELS.BALANCED: dprCap = 1.45; break;
      case PERF_LEVELS.HIGH:     dprCap = 1.75; break;
      case PERF_LEVELS.PRISTINE: default: dprCap = 2.0; break;
    }

    let confettiCount;
    switch (this.level) {
      case PERF_LEVELS.MINIMAL:  confettiCount = 8; break;
      case PERF_LEVELS.LEAN:     confettiCount = 12; break;
      case PERF_LEVELS.BALANCED: confettiCount = 16; break;
      case PERF_LEVELS.HIGH:     confettiCount = 22; break;
      case PERF_LEVELS.PRISTINE: default: confettiCount = 26; break;
    }

    const quality = this.getQualityMode();

    return {
      level: this.level,
      quality,
      isHigh: quality === QUALITY_MODES.HIGH,
      isMedium: quality === QUALITY_MODES.MEDIUM,
      isLow: quality === QUALITY_MODES.LOW,
      dpr: Math.min(rawDpr, dprCap),
      allowBlur: this.level >= PERF_LEVELS.HIGH && !this.isTouch,
      allowShadows: true,
      shadowBlur: quality === QUALITY_MODES.HIGH ? 12 : quality === QUALITY_MODES.MEDIUM ? 8 : 4,
      allowDecor: this.level >= PERF_LEVELS.LEAN,
      streamSteps: quality === QUALITY_MODES.HIGH ? 24 : quality === QUALITY_MODES.MEDIUM ? 18 : 12,
      confettiCount,
    };
  }
}

// Singleton engine instance
export const performanceController = new AdaptivePerformanceController();

/**
 * Initialize automatic performance monitoring (called once at App root)
 */
export const initAdaptivePerformance = () => {
  performanceController.startMonitoring();
  return () => performanceController.stopMonitoring();
};

/**
 * Lightweight React hook for components needing dynamic counts (e.g. confetti, DPR)
 */
export const useAdaptivePerformance = () => {
  const [metrics, setMetrics] = useState(() => performanceController.getMetrics());

  useEffect(() => {
    return performanceController.subscribe((newMetrics) => {
      setMetrics(newMetrics);
    });
  }, []);

  return metrics;
};

/**
 * Synchronous helper for non-React canvas routines
 */
export const getAdaptiveDpr = () => {
  return performanceController.getMetrics().dpr;
};
