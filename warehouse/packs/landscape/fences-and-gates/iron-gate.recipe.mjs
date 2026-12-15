import { assemble } from "../../../kit/model.mjs";
import { IRON_DEPTH, ironPanel } from "../../../kit/fences.mjs";

const POST = { size: 0.1, extra: 0.1 };
const LIFT = 0.05;
const GAP = 0.02;
const LATCH = { plate: 0.08, depth: 0.012, height: 0.12, shareOfHeight: 0.55 };
const COLOURS = { black: "castIron", white: "paintedWhite", green: "parkGreen" };

export const meta = {
  id: "iron-gate",
  name: "Iron gate",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["gate", "iron gate", "pedestrian gate", "wrought iron", "metal", "entrance", "garden", "spear"],
  description: "A wrought-iron pedestrian gate: one iron leaf with spear-topped pickets between two square posts, with a latch plate. 1 m wide and 1.2 m tall by default, in black, white or green; wider and taller versions.",
  params: {
    width: { default: 1, min: 0.7, max: 1.6, unit: "m" },
    height: { default: 1.2, min: 0.9, max: 2, unit: "m" },
    colour: { default: "black", options: Object.keys(COLOURS) },
  },
  size: (p) => [p.width + 2 * (GAP + POST.size), POST.size, p.height + LIFT + POST.extra],
};

export const variants = {
  default: { params: {}, requests: ["an iron gate", "a black wrought iron garden gate, 1 m", "a pedestrian metal gate with spear tops"] },
  white: { params: { colour: "white", height: 1, width: 0.9 }, requests: ["a low white iron gate", "a 90 cm white metal garden gate"] },
  tall: { params: { height: 1.8, width: 1.2, colour: "green" }, requests: ["a tall green iron side gate, 1.8 m", "a 1.2 m wide metal side gate"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, colour }) => {
  const mat = COLOURS[colour], postX = W / 2 + GAP + POST.size / 2, postH = H + LIFT + POST.extra;
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.box("Post", { at: [s * postX, 0, 0], size: [POST.size, POST.size, postH], mat }))),
    ironPanel(k, { name: "Leaf", at: [0, 0, LIFT], width: W, height: H, mat }),
    k.box("Latch", { at: [W / 2 - LATCH.plate / 2, -IRON_DEPTH / 2 - LATCH.depth / 2, LIFT + H * LATCH.shareOfHeight], size: [LATCH.plate, LATCH.depth, LATCH.height], mat: "brass" }),
  ];
});
