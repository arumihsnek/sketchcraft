import { assemble } from "../../../kit/model.mjs";

const BODY = { width: 0.7, depth: 0.45, plinth: 0.05 };
const SCREEN = { width: 0.4, height: 0.3, t: 0.02, tilt: 0.12, topGap: 0.15, margin: 0.05 }; // the screen sits topGap under the top, margin above it is the head's lower edge
const SLOT = { width: 0.2, height: 0.04, depth: 0.02 };
const PANEL_GAP = 0.002; // controls stand this far off the cabinet front
const KEYPAD = { width: 0.22, height: 0.16 };
const TRAY = { width: 0.3, height: 0.1, depth: 0.025 };
const ROOF = { overhang: 0.03, thickness: 0.06 };

export const meta = {
  id: "ticket-machine",
  name: "Ticket machine",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "ticket machine", "fare", "vending", "kiosk", "station", "street"],
  description: "A free-standing ticket vending machine: a steel cabinet 70 x 45 cm with a sloped front, a dark touch screen, a card reader, a keypad, a coin slot and a ticket tray. 1.6 m tall by default; the compact one is 1.4 m. Body colour is blue, green or red.",
  params: { height: { default: 1.6, min: 1.3, max: 1.9, unit: "m" }, color: { default: "postalBlue", options: ["postalBlue", "parkGreen", "signalRed", "charcoal"] } },
  size: (p) => [BODY.width + 2 * ROOF.overhang, BODY.depth + 2 * ROOF.overhang, p.height + ROOF.thickness],
};

export const variants = {
  default: { params: {}, requests: ["a ticket machine", "a blue transit ticket vending machine", "a free standing fare machine, 1.6 m tall"] },
  compact: { params: { height: 1.4, color: "parkGreen" }, requests: ["a compact green ticket machine", "a small fare kiosk for a bus stop"] },
  tall: { params: { height: 1.9, color: "signalRed" }, requests: ["a tall red ticket machine", "a big train station ticket vending machine"] },
};

export const build = (input) => assemble(meta, input, (k, { height, color }) => {
  const front = -BODY.depth / 2, screenZ = height - SCREEN.topGap - SCREEN.height, lowerTop = screenZ - SCREEN.margin;
  const frontAt = (z) => front + (SCREEN.tilt * (z - lowerTop)) / (height - lowerTop); // the head's sloped face
  const panelY = (depth) => front - depth / 2 - PANEL_GAP;
  return [
    k.box("Plinth", { at: [0, 0, 0], size: [BODY.width - 0.04, BODY.depth - 0.04, BODY.plinth], mat: "black" }),
    k.box("Cabinet", { at: [0, 0, BODY.plinth], size: [BODY.width, BODY.depth, lowerTop - BODY.plinth], mat: color }),
    k.prism("Head", { across: "x", c: 0, width: BODY.width, outline: [[front, lowerTop], [front + SCREEN.tilt, height], [-front, height], [-front, lowerTop]], mat: color }),
    k.box("Roof", { at: [0, 0, height], size: [BODY.width + 2 * ROOF.overhang, BODY.depth + 2 * ROOF.overhang, ROOF.thickness], mat: "steel" }),
    k.beam("Screen", { across: "x", c: 0, width: SCREEN.width, from: [frontAt(screenZ), screenZ], to: [frontAt(screenZ + SCREEN.height), screenZ + SCREEN.height], t: SCREEN.t, mat: "display" }),
    k.group("Controls",
      k.box("Card reader", { at: [0.2, panelY(SLOT.depth), lowerTop - 0.15], size: [SLOT.width, SLOT.depth, SLOT.height], mat: "black" }),
      k.box("Keypad", { at: [-0.2, panelY(SLOT.depth), lowerTop - 0.35], size: [KEYPAD.width, SLOT.depth, KEYPAD.height], mat: "steel" }),
      k.box("Coin slot", { at: [0.2, panelY(SLOT.depth), lowerTop - 0.35], size: [0.1, SLOT.depth, 0.06], mat: "black" }),
      k.box("Ticket tray", { at: [0, panelY(TRAY.depth), lowerTop - 0.55], size: [TRAY.width, TRAY.depth, TRAY.height], mat: "black" })),
  ];
});
