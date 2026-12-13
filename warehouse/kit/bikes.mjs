// Bicycle parts: wheels (a tyre, a lighter rim and a hub), frame tubes from side-view lines, saddle, handlebars, cranks and pedals; and
// `bicycle`, a diamond-frame bike from its numbers (dimensions.mjs BIKES). The other two-wheelers (kick scooter, moped, motorbike,
// trike, cargo bike) use the same parts. Front at -Y, wheels turn on X, Z is up.
import { BAR, BASKET, BIKE_WHEEL, PEDAL, RACK, SADDLE, TRAINING_WHEEL, TUBE } from "./dimensions.mjs";
import { mirrored } from "./vehicles.mjs";

const DEG = Math.PI / 180;
const CRANK_THICKNESS = 0.02;
const CRANK_X = 0.07; // a crank arm runs this far from the middle
const FORK_X = 0.055; // each fork blade, and each stay, stands this far from the middle
const STAY = 0.025;
const GRIP_LEN = 0.1;
const HEAD_TUBE = 0.04;
const SUPPORT = 0.012;
const CRANK_CLEARANCE = 0.005; // a pedal at its lowest stays this far above the road

/** a frame tube: a beam in the side view from [y, z] to [y, z], t thick, at x = c */
export const tube = (k, name, from, to, { mat = "steel", t = TUBE, c = 0, width = t } = {}) => k.beam(name, { across: "x", c, width, from, to, t, mat });
/** a pair of tubes, mirrored about x = 0 */
export const tubePair = (k, name, from, to, { x, ...rest }) => k.group(name, ...[-1, 1].map((s) => tube(k, s < 0 ? "Left" : "Right", from, to, { c: s * x, ...rest })));
/** the point `len` from [y, z] along an angle above the horizontal toward +y (a head tube, a fork) */
export const along = ([y, z], angle, len) => [y + len * Math.cos(angle * DEG), z + len * Math.sin(angle * DEG)];
/** the point `len` up from [y, z], leaning back (toward +y) by `lean` degrees from vertical (a seat tube) */
export const upright = ([y, z], lean, len) => [y + len * Math.sin(lean * DEG), z + len * Math.cos(lean * DEG)];
const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/** a wheel on X: a black tyre, a lighter rim disc a hair wider, and a small hub; y = its centre along the bike, c = its x */
export const bikeWheel = (k, name, { y, r, w, c = 0, rim = "steel", tyre = "rubber", hub = BIKE_WHEEL.hubWidth }) => k.group(name,
  k.cyl("Tyre", { at: [c - w / 2, y, r], r, h: w, axis: "x", mat: tyre }),
  k.cyl("Rim", { at: [c - w / 2 - 0.002, y, r], r: r * BIKE_WHEEL.rimRatio, h: w + 0.004, axis: "x", mat: rim }),
  k.cyl("Hub", { at: [c - hub / 2, y, r], r: BIKE_WHEEL.hubR, h: hub, axis: "x", mat: "chrome" }));

/** a saddle whose underside is at [y, z] */
export const saddle = (k, [y, z]) => k.box("Saddle", { at: [0, y, z], size: [SADDLE.width, SADDLE.length, SADDLE.thickness], mat: "black" });

/** chainring, two crank arms and two pedals at the bottom bracket [y, z] */
export const cranks = (k, [y, z], reach = PEDAL.crank) => k.group("Cranks",
  k.cyl("Chainring", { at: [0.06, y, z], r: PEDAL.ring, h: 0.01, axis: "x", mat: "steel" }),
  ...[-1, 1].map((s) => {
    const end = [y - s * reach * 0.4, z - s * reach];
    return k.group(s < 0 ? "Left crank" : "Right crank",
      tube(k, "Arm", [y, z], end, { c: s * CRANK_X, t: CRANK_THICKNESS, mat: "steel" }),
      k.box("Pedal", { at: [s * PEDAL.x, end[0], end[1] - PEDAL.thickness / 2], size: [PEDAL.width, PEDAL.depth, PEDAL.thickness], mat: "black" }));
  }));

/** handlebars at [y, z]: a bar barW wide, the bar ends of a type ("drop", "flat", "riser", "upright") and rubber grips */
export function handlebars(k, [y, z], { type, barW }) {
  const t = BAR.thickness;
  const [dy, dz] = { drop: [-BAR.stem, -BAR.drop], flat: [0, 0], riser: [0, BAR.rise], upright: [BAR.sweep, -0.04] }[type];
  const ends = type === "flat" ? [] : [mirrored(k, "Bar ends", { x: barW / 2 - t / 2, y: y + Math.min(0, dy) + (Math.abs(dy) + t) / 2 - t / 2, z: z + Math.min(0, dz), size: [t, Math.abs(dy) + t, Math.abs(dz) + t], mat: "black" })];
  return k.group("Handlebars",
    k.box("Bar", { at: [0, y, z], size: [barW, t, t], mat: "black" }),
    ...ends,
    mirrored(k, "Grips", { x: barW / 2 - GRIP_LEN / 2, y: y + dy, z: z + Math.min(0, dz) + (dz > 0 ? dz : 0), size: [GRIP_LEN, t, t], mat: "rubber" }));
}

