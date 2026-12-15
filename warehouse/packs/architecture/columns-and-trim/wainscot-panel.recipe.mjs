import { assemble } from "../../../kit/model.mjs";
import { TRIM_THICKNESS, TRIM_WOOD_PARAM } from "../../../kit/trim.mjs";

const STILE = 0.07;
const BOTTOM_RAIL = 0.14;
const TOP_RAIL = 0.07;
const CAP = { height: 0.03, overhang: 0.015 };
const PANEL = { back: 0.008, raise: 0.009, inset: 0.035, width: 0.45 };
const BEAD = { pitch: 0.1, board: 0.096 };

export const meta = {
  id: "wainscot-panel",
  name: "Wainscot panel",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "wainscoting", "wainscot", "paneling", "beadboard", "trim", "millwork", "wall unit"],
  description: "A section of wainscoting on the lower wall: a bottom rail, stiles and a top rail under a cap moulding, framing either raised panels, flat recessed panels or vertical beadboard. The wall is the plane y = 0 and the panelling projects toward -Y from the floor. 1.2 m long and 91 cm high by default.",
  params: {
    length: { default: 1.2, min: 0.6, max: 3, unit: "m" },
    height: { default: 0.91, min: 0.8, max: 1.4, unit: "m" },
    style: { default: "raised", options: ["raised", "recessed", "beadboard"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [p.length, TRIM_THICKNESS + CAP.overhang, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a wainscot panel", "raised panel wainscoting, 1.2 m", "a white wainscoting section 91 cm high"] },
  beadboard: { params: { style: "beadboard", height: 1.1, length: 1.8 }, requests: ["a beadboard wainscot section", "vertical beadboard panelling, 1.1 m high"] },
  recessed: { params: { style: "recessed", wood: "oak", length: 2.4 }, requests: ["an oak recessed panel wainscot, 2.4 m", "flat panel wainscoting in oak"] },
};

export const build = (input) => assemble(meta, input, (k, { length, height, style, wood }) => {
  const t = TRIM_THICKNESS, x0 = -length / 2, fieldZ = BOTTOM_RAIL, fieldH = height - BOTTOM_RAIL - TOP_RAIL - CAP.height;
  const field = [];
  let stiles; // the x of each stile's centre
  if (style === "beadboard") {
    const count = Math.floor((length - 2 * STILE) / BEAD.pitch), span = count * BEAD.pitch, first = -span / 2 + BEAD.pitch / 2;
    field.push(k.slats("Beadboard", { at: [first, -PANEL.back / 2, fieldZ], size: [BEAD.board, PANEL.back, fieldH], count, pitch: [BEAD.pitch, 0, 0], mat: wood }));
    stiles = [-1, 1].map((s) => s * (length / 2 - STILE / 2));
  } else {
    const n = Math.max(1, Math.round((length - STILE) / (PANEL.width + STILE))), pw = (length - (n + 1) * STILE) / n;
    stiles = Array.from({ length: n + 1 }, (_, i) => x0 + STILE / 2 + i * (pw + STILE));
    for (let i = 0; i < n; i++) {
      const cx = x0 + STILE + i * (pw + STILE) + pw / 2;
      field.push(k.box(`Panel ${i + 1}`, { at: [cx, -PANEL.back / 2, fieldZ], size: [pw, PANEL.back, fieldH], mat: wood }));
      if (style === "raised") field.push(k.box(`Raised field ${i + 1}`, { at: [cx, -PANEL.back - PANEL.raise / 2, fieldZ + PANEL.inset], size: [pw - 2 * PANEL.inset, PANEL.raise, fieldH - 2 * PANEL.inset], mat: wood }));
    }
  }
  return [
    k.box("Bottom rail", { at: [0, -t / 2, 0], size: [length, t, BOTTOM_RAIL], mat: wood }),
    k.group("Stiles", ...stiles.map((x, i) => k.box(`Stile ${i + 1}`, { at: [x, -t / 2, fieldZ], size: [STILE, t, fieldH], mat: wood }))),
    ...field,
    k.box("Top rail", { at: [0, -t / 2, height - TOP_RAIL - CAP.height], size: [length, t, TOP_RAIL], mat: wood }),
    k.box("Cap moulding", { at: [0, -(t + CAP.overhang) / 2, height - CAP.height], size: [length, t + CAP.overhang, CAP.height], mat: wood }),
  ];
});
