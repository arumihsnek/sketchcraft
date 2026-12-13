import { assemble } from "../../../kit/model.mjs";

const BIN = { width: 0.5, depth: 0.5, height: 0.95, gap: 0.04, lidHeight: 0.1, base: 0.08 };
const OPENING = { width: 0.32, height: 0.16, z: 0.62, t: 0.01 };
const LABEL = { width: 0.2, height: 0.12, z: 0.8, t: 0.006 };
const STREAMS = [["trash", "charcoal"], ["recycling", "accessBlue"], ["paper", "parkGreen"]]; // in the order the stop lines them up

export const meta = {
  id: "stop-bins",
  name: "Trash and recycling bins",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "trash", "recycling", "bin", "bus stop", "waste", "litter", "street"],
  description: "Waste bins for a bus stop or platform: 50 cm square bins, 95 cm tall, on a steel plinth, each with a lid, a dark opening, and a colour for its stream (trash dark grey, recycling blue, paper green). One, two or three side by side; two by default.",
  params: { bins: { default: 2, min: 1, max: 3, unit: "bins" } },
  size: (p) => [p.bins * BIN.width + (p.bins - 1) * BIN.gap, BIN.depth + OPENING.t, BIN.height + BIN.lidHeight],
};

export const variants = {
  default: { params: {}, requests: ["trash and recycling bins", "a pair of bus stop bins, trash and recycling", "two litter bins side by side"] },
  single: { params: { bins: 1 }, requests: ["a single trash bin for a bus stop", "one street litter bin"] },
  triple: { params: { bins: 3 }, requests: ["three waste bins: trash, recycling and paper", "a row of three recycling bins for a platform"] },
};

export const build = (input) => assemble(meta, input, (k, { bins }) => {
  const step = BIN.width + BIN.gap, x0 = -((bins - 1) * step) / 2;
  const frontY = -BIN.depth / 2 - OPENING.t / 2;
  return Array.from({ length: bins }, (_, i) => {
    const [stream, color] = STREAMS[i], x = x0 + i * step;
    return k.group(`Bin ${i + 1} (${stream})`,
      k.box("Plinth", { at: [x, 0, 0], size: [BIN.width - 0.06, BIN.depth - 0.06, BIN.base], mat: "steel" }),
      k.box("Body", { at: [x, 0, BIN.base], size: [BIN.width, BIN.depth, BIN.height - BIN.base], mat: color }),
      k.box("Lid", { at: [x, 0, BIN.height], size: [BIN.width, BIN.depth, BIN.lidHeight], mat: "charcoal" }),
      k.box("Opening", { at: [x, frontY, OPENING.z], size: [OPENING.width, OPENING.t, OPENING.height], mat: "black" }),
      k.box("Label", { at: [x, frontY, LABEL.z], size: [LABEL.width, LABEL.t, LABEL.height], mat: "white" }));
  });
});
