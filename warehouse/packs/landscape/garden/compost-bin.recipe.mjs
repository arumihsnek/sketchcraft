import { assemble } from "../../../kit/model.mjs";

const POST = 0.06;
const BOARD = { pitch: 0.15, gap: 0.03, thickness: 0.02 }; // slatted walls: a board every 15 cm with a 3 cm air gap
const BAY_WIDTH = 1;
const FRONT_SHARE = 0.5; // the front of each bay is boarded up to this share of the height, so it can be filled and forked out
const LID = 0.03;
const HEAP = { inset: 0.12, rise: 0.55, taper: 0.5 }; // the compost heap: as a share of the height, tapering in
const WOODS = { pine: "pine", cedar: "cedar" };

export const meta = {
  id: "compost-bin",
  name: "Compost bin",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "compost", "compost bin", "slatted", "timber", "bay", "backyard"],
  description: "A slatted timber compost bin: corner posts with air-gapped boards on the back and sides, a half-height front you can fill over, and a heap of compost inside. One, two or three 1 m bays, 1 m deep and 90 cm tall by default, with an optional lid.",
  params: {
    bays: { default: 1, min: 1, max: 3, unit: "bays" },
    depth: { default: 1, min: 0.6, max: 1.4, unit: "m" },
    height: { default: 0.9, min: 0.6, max: 1.4, unit: "m" },
    lid: { default: 0, options: [0, 1] },
    wood: { default: "pine", options: Object.keys(WOODS) },
  },
  size: (p) => [p.bays * BAY_WIDTH, p.depth, p.height + p.lid * LID],
};

export const variants = {
  default: { params: {}, requests: ["a compost bin", "a slatted timber compost bay, 1 m", "a garden compost heap bin"] },
  double: { params: { bays: 2, wood: "cedar" }, requests: ["a double compost bin", "a two bay compost system, 2 m wide"] },
  lidded: { params: { lid: 1, height: 0.8 }, requests: ["a compost bin with a lid", "a lidded 80 cm compost bin"] },
};

export const build = (input) => assemble(meta, input, (k, { bays, depth: D, height: H, lid, wood }) => {
  const mat = WOODS[wood], W = bays * BAY_WIDTH, rows = Math.round(H / BOARD.pitch), pitch = H / rows, boardH = pitch - BOARD.gap, frontRows = Math.max(1, Math.round(rows * FRONT_SHARE));
  const postXs = Array.from({ length: bays + 1 }, (_, i) => -W / 2 + POST / 2 + (i * (W - POST)) / bays);
  const wall = (name, at, size, count) => k.slats(name, { at, size, count, pitch: [0, 0, pitch], mat });
  const boardZ = (i) => i * pitch + BOARD.gap;
  return [
    k.group("Posts", ...postXs.flatMap((x) => [-1, 1].map((sy) => k.box("Post", { at: [x, sy * (D / 2 - POST / 2), 0], size: [POST, POST, H], mat })))),
    wall("Back", [0, D / 2 - POST / 2, boardZ(0)], [W - 2 * POST, BOARD.thickness, boardH], rows),
    wall("Front", [0, -D / 2 + POST / 2, boardZ(0)], [W - 2 * POST, BOARD.thickness, boardH], frontRows),
    k.group("Sides", ...postXs.map((x, i) => wall(i === 0 || i === bays ? "Side" : "Divider", [x, 0, boardZ(0)], [BOARD.thickness, D - 2 * POST, boardH], rows))),
    k.group("Compost", ...Array.from({ length: bays }, (_, b) => k.plan(`Heap ${b + 1}`, {
      points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [-W / 2 + (b + 0.5) * BAY_WIDTH + sx * (BAY_WIDTH / 2 - POST - HEAP.inset * 0.5), sy * (D / 2 - POST - HEAP.inset)]),
      z: 0, h: H * HEAP.rise, taper: HEAP.taper, mat: "mulch" }))),
    ...(lid ? [k.box("Lid", { at: [0, 0, H], size: [W, D, LID], mat })] : []),
  ];
});
