import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull } from "../../../kit/boats.mjs";
import { windscreen } from "../../../kit/vehicles.mjs";

const SPEC = { L: 3.3, W: 1.15 };
const LOWER = { depth: 0.35, flare: 1.1 };
const DECK = { depth: 0.3, taper: 0.8 };
const SEAT = { size: [0.38, 1.3, 0.14], y: 0.45 };
const STEER = { y: -0.45, mast: [0.1, 0.1, 0.5], bar: [0.7, 0.05, 0.05], grip: 0.1 };
const SCREEN = { from: [-0.95, 0.65], to: [-0.7, 0.95], width: 0.5 }; // [y, z] of its foot and top
const TOP_Z = LOWER.depth + DECK.depth + STEER.mast[2] + STEER.bar[2];

export const meta = {
  id: "jet-ski",
  name: "Jet ski",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "jet ski", "personal watercraft", "pwc", "lake", "sea", "previs"],
  description: "A generic sit-down personal watercraft (jet ski): a two-tone hull 3.3 m long and 1.15 m wide, a long saddle seat, a steering post with handlebars and a small windshield. The hull's bottom rests on z = 0 (about 15 cm into the water). No logos.",
  params: { color: { default: "carBlue", options: BOAT_COLOURS } },
  size: () => [SPEC.W, SPEC.L, TOP_Z],
};

export const variants = {
  default: { params: {}, requests: ["a jet ski", "a blue personal watercraft", "a jet ski for a beach scene"] },
  red: { params: { color: "carRed" }, requests: ["a red jet ski", "a red personal watercraft"] },
  yellow: { params: { color: "carYellow" }, requests: ["a yellow jet ski", "a yellow jet ski with a seat for two"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => [
  hull(k, { name: "Hull", ...SPEC, depth: LOWER.depth, flare: LOWER.flare, profile: "vee", mat: "white", open: false }),
  hull(k, { name: "Deck", L: SPEC.L * DECK.taper, W: SPEC.W * DECK.taper, depth: DECK.depth, flare: DECK.taper, z: LOWER.depth, profile: "vee", mat: color, open: false }),
  k.box("Seat", { at: [0, SEAT.y, LOWER.depth + DECK.depth], size: SEAT.size, mat: "black" }),
  k.group("Steering",
    k.box("Post", { at: [0, STEER.y, LOWER.depth + DECK.depth], size: STEER.mast, mat: "charcoal" }),
    k.box("Handlebars", { at: [0, STEER.y, LOWER.depth + DECK.depth + STEER.mast[2]], size: STEER.bar, mat: "black" })),
  windscreen(k, SCREEN),
]);
