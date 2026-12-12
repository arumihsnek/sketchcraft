import { assemble } from "../../../kit/model.mjs";

const MEMBRANE = { margin: 0.4, thickness: 0.05 }; // the roof patch around the curb
const CURB_WALL = 0.075;
const FRAME = { width: 0.05, height: 0.04 };
const FLAT_GLASS = 0.02;
const PYRAMID = { rise: 0.28, taper: 0.15 };

export const meta = {
  id: "skylight",
  name: "Skylight",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "skylight", "roof window", "roof", "curb mounted", "daylight", "roofing", "glazing"],
  description: "A curb-mounted skylight on a flat roof: a patch of roof membrane, a four-sided insulated curb, an aluminium frame and glass that is either flat or a low pyramid. The roof membrane's underside is z = 0 and the skylight is centred on the origin. 90 x 120 cm with a 20 cm curb by default.",
  params: {
    width: { default: 0.9, min: 0.5, max: 2.4, unit: "m" },
    length: { default: 1.2, min: 0.5, max: 3, unit: "m" },
    curb: { default: 0.2, min: 0.1, max: 0.4, unit: "m" },
    glazing: { default: "flat", options: ["flat", "pyramid"] },
  },
  size: (p) => [p.width + 2 * MEMBRANE.margin, p.length + 2 * MEMBRANE.margin, MEMBRANE.thickness + p.curb + FRAME.height + (p.glazing === "pyramid" ? PYRAMID.rise : 0)],
};

export const variants = {
  default: { params: {}, requests: ["a skylight", "a flat curb-mounted skylight, 90 by 120 cm", "a roof window on a flat roof"] },
  pyramid: { params: { glazing: "pyramid", width: 1.2, length: 1.2 }, requests: ["a pyramid skylight, 1.2 m square", "a glass pyramid roof light on a curb"] },
  large: { params: { width: 1.8, length: 2.4, curb: 0.3 }, requests: ["a large flat skylight, 1.8 by 2.4 m", "a big curb skylight over a stairwell"] },
};

export const build = (input) => assemble(meta, input, (k, { width, length, curb, glazing }) => {
  const m = MEMBRANE.thickness, frameZ = m + curb, hx = width / 2, hy = length / 2;
  const ring = (name, wall, h, z, mat) => k.group(name,
    ...[-1, 1].map((s) => k.box("Side", { at: [s * (hx - wall / 2), 0, z], size: [wall, length, h], mat })),
    ...[-1, 1].map((s) => k.box("End", { at: [0, s * (hy - wall / 2), z], size: [width - 2 * wall, wall, h], mat })));
  return [
    k.box("Roof membrane", { at: [0, 0, 0], size: [width + 2 * MEMBRANE.margin, length + 2 * MEMBRANE.margin, m], mat: "charcoal" }),
    ring("Curb", CURB_WALL, curb, m, "paintedWhite"),
    ring("Frame", FRAME.width, FRAME.height, frameZ, "steel"),
    glazing === "flat"
      ? k.box("Glass", { at: [0, 0, frameZ + FRAME.height - FLAT_GLASS], size: [width - 2 * FRAME.width, length - 2 * FRAME.width, FLAT_GLASS], mat: "glass" })
      : k.plan("Glass pyramid", { points: [[-hx + FRAME.width, -hy + FRAME.width], [hx - FRAME.width, -hy + FRAME.width], [hx - FRAME.width, hy - FRAME.width], [-hx + FRAME.width, hy - FRAME.width]], z: frameZ + FRAME.height, h: PYRAMID.rise, taper: PYRAMID.taper, mat: "glass" }),
  ];
});
