import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";
import { PITCH_PARAM, pitchAngle } from "../../../kit/roofs.mjs";

const [PLY, CHORD] = LUMBER["2x6"]; // chords: 2x6 on edge, thickness then depth
const WEB = LUMBER["2x4"][1];
const TRUSS_SPACING = 0.61; // 24 in on centre, the usual truss spacing

export const meta = {
  id: "roof-truss",
  name: "Roof truss",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "roof truss", "truss", "king post", "fink truss", "roof framing", "carpentry", "roofing"],
  description: "Wood roof trusses at 61 cm (24 in) centres in 2x6 chords and 2x4 webs: a king-post truss (one vertical post and two struts) or a Fink truss (the W-shaped web pattern), with a lateral brace tying them when there is more than one. The span runs along x, the trusses stand in a row along y with the bottom chord on z = 0. 6 m, 6:12 and three trusses by default.",
  params: {
    span: { default: 6, min: 3, max: 12, unit: "m" },
    pitch: PITCH_PARAM(6),
    web: { default: "king-post", options: ["king-post", "fink"] },
    count: { default: 3, min: 1, max: 8, unit: "trusses" },
  },
  size: (p) => [p.span, (p.count - 1) * TRUSS_SPACING + PLY, CHORD / Math.cos(pitchAngle(p.pitch)) + (p.span / 2) * Math.tan(pitchAngle(p.pitch))],
};

export const variants = {
  default: { params: {}, requests: ["a roof truss", "three king-post roof trusses at 24 in centres, 6 m span", "a king post truss set"] },
  fink: { params: { web: "fink", span: 9, pitch: 5, count: 4 }, requests: ["a Fink truss roof set, 9 m span", "four W-pattern roof trusses at 5:12"] },
  single: { params: { count: 1, span: 4, pitch: 8 }, requests: ["a single 4 m king post truss, 8:12", "one roof truss"] },
};

export const build = (input) => assemble(meta, input, (k, { span, pitch, web, count }) => {
  const s = span / 2, tan = Math.tan(pitchAngle(pitch)), dv = CHORD / Math.cos(pitchAngle(pitch)), under = (x) => (s - Math.abs(x)) * tan; // the top chord's underside at x
  const apex = under(0), tops = (side) => [[side * s, dv], [0, dv + s * tan], [0, s * tan], [side * s, 0]];
  const trusses = Array.from({ length: count }, (_, i) => {
    const y = (i - (count - 1) / 2) * TRUSS_SPACING, strut = (x0, z0, x1, z1, n) => k.beam(n, { across: "y", c: y, width: PLY, from: [x0, z0], to: [x1, z1], t: WEB, mat: "pine" });
    const webs = web === "king-post"
      ? [k.box("Post", { at: [0, y, CHORD], size: [WEB, PLY, apex - CHORD], mat: "pine" }), ...[-1, 1].map((m) => strut(0, CHORD, m * s / 2, under(s / 2), "Strut"))]
      : [-1, 1].flatMap((m) => [strut(m * s / 3, CHORD, m * 2 * s / 3, under(2 * s / 3), "Web down"), strut(m * s / 3, CHORD, 0, apex, "Web up")]);
    return k.group(`Truss ${i + 1}`,
      k.box("Bottom chord", { at: [0, y, 0], size: [span, PLY, CHORD], mat: "pine" }),
      ...[-1, 1].map((m) => k.prism("Top chord", { across: "y", c: y, width: PLY, outline: tops(m), mat: "pine" })),
      ...webs);
  });
  const run = (count - 1) * TRUSS_SPACING + PLY;
  return [...trusses, ...(count > 1 ? [k.box("Lateral brace", { at: [0, 0, CHORD], size: [WEB, run, PLY], mat: "pine" })] : [])];
});
