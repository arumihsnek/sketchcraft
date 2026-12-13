import { SHAPE_PARAM, assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const WALL = { thickness: 0.05, height: 0.3, sandDepth: 0.2 };
const SEAT = { size: 0.25, thickness: 0.04 };

export const meta = {
  id: "sandbox",
  name: "Sandbox",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "sandbox", "sand pit", "kids", "play", "park", "outdoor"],
  description: "A children's sandbox: a 30 cm timber frame filled with sand to within 10 cm of the rim, square with a seat block on each corner or round. 1.5 m across by default (a round one's width is its diameter).",
  params: { width: { default: 1.5, min: 0.8, max: 3, unit: "m" }, shape: SHAPE_PARAM, wood: OUTDOOR_WOOD_PARAM },
  size: (p) => [p.width, p.width, WALL.height + (p.shape === "rect" ? SEAT.thickness : 0)],
};

export const variants = {
  default: { params: {}, requests: ["a sandbox", "a square wooden sandbox with corner seats, 1.5 m", "a kids' sand pit"] },
  large: { params: { width: 2.4, wood: "pine" }, requests: ["a large 2.4 m sandbox", "a big square sand pit for a playground"] },
  round: { params: { shape: "round", width: 1.8 }, requests: ["a round sandbox", "a circular sand pit, 1.8 m"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, shape, wood }) => {
  const bowl = [{ type: "recess", inset: WALL.thickness, depth: WALL.sandDepth, floor: "sand" }], c = W / 2 - SEAT.size / 2;
  return [
    shape === "round"
      ? k.cyl("Frame", { at: [0, 0, 0], r: W / 2, h: WALL.height, mat: wood, top: bowl })
      : k.box("Frame", { at: [0, 0, 0], size: [W, W, WALL.height], mat: wood, top: bowl }),
    ...(shape === "rect" ? [k.group("Corner seats", ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => k.box("Seat", { at: [sx * c, sy * c, WALL.height], size: [SEAT.size, SEAT.size, SEAT.thickness], mat: wood })))] : []),
  ];
});
