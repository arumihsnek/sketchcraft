import { figure, personRecipe, POSES } from "../../../kit/figures.mjs";

export const { meta, variants, build } = personRecipe({
  id: "jogging", name: "Jogging", pack: "Walking",
  tags: ["person", "people", "figure", "jogging", "running", "runner", "jogger", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly adult jogging: leaning into it, one knee driven up and the other foot kicked back, elbows bent and swinging. 1.75 m by default, facing -Y, the front foot on z = 0 (the back foot is off the ground). About 150 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "black", skin: "skinBrown", hair: "hairBlack" },
  unit: [0.3234, 0.775, 0.9211],
  variants: {
    default: { params: {}, requests: ["a person jogging", "a runner in mid-stride", "a jogger for a park scene"] },
    red: { params: { top: "signalRed", bottom: "postalBlue", skin: "skinFair", hair: "hairRed", height: 1.68 }, requests: ["a jogger in a red top", "a 1.68 m person running"] },
    yellow: { params: { top: "clothMustard", bottom: "charcoal", skin: "skinTan", hair: "hairBrown", height: 1.82 }, requests: ["a tall jogger in yellow", "a 1.82 m runner"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", sleeves: "short", legwear: "shorts", ...POSES.jog })],
});
