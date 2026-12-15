import { assemble } from "../../../kit/model.mjs";
import { BAR, BIKE_COLOURS, PEDAL, SADDLE } from "../../../kit/dimensions.mjs";
import { bikeWheel, cranks, handlebars, saddle, tube, tubePair, upright } from "../../../kit/bikes.mjs";

const FRONT = { r: 0.24, w: 0.05, y: -1.05 };
const REAR = { r: 0.33, w: 0.05, y: 0.95 };
const BB = [0.5, 0.3];
const BEAM = { to: [-0.8, 0.3], t: 0.06 };
const BOX = { width: 0.6, from: -0.8, to: 0, height: 0.4, wall: 0.02, floor: 0.03 };
const FORK = { crown: [-1.02, 0.66], x: 0.05 };
const COLUMN = { foot: [0.1, 0.3] };
const BARS = { at: [0.12, 1.05], width: 0.55 };
const SEAT = { lean: 16, tube: 0.62 };
const STAY_X = 0.055;
const seatTop = upright(BB, SEAT.lean, SEAT.tube), post = upright(seatTop, SEAT.lean, SADDLE.post);
const SIZE = [Math.max(BOX.width, BARS.width, 2 * PEDAL.x + PEDAL.width), REAR.y + REAR.r - (FRONT.y - FRONT.r), Math.max(post[1] + SADDLE.thickness, BARS.at[1] + BAR.thickness)];

export const meta = {
  id: "cargo-bike",
  name: "Cargo bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["cargo bike", "bakfiets", "long john", "bicycle", "delivery", "family", "cycling", "previs"],
  description: "A generic front-loading cargo bike (long john): a small front wheel under an open wooden cargo box, a long low frame, a steering rod to upright bars, a saddle over the bottom bracket and a big rear wheel. About 2.6 m long. No logos.",
  params: { color: { default: "carGreen", options: BIKE_COLOURS } },
  size: () => SIZE,
};

export const variants = {
  default: { params: {}, requests: ["a cargo bike", "a green long john cargo bicycle with a box", "a front loading delivery bike"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue cargo bike", "a blue family cargo bicycle"] },
  yellow: { params: { color: "carYellow" }, requests: ["a yellow cargo bike", "a yellow delivery cargo bike"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => {
  const boxLen = BOX.to - BOX.from, boxY = (BOX.from + BOX.to) / 2, frame = BEAM.to[1] + BEAM.t / 2;
  return [
    bikeWheel(k, "Front wheel", { y: FRONT.y, r: FRONT.r, w: FRONT.w }),
    bikeWheel(k, "Rear wheel", { y: REAR.y, r: REAR.r, w: REAR.w }),
    k.group("Frame",
      tube(k, "Main beam", BB, BEAM.to, { t: BEAM.t, mat: color }),
      tube(k, "Seat tube", BB, seatTop, { mat: color }),
      tubePair(k, "Chain stays", BB, [REAR.y, REAR.r], { x: STAY_X, t: 0.025, mat: color }),
      tubePair(k, "Seat stays", seatTop, [REAR.y, REAR.r], { x: STAY_X, t: 0.025, mat: color }),
      tube(k, "Column", COLUMN.foot, BARS.at, { t: 0.04, mat: color })),
    k.group("Cargo box",
      k.box("Box", { at: [0, boxY, frame], size: [BOX.width, boxLen, BOX.height], mat: "pine", top: [{ type: "recess", inset: BOX.wall, depth: BOX.height - BOX.floor, floor: "cedar" }] })),
    tubePair(k, "Fork", [FRONT.y, FRONT.r], FORK.crown, { x: FORK.x, t: 0.03, mat: color }),
    tube(k, "Steering rod", FORK.crown, BARS.at, { t: 0.03 }),
    handlebars(k, BARS.at, { type: "upright", barW: BARS.width }),
    tube(k, "Seat post", seatTop, post, { t: 0.028 }),
    saddle(k, post),
    cranks(k, BB),
  ];
});
