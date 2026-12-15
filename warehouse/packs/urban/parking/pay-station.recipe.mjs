import { assemble } from "../../../kit/model.mjs";

const BODY = { width: 0.5, depth: 0.4, plinth: 0.08, flare: 0.04 }; // the plinth is this much wider and deeper than the cabinet
const FACE = { thickness: 0.012 };
const CANOPY = { width: 0.62, depth: 0.5, thickness: 0.05 };
const COLOURS = { blue: "postalBlue", green: "parkGreen", grey: "steel", black: "charcoal" };

export const meta = {
  id: "pay-station",
  name: "Pay station",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "pay station", "ticket machine", "kiosk", "pay and display", "machine", "lot", "payment"],
  description: "A pay-and-display parking ticket machine: a tall cabinet on a plinth with a display, keypad, card reader, coin slot and ticket tray on the front (-Y), with an optional weather canopy. 1.5 m tall and 50 x 40 cm by default, in blue, green, grey or black.",
  params: {
    height: { default: 1.5, min: 1.2, max: 1.8, unit: "m" },
    colour: { default: "blue", options: Object.keys(COLOURS) },
    canopy: { default: 0, options: [0, 1] },
  },
  size: (p) => [Math.max(BODY.width + BODY.flare, p.canopy ? CANOPY.width : 0), Math.max(BODY.depth + BODY.flare, p.canopy ? CANOPY.depth : 0), p.height + p.canopy * CANOPY.thickness],
};

export const variants = {
  default: { params: {}, requests: ["a pay station", "a pay and display parking ticket machine", "a parking lot payment kiosk"] },
  canopy: { params: { canopy: 1, colour: "green" }, requests: ["a green pay station with a canopy", "a parking ticket machine with a roof"] },
  tall: { params: { height: 1.75, colour: "grey" }, requests: ["a tall grey parking pay machine", "a 1.75 m street pay station"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, colour, canopy }) => {
  const front = -BODY.depth / 2 - FACE.thickness / 2, z = (share) => BODY.plinth + (H - BODY.plinth) * share;
  const face = (name, [w, h], x, share, mat) => k.box(name, { at: [x, front, z(share) - h / 2], size: [w, FACE.thickness, h], mat });
  return [
    k.box("Plinth", { at: [0, 0, 0], size: [BODY.width + BODY.flare, BODY.depth + BODY.flare, BODY.plinth], mat: "castIron" }),
    k.box("Cabinet", { at: [0, 0, BODY.plinth], size: [BODY.width, BODY.depth, H - BODY.plinth], mat: COLOURS[colour] }),
    k.group("Front",
      face("Display", [0.3, 0.16], 0, 0.88, "display"),
      face("Keypad", [0.2, 0.2], -0.1, 0.62, "black"),
      face("Card reader", [0.09, 0.14], 0.14, 0.62, "castIron"),
      face("Coin slot", [0.05, 0.08], -0.1, 0.4, "castIron"),
      face("Ticket tray", [0.26, 0.07], 0, 0.22, "black")),
    ...(canopy ? [k.box("Canopy", { at: [0, 0, H], size: [CANOPY.width, CANOPY.depth, CANOPY.thickness], mat: "charcoal" })] : []),
  ];
});
