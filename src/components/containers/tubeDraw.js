import { getColor } from '../../game/colors.js';
import { VIEW_W, VIEW_H } from '../../game/glassGeometry.js';
import { getAdaptiveDpr } from '../../utils/performanceController.js';
import {
  glassOutline,
  liquidShape,
  localGravity,
  planeRange,
  solveSurface,
  surfaceSegment,
  waveSurfaceLine,
} from '../../game/liquidMath.js';

const pathCache = new Map();
const pathFor = (d) => {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
};

const prepare = (canvas, cssW, cssH) => {
  const dpr = getAdaptiveDpr();
  const pw = Math.round(cssW * dpr);
  const ph = Math.round(cssH * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform((pw / VIEW_W), 0, 0, (ph / VIEW_H), 0, 0);
  ctx.clearRect(-4, -4, VIEW_W + 8, VIEW_H + 8);
  return ctx;
};

/**
 * Paint one container: glass body, geometrically-solved liquid layers, outline,
 * rim, reflections. Everything is drawn in the 64 x 144 design space.
 *
 * @param {object} spec { glass, cssW, cssH, layers, level, angle, wave, ripple }
 */
export const drawTube = (canvas, spec) => {
  const { glass, cssW, cssH, layers = [], level, angle = 0, wave, ripple } = spec;
  if (!canvas || !cssW || !cssH) return;
  const ctx = prepare(canvas, cssW, cssH);
  const cap = glassOutline(glass.d, glass.fillTop);
  const pts = cap.pts;
  const capacity = 4;
  const unit = cap.area / capacity;
  const shown = Math.max(0, Math.min(level ?? layers.length, capacity));
  const axis = localGravity(angle);
  const [lo, hi] = planeRange(pts, axis);

  ctx.save();
  ctx.clip(pathFor(glass.d));

  // Glass interior: a cool transparent cylinder, never a black or white card.
  const body = ctx.createLinearGradient(8, 0, 56, 0);
  body.addColorStop(0, 'rgba(178, 228, 248, 0.52)');
  body.addColorStop(0.28, 'rgba(240, 253, 255, 0.2)');
  body.addColorStop(0.62, 'rgba(214, 245, 255, 0.26)');
  body.addColorStop(1, 'rgba(132, 196, 226, 0.54)');
  ctx.fillStyle = body;
  ctx.fill(pathFor(glass.d));

  if (shown > 0.001) {
    const topIdx = Math.min(layers.length - 1, Math.ceil(shown) - 1);
    for (let i = topIdx; i >= 0; i--) {
      const fillTo = Math.min(shown, i + 1);
      const h = solveSurface(pts, axis, fillTo * unit, lo, hi);
      const isTop = i === topIdx;
      const shape = liquidShape(pts, axis, h, isTop ? wave : null);
      if (shape.length < 3) continue;
      ctx.beginPath();
      ctx.moveTo(shape[0].x, shape[0].y);
      for (let k = 1; k < shape.length; k++) ctx.lineTo(shape[k].x, shape[k].y);
      ctx.closePath();
      ctx.fillStyle = getColor(layers[i]);
      ctx.fill();
      // Cylindrical shading keeps the liquid inside the glass instead of
      // reading as a flat sticker laid over it.
      ctx.fillStyle = cylinderShade(ctx, shape);
      ctx.fill();

      if (isTop) {
        strokeSurface(ctx, pts, axis, h, wave, 0.62, '#FFFFFF');
      } else if (fillTo >= i + 1) {
        strokeSurface(ctx, pts, axis, h, null, 0.34, '#FFFFFF');
      }
    }
  }

  // Splash ripples stay clipped inside the receiving glass
  if (ripple && ripple.t > 0 && ripple.t < 1) {
    const h = solveSurface(pts, axis, shown * unit, lo, hi);
    const seg = surfaceSegment(pts, axis, h);
    const cx = (seg.a.x + seg.b.x) / 2;
    const cy = (seg.a.y + seg.b.y) / 2;
    for (let i = 0; i < 2; i++) {
      const p = Math.max(0, Math.min(1, (ripple.t - i * 0.3) / 0.7));
      if (p <= 0) continue;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 3 + p * 15, (3 + p * 15) * 0.3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - p) * 0.5})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Outline, rim and reflections sit above the liquid
  ctx.strokeStyle = '#2E93C9';
  ctx.lineWidth = 3.0;
  ctx.lineJoin = 'round';
  ctx.stroke(pathFor(glass.d));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.3;
  ctx.stroke(pathFor(glass.d));

  // Glass specular highlight down the left curvature (matching 3D reference bottle shine)
  ctx.save();
  ctx.clip(pathFor(glass.d));
  const gl = ctx.createLinearGradient(12, 0, 24, 0);
  gl.addColorStop(0, 'rgba(255, 255, 255, 0)');
  gl.addColorStop(0.4, 'rgba(255, 255, 255, 0.38)');
  gl.addColorStop(0.7, 'rgba(200, 245, 255, 0.22)');
  gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gl;
  ctx.fillRect(10, 32, 16, 92);
  ctx.restore();

  const r = glass.rim;

  // Glass rim (flanged lip at the mouth)
  ctx.beginPath();
  roundRect(ctx, r.x, r.y, r.w, r.h, 2.5);
  const rim = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  rim.addColorStop(0, '#FFFFFF');
  rim.addColorStop(0.6, '#D6F2FE');
  rim.addColorStop(1, '#98D6F5');
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.strokeStyle = glass.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 3D Cork stopper (shown when bottle is resting upright, sitting snugly in the rim)
  if (Math.abs(angle) < 6 && !spec.selected) {
    const cw = r.w * 0.82;
    const ch = 7.5;
    const cx = r.x + (r.w - cw) / 2;
    const cy = r.y - 6;
    ctx.beginPath();
    roundRect(ctx, cx, cy, cw, ch, 2.2);
    const cork = ctx.createLinearGradient(cx, 0, cx + cw, 0);
    cork.addColorStop(0, '#6E3210');
    cork.addColorStop(0.22, '#D8965C');
    cork.addColorStop(0.5, '#F5BE88');
    cork.addColorStop(0.78, '#C47838');
    cork.addColorStop(1, '#5C2808');
    ctx.fillStyle = cork;
    ctx.fill();
    ctx.strokeStyle = '#4A1E06';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Subtle wooden grain lines
    ctx.strokeStyle = 'rgba(74, 30, 6, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy + 2.5);
    ctx.lineTo(cx + cw - 3, cy + 2.5);
    ctx.moveTo(cx + 4, cy + 5);
    ctx.lineTo(cx + cw - 4, cy + 5);
    ctx.stroke();
  }
};

