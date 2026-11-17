/**
 * Overlay drawing for the falling liquid: one ballistic stream, its droplets,
 * and the splash particles. All coordinates are local to the overlay canvas.
 */

export const GRAVITY = 2300; // design px / s^2, tuned for the play area

/** Initial velocity that carries the stream from the lip to the landing spot. */
export const launchVelocity = (lip, land, flight) => ({
  x: (land.x - lip.x) / flight,
  y: (land.y - lip.y) / flight - 0.5 * GRAVITY * flight,
});

export const streamPoint = (lip, v0, t) => ({
  x: lip.x + v0.x * t,
  y: lip.y + v0.y * t + 0.5 * GRAVITY * t * t,
});

export const streamVelocity = (v0, t) => ({ x: v0.x, y: v0.y + GRAVITY * t });

// Pre-allocated point buffers to avoid per-frame GC churn
const MAX_STEPS = 32;
const preLeft = Array.from({ length: MAX_STEPS + 1 }, () => ({ x: 0, y: 0 }));
const preRight = Array.from({ length: MAX_STEPS + 1 }, () => ({ x: 0, y: 0 }));

/**
 * A continuous, tapering, slightly irregular liquid ribbon.
 * @param {number} headT 0..1 how far down the stream has travelled
 */
export const drawStream = (ctx, { lip, v0, flight, headT, color, width, alpha, time }) => {
  if (alpha <= 0.01 || headT <= 0.001) return;
  const steps = 24;

  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * headT;
    const p = streamPoint(lip, v0, s * flight);
    const vel = streamVelocity(v0, s * flight);
    const speed = Math.max(1, Math.hypot(vel.x, vel.y));
    const nx = -vel.y / speed;
    const ny = vel.x / speed;
    // Continuity: a faster fall means a thinner stream. Tapered at both ends.
    const squeeze = Math.sqrt(Math.max(0.35, Math.hypot(v0.x, v0.y) / speed));
    const ends = Math.min(1, (i / steps) * 6 + 0.35) * (headT < 1 ? Math.min(1, (1 - i / steps) * 5) : 1);
    const jitter = 1 + 0.1 * Math.sin(s * 42 - time * 26) + 0.05 * Math.sin(s * 17 + time * 13);
    const hw = (width / 2) * squeeze * ends * jitter;
    
    preLeft[i].x = p.x + nx * hw;
    preLeft[i].y = p.y + ny * hw;
    preRight[i].x = p.x - nx * hw;
    preRight[i].y = p.y - ny * hw;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(preLeft[0].x, preLeft[0].y);
  for (let i = 1; i <= steps; i++) ctx.lineTo(preLeft[i].x, preLeft[i].y);
  for (let i = steps; i >= 0; i--) ctx.lineTo(preRight[i].x, preRight[i].y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Inner movement: light sliding down the column
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * headT;
    const p = streamPoint(lip, v0, s * flight);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = Math.max(0.6, width * 0.22);
  ctx.setLineDash([width * 1.1, width * 2.6]);
  ctx.lineDashOffset = -time * 260;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
};

/** Organic droplets: direct ellipse rendering with native rotation */
export const drawDroplets = (ctx, drops, color) => {
  if (!drops.length) return;
  ctx.save();
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    if (d.life <= 0 || d.alpha <= 0) continue;
    const speed = Math.hypot(d.vx, d.vy);
    const stretch = Math.min(2.1, 0.75 + speed / 520);
    const angle = Math.atan2(d.vy, d.vx);
    const radX = d.r * stretch;
    const radY = d.r / Math.sqrt(stretch);

    ctx.globalAlpha = Math.max(0, Math.min(1, d.alpha)) * d.life;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, radX, radY, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Specular highlight on droplet
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const hx = d.x + (-d.r * 0.3 * cosA - (-d.r * 0.22) * sinA);
    const hy = d.y + (-d.r * 0.3 * sinA + (-d.r * 0.22) * cosA);
    ctx.beginPath();
    ctx.ellipse(hx, hy, d.r * 0.28, d.r * 0.18, angle, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
  }
  ctx.restore();
};
