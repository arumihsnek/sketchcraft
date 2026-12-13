import { assemble } from "../../../kit/model.mjs";
import { FACE_THICKNESS, SIGN_GAP } from "../../../kit/shapes.mjs";

const POST = 0.05;
const TOP = 2.9; // the post's top
const POST_ABOVE_PLATE = 0.05;
const PLATE = { width: 0.45, height: 0.6, thickness: 0.012, border: 0.025, gap: 0.04 };
const PLAQUE_HEIGHT = 0.2; // the route plates under the sign
const BUS = { width: 0.28, bodyHeight: 0.14, windows: 3, window: 0.05, wheel: 0.06, lift: 0.04 }; // the white bus pictogram on the sign

export const meta = {
  id: "bus-stop-sign",
  name: "Bus stop sign",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "bus stop", "sign", "bus", "pole", "street", "wayfinding"],
  description: "A bus stop sign on a square steel post: a blue plate with a white border and a white bus pictogram, 45 x 60 cm, its top edge near 2.85 m. Add a second blue plate under it for a route number, or a third.",
  params: { plates: { default: 1, min: 1, max: 3, unit: "plates" } },
  size: () => [PLATE.width, POST + SIGN_GAP + PLATE.thickness + 2 * FACE_THICKNESS, TOP],
};

export const variants = {
  default: { params: {}, requests: ["a bus stop sign", "a blue bus stop sign on a post", "a bus stop pole with a bus pictogram"] },
  route: { params: { plates: 2 }, requests: ["a bus stop sign with a route plate", "a bus stop pole with two blue plates"] },
  busy: { params: { plates: 3 }, requests: ["a bus stop sign with three plates", "a busy bus stop pole with route and schedule plates"] },
};

export const build = (input) => assemble(meta, input, (k, { plates }) => {
  const plateY = -POST / 2 - SIGN_GAP - PLATE.thickness / 2, faceY = plateY - PLATE.thickness / 2 - FACE_THICKNESS / 2, markY = faceY - FACE_THICKNESS;
  const plateTop = TOP - POST_ABOVE_PLATE, signBase = plateTop - PLATE.height;
  /** a white plate with a blue face inset from its edge: base z, height */
  const plate = (name, z, h) => k.group(name,
    k.box("Plate", { at: [0, plateY, z], size: [PLATE.width, PLATE.thickness, h], mat: "white" }),
    k.box("Face", { at: [0, faceY, z + PLATE.border], size: [PLATE.width - 2 * PLATE.border, FACE_THICKNESS, h - 2 * PLATE.border], mat: "accessBlue" }));
  const busZ = signBase + PLATE.height / 2 - BUS.bodyHeight / 2;
  const bus = k.group("Bus",
    k.box("Body", { at: [0, markY, busZ], size: [BUS.width, FACE_THICKNESS, BUS.bodyHeight], mat: "white" }),
    ...Array.from({ length: BUS.windows }, (_, i) => k.box(`Window ${i + 1}`, { at: [(i - (BUS.windows - 1) / 2) * (BUS.window + 0.025), markY - FACE_THICKNESS, busZ + BUS.bodyHeight - BUS.window - 0.025], size: [BUS.window, FACE_THICKNESS, BUS.window], mat: "accessBlue" })),
    ...[-1, 1].map((s) => k.box("Wheel", { at: [s * BUS.width * 0.28, markY - FACE_THICKNESS, busZ - BUS.wheel + BUS.lift], size: [BUS.wheel, FACE_THICKNESS, BUS.wheel], mat: "black" })));
  return [
    k.box("Post", { at: [0, 0, 0], size: [POST, POST, TOP], mat: "steel" }),
    plate("Sign", signBase, PLATE.height),
    bus,
    ...Array.from({ length: plates - 1 }, (_, i) => plate(`Route plate ${i + 1}`, signBase - (i + 1) * (PLAQUE_HEIGHT + PLATE.gap), PLAQUE_HEIGHT)),
  ];
});
