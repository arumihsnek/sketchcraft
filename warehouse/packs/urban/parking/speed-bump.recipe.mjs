import { assemble } from "../../../kit/model.mjs";

const STRIPE = 0.3; // the width of each yellow or black stripe, along the bump
const FLAT_SHARE = 0.4; // the flat top as a share of the bump's width
const COLOURS = { yellow: ["safetyYellow", "black"], white: ["white", "black"], black: ["black", "safetyYellow"] };

export const meta = {
  id: "speed-bump",
  name: "Speed bump",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "speed bump", "speed hump", "traffic calming", "road", "lot", "safety", "rubber"],
  description: "A speed bump of alternating yellow and black stripes, a low trapezoid profile with a flat top. A 1.8 m bump 30 cm wide and 6 cm high for a lot by default, a 3.6 m speed hump 90 cm wide and 8 cm high for a street, and a short bump for a driveway.",
  params: {
    length: { default: 1.8, min: 0.6, max: 4, unit: "m" },
    width: { default: 0.3, min: 0.2, max: 1, unit: "m" },
    height: { default: 0.06, min: 0.04, max: 0.1, unit: "m" },
    stripes: { default: "yellow", options: Object.keys(COLOURS) },
  },
  size: (p) => [p.length, p.width, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a speed bump", "a yellow and black rubber speed bump, 1.8 m", "a parking lot speed bump"] },
  hump: { params: { length: 3.6, width: 0.9, height: 0.08, stripes: "white" }, requests: ["a street speed hump, 3.6 m", "a wide speed table with stripes"] },
  short: { params: { length: 0.9, width: 0.25, height: 0.05, stripes: "black" }, requests: ["a short driveway speed bump", "a small 90 cm speed bump"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, width: W, height: H, stripes }) => {
  const count = Math.max(2, Math.round(L / STRIPE)), seg = L / count, [a, b] = COLOURS[stripes], flat = W * FLAT_SHARE;
  return [k.group("Stripes", ...Array.from({ length: count }, (_, i) => k.prism(`Stripe ${i + 1}`, {
    across: "x", c: -L / 2 + seg * (i + 0.5), width: seg, outline: [[-W / 2, 0], [W / 2, 0], [flat / 2, H], [-flat / 2, H]], mat: i % 2 ? b : a })))];
});
