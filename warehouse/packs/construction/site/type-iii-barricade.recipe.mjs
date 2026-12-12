import { assemble } from "../../../kit/model.mjs";

const RAIL = { height: 0.2, thickness: 0.025, gap: 0.15, bottom: 0.3 }; // 8 in rails, the lowest at least a foot off the ground
const STRIPE = { width: 0.1, thickness: 0.003 };
const POST = { width: 0.05, depth: 0.1 };
const FOOT = { width: 0.1, length: 0.9, height: 0.05 };
const LAMP = { radius: 0.06, height: 0.12 };
const MARGIN = 0.12; // the rails reach this far past each post

export const meta = {
  id: "type-iii-barricade",
  name: "Road barricade",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "barricade", "type iii barricade", "road closed", "road work", "site", "traffic safety", "barrier"],
  description: "A Type III road barricade: two or three striped rails (orange and white, 20 cm tall) on two upright posts with sled feet, and an amber warning lamp on top. Three rails make the full road-closure barricade, two the narrower Type II. 2.44 m (8 ft) long by default, front toward -Y.",
  params: {
    length: { default: 2.44, min: 1.2, max: 3.66, unit: "m" },
    rails: { default: 3, min: 2, max: 3, unit: "rails" },
    lamp: { default: "lamp", options: ["lamp", "none"] },
  },
  size: (p) => [p.length, FOOT.length, topOf(p) + (p.lamp === "lamp" ? LAMP.height : 0)],
};
const topOf = (p) => RAIL.bottom + p.rails * RAIL.height + (p.rails - 1) * RAIL.gap;

export const variants = {
  default: { params: {}, requests: ["a road barricade", "a Type III barricade with three striped rails", "a road closed barricade with a lamp"] },
  narrow: { params: { rails: 2, length: 1.5, lamp: "none" }, requests: ["a Type II barricade with two rails, 1.5 m", "a short two-rail road barricade"] },
  wide: { params: { length: 3.66 }, requests: ["a wide 12 ft Type III barricade", "a long striped road closure barricade with a lamp"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const { length, rails, lamp } = p, postX = length / 2 - MARGIN, top = topOf(p), stripes = Math.floor(length / STRIPE.width);
  const rail = (i) => {
    const z = RAIL.bottom + i * (RAIL.height + RAIL.gap);
    return k.group(`Rail ${i + 1}`,
      k.box("Board", { at: [0, 0, z], size: [length, RAIL.thickness, RAIL.height], mat: "white" }),
      k.slats("Stripes", { at: [-length / 2 + STRIPE.width * 1.5, -RAIL.thickness / 2 - STRIPE.thickness / 2, z], size: [STRIPE.width, STRIPE.thickness, RAIL.height], count: Math.floor((stripes - 1) / 2), pitch: [2 * STRIPE.width, 0, 0], mat: "safetyOrange" }));
  };
  return [
    k.group("Frames", ...[-1, 1].map((s) => k.group("Frame",
      k.box("Post", { at: [s * postX, RAIL.thickness / 2 + POST.depth / 2, FOOT.height], size: [POST.width, POST.depth, top - FOOT.height], mat: "black" }),
      k.box("Foot", { at: [s * postX, 0, 0], size: [FOOT.width, FOOT.length, FOOT.height], mat: "black" })))),
    ...Array.from({ length: rails }, (_, i) => rail(i)),
    ...(lamp === "lamp" ? [k.cyl("Warning lamp", { at: [postX, RAIL.thickness / 2 + POST.depth / 2, top], r: LAMP.radius, h: LAMP.height, mat: "ember" })] : []),
  ];
});
