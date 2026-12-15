import { assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const FRAME = { width: 0.04, depth: 0.03 };
const SLAT = { width: 0.025, depth: 0.012, pitch: 0.15 }; // lattice slats: verticals against the wall, horizontals in front of them

/** how many slats of the lattice fit across `span` at the pitch (the first and last clear the frame) */
const slatsIn = (span) => Math.floor((span - SLAT.width) / SLAT.pitch) + 1;

export const meta = {
  id: "trellis",
  name: "Trellis",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "trellis", "lattice", "climbing plants", "wall panel", "timber", "backyard"],
  description: "A wall trellis for climbing plants: a timber frame holding a square lattice of slats every 15 cm, back against the wall (y = 0). 90 cm wide and 1.8 m tall by default.",
  params: {
    width: { default: 0.9, min: 0.4, max: 2.4, unit: "m" },
    height: { default: 1.8, min: 0.6, max: 3, unit: "m" },
    wood: OUTDOOR_WOOD_PARAM,
  },
  size: (p) => [p.width, FRAME.depth, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a trellis", "a 90 cm by 1.8 m garden trellis", "a lattice panel for climbing roses"] },
  wide: { params: { width: 1.8, height: 1.5, wood: "paintedWhite" }, requests: ["a wide white trellis, 1.8 m", "a lattice screen for the fence"] },
  tall: { params: { width: 0.6, height: 2.4, wood: "pine" }, requests: ["a tall narrow trellis for a pea or bean vine", "a 2.4 m pine trellis"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, wood }) => {
  const { width: f, depth } = FRAME, innerW = W - 2 * f, innerH = H - 2 * f, cols = slatsIn(innerW), rows = slatsIn(innerH);
  return [
    k.group("Frame",
      ...[-1, 1].map((s) => k.box("Upright", { at: [s * (W / 2 - f / 2), -depth / 2, 0], size: [f, depth, H], mat: wood })),
      ...[0, 1].map((i) => k.box("Rail", { at: [0, -depth / 2, i * (H - f)], size: [innerW, depth, f], mat: wood }))),
    k.slats("Vertical slats", { at: [-((cols - 1) / 2) * SLAT.pitch, -SLAT.depth / 2, f], size: [SLAT.width, SLAT.depth, innerH], count: cols, pitch: [SLAT.pitch, 0, 0], mat: wood }),
    k.slats("Horizontal slats", { at: [0, -SLAT.depth * 1.5, f + (innerH - (rows - 1) * SLAT.pitch - SLAT.width) / 2], size: [innerW, SLAT.depth, SLAT.width], count: rows, pitch: [0, 0, SLAT.pitch], mat: wood }),
  ];
});
