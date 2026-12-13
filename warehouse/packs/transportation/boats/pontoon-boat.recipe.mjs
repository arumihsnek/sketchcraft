import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";

const TUBE = { r: 0.27, x: 0.9, nose: 0.5, tip: 0.4 }; // radius, distance of each from the middle, the tapered nose's length and its tip's share of the radius
const DECK = { width: 2.45, thickness: 0.07, z: 0.62, overhang: 0.4 }; // the deck is this much shorter than the tubes
const RAIL = { height: 0.9, post: 0.04, top: 0.05, mid: 0.4, spacing: 1.4 };
const BENCH = { depth: 0.5, height: 0.42, back: 0.4 };
const CONSOLE = { size: [0.6, 0.5, 0.95], x: 0.7 };
const WHEEL = { r: 0.15, minor: 0.016, tilt: 25 };
const CANOPY = { z: 2.1, thickness: 0.05, post: 0.05, inset: 0.1 };
const GATE = 0.9; // the opening in the rail at the bow
const HELM_FROM_BOW = 1.5;
const BENCH_BACK = 0.08;

export const meta = {
  id: "pontoon-boat",
  name: "Pontoon boat",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "pontoon", "party barge", "deck boat", "lake", "canopy", "previs"],
  description: "A generic pontoon boat: two aluminium tubes with tapered noses carry a 2.45 m wide deck, a railing, side benches, a helm console with a steering wheel and a canopy. 6.8 m long. The tubes rest on z = 0 (the waterline is about 25 cm up). No logos.",
  params: { length: { default: 6.8, min: 5.5, max: 8.5, unit: "m" }, color: { default: "carWhite", options: BOAT_COLOURS } },
  size: (p) => [DECK.width, p.length, CANOPY.z + CANOPY.thickness],
};

export const variants = {
  default: { params: {}, requests: ["a pontoon boat", "a white pontoon boat with a canopy", "a party barge on two pontoons"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue pontoon boat", "a pontoon boat with blue rails for a lake"] },
  long: { params: { length: 8.5, color: "carGreen" }, requests: ["a long green pontoon boat, 8.5 m", "a 28 ft pontoon boat"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const half = length / 2, deckL = length - DECK.overhang, deckZ = DECK.z, deckTop = deckZ + DECK.thickness;
  const tubeL = length - TUBE.nose, tubeY = -half + TUBE.nose, zc = TUBE.r;
  const railZ = (z) => deckTop + z, helmY = -half + HELM_FROM_BOW;
  const sideRail = (s) => {
    const x = s * (DECK.width / 2 - RAIL.post / 2), posts = Math.round((deckL - GATE) / RAIL.spacing) + 1;
    return k.group(s < 0 ? "Port rail" : "Starboard rail",
      k.box("Top rail", { at: [x, 0, railZ(RAIL.height - RAIL.top)], size: [RAIL.post, deckL, RAIL.top], mat: color }),
      k.box("Mid rail", { at: [x, 0, railZ(RAIL.mid)], size: [RAIL.post, deckL, RAIL.post], mat: color }),
      ...Array.from({ length: posts }, (_, i) => k.box(`Post ${i + 1}`, { at: [x, -deckL / 2 + RAIL.post / 2 + (i * (deckL - RAIL.post)) / (posts - 1), deckTop], size: [RAIL.post, RAIL.post, RAIL.height - RAIL.top], mat: color })));
  };
  const tube = (s) => k.group(s < 0 ? "Port tube" : "Starboard tube",
    k.cyl("Tube", { at: [s * TUBE.x, tubeY, zc], r: TUBE.r, h: tubeL, axis: "y", mat: "stainless" }),
    k.frustum("Nose", { at: [s * TUBE.x, tubeY, zc], r1: TUBE.r, r2: TUBE.r * TUBE.tip, h: TUBE.nose, mat: "stainless", rot: { center: [s * TUBE.x, tubeY, zc], axis: [1, 0, 0], angle: 90 } }));
  const benchLen = deckL * 0.45;
  return [
    k.group("Pontoons", tube(-1), tube(1), k.box("Cross beam front", { at: [0, -half * 0.5, zc], size: [2 * TUBE.x, 0.06, 0.1], mat: "steel" }), k.box("Cross beam rear", { at: [0, half * 0.5, zc], size: [2 * TUBE.x, 0.06, 0.1], mat: "steel" })),
    k.box("Deck", { at: [0, 0, deckZ], size: [DECK.width, deckL, DECK.thickness], mat: "charcoal" }),
    sideRail(-1), sideRail(1),
    k.group("Benches", ...[-1, 1].map((s) => k.group(s < 0 ? "Port bench" : "Starboard bench",
      k.box("Seat", { at: [s * (DECK.width / 2 - RAIL.post - BENCH.depth / 2), half * 0.2, deckTop], size: [BENCH.depth, benchLen, BENCH.height], mat: "fabric" }),
      k.box("Back", { at: [s * (DECK.width / 2 - RAIL.post - BENCH_BACK / 2), half * 0.2, deckTop + BENCH.height], size: [BENCH_BACK, benchLen, BENCH.back], mat: "fabric" })))),
    k.group("Helm",
      k.box("Console", { at: [-CONSOLE.x, helmY, deckTop], size: CONSOLE.size, mat: color }),
      k.torus("Steering wheel", { at: [-CONSOLE.x, helmY - 0.22, deckTop + CONSOLE.size[2] + 0.12], major: WHEEL.r, minor: WHEEL.minor, normal: [0, -1, 0], rot: { center: [-CONSOLE.x, helmY - 0.22, deckTop + CONSOLE.size[2] + 0.12], axis: [1, 0, 0], angle: WHEEL.tilt }, mat: "black" })),
    k.group("Canopy",
      k.box("Roof", { at: [0, 0, CANOPY.z], size: [DECK.width - 2 * CANOPY.inset, deckL * 0.7, CANOPY.thickness], mat: "fabric" }),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => k.box(`Post ${i + 1}`, { at: [sx * (DECK.width / 2 - CANOPY.inset - CANOPY.post / 2), sy * (deckL * 0.35 - CANOPY.post / 2), deckTop], size: [CANOPY.post, CANOPY.post, CANOPY.z - deckTop], mat: "stainless" }))),
  ];
});
