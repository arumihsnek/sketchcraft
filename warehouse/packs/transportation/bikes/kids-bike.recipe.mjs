import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS, BIKES, KIDS_WHEELS } from "../../../kit/dimensions.mjs";
import { bicycle, bikeSize, scaleBike } from "../../../kit/bikes.mjs";

const specOf = (wheel) => scaleBike(BIKES.kids, KIDS_WHEELS[wheel] / BIKES.kids.r);

export const meta = {
  id: "kids-bike",
  name: "Kids' bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["bike", "bicycle", "kids bike", "children", "training wheels", "balance", "cycling", "previs"],
  description: "A generic child's bike with 12, 16 or 20 in wheels (16 in by default): a small diamond frame, riser handlebars, a low saddle, cranks and pedals, and optional training wheels. No logos.",
  params: { wheel: { default: "16 in", options: Object.keys(KIDS_WHEELS) }, training: { default: "none", options: ["none", "training wheels"] }, color: { default: "carBlue", options: BIKE_COLOURS } },
  size: (p) => bikeSize(specOf(p.wheel)),
};

export const variants = {
  default: { params: {}, requests: ["a kids bike", "a blue child's bicycle with 16 inch wheels", "a small bike for a six year old"] },
  small: { params: { wheel: "12 in", training: "training wheels", color: "carRed" }, requests: ["a toddler bike with training wheels", "a small red 12 inch kids bike with stabilisers"] },
  big: { params: { wheel: "20 in", color: "carGreen" }, requests: ["a 20 inch kids bike", "a green bicycle for a ten year old"] },
};

export const build = (input) => assemble(meta, input, (k, { wheel, training, color }) => bicycle(k, specOf(wheel), { color, training: training !== "none" }));
