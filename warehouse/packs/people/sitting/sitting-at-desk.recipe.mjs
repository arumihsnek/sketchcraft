import { figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";

const TYPING_ARM = [34, 88]; // forearms level, hands at desk height (0.75 m)
const LEAN = 6;

export const { meta, variants, build } = personRecipe({
  id: "sitting-at-desk", name: "Sitting at a desk", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "desk", "office", "typing", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting forward with both forearms level, hands at about 0.75 m, as if typing at a desk or table: the thighs rest at seat height (0.45 m by default, set with `seat`) so it drops onto an office chair. Place the desk top 0.75 m up, 0.3 m in front of the belly. 1.75 m standing, facing -Y. About 150 faces, no likeness.",
  defaults: { top: "postalBlue", bottom: "charcoal", skin: "skinFair", hair: "hairBrown" },
  extraParams: seatParam(),
  size: seatedSize(0.3234, { lean: LEAN }),
  variants: {
    default: { params: {}, requests: ["a person sitting at a desk", "an office worker seated and typing", "a seated figure with hands at desk height"] },
    red: { params: { top: "signalRed", bottom: "clothKhaki", skin: "skinBrown", hair: "hairBlack", height: 1.68, seat: 0.46 }, requests: ["a person in red working at a desk", "a 1.68 m seated office worker"] },
    tall: { params: { top: "sage", bottom: "black", skin: "skinTan", hair: "hairGrey", height: 1.86 }, requests: ["a tall person sitting at a table", "a 1.86 m seated figure at a desk"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: p.seat, lean: LEAN, arms: { L: TYPING_ARM, R: TYPING_ARM } })],
});
