import { assemble } from "../../../kit/model.mjs";
import { TENNIS } from "../../../kit/dimensions.mjs";

const POST_RADIUS = 0.05;
const NET = { thickness: 0.012, bottom: 0.02, band: 0.06, strap: [0.05, 0.016], inset: POST_RADIUS };
const POST_FINISHES = ["castIron", "steel", "parkGreen"];

export const meta = {
  id: "tennis-net",
  name: "Tennis net",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["sport", "tennis", "net", "court", "posts", "outdoor", "racket"],
  description: "A tennis net on two round steel posts 1.07 m tall: the net hangs 91.4 cm high at the centre strap and 1.04 m at the posts, with a white band along the top. 12.8 m between the posts for a full court, shorter for a practice or kids' net.",
  params: { length: { default: TENNIS.netLength, min: 3, max: TENNIS.netLength, unit: "m" }, posts: { default: "castIron", options: POST_FINISHES } },
  size: (p) => [p.length + 2 * POST_RADIUS, 2 * POST_RADIUS, TENNIS.postHeight],
};

export const variants = {
  default: { params: {}, requests: ["a tennis net", "a tennis court net on posts, 12.8 m", "a full-size tennis net with a centre strap"] },
  practice: { params: { length: 6.1, posts: "steel" }, requests: ["a short practice tennis net, 6 m", "a half-width tennis net on steel posts"] },
  mini: { params: { length: 3.5, posts: "parkGreen" }, requests: ["a small kids' tennis net, 3.5 m", "a mini tennis net with green posts"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, posts }) => {
  const half = L / 2 - NET.inset, ends = TENNIS.postHeight - 0.03, centre = TENNIS.centreHeight;
  const topAt = (x) => centre + ((ends - centre) * Math.abs(x)) / half;
  const edge = [[-half, topAt(half)], [0, centre], [half, topAt(half)]];
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.cyl("Post", { at: [s * L / 2, 0, 0], r: POST_RADIUS, h: TENNIS.postHeight, mat: posts }))),
    k.group("Net",
      k.prism("Mesh", { across: "y", c: 0, width: NET.thickness, outline: [[-half, NET.bottom], [half, NET.bottom], ...edge.slice().reverse().map(([x, z]) => [x, z - NET.band])], mat: "netting" }),
      k.prism("Top band", { across: "y", c: 0, width: NET.thickness * 1.3, outline: [...edge, ...edge.slice().reverse().map(([x, z]) => [x, z - NET.band])], mat: "white" }),
      k.box("Centre strap", { at: [0, 0, NET.bottom], size: [NET.strap[0], NET.strap[1], centre - NET.bottom - NET.band], mat: "white" })),
  ];
});
