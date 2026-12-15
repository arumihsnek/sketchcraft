import { assemble } from "../../../kit/model.mjs";

const POST_RADIUS = 0.035;
const HEAD = { width: 0.2, depth: 0.14, height: 0.3, capHeight: 0.03, capInset: 0.02 };
const FACE = { thickness: 0.01, screen: [0.12, 0.07], keypad: [0.1, 0.05], slot: [0.03, 0.04] }; // [width, height] of the parts on a head's face
const SOLAR = { width: 0.16, depth: 0.1, thickness: 0.012 };

export const meta = {
  id: "parking-meter",
  name: "Parking meter",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "meter", "parking meter", "street", "pay", "coin", "kerb", "curb"],
  description: "A street parking meter: a slim steel post carrying a meter head with a display, keypad and coin slot, or two heads back to back for a shared meter, with an optional solar panel on top. 1.3 m tall by default, facing -Y.",
  params: {
    height: { default: 1.3, min: 1, max: 1.6, unit: "m" },
    heads: { default: 1, min: 1, max: 2, unit: "heads" },
    solar: { default: 0, options: [0, 1] },
  },
  size: (p) => [HEAD.width, p.heads * (HEAD.depth + FACE.thickness), p.height + p.solar * SOLAR.thickness],
};

export const variants = {
  default: { params: {}, requests: ["a parking meter", "a single head street parking meter", "a coin parking meter on a post"] },
  double: { params: { heads: 2 }, requests: ["a double parking meter", "a two-head shared parking meter"] },
  solar: { params: { height: 1.4, solar: 1 }, requests: ["a solar powered parking meter", "a modern digital meter with a solar panel"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, heads, solar }) => {
  const headZ = H - HEAD.height - HEAD.capHeight, side = (s, y) => {
    const front = y + s * HEAD.depth / 2, faceY = (dy) => front + s * dy;
    return k.group("Head",
      k.box("Body", { at: [0, y, headZ], size: [HEAD.width, HEAD.depth, HEAD.height], mat: "steel" }),
      k.box("Screen", { at: [0, faceY(FACE.thickness / 2), headZ + HEAD.height * 0.68], size: [FACE.screen[0], FACE.thickness, FACE.screen[1]], mat: "display" }),
      k.box("Keypad", { at: [0, faceY(FACE.thickness / 2), headZ + HEAD.height * 0.42], size: [FACE.keypad[0], FACE.thickness, FACE.keypad[1]], mat: "black" }),
      k.box("Coin slot", { at: [0, faceY(FACE.thickness / 2), headZ + HEAD.height * 0.15], size: [FACE.slot[0], FACE.thickness, FACE.slot[1]], mat: "castIron" }));
  };
  const heads_ = heads === 1 ? [side(-1, 0)] : [side(-1, -HEAD.depth / 2), side(1, HEAD.depth / 2)];
  return [
    k.cyl("Post", { at: [0, 0, 0], r: POST_RADIUS, h: headZ + 0.01, mat: "steel" }),
    k.group("Heads", ...heads_),
    k.box("Cap", { at: [0, 0, H - HEAD.capHeight], size: [HEAD.width - 2 * HEAD.capInset, heads * HEAD.depth - 2 * HEAD.capInset, HEAD.capHeight], mat: "charcoal" }),
    ...(solar ? [k.box("Solar panel", { at: [0, 0, H], size: [SOLAR.width, SOLAR.depth, SOLAR.thickness], mat: "display" })] : []),
  ];
});
