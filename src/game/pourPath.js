/**
 * The pour motion plan, solved without a single line of browser code.
 *
 * Where the glass lifts to, the diagonal it takes to the pouring pose, how long
 * each phase runs and what the pose looks like at any progress value are decided
 * here, so the whole path can be walked frame by frame in a simulation and
 * measured against the other glasses on the board. `pourAnimator.js` reads the
 * plan, applies the pose to the flyer and paints the liquid.
 *
 * All distances are CSS px. `line` is negative: the travel lane sits that far
 * above the source's resting position, and every pose is an offset from rest.
 */

const lerp = (a, b, p) => a + (b - a) * p;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const easeInOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;
const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
const easeInCubic = (p) => p * p * p;
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOutBack = (p) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
// Main curve plus a small bump past 1 near the end: the pose overshoots a touch
// and settles, which is what reads as a hand-held movement.
const easedSettle = (p) =>
  easeInOutCubic(p) + 0.05 * Math.sin(Math.PI * clamp((p - 0.55) / 0.45, 0, 1));

/** The airborne glass is held a hair closer to the camera, which sells depth. */
export const FLIGHT_SCALE = 1.06;

export const PHASES = ['lift', 'carry', 'pour', 'hold2', 'retreat', 'return', 'settle'];

/**
 * Solve the lane, the pouring pose and the phase timings.
 *
 * @param {object} g
 * @param {number} g.srcTop      source slot top, page space
 * @param {number} g.srcHeight   source slot height
 * @param {number} g.dstTop      destination slot top, page space
 * @param {number} g.headroom    px between the source and the top of the play area
 * @param {number} g.rimGap      destination rim, relative to the resting lip (+down)
 * @param {number} g.sinkGap     lowest the lip may sit, relative to the resting lip
 * @param {number} g.pourX       horizontal offset of the pouring pose
 * @param {number} g.dstCssH     destination height in px, for the mouth clearance
 * @param {number} g.units       liquid units being poured
 * @param {number} g.tiltFrom    spill angle at the start of the pour
 */
export const planPour = ({ srcTop, srcHeight, dstTop, headroom, rimGap, sinkGap, pourX, dstCssH, units, tiltFrom }) => {
  const maxLift = Math.max(0, headroom);
  // The lane only has to clear the row the glass travels along: its own when the
  // target sits beside it or below, the target's when the target is above.
  // Clearing the topmost glass on the board instead made a bottom-row bottle
  // climb up through the row above it before it went anywhere.
  const laneTop = Math.min(srcTop, dstTop);
  const clearLift = Math.max(0, srcTop + srcHeight + 6 - laneTop);
  const lift = Math.min(maxLift, clearLift);
  const line = -lift;
  // Any headroom the lane could still have gained bows the carry into an arc.
  const arc = clamp(maxLift - lift - 2, 0, 22);

  // The pouring pose: the lip hangs just above the destination's opening, and the
  // glass is already at its spill angle there. It may never sit higher than the
  // lane, nor sink past the target.
  const mouthGap = clamp(dstCssH * 0.24, 20, 44);
  const pourY = clamp(rimGap - mouthGap, line, Math.max(line, sinkGap));
  const carryDist = Math.hypot(pourX, pourY - line);

  return {
    line,
    arc,
    pourX,
    pourY,
    lift,
    // The rebound at the bottom of the drop, scaled to how far the glass fell.
    rebound: clamp(lift * 0.06, 1.5, 4),
    durations: {
      lift: clamp(150 + lift * 0.5, 170, 260),
      carry: clamp(300 + carryDist * 0.42, 340, 560),
      pour: 320 + units * 95,
      hold2: 110,
      // The retreat now spans the whole diagonal home, so it borrows the carry's
      // distance term. The straightening after it is a wrist flick, not a trip.
      retreat: clamp(240 + carryDist * 0.3, 260, 430),
      return: clamp(170 + tiltFrom * 0.8, 190, 300),
      settle: 280,
    },
  };
};

