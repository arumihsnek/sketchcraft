import { assemble } from "../../../kit/model.mjs";
import { TRIM_WOOD_PARAM, baseProfile, baseDepth, baseShoe } from "../../../kit/trim.mjs";

export const meta = {
  id: "baseboard",
  name: "Baseboard",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "baseboard", "skirting", "trim", "moulding", "millwork", "wall unit"],
  description: "A length of baseboard (skirting) cut to its profile: plain square, bevelled on the top edge, or stepped with a cap moulding and a shoe along the floor. The wall is the plane y = 0 and the board projects toward -Y from the floor. 1.5 m long and 9 cm tall by default; the stepped style adds the cap and shoe.",
  params: {
    length: { default: 1.5, min: 0.3, max: 3.6, unit: "m" },
    height: { default: 0.09, min: 0.06, max: 0.25, unit: "m" },
    profile: { default: "beveled", options: ["square", "beveled", "stepped"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [p.length, baseDepth(p.profile), p.height],
};

export const variants = {
  default: { params: {}, requests: ["a baseboard", "a bevelled skirting board, 1.5 m", "a white baseboard section"] },
  tall: { params: { profile: "stepped", height: 0.18, length: 2.4 }, requests: ["a tall stepped baseboard with a cap and shoe, 18 cm", "a 2.4 m colonial skirting with a cap moulding"] },
  square: { params: { profile: "square", height: 0.1, wood: "oak" }, requests: ["a plain square oak baseboard, 10 cm", "a flat oak skirting board"] },
};

export const build = (input) => assemble(meta, input, (k, { length, height, profile, wood }) => [
  k.prism("Board", { across: "x", width: length, outline: baseProfile(profile, height), mat: wood }),
  ...(profile === "stepped" ? [k.prism("Shoe", { across: "x", width: length, outline: baseShoe(), mat: wood })] : []),
]);
