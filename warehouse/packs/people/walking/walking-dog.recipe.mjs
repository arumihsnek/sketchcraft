import { armCentre, armReach, figure, personRecipe, POSES } from "../../../kit/figures.mjs";

const DOG = { body: [0.2, 0.5, 0.22], bodyZ: 0.28, leg: [0.06, 0.06, 0.28], head: [0.13, 0.17, 0.14], snout: [0.08, 0.11, 0.07], ear: [0.03, 0.05, 0.08], tail: { length: 0.24, rise: 0.18, t: 0.04 }, neck: 0.08, nose: 0.17 }; // nose: how far the snout reaches ahead of the collar
const LEASH = { length: 1.0, t: 0.012 };
const DOG_COLOURS = ["walnut", "hairBrown", "hairBlack", "linen", "hairBlonde"];
const BACK = 0.2514; // how far the trailing foot and arm reach behind the middle of a walker, as a fraction of the height
const LEASH_ARM = POSES.walk.arms.R;
const dogReach = (H) => armReach(H, { arm: LEASH_ARM }) + LEASH.length + DOG.nose;

export const { meta, variants, build } = personRecipe({
  id: "walking-dog", name: "Walking a dog", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "dog", "leash", "pet", "pedestrian", "scale figure", "previs"],
  description: "A stylised low-poly adult walking with a dog on a 1 m leash held in the right hand; the dog (about 0.55 m long, 0.5 m to the head) trots ahead on the right (the dog colour is an option). 1.75 m by default, facing -Y, feet on z = 0. About 250 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "clothDenim", skin: "skinTan", hair: "hairBrown" },
  extraParams: { dog: { default: "walnut", options: DOG_COLOURS } },
  size: (p) => [(0.3234 / 2 + armCentre()) * p.height + DOG.body[0] / 2, dogReach(p.height) + BACK * p.height, 0.9709 * p.height],
  variants: {
    default: { params: {}, requests: ["a person walking a dog", "a pedestrian with a dog on a leash", "someone walking their dog"] },
    black: { params: { dog: "hairBlack", top: "signalRed", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde", height: 1.65 }, requests: ["a person walking a black dog", "a 1.65 m dog walker in red"] },
    cream: { params: { dog: "linen", top: "sage", bottom: "clothKhaki", skin: "skinDeep", hair: "hairBlack", height: 1.82 }, requests: ["a tall person walking a cream dog", "a 1.82 m dog walker with a pale dog"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...POSES.walk,
    props: ({ hands }) => {
      const [x, handY, handZ] = hands.R, collar = handY - LEASH.length, bodyY = collar + DOG.body[1] / 2 + DOG.neck, headZ = DOG.bodyZ + DOG.body[2], mat = p.dog;
      const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => k.box(`Leg ${i + 1}`, { at: [x + (sx * (DOG.body[0] - DOG.leg[0])) / 2, bodyY + (sy * (DOG.body[1] - DOG.leg[1])) / 2, 0], size: DOG.leg, mat }));
      return [
        k.group("Dog",
          k.box("Body", { at: [x, bodyY, DOG.bodyZ], size: DOG.body, mat }),
          k.group("Legs", ...legs),
          k.box("Head", { at: [x, collar + DOG.head[1] / 2 - DOG.neck, headZ - DOG.head[2] / 2], size: DOG.head, mat }),
          k.box("Snout", { at: [x, collar - DOG.neck - DOG.snout[1] / 2 + 0.02, headZ - DOG.head[2] / 2 - 0.01], size: DOG.snout, mat: "black" }),
          k.group("Ears", ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [x + (s * (DOG.head[0] - DOG.ear[0])) / 2, collar + DOG.head[1] / 2 - DOG.neck, headZ + DOG.head[2] / 2 - DOG.ear[2] / 2 + 0.01], size: DOG.ear, mat: "charcoal" }))),
          k.beam("Tail", { across: "x", c: x, width: DOG.tail.t, from: [bodyY + DOG.body[1] / 2, headZ - 0.04], to: [bodyY + DOG.body[1] / 2 + DOG.tail.length, headZ - 0.04 + DOG.tail.rise], t: DOG.tail.t, mat })),
        k.beam("Leash", { across: "x", c: x, width: LEASH.t, from: [handY, handZ], to: [collar, headZ - 0.04], t: LEASH.t, mat: "black" }),
      ];
    },
  })],
});
