import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "roadster", name: "Roadster", spec: CARS.roadster, color: "carRed", open: true,
  tags: ["car", "roadster", "convertible", "sports car", "open top", "vehicle", "previs", "site plan"],
  description: "A generic two-seat roadster, 4.2 m long and 1.2 m tall on a 2.45 m wheelbase, with the roof down: a low windscreen, two leather seats and a long tail, no logos. Red by default.",
  variants: {
    default: { requests: ["a roadster", "a red open top sports car", "a two seat convertible with the roof down"] },
    blue: { color: "carBlue", requests: ["a blue roadster", "a blue convertible"] },
    white: { color: "carWhite", requests: ["a white roadster", "a white open sports car"] },
  },
});
