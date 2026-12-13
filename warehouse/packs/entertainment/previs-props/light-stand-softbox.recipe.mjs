import { assemble } from "../../../kit/model.mjs";
import { flare, tripodLegs, tripodSpan } from "../../../kit/stage.mjs";

const SOFTBOXES = Object.freeze({ "60 cm": 0.6, "90 cm": 0.9, "120 cm": 1.2 });
const SOFTBOX = { depthShare: 0.55, taper: 0.35, diffuser: 0.01, inset: 0.04 }; // depth as a share of the front's width, the narrowing at the back, the white diffuser's thickness (it stands proud of the front) and how far it is inset from the edges
const LEG = { top: 0.45, spread: 0.4, t: 0.025 };
const COLLAR = { radius: 0.03, height: 0.1 };
const SECTIONS = [0.02, 0.016, 0.012]; // radii of the stand's telescoping sections, thickest first
const HEAD = [0.12, 0.1, 0.1]; // the light head the softbox clips to: width, depth, height
const HEAD_GAP = 0.1; // from the stand's axis to the softbox's back

const depthOf = (box) => box * SOFTBOX.depthShare;
const frontOf = (box) => HEAD_GAP + depthOf(box) + SOFTBOX.diffuser;

export const meta = {
  id: "light-stand-softbox",
  name: "Light stand with softbox",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "light", "softbox", "stand", "previs", "photo", "studio"],
  description: "A studio light stand with a softbox: a three-leg stand with a telescoping column, a light head and a softbox facing -Y with a white diffuser. The height is the top of the softbox (2.2 m by default); the softbox is 60, 90 or 120 cm square.",
  params: { height: { default: 2.2, min: 1.4, max: 3.2, unit: "m" }, softbox: { default: "60 cm", options: Object.keys(SOFTBOXES) } },
  size: (p) => {
    const box = SOFTBOXES[p.softbox], [w, d] = tripodSpan(LEG.spread, LEG.t);
    return [Math.max(w, box), Math.max(LEG.spread + LEG.t / 2, frontOf(box)) + d - LEG.spread - LEG.t / 2, p.height];
  },
};

export const variants = {
  default: { params: {}, requests: ["a light stand with a softbox", "a studio softbox on a stand, 60 cm", "a film light with a softbox on a tripod stand"] },
  large: { params: { softbox: "120 cm", height: 2.6 }, requests: ["a large softbox on a light stand", "a 120 cm softbox on a tall stand"] },
  low: { params: { softbox: "90 cm", height: 1.5 }, requests: ["a low light stand with a 90 cm softbox", "a softbox on a short stand for a seated interview"] },
};

export const build = (input) => assemble(meta, input, (k, { height, softbox }) => {
  const box = SOFTBOXES[softbox], depth = depthOf(box), centre = height - box / 2;
  const sectionLength = (centre - LEG.top) / SECTIONS.length;
  return [
    tripodLegs(k, { top: LEG.top, spread: LEG.spread, t: LEG.t, mat: "black" }),
    k.group("Column",
      k.cyl("Collar", { at: [0, 0, LEG.top - COLLAR.height / 2], r: COLLAR.radius, h: COLLAR.height, mat: "castIron" }),
      ...SECTIONS.map((r, i) => k.cyl(`Section ${i + 1}`, { at: [0, 0, LEG.top + i * sectionLength], r, h: sectionLength, mat: "chrome" }))),
    k.box("Light head", { at: [0, -HEAD[1] / 2, centre - HEAD[2] / 2], size: HEAD, mat: "castIron" }),
    k.group("Softbox",
      flare(k, { name: "Shell", at: [0, -(HEAD_GAP + depth / 2), centre], size: [box, depth, box], taper: SOFTBOX.taper, mat: "black" }),
      k.box("Diffuser", { at: [0, -(HEAD_GAP + depth) - SOFTBOX.diffuser / 2, centre - box / 2 + SOFTBOX.inset / 2], size: [box - SOFTBOX.inset, SOFTBOX.diffuser, box - SOFTBOX.inset], mat: "white" })),
  ];
});
