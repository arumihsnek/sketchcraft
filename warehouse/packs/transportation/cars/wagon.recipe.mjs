import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "wagon", name: "Station wagon", spec: CARS.wagon, color: "carGreen", pillars: [0.4, 0.7],
  tags: ["car", "station wagon", "estate", "vehicle", "family", "previs", "site plan"],
  description: "A generic station wagon (estate), 4.9 m long and 1.5 m tall on a 2.85 m wheelbase: a sedan's nose with a long roof that runs back to a near-vertical tail, dark glass, no logos. Green by default.",
  variants: {
    default: { requests: ["a station wagon", "a green estate car", "a long roof family wagon"] },
    silver: { color: "carSilver", requests: ["a silver station wagon", "a silver estate car"] },
    blue: { color: "carBlue", requests: ["a blue station wagon", "a blue estate car"] },
  },
});
