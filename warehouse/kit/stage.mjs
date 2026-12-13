// Parts several Entertainment models share: the splayed legs of a tripod, a box that flares toward its front (a softbox, a lamp
// hood), and a ring of identical parts around a point.
import { TRIPOD_LEGS } from "./dimensions.mjs";
import { spanOf, turnPoint } from "./shapes.mjs";

const ORIGIN = [0, 0, 0];
const UP = [0, 0, 1];
const ACROSS_X = [1, 0, 0];
const FOOT_PAD = [1.3, 1]; // how many leg thicknesses the feet add to the span in x and in y

/** where each foot of a tripod stands in plan: the first leg points toward -Y, the others are spaced evenly round the middle */
export const tripodFeet = (spread, count = TRIPOD_LEGS) => Array.from({ length: count }, (_, i) => turnPoint([0, -spread], [0, 0], (360 * i) / count));

/** the width and depth a tripod's feet span (each leg is `t` thick; a leg's slanted foot adds a little more across than along): [x, y] */
export const tripodSpan = (spread, t, count = TRIPOD_LEGS) => spanOf(tripodFeet(spread, count)).map((v, i) => v + t * FOOT_PAD[i]);

/** splayed legs from a hub at height `top` to feet `spread` out on z = 0, each a square-section board `t` thick */
export function tripodLegs(k, { name = "Legs", top, spread, t, count = TRIPOD_LEGS, mat }) {
  return k.group(name, ...Array.from({ length: count }, (_, i) => k.beam(`Leg ${i + 1}`, {
    across: "x", c: 0, width: t, from: [0, top], to: [spread, 0], t, mat, grounded: true,
    rot: { center: ORIGIN, axis: UP, angle: 180 + (360 * i) / count },
  })));
}

/** a box centred on `at` whose wide face looks toward -Y and narrows to `taper` of its size at the back: size = [width, depth (y), height] */
export function flare(k, { name = "Flare", at: [cx, cy, cz], size: [w, d, h], taper, mat }) {
  // built lying along z and turned a quarter about X: plan y maps to -z, z maps to +y
  const points = [[-w / 2, cy + h / 2], [w / 2, cy + h / 2], [w / 2, cy - h / 2], [-w / 2, cy - h / 2]];
  return k.plan(name, { points: points.map(([x, y]) => [cx + x, y]), z: cz - d / 2, h: d, taper, mat, rot: { center: [cx, cy, cz], axis: ACROSS_X, angle: -90 } });
}

/** `count` copies of a part spread round a circle of `radius` about `at`: make(angle in degrees, [x, y]) returns the part */
export const ring = ({ at: [cx, cy], radius, count, start = 0 }, make) => Array.from({ length: count }, (_, i) => {
  const angle = start + (360 * i) / count;
  return make(angle, turnPoint([cx, cy - radius], [cx, cy], angle));
});
