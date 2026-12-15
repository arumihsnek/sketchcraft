import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS, OUTBOARD } from "../../../kit/dimensions.mjs";
import { hull, outboard } from "../../../kit/boats.mjs";
import { windscreen } from "../../../kit/vehicles.mjs";

const SPEC = { profile: "vee", W: 2.1, depth: 0.95, flare: 1.15, wall: 0.06, floor: 0.35 };
const FLOOR_Z = SPEC.floor;
const SEAT = { height: 0.4, depth: 0.5, back: 0.35 };
const SCREEN = { y: -0.5, rise: 0.45, setback: 0.25, width: 1.5 };
const CONSOLE = { x: 0.5, y: 0, size: [0.5, 0.7, 0.85] };
const WHEEL = { r: 0.15, minor: 0.016, x: 0.5, y: -0.4, z: 1.3, tilt: 25 };
const FRAME = 0.03; // the windscreen's top bar
const TOP = SPEC.depth + SCREEN.rise;
const OUTBOARD_TOP = OUTBOARD.dip + OUTBOARD.leg + OUTBOARD.cowling;

export const meta = {
  id: "motorboat",
  name: "Motorboat",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "motorboat", "runabout", "speedboat", "outboard", "lake", "previs"],
  description: "A generic open runabout: a flared V-hull 5.5 m long and 2.1 m wide with a bow seat, a bench seat, a helm console with a steering wheel, a windscreen and an outboard on the transom (which adds 30 cm to the length). The hull's keel rests on z = 0 (about 35 cm into the water). No logos.",
  params: { length: { default: 5.5, min: 4.5, max: 6.5, unit: "m" }, color: { default: "carWhite", options: BOAT_COLOURS } },
  size: (p) => [SPEC.W, p.length + OUTBOARD.depth, Math.max(TOP, WHEEL.z + WHEEL.r, OUTBOARD_TOP)],
};

export const variants = {
  default: { params: {}, requests: ["a motorboat", "a white runabout with an outboard", "a small speedboat with a windscreen"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue motorboat", "a blue runabout for a lake scene"] },
  long: { params: { length: 6.5, color: "carRed" }, requests: ["a long red motorboat, 6.5 m", "a 21 ft red runabout with an outboard"] },
};

const bench = (k, name, { y, width, mat = "charcoal" }) => k.group(name,
  k.box("Seat", { at: [0, y, FLOOR_Z], size: [width, SEAT.depth, SEAT.height], mat }),
  k.box("Back", { at: [0, y + SEAT.depth / 2 + 0.04, FLOOR_Z + SEAT.height], size: [width, 0.08, SEAT.back], mat }));

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const spec = { ...SPEC, L: length };
  return [
    hull(k, { ...spec, mat: color }),
    bench(k, "Rear bench", { y: length / 2 - 0.9, width: 1.4 }),
    bench(k, "Bow seat", { y: -length / 2 + 1.3, width: 1.1 }),
    k.group("Helm",
      k.box("Console", { at: [CONSOLE.x, CONSOLE.y, FLOOR_Z], size: CONSOLE.size, mat: color }),
      k.torus("Steering wheel", { at: [WHEEL.x, WHEEL.y, WHEEL.z], major: WHEEL.r, minor: WHEEL.minor, normal: [0, -1, 0], rot: { center: [WHEEL.x, WHEEL.y, WHEEL.z], axis: [1, 0, 0], angle: WHEEL.tilt }, mat: "black" })),
    windscreen(k, { from: [SCREEN.y, SPEC.depth], to: [SCREEN.y + SCREEN.setback, TOP], width: SCREEN.width }),
    k.box("Windscreen frame", { at: [0, SCREEN.y + SCREEN.setback, TOP - FRAME], size: [SCREEN.width, FRAME, FRAME], mat: "stainless" }),
    outboard(k, { y: length / 2, z: 0 }),
  ];
});
