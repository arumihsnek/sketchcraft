import { assemble } from "../../../kit/model.mjs";

const PANEL_WIDTH = 3.66; // a 12 ft panel
const TUBE = 0.017;
const FOOT = { x: 0.14, y: 0.7, z: 0.1 }; // the concrete or steel foot at each panel joint
const MESH = { pitch: 0.1, wire: 0.006 };
const SCREEN = 0.004;
const RAIL_INSET = 0.1; // the bottom rail clears the ground by this much

export const meta = {
  id: "temporary-fence",
  name: "Temporary fence",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "temporary fence", "site fence", "chain link", "fence panel", "hoarding", "site", "security"],
  description: "Temporary construction fence: 3.66 m (12 ft) steel-framed panels with either a mesh infill or a green privacy screen, joined at feet that keep each joint upright. The panels run along x and stand on z = 0; two panels 1.83 m high by default.",
  params: {
    panels: { default: 2, min: 1, max: 6, unit: "panels" },
    height: { default: 1.83, min: 1.5, max: 2.4, unit: "m" },
    infill: { default: "mesh", options: ["mesh", "screened"] },
  },
  size: (p) => [p.panels * PANEL_WIDTH + FOOT.x, FOOT.y, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a temporary fence", "two 12 ft construction fence panels on feet", "a chain link site fence"] },
  screened: { params: { infill: "screened", panels: 3, height: 2 }, requests: ["a screened site fence, three panels, 2 m", "a temporary privacy fence with a green screen"] },
  long: { params: { panels: 5 }, requests: ["a long temporary fence, five panels", "an 18 m site fence line"] },
};

export const build = (input) => assemble(meta, input, (k, { panels, height, infill }) => {
  const joints = Array.from({ length: panels + 1 }, (_, i) => -(panels * PANEL_WIDTH) / 2 + i * PANEL_WIDTH);
  const post = (name, x) => k.cyl(name, { at: [x, 0, FOOT.z], r: TUBE, h: height - FOOT.z, mat: "steel" });
  const rail = (name, x0, z) => k.cyl(name, { at: [x0, 0, z], r: TUBE, h: PANEL_WIDTH, axis: "x", mat: "steel" });
  const panel = (i) => {
    const x0 = joints[i], inner = PANEL_WIDTH - 2 * TUBE, count = Math.floor(inner / MESH.pitch);
    return k.group(`Panel ${i + 1}`,
      rail("Top rail", x0, height - TUBE), rail("Bottom rail", x0, FOOT.z + RAIL_INSET),
      infill === "mesh"
        ? k.slats("Mesh", { at: [x0 + TUBE + MESH.pitch / 2, 0, FOOT.z + RAIL_INSET], size: [MESH.wire, MESH.wire, height - FOOT.z - RAIL_INSET - TUBE], count, pitch: [MESH.pitch, 0, 0], mat: "steel" })
        : k.box("Screen", { at: [x0 + PANEL_WIDTH / 2, 0, FOOT.z + RAIL_INSET], size: [inner, SCREEN, height - FOOT.z - RAIL_INSET - TUBE], mat: "parkGreen" }));
  };
  return [
    k.group("Posts", ...joints.map((x, i) => post(`Post ${i + 1}`, x))),
    k.group("Feet", ...joints.map((x, i) => k.box(`Foot ${i + 1}`, { at: [x, 0, 0], size: [FOOT.x, FOOT.y, FOOT.z], mat: "concrete" }))),
    ...Array.from({ length: panels }, (_, i) => panel(i)),
  ];
});
