import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS, OUTBOARD } from "../../../kit/dimensions.mjs";
import { hull, outboard } from "../../../kit/boats.mjs";

const SPEC = { profile: "vee", W: 2.3, depth: 1.05, flare: 1.2, wall: 0.07, floor: 0.45 };
const DECK_Z = SPEC.floor;
const HOUSE = { width: 1.6, length: 1.5, height: 1.6, fromBow: 1.7, roof: 0.07, overhang: 0.12, glassBand: [0.7, 0.55], glassT: 0.01 };
const RAIL = { height: 0.35, thickness: 0.035, inset: 0.2, middle: 0.12, share: 0.42 }; // a low rail along each side: its inset from the gunwale, where it centres (a fraction of the length) and how much of the length it covers
const HOLDERS = { count: 4, size: 0.06, height: 0.3, fromGunwale: 0.25, fromStern: 0.5, pitch: 0.8, sink: 0.1 }; // rod holders in two rows along the gunwales
const TOP = DECK_Z + HOUSE.height + HOUSE.roof;
const OUTBOARD_TOP = OUTBOARD.dip + OUTBOARD.leg + OUTBOARD.cowling;

export const meta = {
  id: "fishing-boat",
  name: "Fishing boat",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "fishing boat", "wheelhouse", "cuddy", "outboard", "rod holders", "previs"],
  description: "A generic small fishing boat: a flared V-hull 6.5 m long and 2.3 m wide, a forward wheelhouse with windows and a roof, a low gunwale rail, four rod holders and an outboard on the transom (30 cm more length). The keel rests on z = 0 (about 40 cm into the water). No logos.",
  params: { length: { default: 6.5, min: 5.5, max: 8, unit: "m" }, color: { default: "carWhite", options: BOAT_COLOURS } },
  size: (p) => [SPEC.W, p.length + OUTBOARD.depth, Math.max(TOP, OUTBOARD_TOP)],
};

export const variants = {
  default: { params: {}, requests: ["a fishing boat", "a white fishing boat with a wheelhouse", "a small fishing boat with an outboard"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue fishing boat", "a blue wheelhouse fishing boat"] },
  big: { params: { length: 8, color: "carRed" }, requests: ["a bigger red fishing boat, 8 m", "an 8 m fishing boat with a cabin"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const spec = { ...SPEC, L: length }, houseY = -length / 2 + HOUSE.fromBow + HOUSE.length / 2, [glassZ, glassH] = HOUSE.glassBand;
  const glass = (name, at, size) => k.box(name, { at, size, mat: "darkGlass" });
  return [
    hull(k, { ...spec, mat: color }),
    k.group("Wheelhouse",
      k.box("Walls", { at: [0, houseY, DECK_Z], size: [HOUSE.width, HOUSE.length, HOUSE.height], mat: color }),
      k.box("Roof", { at: [0, houseY, DECK_Z + HOUSE.height], size: [HOUSE.width + 2 * HOUSE.overhang, HOUSE.length + 2 * HOUSE.overhang, HOUSE.roof], mat: "white" }),
      glass("Front glass", [0, houseY - HOUSE.length / 2 - HOUSE.glassT / 2, DECK_Z + glassZ], [HOUSE.width - 0.2, HOUSE.glassT, glassH]),
      ...[-1, 1].map((s) => glass(s < 0 ? "Port glass" : "Starboard glass", [s * (HOUSE.width / 2 + HOUSE.glassT / 2), houseY, DECK_Z + glassZ], [HOUSE.glassT, HOUSE.length - 0.3, glassH]))),
    k.group("Rail", ...[-1, 1].map((s) => k.box(s < 0 ? "Port" : "Starboard", { at: [s * (spec.W / 2 - RAIL.inset), length * RAIL.middle, SPEC.depth], size: [RAIL.thickness, length * RAIL.share, RAIL.height], mat: "stainless" }))),
    k.group("Rod holders", ...Array.from({ length: HOLDERS.count }, (_, i) => k.box(`Holder ${i + 1}`, { at: [(i % 2 ? 1 : -1) * (spec.W / 2 - HOLDERS.fromGunwale), length / 2 - HOLDERS.fromStern - Math.floor(i / 2) * HOLDERS.pitch, SPEC.depth - HOLDERS.sink], size: [HOLDERS.size, HOLDERS.size, HOLDERS.height], mat: "black" }))),
    outboard(k, { y: length / 2, z: 0 }),
  ];
});
