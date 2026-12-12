import { assemble } from "../../../kit/model.mjs";
import { FENCE_POST_SPACING } from "../../../kit/dimensions.mjs";

const POST_RADIUS = 0.03;
const TOP_RAIL_RADIUS = 0.02;
const MESH = { thickness: 0.004, wire: 0.012, pitch: 0.18, clearance: 0.05, shortest: 0.05 }; // the diagonal wires of the mesh (their depth, thickness and spacing), the gap under it, and the shortest wire worth drawing
const FINISH = { galvanised: "steel", black: "black", green: "parkGreen" };

export const meta = {
  id: "chain-link-fence",
  name: "Chain link fence",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "chain link", "wire", "mesh", "security", "yard", "boundary", "diamond mesh"],
  description: "A chain link fence: round posts every 2.44 m, a top rail and a diamond mesh of crossing wires. 4.88 m long and 1.2 m tall by default; 1.8 m security and a black coated one are the variants.",
  params: {
    length: { default: 4.88, min: 1.2, max: 20, unit: "m" },
    height: { default: 1.2, min: 0.9, max: 2.4, unit: "m" },
    finish: { default: "galvanised", options: Object.keys(FINISH) },
  },
  size: (p) => [p.length, 2 * POST_RADIUS, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a chain link fence", "a 4 foot chain link fence, 4.9 m long", "a galvanised wire mesh yard fence"] },
  tall: { params: { height: 1.8 }, requests: ["a 6 foot chain link security fence", "a tall 1.8 m chain-link fence"] },
  black: { params: { finish: "black", height: 1.5 }, requests: ["a black coated chain link fence", "a 1.5 m vinyl-coated mesh fence"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, finish }) => {
  const mat = FINISH[finish], bays = Math.max(1, Math.round(L / FENCE_POST_SPACING)), span = (L - 2 * POST_RADIUS) / bays, meshH = H - MESH.clearance - TOP_RAIL_RADIUS * 2;
  /** the wires of one bay: runs at 45 degrees both ways, each cut off at the bay's posts and at the mesh's top and bottom */
  const diagonals = (b) => {
    const x0 = -L / 2 + POST_RADIUS + b * span, wires = [];
    for (const up of [true, false]) {
      for (let s = x0 - meshH; s < x0 + span; s += MESH.pitch) {
        const t0 = Math.max(0, up ? x0 - s : s + meshH - x0 - span), t1 = Math.min(meshH, up ? x0 + span - s : s + meshH - x0);
        if (t1 - t0 < MESH.shortest) continue;
        wires.push(k.beam(`Wire ${wires.length + 1}`, { across: "y", c: -POST_RADIUS - MESH.thickness, width: MESH.thickness, from: [up ? s + t0 : s + meshH - t0, MESH.clearance + t0], to: [up ? s + t1 : s + meshH - t1, MESH.clearance + t1], t: MESH.wire, mat }));
      }
    }
    return wires;
  };
  return [
    k.group("Posts", ...Array.from({ length: bays + 1 }, (_, i) => k.cyl("Post", { at: [-L / 2 + POST_RADIUS + i * span, 0, 0], r: POST_RADIUS, h: H, mat }))),
    k.cyl("Top rail", { at: [-L / 2, 0, H - 2 * TOP_RAIL_RADIUS], r: TOP_RAIL_RADIUS, h: L, axis: "x", mat }),
    k.group("Wires", ...Array.from({ length: bays }, (_, b) => k.group(`Bay ${b + 1}`, ...diagonals(b)))),
  ];
});
