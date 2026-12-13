import { assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";
import { PLAY_COLOURS } from "../../../kit/dimensions.mjs";

const PLATFORM = { size: 0.9, thickness: 0.05, post: 0.09, guard: 0.6, panel: 0.02, panelBase: 0.1 };
const CHUTE = { width: 0.4, thickness: 0.04, wall: 0.04, wallHeight: 0.1, slope: 0.75, exit: 0.25, lip: 0.03 }; // slope: rise over run; exit: height of the chute's foot
const LADDER = { lean: 0.4, footReach: 1.3, rail: 0.05, rung: 0.03, pitch: 0.25, inset: 0.2 };

const runOf = (H) => (H - CHUTE.exit) / CHUTE.slope;

export const meta = {
  id: "slide",
  name: "Slide",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "slide", "park", "kids", "play", "outdoor", "ladder"],
  description: "A playground slide: a square timber platform on four posts with solid guards on three sides, a ladder up the back (+Y) and a straight plastic chute with raised edges running off the front (-Y). The platform is 1.2 m up by default; pick the wood and the chute colour.",
  params: {
    height: { default: 1.2, min: 0.6, max: 1.8, unit: "m" },
    wood: OUTDOOR_WOOD_PARAM,
    chute: { default: "carBlue", options: PLAY_COLOURS },
  },
  size: (p) => [PLATFORM.size, PLATFORM.size / 2 + runOf(p.height) + PLATFORM.size / 2 + LADDER.lean + LADDER.rail * LADDER.footReach, p.height + PLATFORM.guard],
};

export const variants = {
  default: { params: {}, requests: ["a playground slide", "a slide with a ladder and a blue chute, 1.2 m", "a kids' slide on a wooden platform"] },
  tall: { params: { height: 1.8, chute: "carYellow" }, requests: ["a tall playground slide, 1.8 m", "a big slide with a yellow chute"] },
  toddler: { params: { height: 0.7, chute: "carRed", wood: "pine" }, requests: ["a toddler slide, 70 cm", "a low red slide for small children"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, wood, chute }) => {
  const half = PLATFORM.size / 2, postC = half - PLATFORM.post / 2, deckZ = H - PLATFORM.thickness, run = runOf(H);
  const rungs = Math.max(2, Math.floor(H / LADDER.pitch)), ladderBack = half + LADDER.lean;
  const guardH = PLATFORM.guard - PLATFORM.panelBase;
  return [
    k.group("Platform",
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => k.box("Post", { at: [sx * postC, sy * postC, 0], size: [PLATFORM.post, PLATFORM.post, H + PLATFORM.guard], mat: wood })),
      k.box("Deck", { at: [0, 0, deckZ], size: [PLATFORM.size, PLATFORM.size, PLATFORM.thickness], mat: wood }),
      ...[-1, 1].map((s) => k.box("Side guard", { at: [s * (half - PLATFORM.panel / 2), 0, H + PLATFORM.panelBase], size: [PLATFORM.panel, PLATFORM.size, guardH], mat: wood })),
      k.box("Back guard", { at: [0, half - PLATFORM.panel / 2, H + PLATFORM.panelBase], size: [PLATFORM.size, PLATFORM.panel, guardH], mat: wood })),
    k.group("Ladder",
      ...[-1, 1].map((s) => k.beam("Rail", { across: "x", c: s * LADDER.inset, width: LADDER.rail, from: [ladderBack, 0], to: [half, deckZ], t: LADDER.rail, mat: wood, grounded: true })),
      ...Array.from({ length: rungs }, (_, i) => {
        const f = (i + 1) / (rungs + 1);
        return k.box("Rung", { at: [0, ladderBack - f * LADDER.lean, f * deckZ - LADDER.rung / 2], size: [2 * LADDER.inset, LADDER.rung, LADDER.rung], mat: "steel" });
      })),
    k.group("Chute",
      k.beam("Bed", { across: "x", c: 0, width: CHUTE.width, from: [-half, H - CHUTE.lip], to: [-half - run, CHUTE.exit], t: CHUTE.thickness, mat: chute }),
      ...[-1, 1].map((s) => k.beam("Edge", { across: "x", c: s * (CHUTE.width / 2 - CHUTE.wall / 2), width: CHUTE.wall, from: [-half, H - CHUTE.lip + CHUTE.wallHeight / 2], to: [-half - run, CHUTE.exit + CHUTE.wallHeight / 2], t: CHUTE.wallHeight + CHUTE.thickness, mat: chute }))),
  ];
});
