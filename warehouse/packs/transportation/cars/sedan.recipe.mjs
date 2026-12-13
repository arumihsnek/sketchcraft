import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "sedan", name: "Sedan", spec: CARS.sedan,
  tags: ["car", "sedan", "saloon", "vehicle", "traffic", "previs", "site plan"],
  description: "A generic four-door sedan, 4.75 m long, 1.85 m wide and 1.45 m tall on a 2.8 m wheelbase: low-poly body, dark glass, wheels with hubs, no logos. Silver by default.",
  variants: {
    default: { requests: ["a sedan", "a silver four-door sedan", "a generic family car, 4.75 m long"] },
    red: { color: "carRed", requests: ["a red sedan", "a red four door car"] },
    black: { color: "carBlack", requests: ["a black sedan", "a black saloon car for a street scene"] },
  },
});
