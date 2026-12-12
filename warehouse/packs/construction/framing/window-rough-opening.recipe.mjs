import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";
import { framedWall, wallHeight, STUD_PARAM, HEADER_PARAM } from "../../../kit/framing.mjs";

export const meta = {
  id: "window-rough-opening",
  name: "Window rough opening",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "window opening", "rough opening", "header", "rough sill", "cripple stud", "carpentry"],
  description: "A framed wall with a window's rough opening: king and jack studs each side, a doubled header on edge, a rough sill with cripple studs under it and more cripples over the header, all on the 16 in layout. 94 x 123 cm with the sill at 90 cm by default (a 36 x 48 in window plus clearance); width, height, sill height and header size are yours. Centred on x = 0 and y = 0.",
  params: {
    length: { default: 2.44, min: 1.4, max: 5, unit: "m" },
    width: { default: 0.94, min: 0.4, max: 2.4, unit: "m" },
    height: { default: 1.23, min: 0.4, max: 1.6, unit: "m" },
    sill: { default: 0.9, min: 0.45, max: 1.2, unit: "m" },
    header: HEADER_PARAM,
    stud: STUD_PARAM,
  },
  size: (p) => [p.length, LUMBER[p.stud][1], wallHeight(LUMBER[p.stud])],
};

export const variants = {
  default: { params: {}, requests: ["a window rough opening", "a framed wall with a 36 by 48 window opening", "wall framing with a window header and rough sill"] },
  wide: { params: { width: 1.8, height: 1.2, header: "2x10", length: 3.2 }, requests: ["a wide picture window rough opening, 1.8 m", "a framed 1.8 m window opening with a 2x10 header"] },
  small: { params: { width: 0.5, height: 0.6, sill: 1.2, header: "2x6", length: 1.8 }, requests: ["a small bathroom window rough opening, 50 cm", "a high small window opening in a 2x4 wall"] },
};

export const build = (input) => assemble(meta, input, (k, { length, width, height, sill, header, stud }) =>
  framedWall(k, { length, stud, header, opening: { width, bottom: sill, height } }).parts);
