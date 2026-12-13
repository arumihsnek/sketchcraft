import { CARGO_VAN } from "../../../kit/dimensions.mjs";
import { carRecipe, cargoBox } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "cargo-van", name: "Cargo van", spec: CARGO_VAN, color: "carWhite", pillars: [0.5], extras: cargoBox,
  tags: ["car", "van", "cargo van", "delivery", "panel van", "vehicle", "previs", "site plan"],
  description: "A generic panel van, 5.3 m long, 2.0 m wide and 2.5 m tall on a 3.3 m wheelbase: a glazed cab and a tall windowless cargo box with a rear-door seam, no logos. White by default.",
  variants: {
    default: { requests: ["a cargo van", "a white delivery van", "a panel van, 5.3 m long and 2.5 m tall"] },
    blue: { color: "carBlue", requests: ["a blue cargo van", "a blue work van"] },
    silver: { color: "carSilver", requests: ["a silver panel van", "a silver delivery van with no windows"] },
  },
});
