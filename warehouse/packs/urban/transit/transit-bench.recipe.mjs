import { assemble } from "../../../kit/model.mjs";

const DEPTH = 0.5;
const SEAT = { height: 0.46, thickness: 0.035, slats: 4, slatWidth: 0.1 };
const BACK = { height: 0.9, rails: 3, railHeight: 0.1, thickness: 0.03, bottom: 0.58 };
const LEG = { size: 0.05, inset: 0.15 };
const ARM = { size: 0.04, height: 0.7, spacing: 0.6 };

export const meta = {
  id: "transit-bench",
  name: "Transit bench",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "bench", "bus stop", "seating", "street", "platform", "steel"],
  description: "A bus stop or platform bench: a steel frame, four hardwood-look slats for the seat, an optional three-rail back, and an armrest divider about every 60 cm so no one lies on it. 46 cm seat height, 1.8 m long by default.",
  params: { length: { default: 1.8, min: 1.2, max: 3, unit: "m" }, back: { default: "back", options: ["back", "backless"] } },
  size: (p) => [p.length, DEPTH, p.back === "back" ? BACK.height : ARM.height],
};

export const variants = {
  default: { params: {}, requests: ["a transit bench", "a bus stop bench with a back", "a steel and slat bench for a bus stop, 1.8 m"] },
  backless: { params: { back: "backless" }, requests: ["a backless platform bench", "a bench for a train platform with no back"] },
  long: { params: { length: 2.7 }, requests: ["a long 2.7 m bus stop bench", "a long transit bench with arm dividers"] },
};

export const build = (input) => assemble(meta, input, (k, { length, back }) => {
  const frameX = length / 2 - LEG.inset, seatY = (i) => -DEPTH / 2 + SEAT.slatWidth / 2 + i * ((DEPTH - SEAT.slatWidth) / (SEAT.slats - 1));
  const armCount = Math.max(2, Math.floor((length - 2 * LEG.inset) / ARM.spacing) + 1), armStep = (2 * frameX) / (armCount - 1);
  return [
    k.group("Frame", ...[-1, 1].map((s) => k.group("Side",
      k.box("Front leg", { at: [s * frameX, -DEPTH / 2 + LEG.size / 2, 0], size: [LEG.size, LEG.size, SEAT.height - SEAT.thickness], mat: "steel" }),
      k.box("Rear leg", { at: [s * frameX, DEPTH / 2 - LEG.size / 2, 0], size: [LEG.size, LEG.size, back === "back" ? BACK.height : SEAT.height - SEAT.thickness], mat: "steel" })))),
    k.group("Seat", ...Array.from({ length: SEAT.slats }, (_, i) => k.box(`Slat ${i + 1}`, { at: [0, seatY(i), SEAT.height - SEAT.thickness], size: [length, SEAT.slatWidth, SEAT.thickness], mat: "oak" }))),
    ...(back === "back" ? [k.slats("Back", { at: [0, DEPTH / 2 - BACK.thickness / 2 - LEG.size, BACK.bottom], size: [length, BACK.thickness, BACK.railHeight], count: BACK.rails, pitch: [0, 0, (BACK.height - BACK.bottom - BACK.railHeight) / (BACK.rails - 1)], mat: "oak" })] : []),
    k.group("Arm dividers", ...Array.from({ length: armCount }, (_, i) => k.box(`Arm ${i + 1}`, { at: [-frameX + i * armStep, 0, SEAT.height], size: [ARM.size, DEPTH - 2 * LEG.size, ARM.height - SEAT.height], mat: "steel" }))),
  ];
});
