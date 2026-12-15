import { assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const POST = 0.09;
const BOARD = { height: 0.14, gap: 0.02, thickness: 0.025 };
const POST_COLOURS = { steel: "steel", black: "black", wood: null };

export const meta = {
  id: "horizontal-slat-fence",
  name: "Horizontal slat fence",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "horizontal", "slat", "modern", "privacy", "screen", "contemporary", "boundary"],
  description: "A modern horizontal slat fence: 14 cm boards laid flat with 2 cm gaps between two posts, steel or black posts or matching timber. 1.83 m long and 1.83 m tall by default, with a shorter screen and a long run.",
  params: {
    length: { default: 1.83, min: 0.9, max: 3, unit: "m" },
    height: { default: 1.83, min: 0.6, max: 2.4, unit: "m" },
    wood: OUTDOOR_WOOD_PARAM,
    posts: { default: "steel", options: Object.keys(POST_COLOURS) },
  },
  size: (p) => [p.length, POST, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a horizontal slat fence", "a modern 6 foot horizontal board fence panel", "a contemporary privacy fence with steel posts"] },
  screen: { params: { height: 1.1, length: 1.2, wood: "pine", posts: "wood" }, requests: ["a low horizontal slat screen", "a 1.1 m garden screen of horizontal boards"] },
  long: { params: { length: 3, wood: "cedar", posts: "black" }, requests: ["a 3 m wide horizontal slat fence section", "a long modern cedar fence panel with black posts"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, wood, posts }) => {
  const rows = Math.round(H / (BOARD.height + BOARD.gap)), pitch = H / rows, postMat = POST_COLOURS[posts] ?? wood;
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.box("Post", { at: [s * (L / 2 - POST / 2), 0, 0], size: [POST, POST, H], mat: postMat }))),
    k.slats("Boards", { at: [0, -POST / 2 + BOARD.thickness / 2, BOARD.gap / 2], size: [L - 2 * POST, BOARD.thickness, pitch - BOARD.gap], count: rows, pitch: [0, 0, pitch], mat: wood }),
  ];
});
