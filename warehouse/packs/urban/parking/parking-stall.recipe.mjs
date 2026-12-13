import { assemble } from "../../../kit/model.mjs";
import { PAINT_THICKNESS, PAVEMENT_THICKNESS, STALL } from "../../../kit/dimensions.mjs";
import { pictogram, stallLayout } from "../../../kit/parking.mjs";

const KINDS = {
  standard: { width: STALL.width, length: STALL.length },
  compact: { width: STALL.compactWidth, length: STALL.compactLength },
  accessible: { width: STALL.accessibleWidth, length: STALL.length },
};
const SYMBOL = { square: 1.1, fromHead: 1.5 }; // the blue square of an accessible bay, and how far its centre is from the head line
const GLYPH_SHARE = 0.9;

export const meta = {
  id: "parking-stall",
  name: "Parking stall",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "stall", "bay", "parking space", "pavement", "lot", "markings", "accessible"],
  description: "One parking space marked on asphalt: a head line and two side lines 10 cm wide in white. A standard 9 x 18 ft bay (2.74 x 5.49 m), a compact 8 x 15 ft bay, or an accessible bay 3.35 m wide with the blue wheelchair symbol. The open end faces +Y.",
  params: { kind: { default: "standard", options: Object.keys(KINDS) } },
  size: (p) => [KINDS[p.kind].width, KINDS[p.kind].length, PAVEMENT_THICKNESS + PAINT_THICKNESS * (p.kind === "accessible" ? 2 : 1)],
};

export const variants = {
  default: { params: {}, requests: ["a parking stall", "a standard 9 by 18 foot parking space", "a marked parking bay"] },
  compact: { params: { kind: "compact" }, requests: ["a compact car parking space", "a small 2.44 m wide parking bay"] },
  accessible: { params: { kind: "accessible" }, requests: ["an accessible parking space with the wheelchair symbol", "a disabled parking bay, 3.35 m wide"] },
};

export const build = (input) => assemble(meta, input, (k, { kind }) => {
  const { width, length } = KINDS[kind], z = PAVEMENT_THICKNESS + PAINT_THICKNESS, y = -length / 2 + SYMBOL.fromHead;
  return [
    ...stallLayout(k, { count: 1, stallWidth: width, length, aisle: 0, line: STALL.lineWidth }),
    ...(kind === "accessible" ? [
      k.box("Symbol field", { at: [0, y, PAVEMENT_THICKNESS], size: [SYMBOL.square, SYMBOL.square, PAINT_THICKNESS], mat: "accessBlue" }),
      pictogram(k, "Wheelchair", "wheelchair", { plane: "ground", at: [0, y, z], size: SYMBOL.square * GLYPH_SHARE, ink: "white", ground: "accessBlue" }),
    ] : []),
  ];
});
