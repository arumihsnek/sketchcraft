import { figure, personRecipe } from "../../../kit/figures.mjs";
import { HELD, PERSON } from "../../../kit/dimensions.mjs";

const PACK = HELD.backpack;
const FRONT_REACH = 0.1166; // how far the nose and shoes stand in front of the middle, as a fraction of the height
const STRAP_X = 0.3, STRAP_FOOT = 0.58, STRAP_RISE = 0.24; // the straps' place on the chest: across from the middle (a fraction of the shoulders), and up and tall (a fraction of the height)
const PACK_COLOURS = ["clothRust", "postalBlue", "parkGreen", "charcoal", "signalRed", "clothMustard"];

export const { meta, variants, build } = personRecipe({
  id: "backpack", name: "Standing, with a backpack", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "backpack", "hiker", "student", "scale figure", "previs"],
  description: "A stylised low-poly adult standing with a backpack on the back (the pack colour is an option). 1.75 m by default, facing -Y, feet on z = 0. About 140 faces, no likeness or brand.",
  defaults: { top: "clothKhaki", bottom: "clothDenim", skin: "skinTan", hair: "hairBrown" },
  extraParams: { pack: { default: "clothRust", options: PACK_COLOURS } },
  size: (p) => [0.3234 * p.height, (FRONT_REACH + PERSON.adult.torsoD / 2) * p.height + PACK.size[1], p.height],
  variants: {
    default: { params: {}, requests: ["a person with a backpack", "a standing hiker wearing a backpack", "a student standing with a rucksack"] },
    blue: { params: { pack: "postalBlue", top: "white", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde", height: 1.68 }, requests: ["a person with a blue backpack", "a 1.68 m figure wearing a blue pack"] },
    green: { params: { pack: "parkGreen", top: "clothMustard", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.82 }, requests: ["a tall hiker with a green backpack", "a 1.82 m figure with a green rucksack"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person",
    props: ({ u }) => [k.group("Backpack",
      k.box("Pack", { at: [0, u(PERSON.adult.torsoD) / 2 + PACK.size[1] / 2, u(PACK.up)], size: PACK.size, mat: p.pack }),
      ...[-1, 1].map((s) => k.box(s < 0 ? "Left strap" : "Right strap", { at: [s * u(PERSON.adult.shoulderW) * STRAP_X, -u(PERSON.adult.torsoD) / 2 - PACK.strap[1] / 2, u(STRAP_FOOT)], size: [PACK.strap[0], PACK.strap[1], u(STRAP_RISE)], mat: "black" })))],
  })],
});
