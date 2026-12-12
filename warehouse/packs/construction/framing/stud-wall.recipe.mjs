import { assemble } from "../../../kit/model.mjs";
import { SHEET, LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { framedWall, wallHeight, STUD_PARAM } from "../../../kit/framing.mjs";

const SHEATHING = 0.012; // 7/16 in OSB

export const meta = {
  id: "stud-wall",
  name: "Stud wall",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "stud wall", "wall framing", "carpentry", "2x4", "studs", "lumber"],
  description: "A framed wall: a bottom plate, precut 92 5/8 in studs (2.34 m) on 16 in or 24 in centres with an end stud at each end, and a doubled top plate, making 2.454 m (just over 8 ft). 2x4 or 2x6 studs, with OSB sheathing on the front (-Y) if you like: none, the left half of the wall (as it goes up) or all of it. 3.66 m (12 ft) long by default, centred on x = 0 and y = 0.",
  params: {
    length: { default: 3.66, min: 1.2, max: 7.32, unit: "m" },
    stud: STUD_PARAM,
    spacing: { default: STUD_SPACING, options: [STUD_SPACING, 0.61] },
    sheathing: { default: "none", options: ["none", "partial", "full"] },
  },
  size: (p) => [p.length, LUMBER[p.stud][1] + (p.sheathing === "none" ? 0 : SHEATHING), wallHeight(LUMBER[p.stud])],
};

export const variants = {
  default: { params: {}, requests: ["a stud wall", "a 12 ft 2x4 stud wall at 16 inch centres", "a framed wall with a double top plate"] },
  exterior: { params: { stud: "2x6", spacing: 0.61, sheathing: "partial", length: 4.88 }, requests: ["a half-sheathed 2x6 exterior wall at 24 inch centres, 16 ft", "an exterior framed wall with OSB sheathing"] },
  short: { params: { length: 1.83 }, requests: ["a short 6 ft stud wall", "a 1.83 m framed partition wall"] },
};

export const build = (input) => assemble(meta, input, (k, { length, stud, spacing, sheathing }) => {
  const { parts, height, depth } = framedWall(k, { length, stud, spacing });
  if (sheathing === "none") return parts;
  const sheets = [], covered = sheathing === "full" ? length : Math.ceil(length / SHEET[0] / 2) * SHEET[0]; // "partial" sheathes the first half of the sheets
  for (let x = -length / 2, n = 1; x < -length / 2 + covered - 1e-6 && x < length / 2 - 1e-6; x += SHEET[0], n++) {
    const w = Math.min(SHEET[0], length / 2 - x);
    sheets.push(k.box(`Sheet ${n}`, { at: [x + w / 2, -depth / 2 - SHEATHING / 2, 0], size: [w, SHEATHING, Math.min(height, SHEET[1])], mat: "birchPly" }));
  }
  return [...parts, k.group("Sheathing", ...sheets)];
});
