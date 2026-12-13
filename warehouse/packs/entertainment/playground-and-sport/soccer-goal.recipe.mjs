import { assemble } from "../../../kit/model.mjs";

const POST = 0.05; // radius of the posts and bars
const NET = { thickness: 0.01, side: 0.01, inset: 0.03 };
const STAY = 0.04;
const FINISHES = ["white", "carOrange", "steel"];

export const meta = {
  id: "soccer-goal",
  name: "Soccer goal",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["sport", "soccer", "football", "goal", "net", "pitch", "outdoor"],
  description: "A football (soccer) goal: two round posts and a crossbar, rear stays and a ground frame, with a sloping net over the back and the two sides. 7.32 x 2.44 m for the full-size goal; the opening faces -Y and the frame is 2 m deep. Smaller sizes for five-a-side and kids.",
  params: {
    width: { default: 7.32, min: 1.2, max: 7.32, unit: "m" },
    height: { default: 2.44, min: 0.9, max: 2.44, unit: "m" },
    depth: { default: 2, min: 0.6, max: 2.5, unit: "m" },
    finish: { default: "white", options: FINISHES },
  },
  size: (p) => [p.width, p.depth + POST * 0.6, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a soccer goal", "a full-size football goal with a net, 7.32 x 2.44 m", "a goal with posts, crossbar and net"] },
  five: { params: { width: 3.66, height: 1.83, depth: 1.5 }, requests: ["a five-a-side soccer goal", "a 3.66 m football goal for small-sided games"] },
  kids: { params: { width: 1.5, height: 1.1, depth: 0.8, finish: "carOrange" }, requests: ["a small kids' soccer goal", "a pop-up style orange goal, 1.5 m wide"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, depth: D, finish }) => {
  const x = W / 2 - POST, rear = D, netX = x - NET.inset;
  return [
    k.group("Frame",
      ...[-1, 1].flatMap((s) => [
        k.cyl("Post", { at: [s * x, 0, 0], r: POST, h: H, mat: finish }),
        k.cyl("Ground bar", { at: [s * x, 0, POST], r: POST * 0.6, h: rear - POST, axis: "y", mat: finish }),
        k.beam("Rear stay", { across: "x", c: s * x, width: STAY, from: [0, H - POST], to: [rear - POST, STAY / 2], t: STAY, mat: finish })]),
      k.cyl("Crossbar", { at: [-W / 2, 0, H - POST], r: POST, h: W, axis: "x", mat: finish }),
      k.cyl("Rear bar", { at: [-x, rear - POST, POST], r: POST * 0.6, h: 2 * x, axis: "x", mat: finish })),
    k.group("Net",
      k.beam("Back", { across: "x", c: 0, width: 2 * netX, from: [0, H - POST], to: [rear - POST, 0.02], t: NET.thickness, mat: "netting" }),
      ...[-1, 1].map((s) => k.prism("Side", { across: "x", c: s * netX, width: NET.side, outline: [[0, 0.01], [0, H - POST], [rear - POST, 0.02]], mat: "netting" }))),
  ];
});
