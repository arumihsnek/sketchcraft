import { assemble } from "../../../kit/model.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, pitchAngle, skinDrop } from "../../../kit/roofs.mjs";

export const meta = {
  id: "gable-roof",
  name: "Gable roof",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "roof", "gable roof", "pitched roof", "shingles", "roofing", "house roof"],
  description: "A gable roof skin: two slopes meeting at a ridge, with the eaves overhanging the walls. The ridge runs along x, pitch is given the builder's way (6 means 6 in of rise over a 12 in run, 26.6 degrees), and the roof's lowest edge sits on z = 0, so raise it to the wall top. 8 m span, 10 m long and 6:12 by default, 45 cm overhang all round, in shingle, tile, steel or copper.",
  params: {
    span: { default: 8, min: 3, max: 14, unit: "m" },
    length: { default: 10, min: 3, max: 24, unit: "m" },
    pitch: PITCH_PARAM(6),
    overhang: { default: 0.45, min: 0.1, max: 1, unit: "m" },
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => {
    const half = p.span / 2 + p.overhang;
    return [p.length + 2 * p.overhang, 2 * half, skinDrop(p.pitch) + half * Math.tan(pitchAngle(p.pitch))];
  },
};

export const variants = {
  default: { params: {}, requests: ["a gable roof", "a 6:12 gable roof, 8 m span", "a shingle roof for a house, 8 by 10 m"] },
  steep: { params: { span: 6, length: 7, pitch: 12, covering: "steel" }, requests: ["a steep 12:12 steel gable roof, 6 m span", "an A-frame style gable roof in steel"] },
  tile: { params: { span: 10, length: 14, pitch: 4, overhang: 0.7, covering: "terracotta" }, requests: ["a low pitched terracotta tile roof, 10 by 14 m", "a wide-eaved gable roof in clay tile"] },
};

export const build = (input) => assemble(meta, input, (k, { span, length, pitch, overhang, covering }) => {
  const half = span / 2 + overhang, drop = skinDrop(pitch), zTop = drop + half * Math.tan(pitchAngle(pitch));
  return [k.prism("Roof skin", {
    across: "x", width: length + 2 * overhang, mat: covering,
    outline: [[-half, drop], [0, zTop], [half, drop], [half, 0], [0, zTop - drop], [-half, 0]],
  })];
});
