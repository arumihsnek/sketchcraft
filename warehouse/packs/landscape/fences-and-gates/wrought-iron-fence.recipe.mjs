import { assemble } from "../../../kit/model.mjs";
import { IRON_DEPTH, ironPanel } from "../../../kit/fences.mjs";
import { FENCE_POST_SPACING } from "../../../kit/dimensions.mjs";

const COLOURS = { black: "castIron", white: "paintedWhite", bronze: "walnut" };

export const meta = {
  id: "wrought-iron-fence",
  name: "Wrought iron fence",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "wrought iron", "iron", "metal", "railing", "spear", "ornamental", "security"],
  description: "A wrought-iron fence: panels up to 2.44 m wide, each with two stiles, two rails and square pickets 12 cm apart topped with spear points. 4.88 m long and 1.5 m tall by default, in black, white or bronze.",
  params: {
    length: { default: 4.88, min: 1, max: 20, unit: "m" },
    height: { default: 1.5, min: 0.9, max: 2.4, unit: "m" },
    colour: { default: "black", options: Object.keys(COLOURS) },
  },
  size: (p) => [p.length, IRON_DEPTH, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a wrought iron fence", "a black iron picket fence with spear tops, 4.9 m", "an ornamental metal fence"] },
  low: { params: { height: 1, colour: "white", length: 2.44 }, requests: ["a low white iron fence panel", "a 1 m ornamental garden fence section"] },
  tall: { params: { height: 2.1, colour: "bronze" }, requests: ["a tall bronze iron security fence", "a 2.1 m wrought iron fence"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, colour }) => {
  const panels = Math.max(1, Math.ceil(L / FENCE_POST_SPACING)), w = L / panels;
  return [k.group("Panels", ...Array.from({ length: panels }, (_, i) => ironPanel(k, { name: `Panel ${i + 1}`, at: [-L / 2 + w / 2 + i * w, 0], width: w, height: H, mat: COLOURS[colour] })))];
});
