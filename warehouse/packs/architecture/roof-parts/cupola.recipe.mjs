import { assemble } from "../../../kit/model.mjs";
import { orb } from "../../../kit/fixtures.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, pitchAngle } from "../../../kit/roofs.mjs";

const BASE_HEIGHT = 0.1;
const BODY_INSET = 0.04; // the louvered body stands this far in from the base
const CORNICE = { height: 0.06, overhang: 0.06 };
const ROOF_OVERHANG = 0.08;
const ROOF_TAPER = 0.05; // the pyramid ends in a small flat, which the finial stands on
const LOUVER = { pitch: 0.06, height: 0.035, thickness: 0.02 };
const POST = 0.05;
const BALL = 0.045;
const SPIRE = { radius: 0.03, height: 0.3 };

export const meta = {
  id: "cupola",
  name: "Cupola",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "cupola", "roof", "barn cupola", "ventilator", "roofing", "weathervane", "roof vent"],
  description: "A square cupola for a barn, garage or porch ridge: a base, a louvered ventilator body between corner posts, a cornice, a four-sided pyramid roof and a ball or spire finial. Pitch is rise over a 12 in run. 90 cm square and 70 cm of louvres by default; it stands on z = 0, so set it on the ridge.",
  params: {
    width: { default: 0.9, min: 0.6, max: 1.6, unit: "m" },
    bodyHeight: { default: 0.7, min: 0.4, max: 1.2, unit: "m" },
    pitch: PITCH_PARAM(10),
    finial: { default: "ball", options: ["ball", "spire"] },
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => [2 * roofHalf(p), 2 * roofHalf(p), roofTop(p) + (p.finial === "ball" ? 2 * BALL : SPIRE.height)],
};
const roofHalf = (p) => p.width / 2 + CORNICE.overhang + ROOF_OVERHANG;
const roofRise = (p) => roofHalf(p) * (1 - ROOF_TAPER) * Math.tan(pitchAngle(p.pitch));
const roofTop = (p) => BASE_HEIGHT + p.bodyHeight + CORNICE.height + roofRise(p);

export const variants = {
  default: { params: {}, requests: ["a cupola", "a louvered barn cupola with a ball finial", "a roof cupola, 90 cm square"] },
  copper: { params: { covering: "copper", finial: "spire", pitch: 12 }, requests: ["a copper cupola with a spire", "a steep copper-roofed cupola with a spire finial"] },
  small: { params: { width: 0.6, bodyHeight: 0.45, covering: "steel", pitch: 8 }, requests: ["a small steel cupola for a shed, 60 cm", "a compact cupola with a steel roof"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const { width, bodyHeight, covering, finial } = p, body = width - 2 * BODY_INSET, bodyZ = BASE_HEIGHT, topZ = bodyZ + bodyHeight;
  const louverCount = Math.floor((bodyHeight - 0.04) / LOUVER.pitch), louverW = body - 2 * POST;
  const face = (name, s, axis) => k.slats(name, {
    at: axis === "x" ? [0, s * (body / 2 - LOUVER.thickness / 2), bodyZ + 0.04] : [s * (body / 2 - LOUVER.thickness / 2), 0, bodyZ + 0.04],
    size: axis === "x" ? [louverW, LOUVER.thickness, LOUVER.height] : [LOUVER.thickness, louverW, LOUVER.height], count: louverCount, pitch: [0, 0, LOUVER.pitch], mat: "paintedWhite",
  });
  const eaves = width + 2 * CORNICE.overhang, half = roofHalf(p), roofZ = topZ + CORNICE.height, top = roofZ + roofRise(p);
  return [
    k.box("Base", { at: [0, 0, 0], size: [width, width, BASE_HEIGHT], mat: "paintedWhite" }),
    k.box("Core", { at: [0, 0, bodyZ], size: [body - 2 * LOUVER.thickness, body - 2 * LOUVER.thickness, bodyHeight], mat: "black" }),
    k.group("Corner posts", ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => k.box("Post", { at: [sx * (body / 2 - POST / 2), sy * (body / 2 - POST / 2), bodyZ], size: [POST, POST, bodyHeight], mat: "paintedWhite" }))),
    k.group("Louvres", face("Front", -1, "x"), face("Back", 1, "x"), face("Left", -1, "y"), face("Right", 1, "y")),
    k.box("Cornice", { at: [0, 0, topZ], size: [eaves, eaves, CORNICE.height], mat: "paintedWhite" }),
    k.plan("Roof", { points: [[-half, -half], [half, -half], [half, half], [-half, half]], z: roofZ, h: roofRise(p), taper: ROOF_TAPER, mat: covering }),
    finial === "ball" ? orb(k, { name: "Finial", at: [0, 0, top], r: BALL, mat: covering === "copper" ? "copper" : "brass" }) : k.frustum("Finial", { at: [0, 0, top], r1: SPIRE.radius, r2: 0.004, h: SPIRE.height, mat: "brass" }),
  ];
});
