import { assemble } from "../../../kit/model.mjs";
import { BAR, BIKE_COLOURS } from "../../../kit/dimensions.mjs";
import { bikeWheel, cranks, handlebars, saddle, tube, tubePair } from "../../../kit/bikes.mjs";

const FRONT = { r: 0.17, w: 0.04, y: -0.2 };
const REAR = { r: 0.1, w: 0.035, y: 0.3, x: 0.2 };
const FORK = { crown: [-0.18, 0.48], x: 0.05, t: 0.025 };
const BARS = { width: 0.3, at: [-0.13, 0.6] };
const FRAME = { head: [-0.17, 0.4], tail: [0.2, 0.3] };
const SEAT = { post: [[0.13, 0.33], [0.14, 0.46]] };
const AXLE = { size: 0.03 };
const HUB_EXTRA = 0.005; // a rear hub is this much wider than its tyre
const CRANK_REACH = 0.1;
const SIZE = [2 * (REAR.x + (REAR.w + HUB_EXTRA) / 2), REAR.y + REAR.r - (FRONT.y - FRONT.r), BARS.at[1] + BAR.rise + BAR.thickness];

export const meta = {
  id: "tricycle",
  name: "Tricycle",
  category: "Transportation",
  pack: "Bikes",
  tags: ["tricycle", "trike", "kids", "toddler", "three wheel", "bike", "previs"],
  description: "A generic toddler's tricycle: a big pedalled front wheel, two small rear wheels on an axle, a low frame, a small saddle and riser handlebars. About 0.8 m long. No logos.",
  params: { color: { default: "carRed", options: BIKE_COLOURS } },
  size: () => SIZE,
};

export const variants = {
  default: { params: {}, requests: ["a tricycle", "a red kids trike", "a toddler tricycle with three wheels"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue tricycle", "a blue toddler trike"] },
  yellow: { params: { color: "carYellow" }, requests: ["a yellow tricycle", "a yellow trike for a playground scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => [
  bikeWheel(k, "Front wheel", { y: FRONT.y, r: FRONT.r, w: FRONT.w }),
  k.group("Rear wheels", ...[-1, 1].map((s) => bikeWheel(k, s < 0 ? "Left" : "Right", { y: REAR.y, r: REAR.r, w: REAR.w, c: s * REAR.x, hub: REAR.w + HUB_EXTRA }))),
  k.box("Rear axle", { at: [0, REAR.y, REAR.r - AXLE.size / 2], size: [2 * REAR.x, AXLE.size, AXLE.size], mat: "steel" }),
  tubePair(k, "Fork", [FRONT.y, FRONT.r], FORK.crown, { x: FORK.x, t: FORK.t, mat: color }),
  tube(k, "Frame", FRAME.head, FRAME.tail, { t: 0.04, mat: color }),
  tube(k, "Seat post", ...SEAT.post, { t: 0.03 }),
  saddle(k, SEAT.post[1]),
  tube(k, "Stem", FORK.crown, BARS.at, { t: 0.03 }),
  handlebars(k, BARS.at, { type: "riser", barW: BARS.width }),
  cranks(k, [FRONT.y, FRONT.r], CRANK_REACH),
]);
