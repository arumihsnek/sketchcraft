import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL, framedWall, wallHeight, STUD_PARAM } from "../../../kit/framing.mjs";

const QUARTER_TURN = 90;

export const meta = {
  id: "wall-corner",
  name: "Wall corner",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "wall corner", "three stud corner", "corner post", "stud wall", "carpentry"],
  description: "Two framed walls meeting at an outside corner: the first runs along x, the second butts against its face and runs along y, with the three-stud corner (an end stud on each wall and a third stud that gives the inside corner something to nail drywall to) and top plates on both. The outside corner is at x = 0, y = 0. 2x4 walls 1.6 m long by default.",
  params: {
    legX: { default: 1.6, min: 0.8, max: 4, unit: "m" },
    legY: { default: 1.6, min: 0.8, max: 4, unit: "m" },
    stud: STUD_PARAM,
  },
  size: (p) => [p.legX, p.legY, wallHeight(LUMBER[p.stud])],
};

export const variants = {
  default: { params: {}, requests: ["a wall corner", "a three-stud wall corner in 2x4", "two stud walls meeting at a corner"] },
  exterior: { params: { stud: "2x6", legX: 2.4, legY: 1.8 }, requests: ["a 2x6 exterior wall corner, 2.4 by 1.8 m", "a framed outside corner with 2x6 studs"] },
  short: { params: { legX: 1, legY: 1.2 }, requests: ["a small 2x4 framed corner", "a short wall corner, 1 by 1.2 m"] },
};

export const build = (input) => assemble(meta, input, (k, { legX, legY, stud }) => {
  const [t, depth] = LUMBER[stud], mat = FRAMING_MATERIAL, legB = legY - depth, top = wallHeight(LUMBER[stud]) - 3 * t;
  const along = framedWall(k, { length: legX, stud, at: [legX / 2, depth / 2] });
  const across = framedWall(k, { length: legB, stud, at: [depth / 2, depth + legB / 2] });
  return [
    k.group("Wall along x", ...along.parts),
    k.turned("Wall along y", { center: [depth / 2, depth + legB / 2, 0], axis: [0, 0, 1], angle: QUARTER_TURN }, ...across.parts),
    k.box("Corner stud", { at: [depth - t / 2, depth + 1.5 * t, t], size: [t, t, top], mat }),
  ];
});
