import { assemble } from "../../../kit/model.mjs";

const FLANGE = 0.015; // a reel's two side discs
const HOSE = { width: 1.2, radius: 0.85 }; // the coil's width and radius as multiples of the flange radius
const FRAME = { gap: 0.01, upright: 0.03, uprightDepth: 0.07, runner: 0.03, front: 0.05, axleClearance: 0.07 };
const WHEEL = { radius: 0.12, thickness: 0.03, hub: 0.04, behind: 0.12 }; // behind: how far the wheel's centre is past the flange's back edge
const HANDLE = { thickness: 0.03, reach: 0.25, top: 0.95 };
const CRANK = { arm: 0.16, thickness: 0.015, depth: 0.02, knobRadius: 0.02, knobLength: 0.05 };
const HOSE_COLOURS = { green: "leaf", yellow: "safetyYellow", black: "black" };

const geometry = (R) => {
  const reelLength = HOSE.width * R, half = reelLength / 2 + FLANGE + FRAME.gap + FRAME.upright, outer = half + WHEEL.thickness;
  const wheelY = R + WHEEL.behind, handleY = wheelY + HANDLE.reach, frontY = -(R + FRAME.front);
  return { reelLength, half, outer, wheelY, handleY, frontY, axleZ: R + FRAME.axleClearance };
};

export const meta = {
  id: "hose-reel",
  name: "Hose reel cart",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "hose", "hose reel", "reel", "cart", "watering", "crank", "backyard"],
  description: "A wheeled garden hose reel cart: a hose coil between two steel flanges on a frame with two wheels and a tilting handle, with a side crank. The flange radius sets the size: 25 cm for a 40 m hose by default, 20 cm compact and 32 cm large. Front toward -Y.",
  params: {
    radius: { default: 0.25, min: 0.15, max: 0.4, unit: "m" },
    hose: { default: "green", options: Object.keys(HOSE_COLOURS) },
  },
  size: (p) => {
    const g = geometry(p.radius);
    return [2 * g.outer + CRANK.knobLength, g.handleY + HANDLE.thickness / 2 - g.frontY, HANDLE.top];
  },
};

export const variants = {
  default: { params: {}, requests: ["a hose reel", "a wheeled garden hose reel cart", "a hose reel with a crank handle"] },
  compact: { params: { radius: 0.2, hose: "yellow" }, requests: ["a compact yellow hose reel cart", "a small hose reel for the balcony"] },
  large: { params: { radius: 0.32, hose: "black" }, requests: ["a large black hose reel, 100 ft", "a big garden hose reel cart"] },
};

export const build = (input) => assemble(meta, input, (k, { radius: R, hose }) => {
  const { reelLength, half, outer, wheelY, handleY, frontY, axleZ } = geometry(R), side = half - FRAME.upright / 2;
  const handle = (s) => k.beam("Handle", { across: "x", c: s * side, width: HANDLE.thickness, from: [wheelY, FRAME.runner], to: [handleY, HANDLE.top - HANDLE.thickness / 2], t: HANDLE.thickness, mat: "castIron" });
  return [
    k.group("Reel",
      k.cyl("Hose", { at: [-reelLength / 2, 0, axleZ], r: HOSE.radius * R, h: reelLength, axis: "x", mat: HOSE_COLOURS[hose] }),
      ...[-1, 1].map((s) => k.cyl("Flange", { at: [s > 0 ? reelLength / 2 : -reelLength / 2 - FLANGE, 0, axleZ], r: R, h: FLANGE, axis: "x", mat: "signalRed" }))),
    k.group("Frame",
      ...[-1, 1].map((s) => k.box("Upright", { at: [s * side, 0, 0], size: [FRAME.upright, FRAME.uprightDepth, axleZ + FRAME.uprightDepth / 2], mat: "castIron" })),
      ...[-1, 1].map((s) => k.box("Runner", { at: [s * side, (wheelY + WHEEL.radius + frontY) / 2, 0], size: [FRAME.upright, wheelY + WHEEL.radius - frontY, FRAME.runner], mat: "castIron" })),
      handle(-1), handle(1),
      k.box("Handle bar", { at: [0, handleY, HANDLE.top - HANDLE.thickness], size: [2 * half, HANDLE.thickness, HANDLE.thickness], mat: "black" })),
    k.group("Wheels", ...[-1, 1].map((s) => k.group("Wheel",
      k.cyl("Tyre", { at: [s > 0 ? half : -outer, wheelY, WHEEL.radius], r: WHEEL.radius, h: WHEEL.thickness, axis: "x", mat: "black" }),
      k.cyl("Hub", { at: [s > 0 ? half : -outer, wheelY, WHEEL.radius], r: WHEEL.hub, h: WHEEL.thickness, axis: "x", mat: "steel" })))),
    k.group("Crank",
      k.box("Arm", { at: [outer - CRANK.thickness / 2, 0, axleZ], size: [CRANK.thickness, CRANK.depth, CRANK.arm], mat: "steel" }),
      k.cyl("Knob", { at: [outer, 0, axleZ + CRANK.arm - CRANK.knobRadius], r: CRANK.knobRadius, h: CRANK.knobLength, axis: "x", mat: "black" })),
  ];
});
