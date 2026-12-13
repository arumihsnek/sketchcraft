import { PICKUP } from "../../../kit/dimensions.mjs";
import { carRecipe, pickupBed } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "pickup", name: "Pickup truck", spec: PICKUP, color: "carRed", pillars: [0.5], extras: pickupBed,
  tags: ["car", "pickup", "pickup truck", "ute", "vehicle", "truck", "previs", "site plan"],
  description: "A generic crew-cab pickup, 5.6 m long, 2.0 m wide and 1.9 m tall on a 3.45 m wheelbase: a four-door cab and an open bed with side walls and a tailgate, big 80 cm wheels, no logos. Red by default.",
  variants: {
    default: { requests: ["a pickup truck", "a red pickup with an open bed", "a full size crew cab pickup, 5.6 m long"] },
    white: { color: "carWhite", requests: ["a white pickup truck", "a white work pickup"] },
    green: { color: "carGreen", requests: ["a green pickup truck", "a dark green pickup with a bed"] },
  },
});
