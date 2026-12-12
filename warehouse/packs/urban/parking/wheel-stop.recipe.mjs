import { assemble } from "../../../kit/model.mjs";

const PIN = { radius: 0.012, height: 0.015, fromEnd: 0.25 }; // the steel pins that anchor it, standing a little proud of the top
const STRIPE = { length: 0.3, thickness: 0.004 };
const CHAMFER = 0.03;
const KINDS = { concrete: "concrete", rubber: "black" };

export const meta = {
  id: "wheel-stop",
  name: "Wheel stop",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "wheel stop", "car stop", "curb", "bumper", "parking block", "lot"],
  description: "A parking wheel stop: a low block with chamfered top edges and two anchor pins, 1.83 m long, 15 cm wide and 10 cm tall in concrete; a shorter rubber one with a yellow reflective stripe.",
  params: {
    length: { default: 1.83, min: 0.6, max: 2.5, unit: "m" },
    width: { default: 0.15, min: 0.1, max: 0.25, unit: "m" },
    height: { default: 0.1, min: 0.07, max: 0.2, unit: "m" },
    material: { default: "concrete", options: Object.keys(KINDS) },
  },
  size: (p) => [p.length, p.width, p.height + PIN.height],
};

export const variants = {
  default: { params: {}, requests: ["a wheel stop", "a concrete parking curb block, 1.83 m", "a car stop for a parking space"] },
  rubber: { params: { length: 0.9, width: 0.2, height: 0.09, material: "rubber" }, requests: ["a rubber wheel stop with a yellow stripe", "a short black parking block"] },
  tall: { params: { height: 0.15, width: 0.2, length: 2.1 }, requests: ["a tall heavy concrete wheel stop", "a 15 cm high parking block"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, width: W, height: H, material }) => {
  const mat = KINDS[material], shoulder = H - CHAMFER;
  return [
    k.prism("Block", { across: "x", c: 0, width: L, outline: [[-W / 2, 0], [W / 2, 0], [W / 2, shoulder], [W / 2 - CHAMFER, H], [-W / 2 + CHAMFER, H], [-W / 2, shoulder]], mat }),
    ...(material === "rubber" ? [k.box("Stripe", { at: [0, 0, H], size: [STRIPE.length, W - 2 * CHAMFER, STRIPE.thickness], mat: "safetyYellow" })] : []),
    k.group("Pins", ...[-1, 1].map((s) => k.cyl("Pin", { at: [s * (L / 2 - Math.min(PIN.fromEnd, L / 4)), 0, H], r: PIN.radius, h: PIN.height, mat: "steel" }))),
  ];
});
