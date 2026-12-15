import { assemble } from "../../../kit/model.mjs";

const BODY_SHARE = 0.8; // the clipped sides lean in: the body is this share of the height
const BODY_TOP = 0.8; // and narrows to this share of its foot width
const CAP_TOP = 0.6; // the rounded top narrows again to this share of the body's top
const CAP_SHOULDER = 0.5; // the cap's shoulders sit at this share of its height

export const meta = {
  id: "hedge",
  name: "Hedge",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["hedge", "privet", "boxwood", "garden", "plant", "border", "landscape", "clipped"],
  description: "A clipped hedge: a long dense green wall with leaning sides and a rounded top,. 3 m long, 60 cm thick and 1.2 m tall by default; the low border version is 40 cm tall.",
  params: {
    length: { default: 3, min: 0.5, max: 12, unit: "m" },
    height: { default: 1.2, min: 0.25, max: 3, unit: "m" },
    thickness: { default: 0.6, min: 0.25, max: 1.2, unit: "m" },
  },
  size: (p) => [p.length, p.thickness, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a hedge", "a 3 m clipped hedge, 1.2 m tall", "a green garden hedge"] },
  low: { params: { height: 0.4, thickness: 0.35, length: 2 }, requests: ["a low box hedge border, 40 cm", "a small clipped hedge 2 m long"] },
  privacy: { params: { height: 2.4, thickness: 0.9, length: 4 }, requests: ["a tall privacy hedge, 2.4 m", "a 4 m long dense screening hedge"] },
};

export const build = (input) => assemble(meta, input, (k, { length, height, thickness }) => {
  const half = thickness / 2, bodyH = height * BODY_SHARE, capH = height - bodyH, topHalf = half * BODY_TOP, capHalf = topHalf * CAP_TOP, shoulder = (topHalf + capHalf) / 2;
  const across = (outline, mat, name) => k.prism(name, { across: "x", c: 0, width: length, outline, mat });
  return [
    across([[-half, 0], [half, 0], [topHalf, bodyH], [-topHalf, bodyH]], "leafDark", "Foliage"),
    across([[-topHalf, bodyH], [topHalf, bodyH], [shoulder, bodyH + capH * CAP_SHOULDER], [capHalf, height], [-capHalf, height], [-shoulder, bodyH + capH * CAP_SHOULDER]], "leaf", "Top"),
  ];
});
