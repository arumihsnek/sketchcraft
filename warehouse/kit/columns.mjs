// Classical column parts shared by the round column and the pilaster: a plinth and torus base, a tapering shaft and a
// capital (neck, echinus, abacus), all sized as multiples of D, the width of the shaft at its foot (the Tuscan proportions).
import { WIDEST_RATIO, ORDER } from "./dimensions.mjs";

/** base 0.35 D, capital 0.4 D: the shaft takes the rest of the height */
export const COLUMN_BASE = ORDER.plinth.h + ORDER.torus.h;
export const COLUMN_CAPITAL = ORDER.neck.h + ORDER.echinus.h + ORDER.abacus.h;
export const columnShaftHeight = (height, d) => height - (COLUMN_BASE + COLUMN_CAPITAL) * d;
export { WIDEST_RATIO };

/**
 * The parts of a column standing on z = 0 at `at` = [x, y]: shape "round" (D across) or "square" (a pilaster's section, D wide in x and
 * `depth` in y, its heights still multiples of D). Returns a list of parts for the model's group.
 */
export function column(k, { shape = "round", at: [x, y], d, depth = d, height, mat }) {
  const sy = depth / d;
  const disc = (name, size, h, z, taper = 1) => (shape === "round"
    ? (taper === 1 ? k.cyl(name, { at: [x, y, z], r: (size * d) / 2, h, mat }) : k.frustum(name, { at: [x, y, z], r1: (size * d) / 2, r2: (size * d * taper) / 2, h, mat }))
    : (taper === 1 ? k.box(name, { at: [x, y, z], size: [size * d, size * d * sy, h], mat })
      : k.plan(name, { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * size * d) / 2, y + (b * size * d * sy) / 2]), z, h, taper, mat })));
  const { plinth, torus, neck, echinus, abacus, shaftTop } = ORDER;
  const baseH = COLUMN_BASE * d, shaftH = columnShaftHeight(height, d), capZ = baseH + shaftH;
  return [
    disc("Plinth", plinth.size, plinth.h * d, 0), disc("Base moulding", torus.size, torus.h * d, plinth.h * d),
    disc("Shaft", 1, shaftH, baseH, shaftTop),
    disc("Neck", neck.size, neck.h * d, capZ),
    disc("Echinus", neck.size, echinus.h * d, capZ + neck.h * d, echinus.size / neck.size),
    disc("Abacus", abacus.size, abacus.h * d, capZ + (neck.h + echinus.h) * d),
  ];
}
