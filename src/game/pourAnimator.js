import { lipPoint, VIEW_W, VIEW_H } from './glassGeometry.js';
import { glassOutline, spillAngle } from './liquidMath.js';
import { PHASES, planPour, poseAt } from './pourPath.js';
import { getColor } from './colors.js';
import { drawTube, liquidSurfacePoint } from '../components/containers/tubeDraw.js';
import { drawStream, drawDroplets, launchVelocity, streamPoint, GRAVITY } from '../components/effects/streamDraw.js';
import { getAdaptiveDpr } from '../utils/performanceController.js';

/**
 * The physical pour: lift → carry → pour → hold → retreat → return → settle.
 *
 * The motion itself is planned in `pourPath.js`; this file only measures the
 * board, feeds those numbers in, and paints whatever pose comes back: the flyer
 * transform, the liquid in both glasses, and the stream between them.
 *
 * The carry is one continuous diagonal from the source slot to the pouring pose,
 * and the retreat reverses it, so the glass never travels sideways along a row
 * and never stands upright over the glass it just filled. Rotation pivots on the
 * mouth corner, which is what keeps the stream anchored to the lip throughout.
 *
 * `animatePour(sourceIndex, destIndex, amount, color)` resolves when the tube is
 * back in its slot. It reads the bottle arrays through `readContainers` but never
 * writes them; the caller commits the move after the await. Every frame is
 * delta-timed from requestAnimationFrame, and no setTimeout is involved.
 */

const lerp = (a, b, p) => a + (b - a) * p;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (a, b) => a + Math.random() * (b - a);

