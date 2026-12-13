import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "minivan", name: "Minivan", spec: CARS.minivan, color: "carSilver", pillars: [0.3, 0.55, 0.8],
  tags: ["car", "minivan", "van", "people carrier", "vehicle", "family", "previs", "site plan"],
  description: "A generic minivan, 5.1 m long, 1.95 m wide and 1.8 m tall on a 3.0 m wheelbase: a one-box people carrier with a long glazed cabin, dark glass, no logos. Silver by default.",
  variants: {
    default: { requests: ["a minivan", "a silver family minivan", "a people carrier van, 5.1 m long"] },
    red: { color: "carRed", requests: ["a red minivan", "a red family van"] },
    white: { color: "carWhite", requests: ["a white minivan", "a white people carrier"] },
  },
});
