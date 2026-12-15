import { assemble } from "../../../kit/model.mjs";

const TRIPOD = { cabinet: { width: 0.25, length: 0.8, height: 1.0, x: -0.5 }, mount: 0.3, hubZ: 0.95, arm: 0.55, armSize: 0.04, hubR: 0.06, hubLength: 0.12, post: { x: 0.55, size: 0.05, height: 1.0 } };
const FLAP = { cabinet: { width: 0.22, length: 1.1, height: 1.0 }, glass: { height: 0.3, thickness: 0.012, z: 0.72 }, light: { width: 0.1, length: 0.3, height: 0.04 } };
const ARM_ANGLES = [0, 120, 240]; // degrees: the first arm blocks the lane, the others lean back into the mount
const rad = (deg) => (deg * Math.PI) / 180;
const hubX = TRIPOD.cabinet.x + TRIPOD.cabinet.width / 2 + TRIPOD.mount;
const tripodMinX = TRIPOD.cabinet.x - TRIPOD.cabinet.width / 2, tripodMaxX = TRIPOD.post.x + TRIPOD.post.size / 2;
const armTop = TRIPOD.hubZ + TRIPOD.arm * Math.sin(rad(120));

export const meta = {
  id: "turnstile",
  name: "Turnstile",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "turnstile", "fare gate", "gate", "station", "access control", "subway"],
  description: "A station fare gate; people walk toward +Y. The tripod turnstile is a steel cabinet with a three-armed hub across a 55 cm lane and a guard post opposite. The flap gate is two cabinets with glass flaps and a green status light over a lane 55 cm wide (the accessible one is 90 cm). The cabinets are 1 m tall; the tripod arms reach 1.4 m.",
  params: { kind: { default: "tripod", options: ["tripod", "flap"] }, lane: { default: 0.55, min: 0.5, max: 1.1, unit: "m" } },
  size: (p) => (p.kind === "tripod" ? [tripodMaxX - tripodMinX, TRIPOD.cabinet.length, armTop] : [2 * FLAP.cabinet.width + p.lane, FLAP.cabinet.length, FLAP.cabinet.height + FLAP.light.height]),
};

export const variants = {
  default: { params: {}, requests: ["a turnstile", "a tripod turnstile for a station", "a fare gate with three rotating arms"] },
  flap: { params: { kind: "flap" }, requests: ["a flap gate fare barrier", "a station gate with glass flaps and a green light"] },
  wide: { params: { kind: "flap", lane: 0.9 }, requests: ["a wide accessible fare gate", "a 90 cm wheelchair lane station gate"] },
};

const tripod = (k) => {
  const c = TRIPOD.cabinet;
  return [
    k.box("Cabinet", { at: [c.x, 0, 0], size: [c.width, c.length, c.height], mat: "stainless" }),
    k.cyl("Mount", { at: [c.x + c.width / 2, 0, TRIPOD.hubZ], r: TRIPOD.hubR / 2, h: hubX - (c.x + c.width / 2), axis: "x", mat: "steel" }),
    k.cyl("Hub", { at: [hubX, -TRIPOD.hubLength / 2, TRIPOD.hubZ], r: TRIPOD.hubR, h: TRIPOD.hubLength, axis: "y", mat: "steel" }),
    k.group("Arms", ...ARM_ANGLES.map((deg, i) => k.beam(`Arm ${i + 1}`, { across: "y", c: 0, width: TRIPOD.armSize, from: [hubX, TRIPOD.hubZ], to: [hubX + TRIPOD.arm * Math.cos(rad(deg)), TRIPOD.hubZ + TRIPOD.arm * Math.sin(rad(deg))], t: TRIPOD.armSize, mat: "stainless" }))),
    k.box("Guard post", { at: [TRIPOD.post.x, 0, 0], size: [TRIPOD.post.size, TRIPOD.post.size, TRIPOD.post.height], mat: "stainless" }),
  ];
};

const flapGate = (k, lane) => {
  const c = FLAP.cabinet, x = lane / 2 + c.width / 2, flapLen = lane / 2 - 0.01;
  return [...[-1, 1].flatMap((s) => [
    k.box("Cabinet", { at: [s * x, 0, 0], size: [c.width, c.length, c.height], mat: "stainless" }),
    k.box("Status light", { at: [s * x, 0, c.height], size: [FLAP.light.width, FLAP.light.length, FLAP.light.height], mat: "lampGlow" }),
    k.box("Flap", { at: [s * (lane / 4 + 0.005), 0, FLAP.glass.z], size: [flapLen, FLAP.glass.thickness, FLAP.glass.height], mat: "glass" }),
  ])];
};

export const build = (input) => assemble(meta, input, (k, { kind, lane }) => (kind === "tripod" ? tripod(k) : flapGate(k, lane)));
