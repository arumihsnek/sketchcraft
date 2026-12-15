import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const [POST_THICKNESS] = LUMBER["6x6"]; // a 6x6 post
const BEAM = { thickness: LUMBER["4x6"][0], height: LUMBER["4x6"][1] }; // 4x6 beams carry the rafters
const RAFTER = { thickness: LUMBER["2x6"][0], height: LUMBER["2x6"][1], pitch: 0.45, overhang: 0.4 }; // 2x6 rafters every 45 cm, running past the beams
const SLAT = { thickness: 0.02, height: 0.04, pitch: 0.3 }; // shade slats across the rafters
const POST_INSET = 0.1; // how far the posts stand in from the beam ends

export const meta = {
  id: "pergola",
  name: "Pergola",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "pergola", "shade", "patio", "outdoor structure", "timber", "backyard"],
  description: "A free-standing timber pergola: four 6x6 posts, two 4x6 beams, 2x6 rafters every 45 cm with their ends overhanging, and thin shade slats across the top. 3.6 m wide, 3 m deep and 2.7 m tall by default, in cedar, pine or white.",
  params: {
    width: { default: 3.6, min: 2, max: 6, unit: "m" },
    depth: { default: 3, min: 2, max: 5, unit: "m" },
    height: { default: 2.7, min: 2.2, max: 3.5, unit: "m" },
    wood: OUTDOOR_WOOD_PARAM,
  },
  size: (p) => [p.width, p.depth + 2 * RAFTER.overhang, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a pergola", "a 3.6 by 3 m timber pergola", "a garden pergola with shade slats"] },
  small: { params: { width: 2.4, depth: 2.4, height: 2.5, wood: "paintedWhite" }, requests: ["a small white pergola, 2.4 m square", "a compact patio pergola"] },
  large: { params: { width: 5, depth: 3.6, height: 2.9, wood: "pine" }, requests: ["a big 5 m pergola over the terrace", "a wide pine pergola for outdoor dining"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, depth: D, height: H, wood }) => {
  const slatTop = H, slatZ = slatTop - SLAT.height, rafterZ = slatZ - RAFTER.height, beamZ = rafterZ - BEAM.height;
  const postX = W / 2 - POST_INSET - POST_THICKNESS / 2, postY = D / 2 - POST_THICKNESS / 2, rafterCount = Math.floor((W - RAFTER.thickness) / RAFTER.pitch) + 1;
  const rafterSpan = (rafterCount - 1) * RAFTER.pitch, slatCount = Math.floor((D + 2 * RAFTER.overhang) / SLAT.pitch);
  return [
    k.group("Posts", ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => k.box("Post", { at: [sx * postX, sy * postY, 0], size: [POST_THICKNESS, POST_THICKNESS, beamZ + BEAM.height], mat: wood })))),
    k.group("Beams", ...[-1, 1].map((sy) => k.box("Beam", { at: [0, sy * postY, beamZ], size: [W, BEAM.thickness, BEAM.height], mat: wood }))),
    k.slats("Rafters", { at: [-rafterSpan / 2, 0, rafterZ], size: [RAFTER.thickness, D + 2 * RAFTER.overhang, RAFTER.height], count: rafterCount, pitch: [RAFTER.pitch, 0, 0], mat: wood }),
    k.slats("Shade slats", { at: [0, -((slatCount - 1) / 2) * SLAT.pitch, slatZ], size: [W, SLAT.thickness, SLAT.height], count: slatCount, pitch: [0, SLAT.pitch, 0], mat: wood }),
  ];
});
