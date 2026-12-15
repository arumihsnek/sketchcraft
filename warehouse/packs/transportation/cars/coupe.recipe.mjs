import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "coupe", name: "Coupe", spec: CARS.coupe, color: "carRed",
  tags: ["car", "coupe", "sports car", "vehicle", "two door", "previs", "site plan"],
  description: "A generic two-door coupe, 4.45 m long and only 1.28 m tall on a 2.6 m wheelbase: a long low hood, a swept-back roof, dark glass, wheels with hubs, no logos. Red by default.",
  variants: {
    default: { requests: ["a coupe", "a red sports coupe", "a low two-door sports car"] },
    black: { color: "carBlack", requests: ["a black coupe", "a low black two door car"] },
    yellow: { color: "carYellow", requests: ["a yellow coupe", "a yellow sports car"] },
  },
});
