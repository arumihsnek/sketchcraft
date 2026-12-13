import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "suv", name: "SUV", spec: CARS.suv, color: "carBlue", pillars: [0.4, 0.7],
  tags: ["car", "suv", "crossover", "vehicle", "4x4", "previs", "site plan"],
  description: "A generic SUV, 4.7 m long, 1.95 m wide and 1.75 m tall on a 2.85 m wheelbase, with big 76 cm wheels, a tall boxy greenhouse and a flat tail, dark glass, no logos. Dark blue by default.",
  variants: {
    default: { requests: ["an SUV", "a blue sport utility vehicle", "a tall crossover car with big wheels"] },
    white: { color: "carWhite", requests: ["a white SUV", "a white sport utility vehicle"] },
    black: { color: "carBlack", requests: ["a black SUV", "a black crossover for a driveway"] },
  },
});
