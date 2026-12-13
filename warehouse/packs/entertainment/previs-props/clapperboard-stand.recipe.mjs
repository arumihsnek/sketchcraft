import { assemble } from "../../../kit/model.mjs";
import { tripodLegs, tripodSpan } from "../../../kit/stage.mjs";

const LEG = { top: 0.55, spread: 0.3, t: 0.025 };
const SLATE = { size: [0.3, 0.015, 0.24], lines: 4, line: [0.26, 0.003, 0.012], lineMargin: 0.035 };
const CLAPPER = { height: 0.04, stripes: 10, open: 25 }; // open: the angle the stick is raised to, in degrees
const POLE = { radius: 0.014, bracket: 0.03 };
const OPENING = ["closed", "open"];

const clapperTop = ({ opening }) => (opening === "open"
  ? SLATE.size[0] * Math.sin((CLAPPER.open * Math.PI) / 180) + CLAPPER.height * Math.cos((CLAPPER.open * Math.PI) / 180)
  : CLAPPER.height);

export const meta = {
  id: "clapperboard-stand",
  name: "Clapperboard on stand",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "clapperboard", "slate", "stand", "previs", "set", "movie"],
  description: "A film slate with a striped clapper stick on a light three-leg stand: a 30 x 24 cm black slate with four lines for the scene, take and roll, and a hinged black-and-white clapper on top, closed or raised. The height is the top of the slate (1.1 m by default).",
  params: { height: { default: 1.1, min: 0.8, max: 1.5, unit: "m" }, clapper: { default: "closed", options: OPENING } },
  size: (p) => [Math.max(tripodSpan(LEG.spread, LEG.t)[0], SLATE.size[0]), tripodSpan(LEG.spread, LEG.t)[1], p.height + clapperTop({ opening: p.clapper })],
};

export const variants = {
  default: { params: {}, requests: ["a clapperboard on a stand", "a film slate on a stand with the clapper down", "a movie clapperboard on tripod legs"] },
  open: { params: { clapper: "open" }, requests: ["a clapperboard on a stand with the clapper raised", "an open film slate on a stand"] },
  low: { params: { height: 0.85 }, requests: ["a low clapperboard stand for a tabletop shot", "a short slate stand, 85 cm"] },
};

export const build = (input) => assemble(meta, input, (k, { height, clapper }) => {
  const slateZ = height - SLATE.size[2], stripe = SLATE.size[0] / CLAPPER.stripes, hinge = [-SLATE.size[0] / 2, 0, height];
  const lineZ = (i) => slateZ + SLATE.lineMargin + i * ((SLATE.size[2] - 2 * SLATE.lineMargin) / (SLATE.lines - 1));
  return [
    tripodLegs(k, { top: LEG.top, spread: LEG.spread, t: LEG.t, mat: "black" }),
    k.cyl("Pole", { at: [0, SLATE.size[1] + POLE.radius, LEG.top - 0.05], r: POLE.radius, h: slateZ + SLATE.size[2] / 2 - LEG.top + 0.05, mat: "steel" }),
    k.group("Slate",
      k.box("Board", { at: [0, 0, slateZ], size: SLATE.size, mat: "black" }),
      ...Array.from({ length: SLATE.lines }, (_, i) => k.box("Line", { at: [0, -SLATE.size[1] / 2 - SLATE.line[1] / 2, lineZ(i) - SLATE.line[2] / 2], size: SLATE.line, mat: "white" })),
      k.box("Bracket", { at: [0, SLATE.size[1] / 2 + POLE.bracket / 4, slateZ + SLATE.size[2] / 2 - 0.03], size: [0.05, POLE.bracket / 2, 0.06], mat: "steel" })),
    k.turned("Clapper", { center: hinge, axis: [0, 1, 0], angle: clapper === "open" ? -CLAPPER.open : 0 },
      ...Array.from({ length: CLAPPER.stripes }, (_, i) => k.box(`Stripe ${i + 1}`, { at: [-SLATE.size[0] / 2 + stripe * (i + 0.5), 0, height], size: [stripe, SLATE.size[1], CLAPPER.height], mat: i % 2 ? "white" : "black" }))),
  ];
});
