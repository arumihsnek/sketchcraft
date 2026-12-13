// Boat parts shared by the boats pack: a hull from a plan outline (flared, open or decked), thwarts and benches fitted to its width,
// an outboard motor and a paddle. Bow toward -Y, stern +Y, the keel (the hull's flat bottom) on z = 0, Z up.
import { HULL, HULL_PROFILES, OUTBOARD } from "./dimensions.mjs";
import { planMiddle } from "./shapes.mjs";

const PADDLE = { shaft: 0.035, blade: [0.18, 0.5], bladeT: 0.012 };
const THWART = { depth: 0.2, thickness: 0.03 };

/** the half-beam as a fraction of the maximum at t (0 bow .. 1 stern), read off a profile by straight lines between its points */
export function beamAt(profile, t) {
  const i = profile.findIndex(([pt]) => pt >= t);
  if (i <= 0) return profile[0][1];
  const [t0, w0] = profile[i - 1], [t1, w1] = profile[i];
  return w0 + ((w1 - w0) * (t - t0)) / (t1 - t0);
}

/** the gunwale outline [[x, y]]: the profile mirrored about x = 0, running bow, down the right side, back up the left (a point on the centre line is kept once) */
const outline = (profile, L, W) => {
  const point = ([t, w]) => [(w * W) / 2, -L / 2 + t * L];
  const mirrored = profile.filter(([, w]) => w > 0).reverse().map((p) => point(p)).map(([x, y]) => [-x, y]);
  return [...profile.map(point), ...mirrored];
};

/**
 * A hull: its gunwale outline is `L` x `W` (a profile name from HULL_PROFILES), the bottom is `flare` times smaller so the sides lean out.
 * `open` scoops the inside (a wall and a floor thickness; `interior` paints the floor); closed makes a solid deck. `pan` is the depth of
 * a shallow scoop instead (a sit-on-top kayak). z = the keel height.
 */
export function hull(k, { name = "Hull", L, W, depth, profile = "skiff", mat, interior = "linen", open = true, pan, z = 0, flare = HULL.flare, wall = HULL.wall, floor = HULL.floor, inset }) {
  const top = outline(HULL_PROFILES[profile], L, W), mid = planMiddle(top);
  const base = top.map(([x, y]) => [mid[0] + (x - mid[0]) / flare, mid[1] + (y - mid[1]) / flare]);
  const scoop = open ? [{ type: "recess", inset: inset ?? wall, depth: depth - floor, floor: interior }] : pan ? [{ type: "recess", inset: inset ?? wall, depth: pan, floor: interior }] : [];
  return k.plan(name, { points: base, z, h: depth, taper: flare, mat, top: scoop });
}

/** the half width inside an open hull at y, at `zFrac` of its depth (0 floor, 1 gunwale), less `margin`: where a thwart can reach */
export function innerHalf({ profile = "skiff", L, W, flare = HULL.flare, wall = HULL.wall, y, zFrac = 1, margin = 0 }) {
  const t = (y + L / 2) / L, lean = 1 / flare + (1 - 1 / flare) * zFrac;
  return Math.max(0.05, ((beamAt(HULL_PROFILES[profile], t) * W) / 2) * lean - wall - margin);
}

/** benches across an open hull at the given ys: a plank spanning the inside width, its top at `top` */
export const thwarts = (k, { ys, top, hullSpec, mat = "teak", thickness = THWART.thickness, depth = THWART.depth }) => k.group("Thwarts",
  ...ys.map((y, i) => k.box(`Thwart ${i + 1}`, { at: [0, y, top - thickness], size: [2 * innerHalf({ ...hullSpec, y, zFrac: top / hullSpec.depth, margin: 0.01 }), depth, thickness], mat })));

/** an outboard motor clamped to the transom at y = `at` (the stern): cowling, leg and skeg. Stands out OUTBOARD.depth behind */
export function outboard(k, { y, z, mat = "black" }) {
  const cy = y + OUTBOARD.depth / 2, legW = OUTBOARD.width * 0.45, legZ = z + OUTBOARD.dip;
  return k.group("Outboard motor",
    k.box("Cowling", { at: [0, cy, legZ + OUTBOARD.leg], size: [OUTBOARD.width, OUTBOARD.depth, OUTBOARD.cowling], mat: "carWhite" }),
    k.box("Leg", { at: [0, cy, legZ], size: [legW, OUTBOARD.depth * 0.7, OUTBOARD.leg], mat }),
    k.box("Skeg", { at: [0, cy, z + OUTBOARD.dip - 0.06], size: [0.02, OUTBOARD.depth * 0.9, 0.2], mat }));
}

/** a double or single paddle lying along Y at x, its shaft at z: blades at the ends (double) or one end (single) */
export function paddle(k, { x, y, z, length, double = true, mat = "teak", blade = "carWhite" }) {
  const pad = (end) => k.box(`Blade ${end}`, { at: [x, y + end * (length / 2 - PADDLE.blade[1] / 2), z], size: [PADDLE.blade[0], PADDLE.blade[1], PADDLE.bladeT], mat: blade });
  return k.group("Paddle", k.box("Shaft", { at: [x, y, z], size: [PADDLE.shaft, length, PADDLE.shaft], mat }), pad(1), ...(double ? [pad(-1)] : []));
}
