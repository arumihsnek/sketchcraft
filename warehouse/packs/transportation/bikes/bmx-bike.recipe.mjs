import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS, BIKES } from "../../../kit/dimensions.mjs";
import { bicycle, bikeSize } from "../../../kit/bikes.mjs";

const SPEC = BIKES.bmx;

export const meta = {
  id: "bmx-bike",
  name: "BMX bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["bike", "bicycle", "bmx", "stunt bike", "kids", "cycling", "previs"],
  description: "A generic BMX bike: 20 in wheels, a compact frame with a low saddle, tall riser handlebars, cranks and pedals. About 1.4 m long. No logos.",
  params: { color: { default: "carYellow", options: BIKE_COLOURS } },
  size: () => bikeSize(SPEC),
};

export const variants = {
  default: { params: {}, requests: ["a BMX bike", "a yellow BMX bicycle with riser bars", "a small stunt bike with 20 inch wheels"] },
  black: { params: { color: "carBlack" }, requests: ["a black BMX bike", "a black BMX bicycle"] },
  red: { params: { color: "carRed" }, requests: ["a red BMX bike", "a red BMX for a skate park scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => bicycle(k, SPEC, { color }));
