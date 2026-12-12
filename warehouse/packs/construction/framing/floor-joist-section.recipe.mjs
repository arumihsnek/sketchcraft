import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL, SUBFLOOR_THICKNESS, joistCentres, subfloor } from "../../../kit/framing.mjs";

const THICKNESS = LUMBER["2x8"][0]; // every 2x is 1.5 in thick

export const meta = {
  id: "floor-joist-section",
  name: "Floor joist section",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "floor joists", "joists", "rim joist", "blocking", "subfloor", "carpentry"],
  description: "A section of floor framing: dimensional joists on 16 in centres between two rim joists, with a row of solid blocking at mid-span and 3/4 in plywood subfloor laid over it if you like. The joists run along y, the span is the outside length of the rim joists and the bottom of the joists sits on z = 0. 2x10 joists, 3.6 m and 7 joists by default.",
  params: {
    span: { default: 3.6, min: 1.5, max: 6, unit: "m" },
    count: { default: 7, min: 3, max: 16, unit: "joists" },
    joist: { default: "2x10", options: ["2x8", "2x10", "2x12"] },
    subfloor: { default: "none", options: ["none", "plywood"] },
  },
  size: (p) => [(p.count - 1) * STUD_SPACING + THICKNESS, p.span, LUMBER[p.joist][1] + (p.subfloor === "plywood" ? SUBFLOOR_THICKNESS : 0)],
};

export const variants = {
  default: { params: {}, requests: ["floor joists", "a floor joist section with rim joists and blocking", "2x10 floor framing at 16 inch centres"] },
  decked: { params: { subfloor: "plywood", count: 9, span: 4.2, joist: "2x12" }, requests: ["a floor frame with plywood subfloor, 2x12 joists", "floor framing with 3/4 inch subfloor sheets, 4.2 m span"] },
  small: { params: { span: 2.4, count: 4, joist: "2x8" }, requests: ["a small 2x8 floor frame, 2.4 m", "a short floor joist section for a shed"] },
};

export const build = (input) => assemble(meta, input, (k, { span, count, joist, subfloor: deck }) => {
  const depth = LUMBER[joist][1], xs = joistCentres(count, STUD_SPACING), length = (count - 1) * STUD_SPACING + THICKNESS;
  const inner = span - 2 * THICKNESS, mat = FRAMING_MATERIAL;
  return [
    k.group("Rim joists", ...[-1, 1].map((s) => k.box("Rim joist", { at: [0, s * (span / 2 - THICKNESS / 2), 0], size: [length, THICKNESS, depth], mat }))),
    k.group("Joists", ...xs.map((x, i) => k.box(`Joist ${i + 1}`, { at: [x, 0, 0], size: [THICKNESS, inner, depth], mat }))),
    k.group("Blocking", ...xs.slice(0, -1).map((x, i) => k.box(`Block ${i + 1}`, { at: [x + STUD_SPACING / 2, 0, 0], size: [STUD_SPACING - THICKNESS, THICKNESS, depth], mat }))),
    ...(deck === "plywood" ? [subfloor(k, { length, span, z: depth })] : []),
  ];
});
