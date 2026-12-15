// Truck parts: frame rails, wheels, a cab-over cab, a conventional tractor and a semi trailer. Same axes as vehicles.mjs (length along Y,
// front at -Y). A part takes the `y` where it starts so a tractor and a trailer can share one model (the tractor-trailer).
import { CAB_GAP, CAB_OVER, SEMI, TRUCK } from "./dimensions.mjs";
import { axles, dedupe, mirrored, windscreen } from "./vehicles.mjs";

const GLASS_T = 0.04; // a truck's windscreen is this thick, so it stands proud of the cab's sloped face
const GLASS_SKIM = 0.015; // side glass stands this far out of the cab's side
const WINDSCREEN_FROM = 0.1, WINDSCREEN_TO = 0.9; // how much of the sloped face the glass covers (fractions)
const GRILLE = { width: 1.2, depth: 0.03, height: 0.7 };
const LAMP = { width: 0.35, depth: 0.03, height: 0.2 };

/** the two frame rails and a cross member, y0 to y1 */
export const frameRails = (k, { y0, y1, width = TRUCK.frameHalf }) => k.group("Frame",
  mirrored(k, "Rails", { x: width, y: (y0 + y1) / 2, z: TRUCK.frameBottom, size: [TRUCK.railW, y1 - y0, TRUCK.frameH], mat: "black" }),
  k.box("Cross member", { at: [0, (y0 + y1) / 2, TRUCK.frameBottom], size: [2 * width, 0.15, TRUCK.frameH], mat: "black" }));

/** front and rear bumpers of the full-length vehicle between y0 and y1 */
export const truckBumpers = (k, { y0, y1, width = TRUCK.W - 0.3 }) => k.group("Bumpers",
  k.box("Front", { at: [0, y0 + TRUCK.bumperDepth / 2, TRUCK.bumperZ], size: [width, TRUCK.bumperDepth, TRUCK.bumperH], mat: "black" }),
  k.box("Rear", { at: [0, y1 - TRUCK.bumperDepth / 2, TRUCK.bumperZ], size: [width, TRUCK.bumperDepth, TRUCK.bumperH], mat: "black" }));

/** truck wheels: a single front axle at `front`, dual rear axles at `rears` (y of each) */
export const truckWheels = (k, { front = TRUCK.frontAxle, rears, outer = TRUCK.W / 2, r = TRUCK.wheelR, w = TRUCK.wheelW }) => k.group("Wheels",
  axles(k, { ys: [front], outer, r, w, name: "Front axle" }),
  axles(k, { ys: rears, outer, r, w, dual: true, name: "Rear axles" }));

/** a cab-over cab starting at y: a body with a leaning windscreen and side windows, `color` painted */
export function cabOver(k, { y = 0, color }) {
  const c = CAB_OVER, [rise, run] = [c.roof - c.wsBase, c.rake];
  const at = (f) => [y + f * run, c.wsBase + f * rise];
  return k.group("Cab",
    k.prism("Shell", { across: "x", c: 0, width: c.width, outline: [[y, c.z0], [y, c.wsBase], [y + c.rake, c.roof], [y + c.len, c.roof], [y + c.len, c.z0]], mat: color }),
    windscreen(k, { from: at(WINDSCREEN_FROM), to: at(WINDSCREEN_TO), width: c.width - 0.3, t: GLASS_T }),
    mirrored(k, "Side windows", { x: c.width / 2, y: y + c.rake + c.windowLen / 2 + 0.2, z: c.windowZ, size: [2 * GLASS_SKIM, c.windowLen, c.windowH], mat: "darkGlass" }),
    k.box("Headlamps", { at: [0, y + LAMP.depth / 2, c.z0 + 0.2], size: [c.width - 0.2, LAMP.depth, LAMP.height], mat: "lampClear" }));
}

