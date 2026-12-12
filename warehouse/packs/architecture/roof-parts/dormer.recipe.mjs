import { assemble } from "../../../kit/model.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, skinDrop } from "../../../kit/roofs.mjs";

const WALL = 0.12; // the dormer's front wall
const CHEEK = 0.1; // its side walls
const MARGIN = { front: 0.6, side: 0.5, back: 0.5 }; // the main roof shown around the dormer
const MAIN_SKIN = 0.05;
const DORMER_SKIN = 0.03;
const OVERHANG = 0.25;
const WINDOW = { sill: 0.3, side: 0.25, head: 0.2, glass: 0.012 };

/** the numbers the size and the build both need */
function layout(p) {
  const tanM = p.pitch / 12, tanD = p.dormerPitch / 12, dropM = skinDrop(p.pitch, MAIN_SKIN), dropD = skinDrop(p.dormerPitch, DORMER_SKIN);
  const halfRoof = p.width / 2 + OVERHANG, ridgeRise = p.wallHeight + halfRoof * tanD;
  const zf = dropM + MARGIN.front * tanM; // the main roof's top surface where the dormer's front wall stands (y = 0)
  return { tanM, tanD, dropM, dropD, halfRoof, zf, zE: zf + p.wallHeight, zR: zf + ridgeRise, yEnd: ridgeRise / tanM + MARGIN.back, yEave: p.wallHeight / tanM, yRidge: ridgeRise / tanM };
}

export const meta = {
  id: "dormer",
  name: "Dormer",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "dormer", "roof", "gable dormer", "attic window", "roofing", "house roof"],
  description: "A gable dormer on a pitched roof: a front wall with a window, two triangular cheek walls that follow the main slope, a small gable roof with eave overhangs and the patch of main roof it stands on. The main roof rises toward +Y and the dormer faces -Y. 1.4 m wide with a 1.1 m front wall on an 8:12 main roof by default.",
  params: {
    width: { default: 1.4, min: 0.9, max: 2.6, unit: "m" },
    wallHeight: { default: 1.1, min: 0.8, max: 1.6, unit: "m" },
    pitch: PITCH_PARAM(8),
    dormerPitch: PITCH_PARAM(8),
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => {
    const l = layout(p);
    return [p.width + 2 * MARGIN.side, MARGIN.front + l.yEnd, l.dropM + (MARGIN.front + l.yEnd) * l.tanM];
  },
};

export const variants = {
  default: { params: {}, requests: ["a dormer", "a gable dormer with a window on an 8:12 roof", "an attic dormer, 1.4 m wide"] },
  wide: { params: { width: 2.2, wallHeight: 1.3, pitch: 10, dormerPitch: 6, covering: "terracotta" }, requests: ["a wide tile-roofed dormer, 2.2 m", "a large gable dormer on a steep roof"] },
  small: { params: { width: 0.95, wallHeight: 0.85, pitch: 6, covering: "steel" }, requests: ["a small steel dormer, 95 cm wide", "a little gable dormer for a low roof"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const { width, wallHeight, covering } = p, L = layout(p), half = width / 2;
  const ww = width - 2 * WINDOW.side, wz = L.zf + WINDOW.sill, wh = wallHeight - WINDOW.sill - WINDOW.head, side = (width - ww) / 4;
  const wallY = WALL / 2, quad = (name, pts) => k.extrude(name, { points: pts, dist: DORMER_SKIN, toward: [0, 0, -1], mat: covering });
  const slope = (s) => [[s * L.halfRoof, -OVERHANG, L.zE], [0, -OVERHANG, L.zR], [0, L.yRidge, L.zR], [s * L.halfRoof, L.yEave, L.zE]];
  const infillSide = L.zE + OVERHANG * L.tanD - L.dropD, infillApex = L.zE + L.halfRoof * L.tanD - L.dropD;
  const mainRise = (L.yEnd + MARGIN.front) * L.tanM;
  return [
    k.prism("Main roof", { across: "x", width: width + 2 * MARGIN.side, mat: covering, outline: [[-MARGIN.front, L.dropM], [L.yEnd, L.dropM + mainRise], [L.yEnd, mainRise], [-MARGIN.front, 0]] }),
    k.group("Front wall",
      k.box("Sill wall", { at: [0, wallY, L.zf], size: [width, WALL, WINDOW.sill], mat: "paintedWhite" }),
      ...[-1, 1].map((s) => k.box("Jamb wall", { at: [s * (ww / 2 + side), wallY, wz], size: [2 * side, WALL, wh], mat: "paintedWhite" })),
      k.box("Head wall", { at: [0, wallY, wz + wh], size: [width, WALL, WINDOW.head], mat: "paintedWhite" }),
      k.box("Glass", { at: [0, wallY, wz], size: [ww, WINDOW.glass, wh], mat: "glass" })),
    k.group("Cheeks", ...[-1, 1].map((s) => k.prism("Cheek", { across: "x", c: s * (half - CHEEK / 2), width: CHEEK, mat: "paintedWhite", outline: [[0, L.zf], [L.yEave, L.zE], [0, L.zE]] }))),
    k.prism("Gable infill", { across: "y", c: WALL / 2, width: WALL, mat: "paintedWhite", outline: [[-half, L.zE], [half, L.zE], [half, infillSide], [0, infillApex], [-half, infillSide]] }),
    k.group("Dormer roof", quad("Left slope", slope(-1)), quad("Right slope", slope(1))),
  ];
});
