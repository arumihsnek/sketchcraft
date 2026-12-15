import { figure, personRecipe, POSES } from "../../../kit/figures.mjs";
import { polygonOutline } from "../../../kit/plants.mjs";

const HOLD_ARM = [22, 100]; // the right forearm rises to hold the handle
const UMBRELLA = { radius: 0.55, rise: 0.22, taper: 0.12, clearance: 0.12, pole: 0.02, handle: 0.22 }; // the canopy starts this far over the head
const CANOPY_COLOURS = ["signalRed", "postalBlue", "clothMustard", "parkGreen", "black", "clothPlum"];

export const { meta, variants, build } = personRecipe({
  id: "walking-umbrella", name: "Walking with an umbrella", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "umbrella", "rain", "pedestrian", "scale figure", "previs"],
  description: "A stylised low-poly adult walking in the rain under an umbrella (1.1 m across, held in the right hand on a slanted shaft; the canopy colour is an option). 1.75 m by default, 2.1 m to the top of the umbrella, facing -Y, feet on z = 0. About 200 faces, no likeness.",
  defaults: { top: "clothRust", bottom: "charcoal", skin: "skinTan", hair: "hairBlack" },
  extraParams: { canopy: { default: "postalBlue", options: CANOPY_COLOURS } },
  size: (p) => [2 * UMBRELLA.radius, Math.max(2 * UMBRELLA.radius, 0.5337 * p.height), p.height + UMBRELLA.clearance + UMBRELLA.rise],
  variants: {
    default: { params: {}, requests: ["a person walking with an umbrella", "a pedestrian under a blue umbrella in the rain", "someone holding an umbrella"] },
    red: { params: { canopy: "signalRed", top: "white", bottom: "postalBlue", skin: "skinFair", hair: "hairBrown", height: 1.66 }, requests: ["a person under a red umbrella", "a 1.66 m pedestrian with a red umbrella"] },
    black: { params: { canopy: "black", top: "charcoal", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.82 }, requests: ["a tall person with a black umbrella", "a 1.82 m commuter walking in the rain"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...POSES.walk, arms: { ...POSES.walk.arms, R: HOLD_ARM },
    props: ({ hands }) => {
      const [hx, hy, hz] = hands.R, baseZ = p.height + UMBRELLA.clearance, ring = polygonOutline(UMBRELLA.radius);
      return [k.group("Umbrella",
        k.plan("Canopy", { points: ring, z: baseZ, h: UMBRELLA.rise, taper: UMBRELLA.taper, mat: p.canopy }),
        k.beam("Shaft", { across: "y", c: hy, width: UMBRELLA.pole, from: [hx, hz - UMBRELLA.handle / 2], to: [0, baseZ + UMBRELLA.rise], t: UMBRELLA.pole, mat: "steel" }))];
    },
  })],
});
