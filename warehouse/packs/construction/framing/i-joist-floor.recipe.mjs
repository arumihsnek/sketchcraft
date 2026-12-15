import { assemble } from "../../../kit/model.mjs";
import { SUBFLOOR_THICKNESS, joistCentres, subfloor } from "../../../kit/framing.mjs";

const FLANGE = { width: 0.064, thickness: 0.038 }; // 2 1/2 x 1 1/2 in
const WEB = 0.0095; // 3/8 in OSB
const RIM = 0.029; // 1 1/8 in rim board
const DEPTH_OPTIONS = [0.241, 0.302, 0.356]; // 9 1/2, 11 7/8 and 14 in: the stock depths

export const meta = {
  id: "i-joist-floor",
  name: "I-joist floor",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "i-joist", "engineered lumber", "floor joists", "rim board", "subfloor", "carpentry"],
  description: "A floor framed with engineered I-joists: laminated flanges top and bottom around a thin OSB web, at 40.6 cm (16 in) centres between rim boards, with subfloor over them if you like. The joists run along y; the stock depths are 24.1, 30.2 and 35.6 cm and the bottom flanges sit on z = 0. 30.2 cm joists, 4 m and 6 joists by default.",
  params: {
    span: { default: 4, min: 2, max: 7, unit: "m" },
    count: { default: 6, min: 3, max: 14, unit: "joists" },
    depth: { default: DEPTH_OPTIONS[1], options: DEPTH_OPTIONS },
    spacing: { default: 0.406, options: [0.305, 0.406, 0.488] },
    subfloor: { default: "none", options: ["none", "plywood"] },
  },
  size: (p) => [(p.count - 1) * p.spacing + FLANGE.width, p.span, p.depth + (p.subfloor === "plywood" ? SUBFLOOR_THICKNESS : 0)],
};

export const variants = {
  default: { params: {}, requests: ["an I-joist floor", "engineered I-joists at 16 inch centres, 4 m span", "a floor frame of I-joists with rim board"] },
  deep: { params: { depth: 0.356, span: 5.5, spacing: 0.488, subfloor: "plywood" }, requests: ["a 14 inch I-joist floor with subfloor, 5.5 m span", "deep I-joists at 19.2 inch centres under plywood"] },
  shallow: { params: { depth: 0.241, span: 3, count: 4, spacing: 0.305 }, requests: ["a 9 1/2 inch I-joist floor at 12 inch centres", "a short I-joist floor frame, 3 m"] },
};

export const build = (input) => assemble(meta, input, (k, { span, count, depth, spacing, subfloor: deck }) => {
  const xs = joistCentres(count, spacing), length = (count - 1) * spacing + FLANGE.width, inner = span - 2 * RIM;
  const web = depth - 2 * FLANGE.thickness;
  const joist = (x, i) => k.group(`I-joist ${i + 1}`,
    k.box("Bottom flange", { at: [x, 0, 0], size: [FLANGE.width, inner, FLANGE.thickness], mat: "pine" }),
    k.box("Top flange", { at: [x, 0, depth - FLANGE.thickness], size: [FLANGE.width, inner, FLANGE.thickness], mat: "pine" }),
    k.box("Web", { at: [x, 0, FLANGE.thickness], size: [WEB, inner, web], mat: "hardboard" }));
  return [
    k.group("Rim boards", ...[-1, 1].map((s) => k.box("Rim board", { at: [0, s * (span / 2 - RIM / 2), 0], size: [length, RIM, depth], mat: "hardboard" }))),
    k.group("Joists", ...xs.map(joist)),
    ...(deck === "plywood" ? [subfloor(k, { length, span, z: depth })] : []),
  ];
});
