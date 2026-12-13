import { figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";

const LEAN = -12; // leaning back
const POSE = { thigh: 80, forward: true }; // thighs a touch down, feet stretched out ahead
const ARM = [8, 62];

export const { meta, variants, build } = personRecipe({
  id: "sitting-relaxed", name: "Sitting, leaning back", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "relaxed", "leaning back", "lounge", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting back at ease with the feet stretched out ahead, hands on the thighs: the thighs rest at seat height (0.45 m by default, set with `seat`) so it drops onto a sofa, bench or lounge chair. 1.75 m standing, facing -Y. About 150 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "clothKhaki", skin: "skinFair", hair: "hairGrey" },
  extraParams: seatParam(),
  size: seatedSize(0.3234, { pose: POSE, lean: LEAN }),
  variants: {
    default: { params: {}, requests: ["a person sitting back relaxed", "a seated figure leaning back with feet out", "someone lounging on a bench"] },
    sofa: { params: { seat: 0.42, top: "signalRed", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.8 }, requests: ["a person lounging on a sofa, seat 42 cm", "a 1.8 m figure sitting back"] },
    light: { params: { top: "white", bottom: "postalBlue", skin: "skinTan", hair: "hairBlonde", height: 1.64 }, requests: ["a person in white sitting back relaxed", "a 1.64 m figure seated and leaning back"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: p.seat, pose: POSE, lean: LEAN, arms: { L: ARM, R: ARM } })],
});