/**
 * The flyer's pose part-way through a phase.
 *
 * @param {object} plan    from `planPour`
 * @param {string} phase   one of `PHASES`
 * @param {number} p       progress through the phase, 0..1
 * @param {object} from    pose captured when the phase was entered { x, y, rot, scale }
 * @param {object} ctx     { dir, tiltFrom, tiltFor, srcLen, amount }
 * @returns {object} { x, y, rotation, scale, waveAmp, poured, streamAlpha }
 */
export const poseAt = (plan, phase, p, from, ctx) => {
  const { line, arc, pourX: tx, pourY: py } = plan;
  const { dir, tiltFrom, tiltFor, srcLen, amount } = ctx;

  const done = (x, y, rotation, scale, waveAmp, poured, streamAlpha) => ({
    x,
    y,
    rotation,
    scale,
    waveAmp,
    poured,
    streamAlpha,
  });

  switch (phase) {
    case 'lift':
      // A touch of overshoot: the glass is snatched up, not eased off a rail.
      return done(0, lerp(from.y, line, easeOutBack(p)), 0, lerp(1, FLIGHT_SCALE, easeOutCubic(p)), 0.5 * p, 0, 0);
    case 'carry': {
      // One continuous move: the glass leaves its row on a diagonal and arrives
      // over the target already leaning into the spill angle. The lean trails the
      // travel, so the lip is over the mouth before the body swings out — that is
      // what keeps it out of the neighbouring glasses instead of sliding sideways
      // along their own height.
      const q = easeInOutCubic(p);
      const r = clamp((p - 0.3) / 0.7, 0, 1);
      const windup = -dir * 3.5 * Math.sin(Math.PI * clamp(p / 0.42, 0, 1)) * (1 - r);
      return done(
        lerp(from.x, tx, q),
        lerp(line, py, q) - arc * Math.sin(Math.PI * p),
        dir * tiltFrom * easedSettle(r) + windup,
        lerp(FLIGHT_SCALE, 1, q),
        0.5 + 1.3 * r,
        0,
        0
      );
    }
    case 'pour': {
      const poured = amount * easeInOutSine(p);
      return done(
        tx,
        py,
        dir * tiltFor(Math.max(0.02, srcLen - poured)),
        1,
        1.3,
        poured,
        Math.min(1, p * 8)
      );
    }
    case 'hold2':
      // The wrist relaxes as the flow cuts: the angle eases back a few degrees
      // instead of freezing at the bottom of the pour.
      return done(
        tx,
        py,
        lerp(from.rot, from.rot * 0.9, easeOutCubic(p)),
        1,
        1.4 * (1 - p),
        amount,
        1 - easeInOutSine(p)
      );
    case 'retreat':
      // Back out the way it came, still leaning. The glass used to right itself in
      // place first, which parked an upright bottle in front of the one it had
      // just filled before it started moving away.
      return done(
        lerp(tx, 0, easeInOutCubic(p)),
        lerp(py, line, easeInOutCubic(p)) - arc * Math.sin(Math.PI * p),
        from.rot,
        lerp(from.scale, FLIGHT_SCALE, easeOutCubic(p)),
        1.5 * (1 - p),
        amount,
        0
      );
    case 'return': {
      // Over its own slot at last, so this is where the glass comes upright. The
      // small counter-flick is the wrist coming off the tilt.
      const q = easeOutCubic(p);
      return done(0, line, lerp(from.rot, 0, q) - dir * 3 * Math.sin(Math.PI * q), FLIGHT_SCALE, 0.45 * (1 - p), amount, 0);
    }
    case 'settle': {
      // The whole drop into the slot, then a small rebound. The lane used to end
      // at the lift height and the slot arrive in the next frame, which popped.
      const land = clamp(p / 0.72, 0, 1);
      const y =
        p > 0.72
          ? -Math.sin(((p - 0.72) / 0.28) * Math.PI) * plan.rebound * (1 - (p - 0.72) / 0.28)
          : lerp(line, 0, easeInCubic(land));
      return done(0, y, 0, lerp(FLIGHT_SCALE, 1, easeOutCubic(p)), 1.1 * (1 - p), amount, 0);
    }
    default:
      return done(from.x, from.y, from.rot, from.scale, 0, amount, 0);
  }
};
