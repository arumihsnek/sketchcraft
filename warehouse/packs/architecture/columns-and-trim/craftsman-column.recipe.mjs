import { assemble } from "../../../kit/model.mjs";

const PIER_WIDTH = 0.5;
const PIER_TOP_SHARE = 0.85; // the stone pier narrows a little toward its top
const PIER_CAP = { overhang: 0.03, height: 0.06 };
const POST = { bottom: 0.2, topShare: 0.8 };
const BEAM_CAP = 0.08;

export const meta = {
  id: "craftsman-column",
  name: "Craftsman column",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "column", "craftsman", "porch", "stone pier", "tapered post", "bungalow"],
  description: "A craftsman bungalow porch column: a tapered stone pier with a capstone, and a tapered wood post standing on it up to a flat cap. 2.7 m tall overall and a 50 cm pier 90 cm high by default; choose the total height, the pier height and the stone.",
  params: {
    height: { default: 2.7, min: 2.2, max: 3.6, unit: "m" },
    pierHeight: { default: 0.9, min: 0.5, max: 1.4, unit: "m" },
    stone: { default: "stone", options: ["stone", "concrete"] },
    wood: { default: "paintedWhite", options: ["paintedWhite", "pine", "cedar"] },
  },
  size: (p) => [PIER_WIDTH + 2 * PIER_CAP.overhang, PIER_WIDTH + 2 * PIER_CAP.overhang, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a craftsman porch column", "a tapered column on a stone pier, 2.7 m", "a bungalow porch column with a white post"] },
  tall: { params: { height: 3.3, pierHeight: 1.2, wood: "cedar" }, requests: ["a tall craftsman column with a cedar post, 3.3 m", "a big stone pier column for a wide porch"] },
  concrete: { params: { stone: "concrete", wood: "pine", pierHeight: 0.7 }, requests: ["a craftsman column on a concrete pier", "a pine post on a low concrete pier"] },
};

export const build = (input) => assemble(meta, input, (k, { height, pierHeight, stone, wood }) => {
  const pier = PIER_WIDTH / 2, capSide = PIER_WIDTH + 2 * PIER_CAP.overhang, pierH = pierHeight - PIER_CAP.height;
  const post = POST.bottom / 2, postZ = pierHeight, postH = height - pierHeight - BEAM_CAP;
  return [
    k.plan("Pier", { points: [[-pier, -pier], [pier, -pier], [pier, pier], [-pier, pier]], h: pierH, taper: PIER_TOP_SHARE, mat: stone }),
    k.box("Capstone", { at: [0, 0, pierH], size: [capSide, capSide, PIER_CAP.height], mat: stone }),
    k.plan("Post", { points: [[-post, -post], [post, -post], [post, post], [-post, post]], z: postZ, h: postH, taper: POST.topShare, mat: wood }),
    k.box("Cap", { at: [0, 0, height - BEAM_CAP], size: [capSide - 0.1, capSide - 0.1, BEAM_CAP], mat: wood }),
  ];
});
