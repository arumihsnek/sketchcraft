import { assemble } from "../../../kit/model.mjs";

const REFERENCE_HEIGHT = 0.81; // the profile below is drawn for a 32 in barrier
const BASE_HALF = 0.3;
// half the profile [y, z] from the centre line out, up the face: a short vertical toe, a shallow slope, then a steep one to the top
const PROFILES = {
  "new-jersey": [[BASE_HALF, 0], [BASE_HALF, 0.08], [0.245, 0.33], [0.075, REFERENCE_HEIGHT]],
  "single-slope": [[BASE_HALF, 0], [0.12, REFERENCE_HEIGHT]],
};

export const meta = {
  id: "jersey-barrier",
  name: "Concrete barrier",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "jersey barrier", "concrete barrier", "k-rail", "road work", "site", "traffic", "safety barrier"],
  description: "A precast concrete traffic barrier: the New Jersey profile (a short toe, a shallow slope and a steep upper face) or the simpler single-slope profile, 60 cm at the base and 81 cm tall by default (the 32 in standard; half-height barriers are 61 cm). 3.05 m (10 ft) long, running along x, with the barrier's centre line on y = 0.",
  params: {
    length: { default: 3.05, min: 1.2, max: 6.1, unit: "m" },
    height: { default: REFERENCE_HEIGHT, min: 0.6, max: 1.1, unit: "m" },
    profile: { default: "new-jersey", options: ["new-jersey", "single-slope"] },
    finish: { default: "concrete", options: ["concrete", "paintedWhite", "safetyYellow"] },
  },
  size: (p) => [p.length, 2 * BASE_HALF, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a concrete barrier", "a New Jersey barrier, 3 m long", "a jersey barrier for a road work zone"] },
  low: { params: { height: 0.61, length: 1.83, profile: "single-slope" }, requests: ["a low single-slope concrete barrier, 61 cm", "a short 6 ft half-height barrier"] },
  painted: { params: { finish: "safetyYellow", length: 3.66 }, requests: ["a yellow painted jersey barrier, 3.7 m", "a safety yellow concrete road barrier"] },
};

export const build = (input) => assemble(meta, input, (k, { length, height, profile, finish }) => {
  const half = PROFILES[profile].map(([y, z]) => [y, (z * height) / REFERENCE_HEIGHT]);
  const outline = [...half, ...half.map(([y, z]) => [-y, z]).reverse()];
  return [k.prism("Barrier", { across: "x", width: length, outline, mat: finish })];
});
