import { figure, held, personRecipe } from "../../../kit/figures.mjs";
import { HELD } from "../../../kit/dimensions.mjs";

const PHONE_ARM = [18, 140]; // the forearm swings up so the phone is at chest height
const POCKET_ARM = [4, 38];
const PHONE = { lift: 0.04, tilt: -30 };

export const { meta, variants, build } = personRecipe({
  id: "holding-phone", name: "Standing, looking at a phone", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "phone", "smartphone", "texting", "scale figure", "previs"],
  description: "A stylised low-poly adult standing and looking at a phone held at chest height in the right hand, the left hand in a pocket. 1.75 m by default, facing -Y, feet on z = 0. A figure of about 140 faces, no likeness or brand.",
  defaults: { top: "clothMustard", bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack" },
  unit: [0.3234, 0.2686, 1],
  variants: {
    default: { params: {}, requests: ["a person looking at their phone", "a standing figure texting on a smartphone", "someone standing holding a phone"] },
    teal: { params: { top: "clothTeal", bottom: "charcoal", skin: "skinFair", hair: "hairBrown", height: 1.68 }, requests: ["a person in a teal top checking their phone", "a 1.68 m figure on a phone call, standing"] },
    tall: { params: { top: "white", bottom: "black", skin: "skinTan", hair: "hairBlonde", height: 1.85 }, requests: ["a tall person standing with a phone", "a 1.85 m tall person using a smartphone"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", arms: { L: POCKET_ARM, R: PHONE_ARM }, lean: 4,
    props: ({ hands }) => [held(k, "Phone", { hand: hands.R, ...PHONE, size: HELD.phone, mat: "black" })],
  })],
});
