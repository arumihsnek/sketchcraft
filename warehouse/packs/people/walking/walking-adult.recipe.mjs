import { figure, personRecipe, POSES } from "../../../kit/figures.mjs";

export const { meta, variants, build } = personRecipe({
  id: "walking-adult", name: "Walking adult", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "stride", "pedestrian", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly adult in mid-stride: left foot ahead, the right heel lifting, arms swinging opposite the legs. 1.75 m by default (1.55 to 1.9 m), facing -Y, feet on z = 0. About 150 faces, no likeness.",
  defaults: { top: "clothDenim", bottom: "charcoal", skin: "skinTan", hair: "hairBrown" },
  unit: [0.3234, 0.5337, 0.9709],
  variants: {
    default: { params: {}, requests: ["a person walking", "a pedestrian in mid-stride", "a scale figure of an adult walking"] },
    red: { params: { top: "signalRed", bottom: "clothKhaki", skin: "skinFair", hair: "hairBlonde", height: 1.66 }, requests: ["a person in red walking", "a 1.66 m pedestrian mid-step"] },
    tall: { params: { top: "sage", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.87 }, requests: ["a tall person walking", "a 1.87 m figure striding"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", ...POSES.walk })],
});
