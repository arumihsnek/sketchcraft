import { assemble } from "../../../kit/model.mjs";
import { PING_PONG } from "../../../kit/dimensions.mjs";

const TOP = { thickness: 0.03, line: 0.02, lineRise: 0.002 };
const LEG = { size: 0.06, inset: 0.12 };
const NET = { thickness: 0.006, band: 0.015, post: 0.02, clamp: [0.05, 0.04, 0.05] };
const TOP_FINISHES = ["courtBlue", "parkGreen", "concrete"];
const widthOf = (length) => (length * PING_PONG.width) / PING_PONG.length;

export const meta = {
  id: "ping-pong-table",
  name: "Ping-pong table",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["sport", "ping pong", "table tennis", "table", "net", "games", "recreation"],
  description: "A table-tennis table: a 2.74 x 1.525 m top at 76 cm with white edge and centre lines on four steel legs, and a net clamped across the middle, 15.25 cm high. Pick a blue or green top, or a concrete top for an outdoor table; a shorter table keeps the same proportions.",
  params: { length: { default: PING_PONG.length, min: 1.8, max: PING_PONG.length, unit: "m" }, top: { default: "courtBlue", options: TOP_FINISHES } },
  size: (p) => [p.length, widthOf(p.length) + 2 * PING_PONG.netOverhang, PING_PONG.height + PING_PONG.netHeight + NET.band],
};

export const variants = {
  default: { params: {}, requests: ["a ping-pong table", "a table tennis table with a net, 2.74 m", "a blue table-tennis table"] },
  green: { params: { top: "parkGreen" }, requests: ["a green ping-pong table", "a green table tennis table for a rec room"] },
  outdoor: { params: { top: "concrete", length: 2.4 }, requests: ["an outdoor concrete ping-pong table", "a park table tennis table, 2.4 m"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, top }) => {
  const W = widthOf(L), z = PING_PONG.height, netW = W + 2 * PING_PONG.netOverhang;
  const line = (name, at, size) => k.box(name, { at, size, mat: "white" });
  return [
    k.table("Table", { at: [0, 0, 0], size: [L, W, z], top: TOP.thickness, leg: LEG.size, inset: LEG.inset, mat: top, legMat: "steel" }),
    k.group("Lines",
      ...[-1, 1].map((s) => line("Side line", [0, s * (W / 2 - TOP.line / 2), z], [L, TOP.line, TOP.lineRise])),
      ...[-1, 1].map((s) => line("End line", [s * (L / 2 - TOP.line / 2), 0, z], [TOP.line, W, TOP.lineRise])),
      line("Centre line", [0, 0, z], [L, TOP.line / 2, TOP.lineRise])),
    k.group("Net",
      k.box("Mesh", { at: [0, 0, z], size: [NET.thickness, netW - 2 * NET.post, PING_PONG.netHeight], mat: "netting" }),
      k.box("Band", { at: [0, 0, z + PING_PONG.netHeight], size: [NET.thickness * 1.3, netW, NET.band], mat: "white" }),
      ...[-1, 1].flatMap((s) => [
        k.box("Post", { at: [0, s * (netW / 2 - NET.post / 2), z], size: [NET.post, NET.post, PING_PONG.netHeight + NET.band], mat: "steel" }),
        k.box("Clamp", { at: [0, s * (W / 2 - NET.clamp[1] / 2), z - NET.clamp[2] / 2], size: NET.clamp, mat: "steel" })])),
  ];
});
