import { assemble } from "../../../kit/model.mjs";
import { orb } from "../../../kit/fixtures.mjs";
import { pot, potReach, SOIL_SLAB } from "../../../kit/plants.mjs";

const ORB_HEIGHT_IN_RADII = 2; // a rough ball stands twice its radius tall
const STEM_RADIUS = 0.012; // a stem is this thick next to a 1 m topiary
const POT = { h: 0.2, r1: 0.085, r2: 0.12 }; // shares of the whole height
const CONE_TIERS = 4;
const CONE = { tierHeight: 0.125, foot: 0.2, step: 0.2, narrowing: 0.7 }; // shares of the height; each tier's foot is `step` narrower than the last
// each shape, bottom to top: a ball (radius) or a cone of tiers, each preceded by a bare stem of this height: all shares of the height
const SHAPES = {
  ball: [{ form: "ball", r: 0.25, stem: 0.3 }],
  double: [{ form: "ball", r: 0.18, stem: 0.1 }, { form: "ball", r: 0.13, stem: 0.08 }],
  cone: [{ form: "cone", r: CONE.foot, stem: 0.3 }],
};
const widest = (shape) => Math.max(...SHAPES[shape].map((s) => s.r));

export const meta = {
  id: "topiary",
  name: "Topiary",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["topiary", "clipped", "potted", "ball", "cone", "garden", "plant", "entrance", "pot"],
  description: "A clipped topiary in a terracotta pot: a single ball on a bare stem, a double ball, or a tiered cone. 1 m tall by default, with a 60 cm table pair and a 1.6 m entrance-door double ball.",
  params: {
    height: { default: 1, min: 0.3, max: 2.5, unit: "m" },
    shape: { default: "ball", options: Object.keys(SHAPES) },
  },
  size: (p) => { const w = 2 * Math.max(widest(p.shape) * p.height, potReach(POT.r2 * p.height)); return [w, w, p.height + SOIL_SLAB]; },
};

export const variants = {
  default: { params: {}, requests: ["a topiary", "a clipped ball topiary in a pot", "a 1 m boxwood ball on a stem"] },
  cone: { params: { shape: "cone", height: 0.6 }, requests: ["a tiered cone topiary", "a small 60 cm cone shaped potted tree"] },
  double: { params: { shape: "double", height: 1.6 }, requests: ["a double ball topiary by the front door, 1.6 m", "a tall potted two-ball topiary"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, shape }) => {
  const parts = [pot(k, { at: [0, 0, 0], r1: POT.r1 * H, r2: POT.r2 * H, h: POT.h * H })];
  let z = POT.h * H + SOIL_SLAB;
  for (const [i, { form, r, stem }] of SHAPES[shape].entries()) {
    parts.push(k.cyl(`Stem ${i + 1}`, { at: [0, 0, z], r: STEM_RADIUS * H, h: stem * H, mat: "bark" }));
    z += stem * H;
    if (form === "ball") {
      parts.push(orb(k, { name: `Ball ${i + 1}`, at: [0, 0, z], r: r * H, mat: "leafDark" }));
      z += ORB_HEIGHT_IN_RADII * r * H;
    } else {
      parts.push(k.group("Cone", ...Array.from({ length: CONE_TIERS }, (_, t) => k.frustum(`Tier ${t + 1}`, {
        at: [0, 0, z + t * CONE.tierHeight * H], r1: (r - t * CONE.step * r) * H, r2: (r - t * CONE.step * r) * H * CONE.narrowing, h: CONE.tierHeight * H, mat: "leafDark" }))));
      z += CONE_TIERS * CONE.tierHeight * H;
    }
  }
  return parts;
});
