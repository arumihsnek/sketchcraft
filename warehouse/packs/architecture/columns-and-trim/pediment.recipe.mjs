import { assemble } from "../../../kit/model.mjs";
import { TRIM_WOOD_PARAM } from "../../../kit/trim.mjs";

const BAND = 0.14; // the architrave and frieze under the cornice
const CORNICE = { height: 0.05, overhang: 0.03 };
const DEPTH = 0.15;
const ARC_STEPS = 12;

export const meta = {
  id: "pediment",
  name: "Pediment",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "pediment", "door surround", "entablature", "cornice", "trim", "portico", "wall unit"],
  description: "A pediment over a door or window: a flat band (architrave and frieze) under a projecting cornice, topped with a triangular or a segmental (arched) tympanum. The wall is the plane y = 0 and the pediment projects toward -Y; it stands on z = 0, so raise it to the head of the opening. 1.2 m wide and 25 cm of rise by default.",
  params: {
    width: { default: 1.2, min: 0.8, max: 2.4, unit: "m" },
    rise: { default: 0.25, min: 0.1, max: 0.5, unit: "m" },
    profile: { default: "triangular", options: ["triangular", "segmental"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [p.width + 2 * CORNICE.overhang, DEPTH + CORNICE.overhang, BAND + CORNICE.height + p.rise],
};

export const variants = {
  default: { params: {}, requests: ["a pediment", "a triangular pediment over a door, 1.2 m", "a door pediment with a cornice"] },
  segmental: { params: { profile: "segmental", width: 1.5, rise: 0.22 }, requests: ["a segmental arched pediment, 1.5 m", "a curved pediment over a window"] },
  grand: { params: { width: 2.2, rise: 0.45, wood: "oak" }, requests: ["a grand triangular pediment for a front door, 2.2 m", "a tall oak pediment with a deep cornice"] },
};

export const build = (input) => assemble(meta, input, (k, { width, rise, profile, wood }) => {
  const wide = width + 2 * CORNICE.overhang, deep = DEPTH + CORNICE.overhang, half = wide / 2, z0 = BAND + CORNICE.height;
  const arc = (half * half + rise * rise) / (2 * rise), centreZ = z0 + rise - arc; // the circle through both ends and the crown
  const outline = profile === "triangular"
    ? [[-half, z0], [half, z0], [0, z0 + rise]]
    : Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
      const x = -half + (2 * half * i) / ARC_STEPS;
      return [x, centreZ + Math.sqrt(arc * arc - x * x)];
    });
  return [
    k.box("Entablature", { at: [0, -DEPTH / 2, 0], size: [width, DEPTH, BAND], mat: wood }),
    k.box("Cornice", { at: [0, -deep / 2, BAND], size: [wide, deep, CORNICE.height], mat: wood }),
    k.prism("Tympanum", { across: "y", c: -deep / 2, width: deep, outline, mat: wood }),
  ];
});
