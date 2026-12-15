import { CARS } from "../../../kit/dimensions.mjs";
import { carRecipe } from "../../../kit/vehicles.mjs";

export const { meta, variants, build } = carRecipe({
  id: "city-car", name: "City car", spec: CARS.cityCar, color: "carOrange",
  tags: ["car", "city car", "microcar", "small car", "vehicle", "compact", "previs", "site plan"],
  description: "A generic city car, 3.6 m long, 1.6 m wide and 1.52 m tall on a 2.4 m wheelbase: a tiny tall-roofed hatch that fits a single parking bay with room to spare, dark glass, no logos. Orange by default.",
  variants: {
    default: { requests: ["a city car", "an orange micro car", "a tiny two box city car, 3.6 m long"] },
    white: { color: "carWhite", requests: ["a white city car", "a small white town car"] },
    green: { color: "carGreen", requests: ["a green city car", "a small green microcar"] },
  },
});
