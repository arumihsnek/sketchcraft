import { assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";
import { PLAY_COLOURS } from "../../../kit/dimensions.mjs";

const LEG = { t: 0.09, foot: 0.9 }; // each end is an A-frame: two legs `foot` either side of the top bar's line
const BAR = 0.1;
const SWING_PITCH = 0.6, END_MARGIN = 0.3; // between swings, and the extra length past the outer chains
const SEAT = { size: [0.4, 0.16, 0.04], z: 0.5, chainInset: 0.17 };
const CHAIN_RADIUS = 0.008;

const lengthOf = (swings) => swings * SWING_PITCH + END_MARGIN;

export const meta = {
  id: "swing-set",
  name: "Swing set",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "swing", "swing set", "park", "kids", "play", "outdoor"],
  description: "A timber A-frame swing set: a top bar on two A-frame ends with one to four belt swings hung on chains, seats 50 cm above the ground. 2.4 m to the top bar and 1.5 m wide for two swings by default; pick the wood and the seat colour.",
  params: {
    swings: { default: 2, min: 1, max: 4, unit: "swings" },
    height: { default: 2.4, min: 1.8, max: 3, unit: "m" },
    wood: OUTDOOR_WOOD_PARAM,
    seat: { default: "carBlue", options: PLAY_COLOURS },
  },
  size: (p) => [lengthOf(p.swings), 2 * LEG.foot + LEG.t, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a swing set", "a playground swing set with two swings", "a wooden A-frame swing set, 2.4 m"] },
  triple: { params: { swings: 3, seat: "carRed" }, requests: ["a swing set with three swings", "a big backyard swing set for three kids"] },
  small: { params: { swings: 1, height: 1.9, wood: "pine", seat: "carYellow" }, requests: ["a small single swing frame", "a toddler swing set with one swing, 1.9 m"] },
};

export const build = (input) => assemble(meta, input, (k, { swings, height: H, wood, seat }) => {
  const L = lengthOf(swings), endX = L / 2 - LEG.t / 2, barZ = H - BAR;
  const swingX = (i) => (i - (swings - 1) / 2) * SWING_PITCH;
  const aFrame = (side) => k.group("End frame", ...[-1, 1].map((s) => k.beam("Leg", { across: "x", c: side * endX, width: LEG.t, from: [s * LEG.foot, 0], to: [0, H - BAR / 2], t: LEG.t, mat: wood, grounded: true })));
  return [
    aFrame(-1), aFrame(1),
    k.box("Top bar", { at: [0, 0, barZ], size: [L, BAR, BAR], mat: wood }),
    k.group("Swings", ...Array.from({ length: swings }, (_, i) => k.group(`Swing ${i + 1}`,
      k.box("Seat", { at: [swingX(i), 0, SEAT.z], size: SEAT.size, mat: seat }),
      ...[-1, 1].map((s) => k.cyl("Chain", { at: [swingX(i) + s * SEAT.chainInset, 0, SEAT.z + SEAT.size[2]], r: CHAIN_RADIUS, h: barZ - SEAT.z - SEAT.size[2], mat: "steel" }))))),
  ];
});
