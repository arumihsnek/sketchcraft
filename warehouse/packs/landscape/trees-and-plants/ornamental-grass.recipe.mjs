import { assemble } from "../../../kit/model.mjs";
import { leafRing } from "../../../kit/fixtures.mjs";

const BLADE_THICKNESS = 0.002; // half a leafRing blade's thickness
// rings of blades, as shares of the clump's height: count (a multiple of 4), length and tilt in degrees; blade width is a share of height too
const RINGS = [
  { count: 8, length: 0.95, tilt: 72 },
  { count: 8, length: 0.9, tilt: 52 },
  { count: 8, length: 0.8, tilt: 32 },
  { count: 4, length: 0.55, tilt: 16 },
];
const BLADE_WIDTH = 0.045;
const TUFT = 0.03; // the blades start from a tuft this share of the height wide
const COLOURS = { golden: "grassGold", green: "leafLight", blue: "sage" };
const rad = (deg) => (deg * Math.PI) / 180;
const reachOf = (height) => Math.max(...RINGS.map((r) => r.length * height * Math.cos(rad(r.tilt)) + BLADE_THICKNESS));
const topOf = (height) => (TUFT * height) / 2 + Math.max(...RINGS.map((r) => r.length * height * Math.sin(rad(r.tilt)) + BLADE_THICKNESS));

export const meta = {
  id: "ornamental-grass",
  name: "Ornamental grass",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["grass", "ornamental", "fountain grass", "miscanthus", "plant", "garden", "border", "landscape"],
  description: "A fountain-shaped clump of ornamental grass: rings of long narrow blades rising from a tuft and arching outward. 80 cm tall by default; a low 40 cm border clump and a 1.6 m pampas-style plume are the other sizes.",
  params: {
    height: { default: 0.8, min: 0.2, max: 2.5, unit: "m" },
    colour: { default: "golden", options: Object.keys(COLOURS) },
  },
  size: (p) => [2 * reachOf(p.height), 2 * reachOf(p.height), topOf(p.height)],
};

export const variants = {
  default: { params: {}, requests: ["ornamental grass", "a clump of golden fountain grass", "an 80 cm garden grass"] },
  low: { params: { height: 0.4, colour: "blue" }, requests: ["a low blue grass clump", "a small border grass, 40 cm"] },
  tall: { params: { height: 1.6, colour: "green" }, requests: ["a tall pampas-style grass, 1.6 m", "a big green miscanthus clump"] },
};

export const build = (input) => assemble(meta, input, (k, { height, colour }) => [
  k.cyl("Tuft", { at: [0, 0, 0], r: TUFT * height, h: TUFT * height, mat: "soil" }),
  k.group("Blades", ...RINGS.map((ring, i) => leafRing(k, { name: `Ring ${i + 1}`, at: [0, 0, TUFT * height / 2], count: ring.count, length: ring.length * height, width: BLADE_WIDTH * height, tilt: ring.tilt, mat: COLOURS[colour] }))),
]);
