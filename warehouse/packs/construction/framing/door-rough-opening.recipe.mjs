import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";
import { framedWall, wallHeight, STUD_PARAM, HEADER_PARAM } from "../../../kit/framing.mjs";

const ROUGH_HEIGHT = 2.095; // 82 1/2 in from the subfloor to the underside of the header: the opening for an 80 in door

export const meta = {
  id: "door-rough-opening",
  name: "Door rough opening",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "door opening", "rough opening", "header", "king stud", "jack stud", "carpentry"],
  description: "A framed wall with a door's rough opening: a king stud and a jack stud (trimmer) each side, a doubled header on edge across the jacks, cripple studs above it on the 16 in layout and the bottom plate cut through. The rough opening is 2.095 m high (for an 80 in door) and 86.4 cm wide (a 32 in door) by default; the header size is yours. Centred on x = 0 and y = 0.",
  params: {
    length: { default: 2.44, min: 1.6, max: 5, unit: "m" },
    width: { default: 0.864, min: 0.7, max: 1.9, unit: "m" },
    header: { ...HEADER_PARAM, options: HEADER_PARAM.options.filter((h) => h !== "2x12") }, // a 2x12 over a 2.095 m opening would reach into the top plate
    stud: STUD_PARAM,
  },
  size: (p) => [p.length, LUMBER[p.stud][1], wallHeight(LUMBER[p.stud])],
};

export const variants = {
  default: { params: {}, requests: ["a door rough opening", "a framed wall with a 32 inch door opening", "wall framing with a door header and jack studs"] },
  wide: { params: { width: 1.5, header: "2x10", length: 3.2 }, requests: ["a framed opening for a double door, 1.5 m wide with a 2x10 header", "a wide rough opening with a 2x10 header"] },
  exterior: { params: { stud: "2x6", width: 0.965, header: "2x10", length: 2.6 }, requests: ["an exterior 2x6 wall with a 36 inch door rough opening", "a 2x6 framed door opening with a 2x10 header"] },
};

export const build = (input) => assemble(meta, input, (k, { length, width, header, stud }) =>
  framedWall(k, { length, stud, header, opening: { width, bottom: 0, height: ROUGH_HEIGHT } }).parts);
