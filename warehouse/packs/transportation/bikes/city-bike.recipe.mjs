import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS, BIKES } from "../../../kit/dimensions.mjs";
import { bicycle, bikeSize } from "../../../kit/bikes.mjs";

const SPEC = BIKES.city;

export const meta = {
  id: "city-bike",
  name: "City bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["bike", "bicycle", "city bike", "commuter", "step through", "basket", "cycling", "previs"],
  description: "A generic step-through city bike: a low top tube, upright swept-back handlebars, a rear rack and a front basket. 1.7 m long. No logos.",
  params: { color: { default: "carWhite", options: BIKE_COLOURS } },
  size: () => bikeSize(SPEC),
};

export const variants = {
  default: { params: {}, requests: ["a city bike", "a white step through commuter bicycle with a basket", "a town bike with a rack and a front basket"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue city bike", "a blue commuter bike with a basket"] },
  green: { params: { color: "carGreen" }, requests: ["a green city bicycle", "a green step through bike"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => bicycle(k, SPEC, { color }));
