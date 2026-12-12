import { assemble } from "../../../kit/model.mjs";

const SIZES = { // [length, width, wall height] in metres by cubic yards: the common roll-off boxes
  "10-yard": [3.66, 2.29, 1.07],
  "20-yard": [5.49, 2.29, 1.22],
  "30-yard": [5.49, 2.29, 1.83],
};
const WALL = 0.05;
const RIB = { thickness: 0.04, width: 0.1, pitch: 0.6 };
const RAIL = { height: 0.1, width: 0.1, inset: 0.45 }; // the two skid rails under the floor, inset from the sides
const ROLLER = { radius: 0.1, width: 0.1 };
const HOOK = { height: 0.45, width: 0.1, thickness: 0.05 }; // the pull-on bar at the front, on the front wall's outside

export const meta = {
  id: "dumpster",
  name: "Roll-off dumpster",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "dumpster", "roll-off", "waste container", "skip", "debris", "site", "demolition"],
  description: "A roll-off dumpster: an open steel box on two skid rails with vertical ribs along the sides, a pull-on hook bar at the front and rollers at the back. The 10, 20 and 30 yard sizes are 3.66 or 5.49 m long, 2.29 m wide and 1.07, 1.22 or 1.83 m high. The long side runs along y with the hook toward -Y.",
  params: {
    volume: { default: "20-yard", options: Object.keys(SIZES) },
    color: { default: "parkGreen", options: ["parkGreen", "postalBlue", "safetyOrange", "steel"] },
  },
  size: (p) => {
    const [length, width, height] = SIZES[p.volume];
    return [width + 2 * RIB.thickness, length + HOOK.thickness, RAIL.height + height];
  },
};

export const variants = {
  default: { params: {}, requests: ["a dumpster", "a 20 yard roll-off dumpster", "a green construction waste container"] },
  small: { params: { volume: "10-yard", color: "safetyOrange" }, requests: ["a 10 yard roll-off dumpster in orange", "a small debris dumpster for a remodel"] },
  large: { params: { volume: "30-yard", color: "postalBlue" }, requests: ["a 30 yard roll-off dumpster with tall walls, blue", "a big blue demolition dumpster"] },
};

export const build = (input) => assemble(meta, input, (k, { volume, color }) => {
  const [length, width, height] = SIZES[volume], z = RAIL.height, y0 = -length / 2, top = z + height;
  const ribCount = Math.floor((length - 2 * RIB.width) / RIB.pitch), firstRib = y0 + (length - (ribCount - 1) * RIB.pitch) / 2;
  const railX = width / 2 - RAIL.inset;
  const ribs = [-1, 1].map((s) => k.slats(s < 0 ? "Left ribs" : "Right ribs", { at: [s * (width / 2 + RIB.thickness / 2), firstRib, z], size: [RIB.thickness, RIB.width, height], count: ribCount, pitch: [0, RIB.pitch, 0], mat: color }));
  return [
    k.group("Skid rails", ...[-1, 1].map((s) => k.box("Rail", { at: [s * railX, 0, 0], size: [RAIL.width, length, RAIL.height], mat: "castIron" }))),
    k.box("Floor", { at: [0, 0, z], size: [width, length, WALL], mat: color }),
    k.group("Walls",
      ...[-1, 1].map((s) => k.box("Side wall", { at: [s * (width / 2 - WALL / 2), 0, z + WALL], size: [WALL, length, height - WALL], mat: color })),
      ...[-1, 1].map((s) => k.box(s < 0 ? "Front wall" : "Back wall", { at: [0, s * (length / 2 - WALL / 2), z + WALL], size: [width - 2 * WALL, WALL, height - WALL], mat: color }))),
    k.group("Ribs", ...ribs),
    k.box("Hook bar", { at: [0, y0 - HOOK.thickness / 2, top - HOOK.height - 0.1], size: [HOOK.width, HOOK.thickness, HOOK.height], mat: "castIron" }),
    k.group("Rollers", ...[-1, 1].map((s) => k.cyl("Roller", { at: [s * (railX + RAIL.width / 2 + ROLLER.width / 2) - ROLLER.width / 2, length / 2 - ROLLER.radius, ROLLER.radius], r: ROLLER.radius, h: ROLLER.width, axis: "x", mat: "black" }))),
  ];
});
