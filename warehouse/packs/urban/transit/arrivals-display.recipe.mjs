import { assemble } from "../../../kit/model.mjs";

const POLE = 0.1;
const TOP = 3.2; // the top of the pole
const SIGN = { width: 0.9, depth: 0.16, pad: 0.06, linePitch: 0.14, face: 0.01 };
const LINE = { width: 0.64, height: 0.05, route: 0.12, inset: 0.06 }; // each row of amber text: the destination bar and a route-number block
const HEADER = 0.06;
const TEXT_REACH = SIGN.face * 1.5; // the amber text stands this far off the housing

export const meta = {
  id: "arrivals-display",
  name: "Arrivals display",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "arrivals", "real time", "display", "sign", "bus stop", "led", "information"],
  description: "A real-time arrivals sign on a 3.2 m steel pole: a black LED panel with two to four rows of amber text (a route block and a destination bar each) and a blue header strip. One face by default; the double-sided one reads from both directions.",
  params: { lines: { default: 3, min: 2, max: 4, unit: "rows" }, sides: { default: "single", options: ["single", "double"] } },
  size: (p) => [SIGN.width, p.sides === "double" ? SIGN.depth + 2 * TEXT_REACH : SIGN.depth / 2 + TEXT_REACH + POLE + SIGN.depth / 2, TOP],
};

export const variants = {
  default: { params: {}, requests: ["an arrivals display", "a real time bus arrivals sign on a pole", "a three line LED transit information sign"] },
  compact: { params: { lines: 2 }, requests: ["a two line arrivals sign", "a small real time bus stop display"] },
  double: { params: { lines: 4, sides: "double" }, requests: ["a double sided arrivals display", "a four row transit information sign readable from both sides"] },
};

export const build = (input) => assemble(meta, input, (k, { lines, sides }) => {
  const h = 2 * SIGN.pad + HEADER + lines * SIGN.linePitch, base = TOP - h, double = sides === "double";
  const poleY = double ? 0 : SIGN.depth / 2 + POLE / 2;
  const face = (s) => {
    const y = s * (SIGN.depth / 2 + SIGN.face / 2);
    return k.group(s < 0 ? "Front face" : "Back face",
      k.box("Panel", { at: [0, y, base + SIGN.pad / 2], size: [SIGN.width - 0.08, SIGN.face, h - SIGN.pad], mat: "display" }),
      k.box("Header", { at: [0, y, TOP - SIGN.pad / 2 - HEADER], size: [SIGN.width - 0.08, SIGN.face, HEADER], mat: "accessBlue" }),
      ...Array.from({ length: lines }, (_, i) => {
        const z = TOP - SIGN.pad - HEADER - (i + 1) * SIGN.linePitch + (SIGN.linePitch - LINE.height) / 2;
        return k.group(`Row ${i + 1}`,
          k.box("Route", { at: [-SIGN.width / 2 + LINE.inset + 0.04 + LINE.route / 2, y + s * SIGN.face / 2, z], size: [LINE.route, SIGN.face / 2, LINE.height], mat: "ember" }),
          k.box("Destination", { at: [SIGN.width / 2 - LINE.inset - 0.04 - LINE.width / 2, y + s * SIGN.face / 2, z], size: [LINE.width - LINE.route - 0.04, SIGN.face / 2, LINE.height], mat: "ember" }));
      }));
  };
  return [
    k.box("Pole", { at: [0, poleY, 0], size: [POLE, POLE, TOP], mat: "steel" }),
    k.box("Housing", { at: [0, 0, base], size: [SIGN.width, SIGN.depth, h], mat: "black" }),
    face(-1),
    ...(double ? [face(1)] : []),
  ];
});
