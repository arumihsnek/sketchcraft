import { assemble } from "../../../kit/model.mjs";

const FLARE = 1.2; // the foot and the cap block stand this much wider than the post
const FOOT_HEIGHT = 0.12;
const CAP_HEIGHT = 0.1;
const TAPER_TOP = 0.8; // a tapered post's top is this share of its foot

export const meta = {
  id: "square-column",
  name: "Square column",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "column", "porch post", "square", "post", "tapered", "porch"],
  description: "A square porch column: a post on a wider foot block under a wider cap block, straight or tapering to 80 % at the top. 2.4 m tall and 20 cm square by default; choose the height, the width and the painted wood.",
  params: {
    height: { default: 2.4, min: 1.8, max: 4, unit: "m" },
    width: { default: 0.2, min: 0.12, max: 0.4, unit: "m" },
    taper: { default: "straight", options: ["straight", "tapered"] },
    wood: { default: "paintedWhite", options: ["paintedWhite", "pine", "cedar"] },
  },
  size: (p) => [p.width * FLARE, p.width * FLARE, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a square porch column", "a 2.4 m square post with foot and cap", "a white square column"] },
  tapered: { params: { taper: "tapered", height: 2.7, width: 0.25 }, requests: ["a tapered square porch column, 2.7 m", "a tapered white post, 25 cm at the foot"] },
  cedar: { params: { wood: "cedar", height: 3, width: 0.3 }, requests: ["a cedar square column, 3 m tall", "a heavy 30 cm cedar porch post"] },
};

export const build = (input) => assemble(meta, input, (k, { height, width, taper, wood }) => {
  const wide = width * FLARE, shaftH = height - FOOT_HEIGHT - CAP_HEIGHT;
  const half = width / 2;
  return [
    k.box("Foot", { at: [0, 0, 0], size: [wide, wide, FOOT_HEIGHT], mat: wood }),
    taper === "tapered"
      ? k.plan("Post", { points: [[-half, -half], [half, -half], [half, half], [-half, half]], z: FOOT_HEIGHT, h: shaftH, taper: TAPER_TOP, mat: wood })
      : k.box("Post", { at: [0, 0, FOOT_HEIGHT], size: [width, width, shaftH], mat: wood }),
    k.box("Cap", { at: [0, 0, height - CAP_HEIGHT], size: [wide, wide, CAP_HEIGHT], mat: wood }),
  ];
});
