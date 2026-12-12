import { assemble } from "../../../kit/model.mjs";
import { CASTER, casters } from "../../../kit/fixtures.mjs";

const FRAME = { width: 1.2, height: 1.93, tube: 0.024, rungs: [0.45, 1.35] }; // a 4 ft wide, 6 ft 4 in tall walk-through frame, tube radius and rung heights
const BAY = 2.13; // 7 ft between frames
const BASE_PLATE = { size: 0.15, thickness: 0.01 };
const PLANK = { width: 0.23, thickness: 0.038 };
const GUARD = { mid: 0.5, toe: 0.15, toeThickness: 0.019 };
const BRACE = 0.03;
/** how far a foot reaches past the leg's centre line each way: a base plate's half side, or a caster's wheel or plate */
const footprint = (base) => (base === "plates" ? BASE_PLATE.size : Math.max(CASTER.plate, 2 * CASTER.wheelRadius));

export const meta = {
  id: "scaffold",
  name: "Frame scaffold",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "scaffold", "scaffolding", "frame scaffold", "site", "access", "working platform", "builder"],
  description: "A steel frame scaffold: walk-through frames 1.2 m wide and 1.93 m tall stacked into levels, X-braces between the frames, a plank platform and guardrails with toe boards at the top, standing on base plates or on casters as a rolling tower. 2.13 m (7 ft) bays; two bays and two levels on plates by default.",
  params: {
    bays: { default: 2, min: 1, max: 4, unit: "bays" },
    levels: { default: 2, min: 1, max: 4, unit: "levels" },
    base: { default: "plates", options: ["plates", "casters"] },
  },
  size: (p) => [FRAME.width + footprint(p.base), p.bays * BAY + footprint(p.base), p.levels * FRAME.height + (p.base === "casters" ? CASTER.height : 0)],
};

export const variants = {
  default: { params: {}, requests: ["a scaffold", "a two bay, two level frame scaffold", "a construction scaffolding tower with a platform"] },
  tower: { params: { bays: 1, levels: 3, base: "casters" }, requests: ["a rolling scaffold tower on casters, three levels", "a mobile scaffold tower one bay wide"] },
  long: { params: { bays: 4, levels: 1 }, requests: ["a long low scaffold, four bays", "a one-level scaffold platform 8.5 m long"] },
};

export const build = (input) => assemble(meta, input, (k, { bays, levels, base }) => {
  const lift = base === "casters" ? CASTER.height : 0, half = FRAME.width / 2, ys = Array.from({ length: bays + 1 }, (_, i) => i * BAY), top = levels * FRAME.height;
  const y0 = footprint(base) / 2;
  const tube = (name, x, y, z, h) => k.cyl(name, { at: [x, y0 + y, lift + z], r: FRAME.tube, h, mat: "steel" });
  const frame = (y, i) => k.group(`Frame ${i + 1}`,
    ...[-1, 1].flatMap((s) => Array.from({ length: levels }, (_, n) => tube("Leg", s * half, y, n * FRAME.height, FRAME.height))),
    ...Array.from({ length: levels }, (_, n) => FRAME.rungs.map((z) => k.cyl("Rung", { at: [-half, y0 + y, lift + n * FRAME.height + z], r: FRAME.tube * 0.7, h: FRAME.width, axis: "x", mat: "steel" }))).flat());
  const plate = (x, y) => k.box("Base plate", { at: [x, y0 + y, lift], size: [BASE_PLATE.size, BASE_PLATE.size, BASE_PLATE.thickness], mat: "steel" });
  const braces = [-1, 1].flatMap((s) => Array.from({ length: bays }, (_, b) => Array.from({ length: levels }, (_, n) => [0, 1].map((flip) => {
    const z0 = lift + n * FRAME.height + FRAME.rungs[0], z1 = lift + n * FRAME.height + FRAME.rungs[1];
    return k.beam("Brace", { across: "x", c: s * half, width: BRACE, from: [y0 + b * BAY, flip ? z1 : z0], to: [y0 + (b + 1) * BAY, flip ? z0 : z1], t: BRACE, mat: "steel" });
  }))).flat(2));
  const deckZ = lift + top - 1;
  const planks = k.slats("Planks", { at: [-half + PLANK.width / 2, y0 + (bays * BAY) / 2, deckZ - PLANK.thickness], size: [PLANK.width - 0.004, bays * BAY, PLANK.thickness], count: Math.floor(FRAME.width / PLANK.width), pitch: [PLANK.width, 0, 0], mat: "pine" });
  const rail = (name, z) => [-1, 1].map((s) => k.cyl(name, { at: [s * half, y0, lift + z], r: FRAME.tube * 0.7, h: bays * BAY, axis: "y", mat: "steel" }));
  const guard = k.group("Guardrails", ...rail("Top rail", top - FRAME.tube), ...rail("Mid rail", deckZ - lift + GUARD.mid),
    ...[-1, 1].map((s) => k.box("Toe board", { at: [s * (half - GUARD.toeThickness / 2), y0 + (bays * BAY) / 2, deckZ], size: [GUARD.toeThickness, bays * BAY, GUARD.toe], mat: "pine" })));
  const feet = ys.flatMap((y) => [-half, half].map((x) => [x, y]));
  return [
    k.group("Frames", ...ys.map(frame)),
    ...(base === "casters" ? [casters(k, { positions: feet.map(([x, y]) => [x, y0 + y]) })] : [k.group("Base plates", ...feet.map(([x, y]) => plate(x, y)))]),
    k.group("Braces", ...braces),
    planks,
    guard,
  ];
});