/** the points a diamond bike is built from, each [y, z] with y = 0 at mid wheelbase and the front at -y */
export function geometry(s) {
  const front = [-s.wb / 2, s.r], rear = [s.wb / 2, s.r], dz = s.r - s.drop;
  const bb = [rear[0] - Math.sqrt(s.cs * s.cs - dz * dz), dz];
  const crown = along(front, s.ha, s.fork), headTop = along(crown, s.ha, s.head);
  const seatTop = upright(bb, s.sa, s.seat), post = upright(seatTop, s.sa, s.post);
  const bars = [headTop[0] + BAR.stem, headTop[1] + BAR.stemRise[s.bars]];
  const top = Math.max(post[1] + SADDLE.thickness, bars[1] + (s.bars === "riser" ? BAR.rise : 0) + BAR.thickness);
  return { front, rear, bb, crown, headTop, seatTop, post, bars, top };
}
/** [width, length, height] of a diamond bike: the bars (or the pedals) across, axle to axle plus a tyre at each end, the saddle or the bars up */
export const bikeSize = (s) => [Math.max(s.barW, 2 * PEDAL.x + PEDAL.width), s.wb + 2 * s.r, geometry(s).top];

/** a diamond-frame bike from its numbers: wheels, frame in `color`, fork, post, saddle, stem, bars and cranks; optional rack, basket and training wheels */
export function bicycle(k, s, { color, training = false }) {
  const g = geometry(s), [fy, ry] = [g.front[0], g.rear[0]];
  const topTube = [lerp(g.crown, g.headTop, s.hf), lerp(g.bb, g.seatTop, s.sf)];
  return [
    bikeWheel(k, "Front wheel", { y: fy, r: s.r, w: s.tw }),
    bikeWheel(k, "Rear wheel", { y: ry, r: s.r, w: s.tw }),
    k.group("Frame",
      tube(k, "Head tube", g.crown, g.headTop, { t: HEAD_TUBE, mat: color }),
      tube(k, "Top tube", topTube[0], topTube[1], { mat: color }),
      tube(k, "Down tube", g.crown, g.bb, { t: TUBE * 1.2, mat: color }),
      tube(k, "Seat tube", g.bb, g.seatTop, { mat: color }),
      tubePair(k, "Seat stays", lerp(g.bb, g.seatTop, 0.92), g.rear, { x: FORK_X, t: STAY, mat: color }),
      tubePair(k, "Chain stays", g.bb, g.rear, { x: FORK_X, t: STAY, mat: color })),
    tubePair(k, "Fork", g.crown, g.front, { x: FORK_X, t: STAY, mat: color }),
    tube(k, "Seat post", g.seatTop, g.post, { t: 0.028 }),
    saddle(k, g.post),
    tube(k, "Stem", g.headTop, g.bars, { t: 0.03 }),
    handlebars(k, g.bars, { type: s.bars, barW: s.barW }),
    cranks(k, g.bb, Math.min(PEDAL.crank, g.bb[1] - PEDAL.thickness - CRANK_CLEARANCE)),
    ...(s.rack ? [k.group("Rear rack",
      k.box("Rack", { at: [0, ry, 2 * s.r + RACK.gap], size: [RACK.width, RACK.length, RACK.thickness], mat: "steel" }),
      mirrored(k, "Supports", { x: RACK.width / 2 - SUPPORT / 2, y: ry + RACK.length / 2 - SUPPORT / 2, z: s.r, size: [SUPPORT, SUPPORT, s.r + RACK.gap], mat: "steel" }))] : []),
    ...(s.basket ? [k.group("Basket",
      k.box("Basket", { at: [0, fy, 2 * s.r + BASKET.gap], size: [BASKET.width, BASKET.length, BASKET.height], mat: "cedar", top: [{ type: "recess", inset: BASKET.wall, depth: BASKET.height - BASKET.wall, floor: "pine" }] }),
      tube(k, "Strut", g.crown, [fy, 2 * s.r + BASKET.gap], { t: SUPPORT * 2 }))] : []),
    ...(training ? [k.group("Training wheels", ...[-1, 1].map((side) => bikeWheel(k, side < 0 ? "Left" : "Right", { y: ry, r: TRAINING_WHEEL.r, w: TRAINING_WHEEL.w, c: side * TRAINING_WHEEL.x, hub: TRAINING_WHEEL.w + 0.01 })))] : []),
  ];
}

/** a bike scaled about its wheel size: every length of `s` times `factor` (the angles and the bars' type stay) */
export const scaleBike = (s, factor) => Object.fromEntries(Object.entries(s).map(([key, v]) => [key, typeof v === "number" && !["sa", "ha", "hf", "sf"].includes(key) ? v * factor : v]));
