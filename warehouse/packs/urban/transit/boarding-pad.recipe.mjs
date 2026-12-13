import { assemble } from "../../../kit/model.mjs";

const SLAB = { height: 0.15, mat: "concrete" };
const CURB = { width: 0.15, height: 0.15 };
const TACTILE = { width: 0.6, rib: 0.025, pitch: 0.075, height: 0.008, door: 1.2 }; // the strip at the bus door: its depth from the curb, rib size and length
const MARK = { width: 0.1, height: 0.004 }; // the painted outline of the boarding zone
const DOOR_GAP = 0.3; // the boarding zone starts this far from the pad's end
const ZONE_MARGIN = 0.2; // and this far from the curb and from the back of the pad

export const meta = {
  id: "boarding-pad",
  name: "Bus boarding pad",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "bus stop", "boarding pad", "landing pad", "accessible", "curb", "tactile", "sidewalk"],
  description: "An accessible bus stop landing pad: a concrete slab 15 cm up at the curb with a granite curb along the street edge (toward -Y), a yellow ribbed tactile strip where the front door opens and a white outline of the boarding zone. 3 m long and 1.5 m deep by default; 6 m for an articulated bus.",
  params: { length: { default: 3, min: 2.4, max: 12, unit: "m" }, depth: { default: 1.5, min: 1.2, max: 3, unit: "m" } },
  size: (p) => [p.length, p.depth + CURB.width, SLAB.height + TACTILE.height],
};

export const variants = {
  default: { params: {}, requests: ["a bus boarding pad", "an accessible bus stop landing pad with a curb", "a concrete bus stop pad, 3 m by 1.5 m"] },
  long: { params: { length: 6, depth: 2 }, requests: ["a 6 m bus stop pad for an articulated bus", "a long bus boarding platform with a tactile strip"] },
  compact: { params: { length: 2.4, depth: 1.2 }, requests: ["a small 2.4 m bus stop pad", "a minimum size bus boarding pad"] },
};

export const build = (input) => assemble(meta, input, (k, { length, depth }) => {
  const slabY = CURB.width + depth / 2, curbY = CURB.width / 2, x0 = -length / 2 + DOOR_GAP;
  const ribs = Math.floor(TACTILE.width / TACTILE.pitch), stripX = x0 + TACTILE.door / 2;
  const outline = [
    k.box("Front line", { at: [0, CURB.width + ZONE_MARGIN + MARK.width / 2, SLAB.height], size: [length - 2 * DOOR_GAP, MARK.width, MARK.height], mat: "white" }),
    k.box("Back line", { at: [0, CURB.width + depth - ZONE_MARGIN - MARK.width / 2, SLAB.height], size: [length - 2 * DOOR_GAP, MARK.width, MARK.height], mat: "white" }),
  ];
  return [
    k.box("Curb", { at: [0, curbY, 0], size: [length, CURB.width, CURB.height], mat: "stone" }),
    k.box("Slab", { at: [0, slabY, 0], size: [length, depth, SLAB.height], mat: SLAB.mat }),
    k.group("Tactile strip", ...Array.from({ length: ribs }, (_, i) => k.box(`Rib ${i + 1}`, { at: [stripX, CURB.width + (i + 0.5) * TACTILE.pitch, SLAB.height], size: [TACTILE.door, TACTILE.rib, TACTILE.height], mat: "safetyYellow" }))),
    k.group("Boarding zone", ...outline),
  ];
});
