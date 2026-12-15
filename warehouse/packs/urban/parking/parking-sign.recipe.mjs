import { assemble } from "../../../kit/model.mjs";
import { FACE_THICKNESS, SIGN_GAP } from "../../../kit/shapes.mjs";
import { pictogram } from "../../../kit/parking.mjs";

const POST = 0.05;
const PLATE = { width: 0.45, height: 0.6, border: 0.02, thickness: 0.012 };
const GLYPH = { share: 0.7, t: 0.003 }; // the pictogram's size as a share of the plate's width, and how thick each layer is
const SLASH = { width: 0.04, thickness: 0.003 };
const KINDS = {
  parking: { plate: "accessBlue", border: "white", glyph: "P", ink: "white" },
  accessible: { plate: "accessBlue", border: "white", glyph: "wheelchair", ink: "white" },
  "no-parking": { plate: "white", border: "signalRed", glyph: "P", ink: "accessBlue", slash: true },
};
const LAYERS = 2;

export const meta = {
  id: "parking-sign",
  name: "Parking sign",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "sign", "parking sign", "wheelchair", "no parking", "post", "wayfinding", "street"],
  description: "A parking sign on a steel post: a blue plate with a white P, the accessible-parking plate with the white wheelchair symbol, or the white no-parking plate with a red border and slash. 2.1 m tall, 45 x 60 cm plate, facing -Y.",
  params: {
    kind: { default: "parking", options: Object.keys(KINDS) },
    height: { default: 2.1, min: 1.6, max: 2.8, unit: "m" },
  },
  size: (p) => [PLATE.width, POST + SIGN_GAP + FACE_THICKNESS + LAYERS * GLYPH.t, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a parking sign", "a blue P parking sign on a post", "a parking lot sign"] },
  accessible: { params: { kind: "accessible" }, requests: ["an accessible parking sign", "a wheelchair parking sign on a post"] },
  "no-parking": { params: { kind: "no-parking" }, requests: ["a no parking sign", "a red and white no parking sign, 2.1 m post"] },
};

export const build = (input) => assemble(meta, input, (k, { kind, height: H }) => {
  const { plate, border, glyph, ink, slash } = KINDS[kind], zc = H - PLATE.height / 2 - 0.1, front = -POST / 2 - SIGN_GAP - FACE_THICKNESS, size = PLATE.width * GLYPH.share;
  return [
    k.postSign("Post and plate", { at: [0, 0, 0], postSize: POST, postH: H, sign: { z: zc, width: PLATE.width, height: PLATE.height, shape: "rect", t: PLATE.thickness, mat: border, border: { width: PLATE.border, mat: plate } } }),
    pictogram(k, "Symbol", glyph, { plane: "front", at: [0, front, zc], size, t: GLYPH.t, ink, ground: plate }),
    ...(slash ? [k.beam("Slash", { across: "y", c: front - 2 * GLYPH.t - SLASH.thickness / 2, width: SLASH.thickness, from: [-PLATE.width / 2 + PLATE.border * 2, zc - PLATE.height / 2 + PLATE.border * 2 + 0.05], to: [PLATE.width / 2 - PLATE.border * 2, zc + PLATE.height / 2 - PLATE.border * 2 - 0.05], t: SLASH.width, mat: "signalRed" })] : []),
  ];
});
