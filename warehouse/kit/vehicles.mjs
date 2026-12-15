// Shared builders for the cars, trucks and the transit models' wheels: wheels with hubs, lamps, dark glass, and a car shell built from a
// side profile (kit.prism) so a sedan, a hatchback and an SUV are the same code with different numbers (dimensions.mjs: CARS).
// Length runs along Y (front at -Y), the wheels turn on X, Z is up. Generic shapes only: no logos, no brand cues.
import { assemble } from "./model.mjs";
import { BUMPER, CAR_BODY_INSET, CAR_CLEARANCE, VEHICLE_COLOURS, GREENHOUSE_INSET, HUB_OUT, LAMP_SIZE, PILLAR, ROOF_THICKNESS } from "./dimensions.mjs";

const HUB_RATIO = 0.55; // the hub's radius against the tyre's
const GLASS_NAME = "darkGlass";
const SLAB = 0.02; // thin panels (a windscreen, a seam)
export const dedupe = (points) => points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);

/** a wheel turning on X: tyre and a hub that stands HUB_OUT beyond it on both faces. x = the tyre's centre, y along the vehicle, r the radius */
export const wheel = (k, name, { x, y, r, w, hub = HUB_RATIO, tyre = "rubber", hubMat = "steel" }) => k.group(name,
  k.cyl("Tyre", { at: [x - w / 2, y, r], r, h: w, axis: "x", mat: tyre }),
  k.cyl("Hub", { at: [x - w / 2 - HUB_OUT, y, r], r: r * hub, h: w + 2 * HUB_OUT, axis: "x", mat: hubMat }));

/** where a wheel's centre sits so its hub's outer face is at ±outer: [x of the right wheel] for a tyre w wide */
export const wheelX = (outer, w) => outer - HUB_OUT - w / 2;

/** pairs of wheels on each axle: ys = the axles' y, outer = half the width over the hubs, dual = a twin-tyre set (one wide tyre) */
export function axles(k, { ys, outer, r, w, dual = false, name = "Wheels" }) {
  const width = dual ? 2 * w + 0.04 : w;
  return k.group(name, ...ys.flatMap((y, i) => [-1, 1].map((s) => wheel(k, `Wheel ${i + 1}${s < 0 ? "L" : "R"}`, { x: s * wheelX(outer, width), y, r, w: width }))));
}

/** a pair of boxes mirrored about x = 0 */
export const mirrored = (k, name, { x, y, z, size, mat }) => k.group(name, ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [s * x, y, z], size, mat })));

/** a slanted glass sheet (a windscreen) from [y, z] to [y, z], width across X */
export const windscreen = (k, { from, to, width, c = 0, t = SLAB }) => k.beam("Windscreen", { across: "x", c, width, from, to, t, mat: GLASS_NAME });

/** the glass height at y, over a greenhouse [[y, z]] outline: used to stand a pillar exactly as tall as the glass there */
const glassTop = (y, belt, top, [ws0, ws1], [rw0, rw1]) => {
  if (y <= ws1) return belt + ((top - belt) * (y - ws0)) / (ws1 - ws0);
  if (y >= rw0) return top - ((top - belt) * (y - rw0)) / (rw1 - rw0);
  return top;
};

/**
 * A car from its numbers (dimensions.mjs CARS). `Y(v)` turns a distance from the front bumper into the model's y (centred on 0).
 * Returns the parts: body (lower shell), glass, roof, pillars, lamps, bumpers and the four wheels.
 * opts: color (a palette name), open (a convertible: windscreen only and two seats), pillars (fractions along the cabin), lowerExtra (more lower-body points)
 */
