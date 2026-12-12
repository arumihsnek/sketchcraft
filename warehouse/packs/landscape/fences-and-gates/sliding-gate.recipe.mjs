import { assemble } from "../../../kit/model.mjs";
import { IRON_DEPTH, ironPanel } from "../../../kit/fences.mjs";

const TAIL = 0.4; // the cantilever gate's counterbalance tail, as a share of the opening
const LIFT = 0.12; // the leaf hangs this far above the pavement
const BEAM = { height: 0.16, depth: 0.1 }; // the rectangular box beam along the bottom of a cantilever gate
const POST = { size: 0.14, behind: 0.18, extra: 0.1 }; // roller and guide posts stand behind the leaf
const WHEEL = { radius: 0.06, length: 0.14 };
const COLOURS = { black: "castIron", galvanised: "steel", white: "paintedWhite" };

export const meta = {
  id: "sliding-gate",
  name: "Sliding gate",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["gate", "sliding gate", "cantilever", "driveway", "security", "rolling gate", "iron", "entrance"],
  description: "A cantilever sliding gate: an iron picket leaf on a heavy bottom beam, with a counterbalance tail, riding on roller posts so it needs no track. 4 m opening plus a 40% tail, 1.8 m tall by default, in black, galvanised or white.",
  params: {
    opening: { default: 4, min: 2.5, max: 6, unit: "m" },
    height: { default: 1.8, min: 1.2, max: 2.4, unit: "m" },
    colour: { default: "black", options: Object.keys(COLOURS) },
  },
  size: (p) => [p.opening * (1 + TAIL), POST.behind + POST.size / 2 + IRON_DEPTH / 2, p.height + LIFT],
};

export const variants = {
  default: { params: {}, requests: ["a sliding gate", "a 4 m cantilever sliding driveway gate", "a black iron sliding security gate"] },
  small: { params: { opening: 3, height: 1.5, colour: "white" }, requests: ["a small white sliding gate, 3 m", "a 1.5 m tall cantilever gate"] },
  tall: { params: { opening: 5, height: 2.2, colour: "galvanised" }, requests: ["a tall galvanised sliding gate, 5 m", "a 2.2 m security cantilever gate"] },
};

export const build = (input) => assemble(meta, input, (k, { opening: O, height: H, colour }) => {
  const mat = COLOURS[colour], L = O * (1 + TAIL), postY = IRON_DEPTH / 2 + POST.behind, postH = H + LIFT;
  return [
    ironPanel(k, { name: "Leaf", at: [0, 0, LIFT + BEAM.height], width: L, height: H - BEAM.height, mat }),
    k.box("Bottom beam", { at: [0, 0, LIFT], size: [L, BEAM.depth, BEAM.height], mat }),
    k.group("Posts", ...[0.1, 0.62].map((share, i) => k.group(`Roller post ${i + 1}`,
      k.box("Post", { at: [-L / 2 + share * L, postY - POST.size / 2 + IRON_DEPTH / 2, 0], size: [POST.size, POST.size, postH], mat: "concrete" }),
      k.cyl("Roller", { at: [-L / 2 + share * L - WHEEL.length / 2, IRON_DEPTH / 2 + BEAM.depth / 2, LIFT - WHEEL.radius], r: WHEEL.radius, h: WHEEL.length, axis: "x", mat: "black" })))),
  ];
});
