import { assemble } from "../../../kit/model.mjs";

// each kind's footprint width: the widest part at the top
const KINDS = {
  stake: { width: 0.2 }, // a thin metal stake under a mushroom cap, the light underneath
  bollard: { width: 0.16 }, // a square post with a glowing band near the top
  lantern: { width: 0.34 }, // a pole carrying a glass lantern under a conical roof
};
const STAKE = { stemRadius: 0.012, lampRadius: 0.045, lampHeight: 0.07, capHeight: 0.05, capTop: 0.03 };
const BOLLARD = { post: 0.12, bandHeight: 0.06, bandFlare: 0.004, capHeight: 0.03, capSize: 0.16, bandFromTop: 0.1 };
const LANTERN = { poleRadius: 0.03, plate: 0.24, plateHeight: 0.03, glass: 0.2, glassHeight: 0.2, corner: 0.02, roofHeight: 0.1, roofRadius: 0.17, roofTop: 0.03 };

export const meta = {
  id: "path-light",
  name: "Path light",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "light", "path light", "lamp", "lantern", "outdoor lighting", "walkway", "landscape"],
  description: "A garden path light in three kinds: a slim stake light with a mushroom cap (45 cm), a square bollard light with a glowing band (80 cm), or a post lantern with a glass box and conical roof (1.5 m). Lit parts glow warm.",
  params: {
    kind: { default: "stake", options: Object.keys(KINDS) },
    height: { default: 0.45, min: 0.3, max: 2, unit: "m" },
  },
  size: (p) => [KINDS[p.kind].width, KINDS[p.kind].width, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a path light", "a 45 cm garden stake light", "a mushroom cap walkway light"] },
  bollard: { params: { kind: "bollard", height: 0.8 }, requests: ["a bollard light for the garden path", "an 80 cm square landscape bollard light"] },
  lantern: { params: { kind: "lantern", height: 1.5 }, requests: ["a post lantern, 1.5 m", "a garden lamp post with a glass lantern"] },
};

export const build = (input) => assemble(meta, input, (k, { kind, height: H }) => {
  if (kind === "stake") {
    const { stemRadius, lampRadius, lampHeight, capHeight, capTop } = STAKE, lampZ = H - capHeight - lampHeight;
    return [
      k.cyl("Stem", { at: [0, 0, 0], r: stemRadius, h: lampZ, mat: "black" }),
      k.cyl("Lamp", { at: [0, 0, lampZ], r: lampRadius, h: lampHeight, mat: "lampGlow" }),
      k.frustum("Cap", { at: [0, 0, H - capHeight], r1: KINDS.stake.width / 2, r2: capTop, h: capHeight, mat: "black" }),
    ];
  }
  if (kind === "bollard") {
    const { post, bandHeight, bandFlare, capHeight, capSize, bandFromTop } = BOLLARD;
    return [
      k.box("Post", { at: [0, 0, 0], size: [post, post, H - capHeight], mat: "castIron" }),
      k.box("Glow band", { at: [0, 0, H - capHeight - bandFromTop - bandHeight], size: [post + 2 * bandFlare, post + 2 * bandFlare, bandHeight], mat: "lampGlow" }),
      k.box("Cap", { at: [0, 0, H - capHeight], size: [capSize, capSize, capHeight], mat: "castIron" }),
    ];
  }
  const { poleRadius, plate, plateHeight, glass, glassHeight, corner, roofHeight, roofRadius, roofTop } = LANTERN, plateZ = H - roofHeight - glassHeight - plateHeight, glassZ = plateZ + plateHeight;
  return [
    k.cyl("Pole", { at: [0, 0, 0], r: poleRadius, h: plateZ, mat: "castIron" }),
    k.box("Plate", { at: [0, 0, plateZ], size: [plate, plate, plateHeight], mat: "castIron" }),
    k.box("Glass", { at: [0, 0, glassZ], size: [glass, glass, glassHeight], mat: "lampGlow" }),
    k.group("Corner posts", ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => k.box("Corner", { at: [sx * (glass / 2 - corner / 2), sy * (glass / 2 - corner / 2), glassZ], size: [corner, corner, glassHeight], mat: "castIron" }))),
    k.frustum("Roof", { at: [0, 0, H - roofHeight], r1: roofRadius, r2: roofTop, h: roofHeight, mat: "castIron" }),
  ];
});