/** Left-lit / right-shaded gradient across a liquid polygon's own bounds. */
const cylinderShade = (ctx, shape) => {
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < shape.length; i++) {
    const x = shape[i].x;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  const g = ctx.createLinearGradient(minX, 0, maxX, 0);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.16)');
  g.addColorStop(0.16, 'rgba(255, 255, 255, 0.3)');
  g.addColorStop(0.42, 'rgba(255, 255, 255, 0.05)');
  g.addColorStop(0.78, 'rgba(0, 0, 0, 0.05)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  return g;
};

const strokeSurface = (ctx, pts, axis, h, wave, alpha, color) => {
  const result = wave ? waveSurfaceLine(pts, axis, h, wave) : surfaceSegment(pts, axis, h);
  const line = Array.isArray(result) ? result : [result.a, result.b];
  if (line.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(line[0].x, line[0].y);
  for (let i = 1; i < line.length; i++) ctx.lineTo(line[i].x, line[i].y);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
};

/**
 * Where the free surface of a tube currently sits, in design coordinates.
 * The stream is aimed at this point, so it always lands on the liquid.
 */
export const liquidSurfacePoint = (glass, layers, level, angle = 0) => {
  const cap = glassOutline(glass.d, glass.fillTop);
  const axis = localGravity(angle);
  const [lo, hi] = planeRange(cap.pts, axis);
  const unit = cap.area / 4;
  const shown = Math.max(0, Math.min(level ?? layers.length, 4));
  if (shown <= 0.02) {
    const seg = surfaceSegment(cap.pts, axis, hi - 0.5);
    return { x: (seg.a.x + seg.b.x) / 2, y: (seg.a.y + seg.b.y) / 2 };
  }
  const h = solveSurface(cap.pts, axis, shown * unit, lo, hi);
  const seg = surfaceSegment(cap.pts, axis, h);
  return { x: (seg.a.x + seg.b.x) / 2, y: (seg.a.y + seg.b.y) / 2 };
};
