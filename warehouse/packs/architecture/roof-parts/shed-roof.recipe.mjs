import { assemble } from "../../../kit/model.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, pitchAngle, skinDrop } from "../../../kit/roofs.mjs";

const FASCIA = 0.19; // a 1x8 fascia board at the low eave

export const meta = {
  id: "shed-roof",
  name: "Shed roof",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "roof", "shed roof", "mono pitch", "lean-to", "skillion", "roofing"],
  description: "A single-slope (shed or mono-pitch) roof with a fascia board along its low eave: it rises toward the back (+Y) and falls to the front (-Y). Pitch is rise over a 12 in run, so 3 is a gentle 3:12 (14 degrees). The lowest edge of the skin sits on z = 0 and the fascia hangs below it. 4 m deep and 6 m long by default.",
  params: {
    span: { default: 4, min: 1.5, max: 10, unit: "m" },
    length: { default: 6, min: 1.5, max: 20, unit: "m" },
    pitch: PITCH_PARAM(3),
    overhang: { default: 0.3, min: 0.1, max: 0.8, unit: "m" },
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => [p.length + 2 * p.overhang, p.span + 2 * p.overhang, FASCIA + skinDrop(p.pitch) + (p.span + 2 * p.overhang) * Math.tan(pitchAngle(p.pitch))],
};

export const variants = {
  default: { params: {}, requests: ["a shed roof", "a 3:12 mono-pitch roof, 4 by 6 m", "a lean-to roof in shingle"] },
  steel: { params: { span: 3, length: 4, pitch: 4, covering: "steel" }, requests: ["a small steel shed roof, 3 by 4 m", "a metal lean-to roof for a woodshed"] },
  modern: { params: { span: 7, length: 12, pitch: 2, overhang: 0.6, covering: "copper" }, requests: ["a low modern copper shed roof, 7 by 12 m", "a long skillion roof, 2:12"] },
};

export const build = (input) => assemble(meta, input, (k, { span, length, pitch, overhang, covering }) => {
  const depth = span + 2 * overhang, drop = skinDrop(pitch), rise = depth * Math.tan(pitchAngle(pitch)), wide = length + 2 * overhang;
  return [
    k.prism("Roof skin", { across: "x", width: wide, mat: covering, outline: [[-depth / 2, FASCIA + drop], [depth / 2, FASCIA + drop + rise], [depth / 2, FASCIA + rise], [-depth / 2, FASCIA]] }),
    k.box("Fascia", { at: [0, -depth / 2 + 0.0095, 0], size: [wide, 0.019, FASCIA], mat: "paintedWhite" }),
  ];
});
