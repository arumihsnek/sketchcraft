import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS, BIKES } from "../../../kit/dimensions.mjs";
import { bicycle, bikeSize } from "../../../kit/bikes.mjs";

const SPEC = BIKES.mountain;

export const meta = {
  id: "mountain-bike",
  name: "Mountain bike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["bike", "bicycle", "mountain bike", "mtb", "off road", "cycling", "previs"],
  description: "A generic mountain bike: wheels with fat knobbly tyres, a long fork, a diamond frame, wide flat handlebars, a saddle on a long post, cranks and pedals. No logos.",
  params: { color: { default: "carGreen", options: BIKE_COLOURS } },
  size: () => bikeSize(SPEC),
};

export const variants = {
  default: { params: {}, requests: ["a mountain bike", "a green mountain bicycle with wide bars", "an off road bike with fat tyres"] },
  orange: { params: { color: "carOrange" }, requests: ["an orange mountain bike", "an orange mtb"] },
  black: { params: { color: "carBlack" }, requests: ["a black mountain bike", "a black mtb for a trail scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => bicycle(k, SPEC, { color }));
