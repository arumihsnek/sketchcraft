import { assemble } from "../../../kit/model.mjs";
import { tripodLegs, tripodSpan } from "../../../kit/stage.mjs";

const LEG = { top: 0.5, spread: 0.45, t: 0.025 };
const COLUMN = { radius: 0.02, clamp: [0.07, 0.07, 0.08] };
const POLE = { t: 0.03, behind: 0.5, below: 0.15, rise: 0.45 }; // the pole's tail stands `behind` behind the stand and `below` under its top; the tip is `rise` above it
const WINDSCREEN = { radius: 0.045, length: 0.3, tip: 0.015 };
const WEIGHT = [0.1, 0.1, 0.08];

export const meta = {
  id: "boom-mic",
  name: "Boom mic on stand",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "microphone", "boom", "sound", "stand", "previs", "set"],
  description: "A boom microphone on a heavy stand: a three-leg stand and column with a boom pole angled up toward -Y, a furry windscreen mic at its tip and a counterweight on the tail. The height is the top of the windscreen (2.4 m by default) and the reach is the pole's length (2.4 m).",
  params: { height: { default: 2.4, min: 1.8, max: 3, unit: "m" }, reach: { default: 2.4, min: 1.5, max: 3.2, unit: "m" } },
  size: (p) => [tripodSpan(LEG.spread, LEG.t)[0], p.reach - POLE.behind + WINDSCREEN.length + POLE.behind + WEIGHT[1] / 2, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a boom mic on a stand", "a film sound boom with a furry windscreen mic", "a microphone boom pole on a heavy stand"] },
  short: { params: { height: 2, reach: 1.6 }, requests: ["a short boom mic on a stand", "a 1.6 m microphone boom for a small set"] },
  long: { params: { height: 2.8, reach: 3 }, requests: ["a long boom mic on a tall stand", "a 3 m boom pole on a 2.8 m stand"] },
};

export const build = (input) => assemble(meta, input, (k, { height, reach }) => {
  const tipZ = height - WINDSCREEN.radius, standTop = tipZ - POLE.rise + POLE.below, tipY = -(reach - POLE.behind);
  return [
    tripodLegs(k, { top: LEG.top, spread: LEG.spread, t: LEG.t, mat: "black" }),
    k.cyl("Column", { at: [0, 0, LEG.top - 0.05], r: COLUMN.radius, h: standTop - LEG.top + 0.05, mat: "chrome" }),
    k.box("Clamp", { at: [0, 0, standTop - COLUMN.clamp[2] / 2], size: COLUMN.clamp, mat: "castIron" }),
    k.group("Boom",
      k.beam("Pole", { across: "x", c: 0, width: POLE.t, from: [POLE.behind, standTop - POLE.below], to: [tipY, tipZ], t: POLE.t, mat: "castIron" }),
      k.box("Counterweight", { at: [0, POLE.behind, standTop - POLE.below - WEIGHT[2] / 2], size: WEIGHT, mat: "black" })),
    k.group("Microphone",
      k.cyl("Windscreen", { at: [0, tipY - WINDSCREEN.length, tipZ], r: WINDSCREEN.radius, h: WINDSCREEN.length, axis: "y", mat: "charcoal" })),
  ];
});
