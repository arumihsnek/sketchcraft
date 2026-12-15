// Parking parts: painted stall markings and flat pictograms (the letter P, the wheelchair) that lie on the ground or stand on a sign.
import { PAINT_THICKNESS, PAVEMENT_THICKNESS } from "./dimensions.mjs";

/**
 * Pictograms drawn in a unit square centred on the origin: rects [cx, cy, w, h] and discs [cx, cy, r], all in the "ink" colour except
 * discs with `knockout`, which are the background drawn over the ink (the hole of a wheel). layer 0 is drawn first, layer 1 on top of it.
 */
export const GLYPHS = Object.freeze({
  P: {
    rects: [{ r: [-0.18, 0, 0.16, 1], layer: 0 }, { r: [0.08, 0.42, 0.52, 0.16], layer: 0 }, { r: [0.08, 0.04, 0.52, 0.16], layer: 0 }, { r: [0.26, 0.23, 0.16, 0.42], layer: 0 }],
    discs: [],
  },
  wheelchair: {
    rects: [{ r: [-0.1, 0.1, 0.1, 0.42], layer: 0 }, { r: [0.08, -0.1, 0.36, 0.09], layer: 0 }, { r: [0.24, -0.25, 0.09, 0.3], layer: 0 }],
    discs: [{ d: [0, 0.4, 0.09], layer: 0 }, { d: [-0.06, -0.22, 0.27], layer: 0 }, { d: [-0.06, -0.22, 0.2], layer: 1, knockout: true }],
  },
});

/**
 * A pictogram placed on a flat plane. plane "ground": lying on z = `at` z, facing up; plane "front": standing in the plane of y = `at` y,
 * facing -Y, centred at `at` x and z. `size` is the unit square's side, `t` the thickness of each layer.
 */
export function pictogram(k, name, glyph, { plane, at: [x, y, z], size, t = PAINT_THICKNESS, ink, ground }) {
  const { rects, discs } = GLYPHS[glyph];
  const rect = ({ r: [cx, cy, w, h], layer }) => plane === "ground"
    ? k.box("Bar", { at: [x + cx * size, y + cy * size, z + layer * t], size: [w * size, h * size, t], mat: ink })
    : k.box("Bar", { at: [x + cx * size, y - (layer + 1) * t / 2, z + cy * size - (h * size) / 2], size: [w * size, t, h * size], mat: ink });
  const disc = ({ d: [cx, cy, r], layer, knockout }) => plane === "ground"
    ? k.cyl("Disc", { at: [x + cx * size, y + cy * size, z + layer * t], r: r * size, h: t, mat: knockout ? ground : ink })
    : k.cyl("Disc", { at: [x + cx * size, y - (layer + 1) * t, z + cy * size], r: r * size, h: t, axis: "y", mat: knockout ? ground : ink });
  return k.group(name, ...rects.map(rect), ...discs.map(disc));
}

/**
 * The painted markings and pavement of one or two rows of stalls, centred on the origin. Stalls are `stallWidth` wide and `length` deep; with
 * two rows they face each other across an `aisle`. Lines are `line` wide and lie just above the pavement.
 */
export function stallLayout(k, { count, rows = 1, stallWidth, length, aisle, line, paint = "white" }) {
  const W = count * stallWidth, D = rows * length + (rows - 1) * aisle, z = PAVEMENT_THICKNESS;
  const rowY = (r) => -D / 2 + r * (length + aisle); // the near edge of row r
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const head = r === 0 ? rowY(r) + line / 2 : rowY(r) + length - line / 2, mid = rowY(r) + length / 2;
    lines.push(k.box(`Head line ${r + 1}`, { at: [0, head, z], size: [W, line, PAINT_THICKNESS], mat: paint }));
    lines.push(k.group(`Dividers ${r + 1}`, ...Array.from({ length: count + 1 }, (_, i) => {
      const edge = i === 0 ? line / 2 : i === count ? -line / 2 : 0;
      return k.box(`Divider ${i + 1}`, { at: [-W / 2 + i * stallWidth + edge, mid, z], size: [line, length, PAINT_THICKNESS], mat: paint });
    })));
  }
  return [k.box("Pavement", { at: [0, 0, 0], size: [W, D, PAVEMENT_THICKNESS], mat: "asphalt" }), k.group("Markings", ...lines)];
}
