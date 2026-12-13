import { assemble } from "../../../kit/model.mjs";

const SIZES = Object.freeze({ "10 lb": [0.4, 0.17, 0.07], "15 lb": [0.46, 0.2, 0.09], "25 lb": [0.6, 0.24, 0.1] }); // width, depth, height of the bag before its crown
const CROWN = { inset: 0.02, rise: 0.025 };
const STRAP = { width: 0.1, thickness: 0.02, post: 0.02, rise: 0.03 };
const COLOURS = ["canvasBlack", "safetyOrange", "parkGreen", "clothMustard"];

export const meta = {
  id: "sandbag",
  name: "Sandbag",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "sandbag", "shot bag", "grip", "weight", "previs", "set"],
  description: "A canvas sandbag (shot bag) with a carry strap: 10, 15 or 25 lb, in black, orange, green or yellow. Stack up to three, one on the other, to weigh down a stand.",
  params: { weight: { default: "15 lb", options: Object.keys(SIZES) }, colour: { default: "canvasBlack", options: COLOURS }, stack: { default: 1, min: 1, max: 3, unit: "bags" } },
  size: (p) => {
    const [w, d, h] = SIZES[p.weight];
    return [w, d, p.stack * (h + CROWN.rise) + STRAP.rise];
  },
};

export const variants = {
  default: { params: {}, requests: ["a sandbag", "a 15 lb sandbag for a film set", "a black shot bag"] },
  heavy: { params: { weight: "25 lb", colour: "safetyOrange" }, requests: ["a 25 lb sandbag", "a big orange sandbag"] },
  light: { params: { weight: "10 lb", colour: "parkGreen" }, requests: ["a small 10 lb sandbag", "a green shot bag"] },
  stacked: { params: { stack: 3 }, requests: ["three sandbags stacked", "a stack of black sandbags"] },
};

export const build = (input) => assemble(meta, input, (k, { weight, colour, stack }) => {
  const [w, d, h] = SIZES[weight], bagH = h + CROWN.rise, top = stack * bagH;
  return [
    ...Array.from({ length: stack }, (_, i) => k.cushion(`Bag ${i + 1}`, { at: [0, 0, i * bagH], size: [w, d, h], mat: colour, ...CROWN })),
    k.group("Strap",
      ...[-1, 1].map((s) => k.box("Post", { at: [s * (STRAP.width / 2 - STRAP.post / 2), 0, top], size: [STRAP.post, STRAP.thickness, STRAP.rise], mat: "linen" })),
      k.box("Loop", { at: [0, 0, top + STRAP.rise - STRAP.thickness], size: [STRAP.width, STRAP.thickness, STRAP.thickness], mat: "linen" })),
  ];
});
