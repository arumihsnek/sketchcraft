import { assemble } from "../../../kit/model.mjs";

const MODELS = { standard: { width: 1.1, depth: 1.1, height: 2.3 }, accessible: { width: 1.7, depth: 1.7, height: 2.3 } };
const WALL = 0.05;
const BASE = 0.12; // the moulded floor tub
const ROOF = { rise: 0.1, taper: 0.9, overhang: 0.04 };
const DOOR = { width: 0.7, height: 1.85, inset: 0.01, thickness: 0.02 };
const VENT = { radius: 0.04, height: 0.25 };
const GRILLE = { count: 6, pitch: 0.035, height: 0.015 };
const HANDLE = { width: 0.015, length: 0.12, protrusion: 0.025 };

export const meta = {
  id: "portable-toilet",
  name: "Portable toilet",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "portable toilet", "porta potty", "site", "sanitation", "toilet cabin", "event", "construction site"],
  description: "A portable site toilet cabin: a moulded floor tub, walls with a door on the front (-Y) with a handle and a vacant sign, a louvred vent strip above it, a slightly domed roof and a vent pipe. The standard cabin is 1.1 m square and 2.3 m high; the accessible one is 1.7 m square.",
  params: {
    model: { default: "standard", options: Object.keys(MODELS) },
    color: { default: "postalBlue", options: ["postalBlue", "parkGreen", "white", "safetyOrange"] },
  },
  size: (p) => {
    const m = MODELS[p.model];
    return [m.width, m.depth + DOOR.thickness + HANDLE.protrusion - DOOR.inset, m.height + ROOF.rise + VENT.height];
  },
};

export const variants = {
  default: { params: {}, requests: ["a portable toilet", "a blue porta potty for a construction site", "a standard site toilet cabin"] },
  accessible: { params: { model: "accessible", color: "white" }, requests: ["an accessible portable toilet, 1.7 m square", "a large wheelchair accessible porta potty in white"] },
  green: { params: { color: "parkGreen" }, requests: ["a green portable toilet", "a green porta potty cabin"] },
};

export const build = (input) => assemble(meta, input, (k, { model, color }) => {
  const { width: w, depth: d, height: h } = MODELS[model], mat = color, doorW = Math.min(DOOR.width, w - 0.3), roofZ = h;
  const grilleZ = h - 0.1 - GRILLE.count * GRILLE.pitch;
  return [
    k.box("Floor tub", { at: [0, 0, 0], size: [w, d, BASE], mat: "white" }),
    k.group("Walls",
      k.box("Back wall", { at: [0, d / 2 - WALL / 2, BASE], size: [w, WALL, h - BASE], mat }),
      ...[-1, 1].map((s) => k.box("Side wall", { at: [s * (w / 2 - WALL / 2), 0, BASE], size: [WALL, d - 2 * WALL, h - BASE], mat })),
      k.box("Front wall", { at: [0, -d / 2 + WALL / 2, BASE], size: [w - 2 * WALL, WALL, h - BASE], mat })),
    k.group("Door",
      k.box("Door panel", { at: [0, -d / 2 - DOOR.thickness / 2 + DOOR.inset, BASE], size: [doorW, DOOR.thickness, DOOR.height], mat: "white" }),
      k.box("Handle", { at: [doorW / 2 - 0.1, -d / 2 - DOOR.thickness - HANDLE.protrusion / 2 + DOOR.inset, BASE + 0.9], size: [HANDLE.width, HANDLE.protrusion, HANDLE.length], mat: "steel" }),
      k.box("Vacant sign", { at: [doorW / 2 - 0.1, -d / 2 - DOOR.thickness - 0.002 + DOOR.inset, BASE + 1.05], size: [0.05, 0.004, 0.025], mat: "signalRed" })),
    k.slats("Vent louvres", { at: [0, -d / 2 - 0.004, grilleZ], size: [Math.min(0.6, w - 0.3), 0.01, GRILLE.height], count: GRILLE.count, pitch: [0, 0, GRILLE.pitch], mat: "black" }),
    k.plan("Roof", { points: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], z: roofZ, h: ROOF.rise, taper: ROOF.taper, mat: "white" }),
    k.cyl("Vent pipe", { at: [w / 2 - 0.15, d / 2 - 0.15, roofZ + ROOF.rise], r: VENT.radius, h: VENT.height, mat: "white" }),
  ];
});
