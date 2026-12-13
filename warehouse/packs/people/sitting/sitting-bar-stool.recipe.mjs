import { armReach, figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";
import { SEATS } from "../../../kit/dimensions.mjs";

const ARM = [24, 82]; // elbows on the counter
const LEAN = 8;

export const { meta, variants, build } = personRecipe({
  id: "sitting-bar-stool", name: "Sitting on a bar stool", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "bar stool", "counter", "cafe", "scale figure", "previs"],
  description: "A stylised low-poly adult perched on a counter or bar stool, leaning a little forward with the forearms level for a counter: the thighs rest at seat height (0.66 m by default, set with `seat` from 0.25 to 0.8 m) and the legs hang to the floor or just above it. 1.75 m standing, facing -Y. About 150 faces, no likeness.",
  defaults: { top: "clothDenim", bottom: "black", skin: "skinTan", hair: "hairBlack" },
  extraParams: seatParam(0.66),
  size: seatedSize(0.3234, { lean: LEAN, forward: (H) => armReach(H, { arm: ARM }) }),
  variants: {
    default: { params: {}, requests: ["a person on a bar stool", "a seated figure at a counter stool, 66 cm", "someone sitting at a bar"] },
    bar: { params: { seat: SEATS.stool + 0.06, top: "signalRed", bottom: "charcoal", skin: "skinFair", hair: "hairBrown", height: 1.7 }, requests: ["a person on a tall bar stool, 76 cm", "a 1.7 m figure at a high bar"] },
    tall: { params: { top: "sage", bottom: "clothKhaki", skin: "skinDeep", hair: "hairGrey", height: 1.86 }, requests: ["a tall person sitting on a stool", "a 1.86 m figure at a kitchen counter"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: p.seat, lean: LEAN, arms: { L: ARM, R: ARM } })],
});
