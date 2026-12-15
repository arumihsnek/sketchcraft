import { assemble } from "../../../kit/model.mjs";
import { TRIM_THICKNESS } from "../../../kit/trim.mjs";

const SHEET = 0.003; // gutter sheet metal is about 0.7 mm, drawn thicker so it reads
const GUTTER = { k: { width: 0.127, height: 0.1 }, round: { radius: 0.0635 } }; // a 5 in K-style, a 5 in half-round
const SPOUT = { x: 0.076, y: 0.051 }; // a 2 x 3 in rectangular downspout
const SPOUT_FOOT = 0.05; // the splash block's thickness
const ELBOW_REACH = 0.2;
const SPLASH = { x: 0.25, y: 0.3 };
const FASCIA = 0.19;
const ARC_STEPS = 12;
const OUTLET = 0.04;
const WALL = { thickness: 0.1, shown: 0.7 }; // the strip of house wall shown under the fascia

const gutterWidth = (style) => (style === "k-style" ? GUTTER.k.width : 2 * GUTTER.round.radius);
const gutterHeight = (style) => (style === "k-style" ? GUTTER.k.height : GUTTER.round.radius);
/** the gutter's section [[y, z]]: a trough open at the top, back against the fascia at y = 0 */
function gutterOutline(style) {
  const t = SHEET;
  if (style === "k-style") {
    const { width: w, height: h } = GUTTER.k;
    return [[0, h], [0, 0], [-0.85 * w, 0], [-w, 0.25 * h], [-w, h], [-w + t, h], [-w + t, 0.25 * h + t], [-0.85 * w + t, t], [-t, t], [-t, h]];
  }
  const R = GUTTER.round.radius, arc = (r, from, to) => Array.from({ length: ARC_STEPS + 1 }, (_, i) => { const a = Math.PI * (from + ((to - from) * i) / ARC_STEPS); return [-R + r * Math.cos(a), R + r * Math.sin(a)]; });
  return [...arc(R, 1, 2), ...arc(R - t, 2, 1)];
}

export const meta = {
  id: "gutter-and-downspout",
  name: "Gutter and downspout",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "gutter", "downspout", "rain gutter", "roofing", "eave", "drainage", "house exterior"],
  description: "A rain gutter on a fascia board with a downspout, outlet, elbow and splash block: a 5 in K-style or half-round trough in white, steel, copper or black metal and a 2 x 3 in rectangular downspout at the left end. The fascia's front is the plane y = 0 and the gutter projects toward -Y over a strip of house wall behind it; the gutter's top edge is at the height you choose. 3 m long at 3 m high by default.",
  params: {
    length: { default: 3, min: 1, max: 8, unit: "m" },
    height: { default: 3, min: 2.2, max: 6, unit: "m" },
    style: { default: "k-style", options: ["k-style", "half-round"] },
    metal: { default: "paintedWhite", options: ["paintedWhite", "steel", "copper", "black"] },
  },
  size: (p) => [p.length, TRIM_THICKNESS + WALL.thickness + gutterWidth(p.style) / 2 + SPOUT.y / 2 + ELBOW_REACH, p.height + 0.02],
};

export const variants = {
  default: { params: {}, requests: ["a gutter and downspout", "a white K-style gutter with a downspout, 3 m", "a rain gutter on a fascia with a downspout"] },
  copper: { params: { style: "half-round", metal: "copper", height: 3.6 }, requests: ["a copper half-round gutter with a downspout, 3.6 m high", "a half-round copper rain gutter"] },
  long: { params: { length: 6, height: 2.6, metal: "black" }, requests: ["a long black gutter with a downspout, 6 m", "a 6 m black K-style gutter on a low eave"] },
};

export const build = (input) => assemble(meta, input, (k, { length, height, style, metal }) => {
  const w = gutterWidth(style), h = gutterHeight(style), top = height, bottom = top - h, x = -length / 2 + SPLASH.x / 2, y = -w / 2;
  const footTop = SPOUT_FOOT + SPOUT.y, front = y - SPOUT.y / 2 - ELBOW_REACH;
  return [
    k.box("Wall", { at: [0, TRIM_THICKNESS + WALL.thickness / 2, top - FASCIA + 0.02 - WALL.shown], size: [length, WALL.thickness, WALL.shown], mat: "linen" }),
    k.box("Fascia", { at: [0, TRIM_THICKNESS / 2, top - FASCIA + 0.02], size: [length, TRIM_THICKNESS, FASCIA], mat: "paintedWhite" }),
    k.prism("Gutter", { across: "x", width: length, mat: metal, outline: gutterOutline(style).map(([u, z]) => [u, z + bottom]) }),
    k.box("Outlet", { at: [x, y, bottom - OUTLET], size: [SPOUT.x, SPOUT.y, OUTLET], mat: metal }),
    k.box("Downspout", { at: [x, y, footTop], size: [SPOUT.x, SPOUT.y, bottom - OUTLET - footTop], mat: metal }),
    k.box("Elbow", { at: [x, (front + y + SPOUT.y / 2) / 2, SPOUT_FOOT], size: [SPOUT.x, y + SPOUT.y / 2 - front, SPOUT.y], mat: metal }),
    k.box("Splash block", { at: [x, front + SPLASH.y / 2, 0], size: [SPLASH.x, SPLASH.y, SPOUT_FOOT], mat: "concrete" }),
  ];
});
