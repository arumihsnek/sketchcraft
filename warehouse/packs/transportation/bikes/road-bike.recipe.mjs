import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS, BIKES } from "../../../kit/dimensions.mjs";
import { bicycle, bikeSize } from "../../../kit/bikes.mjs";

const SPEC = BIKES.road;

export const meta = {
  id: "road-bike",
  name: "Road bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["bike", "bicycle", "road bike", "racing bike", "drop bars", "cycling", "previs"],
  description: "A generic road bike: 700c wheels with slim tyres, a diamond frame, drop handlebars, a saddle, cranks and pedals. About 1.7 m long and 1.0 m tall. No logos.",
  params: { color: { default: "carRed", options: BIKE_COLOURS } },
  size: () => bikeSize(SPEC),
};

export const variants = {
  default: { params: {}, requests: ["a road bike", "a red racing bicycle with drop bars", "a road bicycle with thin tyres"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue road bike", "a blue racing bike"] },
  black: { params: { color: "carBlack" }, requests: ["a black road bike", "a black racing bicycle"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => bicycle(k, SPEC, { color }));
