// Wood framing shared by the framing pack: a stud wall (with an optional door or window rough opening) standing on z = 0.
import { LUMBER, SHEET, STUD_LENGTH, STUD_SPACING, WALL_PLATES } from "./dimensions.mjs";

export const FRAMING_MATERIAL = "pine";
/** the finished wall's height: a bottom plate, the studs and a doubled top plate */
export const wallHeight = (stud = LUMBER["2x4"]) => STUD_LENGTH + WALL_PLATES * stud[0];
/** wall studs by nominal size (a 2x6 wall is the same stud length, 14 cm deep) */
export const STUD_PARAM = Object.freeze({ default: "2x4", options: ["2x4", "2x6"] });
/** headers by nominal size: doubled on edge, so they fill the wall's depth */
export const HEADER_PARAM = Object.freeze({ default: "2x8", options: ["2x6", "2x8", "2x10", "2x12"] });
/** the smallest cripple stud worth drawing */
const MIN_CRIPPLE = 0.05;

/** the centres of the full-length studs along a wall `length` long, measured from its left end: an end stud, one every `spacing`, an end stud */
export function studCentres(length, thickness, spacing = STUD_SPACING) {
  const xs = [thickness / 2];
  for (let n = 1; n * spacing + thickness / 2 < length - thickness - 0.01; n++) xs.push(n * spacing);
  xs.push(length - thickness / 2);
  return xs;
}

/**
 * A framed wall centred on `at` (x = 0, y = 0 by default). `opening` = { width, bottom, height } is a rough opening centred on x = 0, its bottom `bottom` above
 * the floor (0 for a door, which cuts the bottom plate; a window gets a rough sill) and `height` tall; the header goes on top.
 */
export function framedWall(k, { length, stud = "2x4", spacing = STUD_SPACING, opening = null, header = "2x8", at: [cx, cy] = [0, 0] }) {
  const [t, depth] = LUMBER[stud], mat = FRAMING_MATERIAL, total = wallHeight(LUMBER[stud]);
  const studBottom = t, studTop = t + STUD_LENGTH, x0 = -length / 2;
  const post = (name, x, z0, z1) => k.box(name, { at: [cx + x, cy, z0], size: [t, depth, z1 - z0], mat });
  const span = (name, xa, xb, z, h) => k.box(name, { at: [cx + (xa + xb) / 2, cy, z], size: [xb - xa, depth, h], mat });
  const spots = studCentres(length, t, spacing).map((x) => x0 + x);
  const parts = [];
  if (!opening) {
    parts.push(span("Bottom plate", x0, -x0, 0, t), k.group("Studs", ...spots.map((x, i) => post(`Stud ${i + 1}`, x, studBottom, studTop))));
  } else {
    const left = -opening.width / 2, right = opening.width / 2, top = opening.bottom + opening.height, headerH = LUMBER[header][1];
    if (top + headerH > studTop) throw new Error(`framedWall: the opening and its ${header} header (${(top + headerH).toFixed(2)} m) reach past the studs (${studTop.toFixed(2)} m)`);
    const clear = [left - 2 * t, right + 2 * t], inside = (x, lo, hi) => x > lo && x < hi;
    const grid = studCentres(length, t, spacing).map((x) => x0 + x); // the 16 in layout the studs and cripples follow
    const full = grid.filter((x) => !(x + t / 2 > clear[0] && x - t / 2 < clear[1]));
    const between = (lo, hi, z0, z1) => (z1 - z0 < MIN_CRIPPLE ? [] : grid.filter((x) => inside(x, lo + t / 2, hi - t / 2)).map((x, i) => post(`Cripple ${i + 1}`, x, z0, z1)));
    parts.push(
      ...(opening.bottom === 0
        ? [span("Bottom plate left", x0, left, 0, t), span("Bottom plate right", right, -x0, 0, t)]
        : [span("Bottom plate", x0, -x0, 0, t), span("Rough sill", left, right, opening.bottom - t, t)]),
      k.group("Studs", ...full.map((x, i) => post(`Stud ${i + 1}`, x, studBottom, studTop))),
      k.group("Opening",
        post("King stud left", left - 1.5 * t, studBottom, studTop), post("King stud right", right + 1.5 * t, studBottom, studTop),
        post("Jack stud left", left - t / 2, studBottom, top), post("Jack stud right", right + t / 2, studBottom, top),
        span("Header", left - t, right + t, top, headerH)),
      k.group("Cripples", ...between(left - t, right + t, top + headerH, studTop), ...(opening.bottom === 0 ? [] : between(left, right, studBottom, opening.bottom - t))));
  }
  parts.push(k.group("Top plates", span("Lower plate", x0, -x0, studTop, t), span("Upper plate", x0, -x0, studTop + t, t)));
  return { parts, height: total, depth };
}

/** the x of each joist in a floor of `count` joists `spacing` apart, centred on x = 0 */
export const joistCentres = (count, spacing) => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing);
/** subfloor sheets (4 x 8 ft, the long side across the joists, `thickness` thick) laid over x in [-length/2, length/2] and y in [-span/2, span/2] from height z */
export function subfloor(k, { length, span, z, thickness = SUBFLOOR_THICKNESS, mat = "birchPly" }) {
  const sheets = [];
  for (let y = -span / 2, row = 0; y < span / 2 - 1e-6; y += SHEET[1], row++) {
    const d = Math.min(SHEET[1], span / 2 - y);
    for (let x = -length / 2, n = 0; x < length / 2 - 1e-6; x += SHEET[0], n++) {
      const w = Math.min(SHEET[0], length / 2 - x);
      sheets.push(k.box(`Sheet ${row + 1}.${n + 1}`, { at: [x + w / 2, y + d / 2, z], size: [w, d, thickness], mat }));
    }
  }
  return k.group("Subfloor", ...sheets);
}
export const SUBFLOOR_THICKNESS = 0.019; // 3/4 in tongue-and-groove plywood
