import { assemble } from "../../../kit/model.mjs";

const TUBE = 0.04; // square steel tube section
const POST = 0.12;
const GAP = 0.05; // between the gate's ends and its posts
const FINISH = { galvanised: "steel", green: "parkGreen", white: "paintedWhite" };
const HINGE = { height: 0.06, depth: 0.03 };

export const meta = {
  id: "farm-gate",
  name: "Farm gate",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["gate", "farm gate", "field gate", "tube gate", "steel", "paddock", "agricultural", "ranch"],
  description: "A steel field gate: a tube frame with five horizontal bars, a diagonal brace and hinges, hung between two timber posts. 3.66 m (12 ft) wide and 1.3 m tall by default; 3 m and 4.27 m widths and a white paddock finish.",
  params: {
    width: { default: 3.66, min: 2.4, max: 5, unit: "m" },
    height: { default: 1.3, min: 1, max: 1.8, unit: "m" },
    finish: { default: "galvanised", options: Object.keys(FINISH) },
  },
  size: (p) => [p.width + 2 * (GAP + POST), POST, p.height + 0.1],
};

export const variants = {
  default: { params: {}, requests: ["a farm gate", "a 12 foot galvanised field gate", "a steel tube paddock gate"] },
  narrow: { params: { width: 3, height: 1.2, finish: "green" }, requests: ["a 3 m green farm gate", "a narrow steel field gate"] },
  wide: { params: { width: 4.27, finish: "white" }, requests: ["a wide 14 foot white paddock gate", "a 4.3 m white farm gate"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, finish }) => {
  const mat = FINISH[finish], bars = 5, lift = 0.1, gate = H, span = W - 2 * TUBE, barGap = (gate - TUBE) / (bars - 1), outer = W / 2 + GAP + POST / 2;
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.box("Post", { at: [s * outer, 0, 0], size: [POST, POST, H + lift], mat: "cedar" }))),
    k.group("Frame",
      ...[-1, 1].map((s) => k.box("End", { at: [s * (W / 2 - TUBE / 2), 0, lift], size: [TUBE, TUBE, gate], mat })),
      ...Array.from({ length: bars }, (_, i) => k.box(`Bar ${i + 1}`, { at: [0, 0, lift + i * barGap], size: [span, TUBE, TUBE], mat })),
      k.beam("Brace", { across: "y", c: 0, width: TUBE, from: [-W / 2 + TUBE, lift + TUBE], to: [W / 2 - TUBE, lift + gate - TUBE], t: TUBE * 0.8, mat })),
    k.group("Hinges", ...[0, 1].map((i) => k.box("Hinge", { at: [-W / 2 - GAP / 2, -HINGE.depth / 2 - TUBE / 2, lift + 0.15 + i * (gate - 0.3 - HINGE.height)], size: [GAP + 0.1, HINGE.depth, HINGE.height], mat: "castIron" }))),
  ];
});
