import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "hatchback", name: "Hatchback", spec: CARS.hatchback, color: "carBlue",
  tags: ["car", "hatchback", "hatch", "vehicle", "compact", "previs", "site plan"],
  description: "A generic five-door hatchback, 4.05 m long and 1.5 m tall on a 2.6 m wheelbase: a short tail with a steep rear window, dark glass, wheels with hubs, no logos. Blue by default.",
  variants: {
    default: { requests: ["a hatchback", "a blue compact hatchback car", "a small five-door car, 4 m long"] },
    white: { color: "carWhite", requests: ["a white hatchback", "a white hatch for a street scene"] },
    yellow: { color: "carYellow", requests: ["a yellow hatchback", "a bright yellow compact car"] },
  },
});
