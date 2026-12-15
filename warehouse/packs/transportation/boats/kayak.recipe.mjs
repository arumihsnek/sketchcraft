import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull, paddle } from "../../../kit/boats.mjs";

const SPEC = { profile: "pointed", W: 0.65, depth: 0.28, flare: 1.15, inset: 0.09 };
const PAN = 0.05; // the sit-on-top cockpit's scoop
const SEAT = { size: [0.34, 0.34, 0.05], back: [0.34, 0.05, 0.25], yFraction: 0.08 };
const FOOT = { size: [0.3, 0.03, 0.1], from: 0.7 }; // a footrest this far ahead of the seat
const PADDLE = { length: 2.2, x: 0.12 };

export const meta = {
  id: "kayak",
  name: "Kayak",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "kayak", "paddle", "sit-on-top", "lake", "sea", "previs"],
  description: "A generic sit-on-top recreational kayak: a slim pointed hull 3.4 m long, 0.65 m wide and 0.28 m high with a scooped cockpit, a seat with a backrest, a footrest and a double paddle lying alongside. Its keel rests on z = 0 (about 8 cm into the water). No logos.",
  params: { length: { default: 3.4, min: 2.7, max: 5, unit: "m" }, color: { default: "carOrange", options: BOAT_COLOURS } },
  size: (p) => [SPEC.W, p.length, SPEC.depth - PAN + SEAT.back[2]],
};

export const variants = {
  default: { params: {}, requests: ["a kayak", "an orange sit-on-top kayak", "a recreational kayak with a paddle"] },
  yellow: { params: { color: "carYellow", length: 3 }, requests: ["a short yellow kayak, 3 m", "a yellow kayak for a river"] },
  touring: { params: { color: "carBlue", length: 4.5 }, requests: ["a long blue touring kayak", "a 4.5 m sea kayak"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const seatY = SEAT.yFraction * length, floorZ = SPEC.depth - PAN;
  return [
    hull(k, { ...SPEC, L: length, mat: color, open: false, pan: PAN, interior: "charcoal" }),
    k.group("Seat",
      k.box("Pad", { at: [0, seatY, floorZ], size: SEAT.size, mat: "charcoal" }),
      k.box("Backrest", { at: [0, seatY + SEAT.size[1] / 2 + SEAT.back[1] / 2, floorZ], size: SEAT.back, mat: "charcoal" })),
    k.box("Footrest", { at: [0, seatY - FOOT.from, floorZ], size: FOOT.size, mat: "black" }),
    paddle(k, { x: PADDLE.x, y: 0, z: SPEC.depth + 0.02, length: PADDLE.length }),
  ];
});