export function carShell(k, s, { color, open = false, pillars = [0.5] }) {
  const Y = (v) => v - s.L / 2, bodyW = s.W - 2 * (HUB_OUT + CAR_BODY_INSET), glassW = bodyW - 2 * GREENHOUSE_INSET;
  const outer = s.W / 2, roofZ = s.H - ROOF_THICKNESS, c = CAR_CLEARANCE;
  const lower = dedupe([[0, c], [0, s.hood - 0.12], [0.3, s.hood], [s.ws[0], s.hood], [s.ws[0], s.belt], ...s.tail, [s.L, c]]).map(([y, z]) => [Y(y), z]);
  const tailZ = s.tail[s.tail.length - 1][1], lampZ = Math.max(c + BUMPER.height + 0.02, tailZ - 0.2), noseZ = s.hood - 0.22;
  const cabin = open ? [] : [
    k.prism("Glass", { across: "x", c: 0, width: glassW, outline: [[Y(s.ws[0]), s.belt], [Y(s.ws[1]), roofZ], [Y(s.rw[0]), roofZ], [Y(s.rw[1]), s.belt]], mat: GLASS_NAME }),
    k.box("Roof", { at: [0, Y((s.ws[1] + s.rw[0]) / 2), roofZ], size: [bodyW - 0.04, s.rw[0] - s.ws[1], ROOF_THICKNESS], mat: color }),
    k.group("Pillars", ...pillars.map((t, i) => {
      const y = s.ws[0] + t * (s.rw[1] - s.ws[0]);
      return mirrored(k, `Pillar ${i + 1}`, { x: glassW / 2, y: Y(y), z: s.belt, size: [PILLAR.width, PILLAR.depth, glassTop(y, s.belt, roofZ, s.ws, s.rw) - s.belt], mat: color });
    })),
  ];
  const cockpit = !open ? [] : [
    windscreen(k, { from: [Y(s.ws[0]), s.belt], to: [Y(s.ws[1]), s.H], width: glassW }),
    mirrored(k, "Seats", { x: glassW / 4, y: Y(s.ws[1] + 0.45), z: s.belt, size: [0.45, 0.5, 0.3], mat: "leather" }),
  ];
  return [
    k.prism("Body", { across: "x", c: 0, width: bodyW, outline: lower, mat: color }),
    ...cabin, ...cockpit,
    k.group("Lamps",
      mirrored(k, "Headlights", { x: bodyW / 2 - LAMP_SIZE.width / 2 - 0.1, y: Y(LAMP_SIZE.depth / 2), z: noseZ, size: [LAMP_SIZE.width, LAMP_SIZE.depth, LAMP_SIZE.height], mat: "lampClear" }),
      mirrored(k, "Taillights", { x: bodyW / 2 - LAMP_SIZE.width / 2 - 0.05, y: Y(s.L - LAMP_SIZE.depth / 2), z: lampZ, size: [LAMP_SIZE.width, LAMP_SIZE.depth, LAMP_SIZE.height], mat: "tailLamp" }),
      k.box("Grille", { at: [0, Y(LAMP_SIZE.depth / 2), noseZ], size: [0.5, LAMP_SIZE.depth, LAMP_SIZE.height], mat: "black" })),
    k.group("Bumpers", ...[0, s.L].map((v, i) => k.box(i ? "Rear" : "Front", { at: [0, Y(i ? v - BUMPER.depth / 2 : BUMPER.depth / 2), c], size: [bodyW - 0.1, BUMPER.depth, BUMPER.height], mat: "black" }))),
    axles(k, { ys: [Y(s.fo), Y(s.fo + s.wb)], outer, r: s.r, w: s.tw }),
  ];
}

const bodyWidth = (s) => s.W - 2 * (HUB_OUT + CAR_BODY_INSET);

/** a pickup's open bed behind the cab: a front wall, two side walls and a tailgate standing on the bed floor */
export const pickupBed = (k, s, color) => {
  const w = bodyWidth(s), len = s.L - s.cab, yMid = s.cab - s.L / 2 + len / 2, zWall = s.bedFloor;
  return [k.group("Bed",
    k.box("Bed liner", { at: [0, yMid, zWall], size: [w - 2 * s.wall, len, 0.02], mat: "black" }),
    k.box("Front wall", { at: [0, s.cab - s.L / 2 + s.wall / 2, zWall], size: [w, s.wall, s.bedWall], mat: color }),
    k.box("Tailgate", { at: [0, s.L / 2 - s.wall / 2, zWall], size: [w, s.wall, s.bedWall], mat: color }),
    mirrored(k, "Side walls", { x: (w - s.wall) / 2, y: yMid, z: zWall, size: [s.wall, len, s.bedWall], mat: color }))];
};

/** a van's cargo box: one body-coloured block from the cab back to the tail, with a dark rear-door seam */
export const cargoBox = (k, s, color) => {
  const w = bodyWidth(s), len = s.L - s.cab;
  return [k.group("Cargo box",
    k.box("Box", { at: [0, s.cab - s.L / 2 + len / 2, s.belt], size: [w, len, s.H - s.belt], mat: color }),
    k.box("Door seam", { at: [0, s.L / 2 - SLAB / 2, s.belt + 0.1], size: [SLAB, SLAB, s.H - s.belt - 0.3], mat: "black" }))];
};

/** the colour param every car and van shares */
export const COLOR_PARAM = (fallback = "carSilver") => ({ default: fallback, options: VEHICLE_COLOURS });

/** a whole car recipe from its spec (extras(k, spec, color) adds a pickup bed or a van's cargo box): `meta` fields (id, name, tags, description) plus the variants as { name: { color, requests } } */
export function carRecipe({ id, name, spec, tags, description, color = "carSilver", variants: presets, open = false, pillars, extras }) {
  const meta = {
    id, name, category: "Transportation", pack: "Cars", tags, description,
    params: { color: COLOR_PARAM(color) },
    size: () => [spec.W, spec.L, spec.H],
  };
  const variants = Object.fromEntries(Object.entries(presets).map(([key, { color: c, requests }]) => [key, { params: c ? { color: c } : {}, requests }]));
  const build = (input) => assemble(meta, input, (k, p) => [...carShell(k, spec, { color: p.color, open, ...(pillars ? { pillars } : {}) }), ...(extras ? extras(k, spec, p.color) : [])]);
  return { meta, variants, build };
}