export const createPourAnimator = ({ getTube, getOverlay, getCeiling, readContainers, hooks = {} }) => {
  let current = null;

  const cancel = () => {
    if (!current) return;
    const anim = current;
    current = null;
    cancelAnimationFrame(anim.raf);
    anim.finish();
  };

  const animatePour = (sourceIndex, destIndex, amount, color) =>
    new Promise((resolve) => {
      // Never leave an older pour orphaned: it would never resolve and the
      // caller would block input forever.
      if (current) current.finish();
      const src = getTube(sourceIndex);
      const dst = getTube(destIndex);
      const overlay = getOverlay();
      const bottles = readContainers();
      if (!src?.canvas || !dst?.canvas || !overlay || !bottles?.[sourceIndex] || !bottles?.[destIndex]) {
        resolve();
        return;
      }

      const srcBottle = bottles[sourceIndex];
      const dstBottle = bottles[destIndex];
      const srcLen = srcBottle.length;
      const dstLen = dstBottle.length;
      const units = clamp(Math.round(amount), 1, 4);
      const srcPost = srcBottle.slice(0, Math.max(0, srcLen - units));
      const dstDisplay = [...dstBottle];
      for (let i = 0; i < units; i++) dstDisplay.push(color);

      const srcRect = src.slot.getBoundingClientRect();
      const dstRect = dst.slot.getBoundingClientRect();
      const box = overlay.getBoundingClientRect();
      const ctx = overlay.getContext('2d');

      /* One device pixel ratio for the whole pour, taken from the adaptive tier
         rather than a flat 2.5 cap. Sizing the buffer here (not only on resize)
         guarantees the transform below and the backing store always agree — a
         tier that shifts mid-level would otherwise draw the stream at the wrong
         scale against a stale buffer. */
      const dpr = getAdaptiveDpr();
      const bufW = Math.max(1, Math.round(overlay.clientWidth * dpr));
      const bufH = Math.max(1, Math.round(overlay.clientHeight * dpr));
      if (overlay.width !== bufW || overlay.height !== bufH) {
        overlay.width = bufW;
        overlay.height = bufH;
      }

      // Which way the tube leans, and the mouth corner it pivots on.
      const dir = dstRect.left + dstRect.width / 2 >= srcRect.left + srcRect.width / 2 ? 1 : -1;
      const lipDesign = lipPoint(src.glass, dir);
      const lipPx = { x: (lipDesign.x / VIEW_W) * src.cssW, y: (lipDesign.y / VIEW_H) * src.cssH };
      src.flyer.style.transformOrigin = `${lipPx.x}px ${lipPx.y}px`;
      src.flyer.style.willChange = 'transform';
      src.slot.style.zIndex = '30';

      const cap = glassOutline(src.glass.d, src.glass.fillTop);
      const unitArea = cap.area / 4;
      // Physics sets the angle; a visible lean is required even when the tube is
      // so full that gravity alone would only need a few degrees.
      const tiltFor = (level) =>
        clamp(Math.max(24, spillAngle({ pts: cap.pts, pivot: lipDesign, volume: level, unitArea, dir })), 24, 72);
      const tiltFrom = tiltFor(srcLen);

      // Stream coordinates live in overlay space.
      const lipNow = () => ({
        x: srcRect.left - box.left + lipPx.x + anim.sourceX,
        y: srcRect.top - box.top + lipPx.y + anim.sourceY,
      });
      const landNow = (landed) => {
        const p = liquidSurfacePoint(dst.glass, dstDisplay, dstLen + landed);
        return {
          x: dstRect.left - box.left + (p.x / VIEW_W) * dst.cssW,
          y: dstRect.top - box.top + (p.y / VIEW_H) * dst.cssH,
        };
      };

      // Where the lip sits while the tube still rests in its own slot.
      const lipRestY = srcRect.top - box.top + lipPx.y;
      const firstLand = landNow(0);
      const dstRimY = dstRect.top - box.top + (dst.glass.rim.y / VIEW_H) * dst.cssH;
      const plan = planPour({
        srcTop: srcRect.top,
        srcHeight: srcRect.height,
        dstTop: dstRect.top,
        // The HUD is opaque and paints above the board, so the lane can never
        // climb past the top of the play area.
        headroom: srcRect.top - ((getCeiling?.() ?? box.top + 4) + 2),
        rimGap: dstRimY - lipRestY,
        sinkGap: dstRect.bottom - 6 - srcRect.bottom,
        // The lip ends up directly above the destination's opening.
        pourX: dstRect.left + dstRect.width / 2 - (srcRect.left + lipPx.x),
        dstCssH: dst.cssH,
        units,
        tiltFrom,
      });

      const anim = {
        // the temporary animation object: visuals only, never game state
        src,
        dst,
        color,
        streamColor: getColor(color),
        amount: units,
        phase: 'lift',
        progress: 0,
        sourceX: 0,
        sourceY: 0,
        rotation: 0,
        poured: 0,
        landed: 0,

        time: 0,
        clock: 0,
        elapsed: 0,
        last: 0,
        raf: 0,
        resolve,
        flow: [],
        drops: [],
        spray: [],
        dripTimer: 0,
        wavePhase: 0,
        waveAmp: 0,
        streamAlpha: 0,
        pourAt: -1,
        splashed: false,
        scale: 1,
        plan,
        from: { x: 0, y: 0, rot: 0, scale: 1 },
        flight: 0.16,
        durations: plan.durations,
      };
      anim.flight = clamp(Math.abs(firstLand.y - lipRestY - plan.pourY) / 1400, 0.09, 0.24);

      const dur = () => anim.durations[anim.phase] || 0;

      const flowAt = (ms) => {
        const f = anim.flow;
        if (!f.length) return 0;
        if (ms <= f[0].t) return f[0].v;
        for (let i = f.length - 1; i >= 0; i--) {
          if (f[i].t <= ms) {
            const a = f[i];
            const b = f[i + 1];
            if (!b) return a.v;
            return lerp(a.v, b.v, (ms - a.t) / Math.max(1, b.t - a.t));
          }
        }
        return f[f.length - 1].v;
      };

      const enterPhase = (phase) => {
        anim.phase = phase;
        anim.progress = 0;
        anim.clock = 0;
        anim.from = { x: anim.sourceX, y: anim.sourceY, rot: anim.rotation, scale: anim.scale };
        // Airborne shadow everywhere except the final settle back into the slot.
        src.flyer.classList.toggle('is-airborne', phase !== 'settle');
        if (phase === 'pour') {
          anim.pourAt = anim.elapsed;
          anim.flow.push({ t: 0, v: anim.poured });
          hooks.onFlowStart?.();
        }
      };

      const finish = () => {
        cancelAnimationFrame(anim.raf);
        anim.sourceX = 0;
        anim.sourceY = 0;
        anim.rotation = 0;
        src.flyer.style.transform = '';
        src.flyer.style.transformOrigin = '';
        src.flyer.style.willChange = '';
        src.flyer.classList.remove('is-airborne');
        src.slot.style.zIndex = '';
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        // Land on exactly what the committed state will draw, so nothing pops.
        drawTube(src.canvas, { glass: src.glass, cssW: src.cssW, cssH: src.cssH, layers: srcPost, level: srcPost.length });
        drawTube(dst.canvas, { glass: dst.glass, cssW: dst.cssW, cssH: dst.cssH, layers: dstDisplay, level: dstDisplay.length });
        if (current === anim) current = null;
        resolve();
      };
      anim.finish = finish;

      const advance = () => {
        let next = PHASES.indexOf(anim.phase) + 1;
        while (next < PHASES.length && anim.durations[PHASES[next]] === 0) next++;
        if (next >= PHASES.length) {
          finish();
          return false;
        }
        anim.clock -= dur();
        enterPhase(PHASES[next]);
        return true;
      };

      const applyPhase = () => {
        const pose = poseAt(anim.plan, anim.phase, anim.progress, anim.from, {
          dir,
          tiltFrom,
          tiltFor,
          srcLen,
          amount: anim.amount,
        });
        anim.sourceX = pose.x;
        anim.sourceY = pose.y;
        anim.rotation = pose.rotation;
        anim.scale = pose.scale;
        anim.waveAmp = pose.waveAmp;
        anim.poured = pose.poured;
        anim.streamAlpha = pose.streamAlpha;

        const rel = anim.elapsed - anim.pourAt;
        if (anim.pourAt >= 0 && rel >= 0) {
          anim.flow.push({ t: rel, v: anim.poured });
          if (anim.flow.length > 260) anim.flow.shift();
          anim.landed = clamp(flowAt(rel - anim.flight * 1000), 0, anim.amount);
        }
      };

      const rate = () => {
        if (anim.phase === 'pour') return Math.sin(Math.PI * clamp(anim.progress, 0.08, 1));
        if (anim.phase === 'hold2') return Math.max(0, 1 - anim.progress * 2.4);
        return 0;
      };

      const stepParticles = (dt, landY) => {
        const s = dt / 1000;
        const decay = { drops: 1.05, spray: 2.4 };
        const walk = (arr, key) => {
          for (let i = arr.length - 1; i >= 0; i--) {
            const d = arr[i];
            d.vy += GRAVITY * s;
            d.x += d.vx * s;
            d.y += d.vy * s;
            d.life -= s * decay[key];
            if (d.y >= landY) d.life = 0;
            if (d.life <= 0 || d.y > box.height + 60) {
              arr.splice(i, 1);
              continue;
            }
            d.alpha = clamp(d.life, 0, 1);
          }
        };
        walk(anim.drops, 'drops');
        walk(anim.spray, 'spray');
      };

      const drawStreamLayer = (dt, lip, land, flow) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, box.width, box.height);

        if (anim.streamAlpha > 0.01 && flow > 0) {
          const v0 = launchVelocity(lip, land, anim.flight);
          const headT = clamp((anim.elapsed - anim.pourAt) / (anim.flight * 1000), 0, 1);
          drawStream(ctx, {
            lip,
            v0,
            flight: anim.flight,
            headT,
            color: anim.streamColor,
            width: (2.2 + anim.amount * 0.8) * (0.45 + 0.55 * flow),
            alpha: anim.streamAlpha,
            time: anim.time / 1000,
          });

          anim.dripTimer += dt;
          while (anim.dripTimer > 30) {
            anim.dripTimer -= 30;
            const t = rand(0.08, 0.8) * anim.flight * headT;
            const p = streamPoint(lip, v0, t);
            anim.drops.push({
              x: p.x + rand(-2, 2),
              y: p.y,
              vx: rand(-10, 10),
              vy: rand(10, 60),
              r: rand(0.9, 1.9),
              life: 1,
              alpha: 1,
            });
          }
          if (headT >= 1 && flow > 0.25 && anim.spray.length < 9 && Math.random() < 0.55) {
            anim.spray.push({
              x: land.x + rand(-4, 4),
              y: land.y,
              vx: rand(-80, 80),
              vy: rand(-165, -60),
              r: rand(0.7, 1.5),
              life: 1,
              alpha: 1,
            });
          }
          if (headT >= 1 && !anim.splashed) {
            anim.splashed = true;
            hooks.onSplash?.();
          }
        }

        stepParticles(dt, land.y);
        drawDroplets(ctx, anim.drops, anim.streamColor);
        drawDroplets(ctx, anim.spray, anim.streamColor);
      };

      const drawTubes = () => {
        anim.wavePhase += 0.18;
        drawTube(src.canvas, {
          glass: src.glass,
          cssW: src.cssW,
          cssH: src.cssH,
          layers: srcBottle,
          level: Math.max(0, srcLen - anim.poured),
          angle: anim.rotation,
          wave: { amp: anim.waveAmp, k: 0.4, phase: anim.wavePhase },
        });
        drawTube(dst.canvas, {
          glass: dst.glass,
          cssW: dst.cssW,
          cssH: dst.cssH,
          layers: dstDisplay,
          level: dstLen + anim.landed,
          angle: 0,
          wave: { amp: anim.landed > 0 && anim.landed < anim.amount ? 1.4 : anim.waveAmp * 0.3, k: 0.5, phase: -anim.wavePhase },
          ripple: anim.landed > 0.02 && anim.landed < anim.amount ? { t: (anim.time / 420) % 1 } : null,
        });
      };

      const pose = () => {
        src.flyer.style.transform =
          `translate3d(${anim.sourceX.toFixed(2)}px, ${anim.sourceY.toFixed(2)}px, 0)` +
          ` rotate(${anim.rotation.toFixed(2)}deg) scale(${anim.scale.toFixed(3)})`;
      };

      const tick = (now) => {
        if (current !== anim) return;

        const dt = clamp(now - anim.last, 0, 48);
        anim.last = now;
        anim.time += dt;
        anim.elapsed += dt;
        anim.clock += dt;
        const d = dur();
        anim.progress = d > 0 ? clamp(anim.clock / d, 0, 1) : 1;

        applyPhase();
        pose();
        drawTubes();
        const lip = lipNow();
        drawStreamLayer(dt, lip, landNow(anim.landed), rate());

        if (anim.progress >= 1 && !advance()) return;
        anim.raf = requestAnimationFrame(tick);
      };

      enterPhase('lift');
      pose();
      drawTubes();
      current = anim;
      anim.last = performance.now();
      anim.raf = requestAnimationFrame(tick);
      hooks.onStart?.({ sourceIndex, destIndex, units });
    });

  return { animatePour, cancel };
};