/** the conventional highway tractor starting at y: hood, cab (day or sleeper), fuel tanks, stacks, fifth wheel, frame and wheels */
export function tractor(k, { y = 0, color, sleeper = true }) {
  const t = SEMI.tractor, cabW = SEMI.cabW, hoodW = cabW - 0.4, cabY = y + t.hood, endY = y + (sleeper ? t.sleeperEnd : t.cabEnd);
  const roof = sleeper ? t.sleeperRoof : t.dayRoof, glassBase = 2.2, glassTopY = cabY + 0.25;
  const outline = dedupe([[cabY, t.hoodZ0], [cabY, glassBase], [glassTopY, t.dayRoof], [y + t.cabEnd, t.dayRoof], [y + t.cabEnd, roof], [endY, roof], [endY, t.hoodZ0]]);
  return k.group("Tractor",
    frameRails(k, { y0: y + 0.2, y1: y + t.L }),
    k.prism("Hood", { across: "x", c: 0, width: hoodW, outline: [[y, t.hoodZ0], [y, t.hoodTop - 0.25], [y + 0.2, t.hoodTop], [cabY, t.hoodTop], [cabY, t.hoodZ0]], mat: color }),
    k.box("Grille", { at: [0, y + GRILLE.depth / 2, t.hoodZ0 + 0.15], size: [GRILLE.width, GRILLE.depth, GRILLE.height], mat: "chrome" }),
    mirrored(k, "Headlamps", { x: hoodW / 2 - LAMP.width / 2 - 0.05, y: y + LAMP.depth / 2, z: t.hoodTop - 0.4, size: [LAMP.width, LAMP.depth, LAMP.height], mat: "lampClear" }),
    k.group("Cab",
      k.prism("Shell", { across: "x", c: 0, width: cabW, outline, mat: color }),
      windscreen(k, { from: [cabY, glassBase + 0.1], to: [glassTopY - 0.02, t.dayRoof - 0.1], width: cabW - 0.3, t: GLASS_T }),
      mirrored(k, "Side windows", { x: cabW / 2, y: cabY + 0.9, z: 2.15, size: [2 * GLASS_SKIM, 0.9, 0.8], mat: "darkGlass" })),
    k.group("Fuel tanks", ...[-1, 1].map((s) => k.cyl("Tank", { at: [s * (SEMI.W / 2 - 0.5), cabY + 0.1, 0.55], r: 0.3, h: 1.1, axis: "y", mat: "stainless" }))),
    k.group("Stacks", ...[-1, 1].map((s) => k.cyl("Stack", { at: [s * (SEMI.W / 2 - 0.15), endY + 0.15, 1.2], r: 0.07, h: roof - 1.2, mat: "chrome" }))),
    k.cyl("Fifth wheel", { at: [0, y + t.fifth, TRUCK.frameBottom + TRUCK.frameH], r: 0.5, h: 0.12, mat: "black" }),
    truckBumpers(k, { y0: y, y1: y + t.L, width: 1.8 }),
    truckWheels(k, { front: y + t.front, rears: t.drive.map((v) => y + v), outer: SEMI.W / 2 }));
}

/** a 53 ft or 48 ft dry van or reefer trailer from its front at y: the box, underframe, kingpin plate, landing gear, rear doors and tandem axles */
export function trailer(k, { y = 0, length, color, reefer = false }) {
  const s = SEMI, unit = reefer ? s.reeferLen : 0, boxY = y + unit, boxLen = length;
  const end = boxY + boxLen, rails = [boxY, end];
  return k.group("Trailer",
    k.box("Box", { at: [0, (boxY + end) / 2, s.deck], size: [s.W - 0.1, boxLen, s.boxH], mat: color }),
    ...(reefer ? [k.group("Reefer unit", k.box("Unit", { at: [0, y + unit / 2, s.deck + s.boxH - s.reeferH], size: [s.W - 0.7, unit, s.reeferH], mat: "stainless" }), k.box("Vent", { at: [0, y + 0.005, s.deck + s.boxH - 0.9], size: [1.2, 0.01, 0.6], mat: "black" }))] : []),
    frameRails(k, { y0: rails[0], y1: rails[1] }),
    k.box("Kingpin plate", { at: [0, boxY + s.kingpin, s.deck - 0.1], size: [1.0, 1.0, 0.1], mat: "black" }),
    mirrored(k, "Landing gear", { x: 1.0, y: boxY + 3.2, z: 0, size: [0.1, 0.1, s.deck], mat: "steel" }),
    mirrored(k, "Rear door seams", { x: 0.02, y: end - 0.005, z: s.deck + 0.2, size: [0.02, 0.01, s.boxH - 0.4], mat: "black" }),
    axles(k, { ys: s.tandem.map((v) => end - v), outer: s.W / 2, r: TRUCK.wheelR, w: TRUCK.wheelW, dual: true, name: "Tandem axles" }));
}

/** the chassis every rigid cab-over truck shares: frame, bumpers, cab and wheels, `length` long from its front (the body goes on top).
 *  rears = each rear axle's distance from the tail. Returns the parts and `bodyY`, where the body starts. */
export function rigid(k, { length, color, rears }) {
  const y0 = -length / 2;
  return {
    bodyY: y0 + CAB_OVER.len + CAB_GAP,
    parts: [
      frameRails(k, { y0: y0 + TRUCK.bumperDepth, y1: y0 + length }),
      cabOver(k, { y: y0, color }),
      truckBumpers(k, { y0, y1: y0 + length }),
      truckWheels(k, { front: y0 + TRUCK.frontAxle, rears: rears.map((v) => y0 + length - v) }),
    ],
  };
}
