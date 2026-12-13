import { assemble } from "../../../kit/model.mjs";
import { turnPoint } from "../../../kit/shapes.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const PLANK = { width: 0.3, thickness: 0.05 };
const PIVOT_Z = 0.45;
const FRAME = { foot: 0.25, top: 0.04, t: 0.06, apart: 0.1, rail: [0.5, 0.06, 0.05] };
const HANDLE = { fromEnd: 0.35, rise: 0.25, post: 0.02, radius: 0.015 };
const BUMPER = { size: [0.3, 0.1, 0.04] };

/** the plank's outline in the side view [y, z] at rest, about the pivot: its ends and the tops of its handles */
const outline = (length) => [length / 2, -length / 2].flatMap((y) => [[y, 0], [y, PLANK.thickness], [Math.sign(y) * (Math.abs(y) - HANDLE.fromEnd), PLANK.thickness + HANDLE.rise + HANDLE.radius]]);
const turned = (length, tilt) => outline(length).map(([y, z]) => turnPoint([y, z], [0, 0], tilt));

export const meta = {
  id: "seesaw",
  name: "Seesaw",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "seesaw", "teeter-totter", "park", "kids", "play", "outdoor"],
  description: "A playground seesaw: a 30 cm timber plank, 2.4 m long by default, balanced on a steel A-frame fulcrum 45 cm up, a grab handle at each end and a rubber bumper under each end, tilted 12 degrees (a level one has the tilt set to 0).",
  params: { length: { default: 2.4, min: 1.6, max: 3, unit: "m" }, tilt: { default: 12, min: 0, max: 20, unit: "deg" }, wood: OUTDOOR_WOOD_PARAM },
  size: (p) => {
    const pts = turned(p.length, p.tilt);
    return [Math.max(PLANK.width, 2 * FRAME.foot + FRAME.t), 2 * Math.max(...pts.map(([y]) => Math.abs(y))), PIVOT_Z + Math.max(...pts.map(([, z]) => z))];
  },
};

export const variants = {
  default: { params: {}, requests: ["a seesaw", "a playground seesaw with handles, 2.4 m", "a teeter-totter for kids"] },
  level: { params: { tilt: 0 }, requests: ["a level seesaw", "a seesaw balanced flat"] },
  small: { params: { length: 1.8, tilt: 15, wood: "pine" }, requests: ["a small seesaw for toddlers, 1.8 m", "a short pine seesaw"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, tilt, wood }) => {
  const centre = [0, 0, PIVOT_Z];
  const handle = (end) => k.group("Handle",
    ...[-1, 1].map((s) => k.box("Post", { at: [s * (PLANK.width / 2 - HANDLE.post), end * (L / 2 - HANDLE.fromEnd), PIVOT_Z + PLANK.thickness], size: [HANDLE.post, HANDLE.post, HANDLE.rise], mat: "steel" })),
    k.cyl("Grip", { at: [-PLANK.width / 2 + HANDLE.post, end * (L / 2 - HANDLE.fromEnd) + HANDLE.post / 2, PIVOT_Z + PLANK.thickness + HANDLE.rise], r: HANDLE.radius, h: PLANK.width - 2 * HANDLE.post, axis: "x", mat: "steel" }));
  return [
    k.group("Fulcrum",
      ...[-1, 1].flatMap((sy) => [-1, 1].map((sx) => k.beam("Leg", { across: "y", c: sy * FRAME.apart, width: FRAME.t, from: [sx * FRAME.foot, 0], to: [sx * FRAME.top, PIVOT_Z], t: FRAME.t, mat: "steel", grounded: true }))),
      k.box("Pivot bar", { at: [0, 0, PIVOT_Z - FRAME.t], size: [2 * FRAME.top + FRAME.t, 2 * FRAME.apart + FRAME.t, FRAME.t], mat: "castIron" })),
    k.turned("Seesaw", { center: centre, axis: [1, 0, 0], angle: tilt },
      k.box("Plank", { at: centre, size: [PLANK.width, L, PLANK.thickness], mat: wood }),
      handle(-1), handle(1),
      ...[-1, 1].map((end) => k.box("Bumper", { at: [0, end * (L / 2 - BUMPER.size[1] / 2), PIVOT_Z - BUMPER.size[2]], size: BUMPER.size, mat: "rubber" }))),
  ];
});
