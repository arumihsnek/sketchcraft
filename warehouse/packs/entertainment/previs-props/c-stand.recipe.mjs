import { assemble } from "../../../kit/model.mjs";
import { tripodLegs, tripodSpan } from "../../../kit/stage.mjs";

const FLAGS = Object.freeze({ none: [0, 0], "18 x 24 in": [0.46, 0.61], "24 x 36 in": [0.61, 0.91], "32 x 40 in": [0.81, 1.02] }); // [width, height]
const LEG = { top: 0.28, spread: 0.55, t: 0.035 };
const COLUMN = { radii: [0.022, 0.016], split: 0.55 }; // the lower section's share of the height
const ARM = { length: 1, radius: 0.013, behind: 0.12, drop: 0.02 };
const GRIP_HEAD = { radius: 0.032, length: 0.09 };
const FLAG = { thickness: 0.012, frame: 0.012, bracket: 0.05 };

const flagOf = (p) => FLAGS[p.flag];
const topOf = (p) => Math.max(p.height + GRIP_HEAD.radius, p.height - ARM.drop + flagOf(p)[1] / 2);

export const meta = {
  id: "c-stand",
  name: "C-stand with flag",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "c-stand", "flag", "grip", "previs", "set", "lighting"],
  description: "A C-stand (century stand): three splayed legs, a two-section chrome column, a grip head and a 1 m grip arm reaching toward +X with a black flag on its end. The height is the top of the column (2 m by default); choose an 18 x 24, 24 x 36 or 32 x 40 in flag, or none.",
  params: { height: { default: 2, min: 1.3, max: 2.8, unit: "m" }, flag: { default: "24 x 36 in", options: Object.keys(FLAGS) } },
  size: (p) => [tripodSpan(LEG.spread, LEG.t)[0] / 2 + ARM.length, tripodSpan(LEG.spread, LEG.t)[1], topOf(p)],
};

export const variants = {
  default: { params: {}, requests: ["a C-stand with a flag", "a grip stand with a 24 x 36 black flag", "a century stand with a flag for blocking light"] },
  small: { params: { height: 1.4, flag: "18 x 24 in" }, requests: ["a low C-stand with a small flag", "a 1.4 m C-stand with an 18 x 24 flag"] },
  tall: { params: { height: 2.6, flag: "32 x 40 in" }, requests: ["a tall C-stand with a big flag", "a 2.6 m century stand holding a 32 x 40 flag"] },
  bare: { params: { flag: "none" }, requests: ["a C-stand with no flag", "a bare grip stand with an arm"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const { height } = p, [fw, fh] = flagOf(p), armZ = height - ARM.drop, lower = (height - LEG.top) * COLUMN.split;
  const span = tripodSpan(LEG.spread, LEG.t)[0] / 2, flagX = ARM.length - fw / 2;
  return [
    tripodLegs(k, { top: LEG.top, spread: LEG.spread, t: LEG.t, mat: "chrome" }),
    k.group("Column",
      k.cyl("Lower section", { at: [0, 0, LEG.top], r: COLUMN.radii[0], h: lower, mat: "chrome" }),
      k.cyl("Upper section", { at: [0, 0, LEG.top + lower], r: COLUMN.radii[1], h: height - LEG.top - lower, mat: "chrome" })),
    k.group("Grip arm",
      k.cyl("Grip head", { at: [0, -GRIP_HEAD.length / 2, armZ], r: GRIP_HEAD.radius, h: GRIP_HEAD.length, axis: "y", mat: "black" }),
      k.cyl("Arm", { at: [-ARM.behind, 0, armZ], r: ARM.radius, h: ARM.length + ARM.behind, axis: "x", mat: "chrome" })),
    ...(fw === 0 ? [] : [k.group("Flag",
      k.box("Frame", { at: [flagX, ARM.radius + FLAG.thickness / 2 + FLAG.frame / 2, armZ - fh / 2], size: [fw, FLAG.frame, fh], mat: "steel" }),
      k.box("Cloth", { at: [flagX, ARM.radius + FLAG.thickness / 2 - FLAG.frame / 2 - 0.0, armZ - fh / 2], size: [fw - 0.02, FLAG.thickness, fh - 0.02], mat: "canvasBlack" }))]),
  ].map((part) => part);
});
