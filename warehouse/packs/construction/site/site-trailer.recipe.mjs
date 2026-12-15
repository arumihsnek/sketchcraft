import { assemble } from "../../../kit/model.mjs";

const LENGTHS = { "20-ft": 6.1, "30-ft": 9.14, "40-ft": 12.19 };
const WIDTH = 2.44; // 8 ft
const FLOOR = 0.5; // the floor stands on steel skids this high
const BODY_HEIGHT = 2.6;
const SKID = { width: 0.15, inset: 0.9 };
const ROOF = { rise: 0.08, taper: 0.97 };
const DOOR = { width: 0.9, height: 2, thickness: 0.05, fromEnd: 1.1 };
const WINDOW = { width: 1, height: 0.9, sill: 1, frame: 0.05, depth: 0.03, glass: 0.012, pitch: 1.8, firstFromEnd: 2.4, endMargin: 0.4 };
const STOOP = { width: 1.2, landing: 0.9, step: 0.28, stepHeight: FLOOR / 2 };

export const meta = {
  id: "site-trailer",
  name: "Site office trailer",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "site trailer", "office trailer", "job trailer", "portable office", "site", "mobile office", "jobsite"],
  description: "A skid-mounted site office trailer, 2.44 m wide with a 2.6 m body: steel skids under a floor 50 cm off the ground, a lightly domed roof, a door on the front (-Y) with a landing and a step, and windows spaced along the long wall. 6.1, 9.14 or 12.19 m (20, 30 or 40 ft) long, running along x.",
  params: {
    length: { default: "20-ft", options: Object.keys(LENGTHS) },
    color: { default: "white", options: ["white", "sage", "charcoal", "safetyYellow"] },
  },
  size: (p) => [LENGTHS[p.length], WIDTH + STOOP.landing + STOOP.step, FLOOR + BODY_HEIGHT + ROOF.rise],
};

export const variants = {
  default: { params: {}, requests: ["a site trailer", "a 20 ft construction site office trailer", "a white job site office"] },
  long: { params: { length: "40-ft", color: "sage" }, requests: ["a 40 ft green site office trailer", "a long jobsite office trailer with many windows"] },
  medium: { params: { length: "30-ft", color: "charcoal" }, requests: ["a 30 ft grey site trailer", "a charcoal construction office trailer, 9 m"] },
};

export const build = (input) => assemble(meta, input, (k, { length: size, color }) => {
  const length = LENGTHS[size], x0 = -length / 2, front = -WIDTH / 2, doorX = x0 + DOOR.fromEnd + DOOR.width / 2;
  const windowCount = Math.floor((length - WINDOW.firstFromEnd - WINDOW.endMargin - WINDOW.width) / WINDOW.pitch) + 1;
  const windows = Array.from({ length: windowCount }, (_, i) => {
    const x = x0 + WINDOW.firstFromEnd + WINDOW.width / 2 + i * WINDOW.pitch;
    return k.group(`Window ${i + 1}`,
      k.box("Frame", { at: [x, front - WINDOW.depth / 2, FLOOR + WINDOW.sill], size: [WINDOW.width, WINDOW.depth, WINDOW.height], mat: "paintedWhite" }),
      k.box("Glass", { at: [x, front - WINDOW.depth - WINDOW.glass / 2 + 0.01, FLOOR + WINDOW.sill + WINDOW.frame], size: [WINDOW.width - 2 * WINDOW.frame, WINDOW.glass, WINDOW.height - 2 * WINDOW.frame], mat: "glass" }));
  });
  const half = [length / 2, WIDTH / 2];
  return [
    k.group("Skids", ...[-1, 1].map((s) => k.box("Skid", { at: [0, s * SKID.inset, 0], size: [length, SKID.width, FLOOR], mat: "castIron" }))),
    k.box("Body", { at: [0, 0, FLOOR], size: [length, WIDTH, BODY_HEIGHT], mat: color }),
    k.plan("Roof", { points: [[-half[0], -half[1]], [half[0], -half[1]], [half[0], half[1]], [-half[0], half[1]]], z: FLOOR + BODY_HEIGHT, h: ROOF.rise, taper: ROOF.taper, mat: "white" }),
    k.box("Door", { at: [doorX, front - DOOR.thickness / 2, FLOOR], size: [DOOR.width, DOOR.thickness, DOOR.height], mat: "charcoal" }),
    k.group("Stoop",
      k.box("Landing", { at: [doorX, front - STOOP.landing / 2, 0], size: [STOOP.width, STOOP.landing, FLOOR], mat: "concrete" }),
      k.box("Step", { at: [doorX, front - STOOP.landing - STOOP.step / 2, 0], size: [STOOP.width, STOOP.step, STOOP.stepHeight], mat: "concrete" })),
    k.group("Windows", ...windows),
  ];
});
