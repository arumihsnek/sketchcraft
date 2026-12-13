import { assemble } from "../../../kit/model.mjs";
import { VEHICLE_COLOURS, STEP_VAN } from "../../../kit/dimensions.mjs";
import { axles, mirrored, windscreen } from "../../../kit/vehicles.mjs";
import { truckBumpers } from "../../../kit/trucks.mjs";

const V = STEP_VAN;
const GLASS_T = 0.04;
const DOOR = { y: 1.5, len: 1.1, z: 0.9, height: 1.7 }; // the sliding door seam on each side, behind the cab
const WINDOW = { y: 0.55, len: 0.9, z: 1.45, height: 0.75 };
const LAMP = { width: 0.35, depth: 0.03, height: 0.18 };

export const meta = {
  id: "step-van",
  name: "Step van",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "step van", "delivery van", "walk-in van", "parcel", "lorry", "previs", "site plan"],
  description: "A generic walk-in step van: one tall body 2.2 m wide and 2.8 m high with a near-vertical windscreen, side windows, a sliding door on each side and dual rear tyres. 5.2 to 7.6 m long, 6.5 m by default. No logos.",
  params: { length: { default: V.defaultLength, min: V.minLength, max: V.maxLength, unit: "m" }, color: { default: "carWhite", options: [...VEHICLE_COLOURS] } },
  size: (p) => [V.W, p.length, V.H],
};

export const variants = {
  default: { params: {}, requests: ["a step van", "a white walk-in delivery step van", "a parcel delivery van, 6.5 m long"] },
  orange: { params: { color: "carOrange", length: 7.4 }, requests: ["a long orange step van", "a big orange walk-in delivery truck"] },
  short: { params: { color: "carGreen", length: 5.4 }, requests: ["a short green step van", "a small green walk-in van"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const y0 = -length / 2, nose = V.bottom + 0.85;
  const outline = [[y0, V.bottom], [y0, nose], [y0 + V.rake, V.H], [y0 + length, V.H], [y0 + length, V.bottom]];
  return [
    k.prism("Body", { across: "x", c: 0, width: V.bodyW, outline, mat: color }),
    windscreen(k, { from: [y0 + 0.04, nose + 0.12], to: [y0 + V.rake - 0.03, V.H - 0.12], width: V.bodyW - 0.4, t: GLASS_T }),
    mirrored(k, "Side windows", { x: V.bodyW / 2, y: y0 + WINDOW.y + WINDOW.len / 2, z: WINDOW.z, size: [0.03, WINDOW.len, WINDOW.height], mat: "darkGlass" }),
    mirrored(k, "Door seams", { x: V.bodyW / 2, y: y0 + DOOR.y + DOOR.len / 2, z: DOOR.z, size: [0.03, DOOR.len, DOOR.height], mat: "steel" }),
    k.box("Headlamps", { at: [0, y0 + LAMP.depth / 2, V.bottom + 0.3], size: [V.bodyW - 0.3, LAMP.depth, LAMP.height], mat: "lampClear" }),
    truckBumpers(k, { y0, y1: y0 + length, width: V.bodyW - 0.1 }),
    axles(k, { ys: [y0 + V.front], outer: V.W / 2, r: V.r, w: V.tw, name: "Front axle" }),
    axles(k, { ys: [y0 + length - V.rear], outer: V.W / 2, r: V.r, w: V.tw, dual: true, name: "Rear axle" }),
  ];
});
