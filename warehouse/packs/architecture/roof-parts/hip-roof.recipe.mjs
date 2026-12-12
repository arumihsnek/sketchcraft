import { assemble } from "../../../kit/model.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, ROOF_THICKNESS, pitchAngle } from "../../../kit/roofs.mjs";

export const meta = {
  id: "hip-roof",
  name: "Hip roof",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "roof", "hip roof", "hipped roof", "pitched roof", "shingles", "roofing", "house roof"],
  description: "A hip roof skin: four slopes of the same pitch, two trapezoids and two triangles, rising from the eaves to a short ridge (a square plan makes a pyramid). Pitch is rise over a 12 in run (6 is 26.6 degrees) and the lowest edge of the skin sits on z = 0. 8 x 10 m, 6:12 and a 45 cm overhang by default.",
  params: {
    width: { default: 10, min: 3, max: 24, unit: "m" },
    depth: { default: 8, min: 3, max: 24, unit: "m" },
    pitch: PITCH_PARAM(6),
    overhang: { default: 0.45, min: 0.1, max: 1, unit: "m" },
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => {
    const short = Math.min(p.width, p.depth) / 2 + p.overhang;
    return [p.width + 2 * p.overhang, p.depth + 2 * p.overhang, ROOF_THICKNESS * Math.cos(pitchAngle(p.pitch)) + short * Math.tan(pitchAngle(p.pitch))];
  },
};

export const variants = {
  default: { params: {}, requests: ["a hip roof", "a 6:12 hip roof over an 8 by 10 m house", "a hipped shingle roof"] },
  pyramid: { params: { width: 6, depth: 6, pitch: 9, covering: "terracotta" }, requests: ["a pyramid hip roof over a 6 m square, in tile", "a square hipped roof, 9:12, terracotta"] },
  steel: { params: { width: 14, depth: 9, pitch: 4, overhang: 0.7, covering: "steel" }, requests: ["a low 4:12 steel hip roof, 14 by 9 m", "a wide hipped metal roof with deep eaves"] },
};

export const build = (input) => assemble(meta, input, (k, { width, depth, pitch, overhang, covering }) => {
  const a = pitchAngle(pitch), eaveZ = ROOF_THICKNESS * Math.cos(a), hx = width / 2 + overhang, hy = depth / 2 + overhang;
  const ridgeZ = eaveZ + Math.min(hx, hy) * Math.tan(a), ridge = Math.abs(hx - hy); // half the ridge's length
  const along = hx >= hy; // the ridge runs along x when the plan is wider than deep
  const [rx, ry] = along ? [ridge, 0] : [0, ridge];
  const corner = (sx, sy) => [sx * hx, sy * hy, eaveZ], top = (sx, sy) => [sx * rx, sy * ry, ridgeZ];
  const face = (name, points) => k.extrude(name, { points, dist: ROOF_THICKNESS, toward: [0, 0, -1], mat: covering });
  // the two long slopes are trapezoids, the two hips triangles (a square plan has a single point where the ridge would be)
  const long = along ? [-1, 1].map((s) => [corner(-1, s), corner(1, s), top(1, 0), top(-1, 0)]) : [-1, 1].map((s) => [corner(s, -1), corner(s, 1), top(0, 1), top(0, -1)]);
  const hips = along ? [-1, 1].map((s) => [corner(s, -1), corner(s, 1), top(s, 0)]) : [-1, 1].map((s) => [corner(-1, s), corner(1, s), top(0, s)]);
  const unique = (pts) => pts.filter((p, i, all) => all.findIndex((q) => q.every((v, j) => Math.abs(v - p[j]) < 1e-9)) === i);
  return [...long, ...hips].map((pts, i) => face(`Slope ${i + 1}`, unique(pts)));
});
