import { assemble } from "../../../kit/model.mjs";
import { tripodLegs, tripodSpan } from "../../../kit/stage.mjs";

const BODY = [0.18, 0.34, 0.22]; // the camera body: width, depth (y) and height
const LENS = { radius: 0.05, prime: 0.18, zoom: 0.34 };
const MATTE_BOX = { size: [0.22, 0.14, 0.17], overlap: 0.02 };
const HEAD = { radius: 0.06, height: 0.12, plate: 0.02 };
const LEG = { t: 0.04, spreadShare: 0.33, spreadBase: 0.1 };
const PAN_HANDLE = { reach: 0.7, drop: 0.18, t: 0.025, gripLength: 0.18, gripRadius: 0.017 };
const VIEWFINDER = [0.05, 0.12, 0.09];
const LENSES = Object.freeze({ prime: LENS.prime, zoom: LENS.zoom });

const hubOf = (height) => height - BODY[2] - HEAD.height - HEAD.plate;
const spreadOf = (height) => LEG.spreadShare * hubOf(height) + LEG.spreadBase;
const frontOf = (p) => Math.max(spreadOf(p.height) + LEG.t / 2, BODY[1] / 2 + LENSES[p.lens] + MATTE_BOX.size[1] - MATTE_BOX.overlap);

export const meta = {
  id: "film-camera-tripod",
  name: "Film camera on tripod",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "camera", "tripod", "previs", "cinema", "movie", "set"],
  description: "A generic cinema camera on a three-leg tripod: body with viewfinder, a lens and a matte box facing -Y, a fluid head and a pan handle reaching back to +Y. The height is the top of the camera body (1.7 m by default); choose a short prime or a long zoom lens.",
  params: { height: { default: 1.7, min: 0.8, max: 2, unit: "m" }, lens: { default: "prime", options: Object.keys(LENSES) } },
  size: (p) => [tripodSpan(spreadOf(p.height), LEG.t)[0], frontOf(p) + PAN_HANDLE.reach + PAN_HANDLE.gripLength, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a film camera on a tripod", "a cinema camera on tripod legs, 1.7 m", "a movie camera with a matte box on a tripod"] },
  low: { params: { height: 0.9 }, requests: ["a low film camera on short tripod legs", "a cinema camera on a low tripod, 90 cm"] },
  zoom: { params: { lens: "zoom", height: 1.5 }, requests: ["a film camera with a long zoom lens on a tripod", "a cinema camera with a zoom lens, 1.5 m"] },
};

export const build = (input) => assemble(meta, input, (k, { height, lens }) => {
  const hub = hubOf(height), headTop = hub + HEAD.plate + HEAD.height, bodyZ = headTop, midZ = bodyZ + BODY[2] / 2;
  const lensLength = LENSES[lens], lensFront = BODY[1] / 2 + lensLength, matteY = -(lensFront - MATTE_BOX.overlap + MATTE_BOX.size[1] / 2);
  return [
    tripodLegs(k, { top: hub, spread: spreadOf(height), t: LEG.t, mat: "charcoal" }),
    k.group("Head",
      k.cyl("Plate", { at: [0, 0, hub], r: HEAD.radius * 1.3, h: HEAD.plate, mat: "steel" }),
      k.cyl("Fluid head", { at: [0, 0, hub + HEAD.plate], r: HEAD.radius, h: HEAD.height, mat: "castIron" }),
      k.beam("Pan handle", { across: "x", c: 0, width: PAN_HANDLE.t, from: [HEAD.radius * 0.6, hub + HEAD.plate + HEAD.height / 2], to: [PAN_HANDLE.reach, hub + HEAD.plate + HEAD.height / 2 - PAN_HANDLE.drop], t: PAN_HANDLE.t, mat: "black" }),
      k.cyl("Grip", { at: [0, PAN_HANDLE.reach, hub + HEAD.plate + HEAD.height / 2 - PAN_HANDLE.drop], r: PAN_HANDLE.gripRadius, h: PAN_HANDLE.gripLength, axis: "y", mat: "rubber" })),
    k.group("Camera",
      k.box("Body", { at: [0, 0, bodyZ], size: BODY, mat: "castIron" }),
      k.box("Viewfinder", { at: [BODY[0] / 2 - VIEWFINDER[0] / 2, BODY[1] / 2 - VIEWFINDER[1] / 2, bodyZ + BODY[2] - VIEWFINDER[2] - 0.0], size: VIEWFINDER, mat: "black" }),
      k.cyl("Lens", { at: [0, -lensFront, midZ], r: LENS.radius, h: lensLength, axis: "y", mat: "black" }),
      k.box("Matte box", { at: [0, matteY, midZ - MATTE_BOX.size[2] / 2], size: MATTE_BOX.size, mat: "black" })),
  ];
});
