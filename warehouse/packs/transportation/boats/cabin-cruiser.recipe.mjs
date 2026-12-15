import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull } from "../../../kit/boats.mjs";
import { windscreen } from "../../../kit/vehicles.mjs";

const SPEC = { profile: "vee", W: 3.6, depth: 1.4, flare: 1.15 };
const CABIN = { width: 2.9, length: 5.0, height: 1.1, fromBow: 3.0, roof: 0.08, windowZ: 0.45, windowH: 0.45, glassT: 0.02 };
const FLY = { width: 2.4, length: 2.4, height: 1.0, roof: 0.07, canopyRise: 0.1 };
const PLATFORM = { depth: 0.6, height: 0.08, z: 0.35, inset: 0.3 };
const RAIL = { height: 0.6, post: 0.04 };
const ARCH = { post: 0.06, height: 0.9 };
const HULL_LENGTH = 11;
const CABIN_TOP = SPEC.depth + CABIN.height + CABIN.roof;
const FLY_TOP = CABIN_TOP + FLY.height + FLY.roof;

export const meta = {
  id: "cabin-cruiser",
  name: "Cabin cruiser",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "yacht", "cabin cruiser", "motor yacht", "flybridge", "harbour", "previs"],
  description: "A generic small motor yacht (cabin cruiser): an 11 m V-hull 3.6 m wide with a raised cabin and windows, a flybridge with a windscreen and canopy, a bow rail and a stern swim platform (30 cm more length). The hull's bottom rests on z = 0 (about 80 cm into the water). No logos.",
  params: { color: { default: "carWhite", options: BOAT_COLOURS } },
  size: () => [SPEC.W, HULL_LENGTH + PLATFORM.depth - PLATFORM.inset, FLY_TOP + ARCH.height],
};

export const variants = {
  default: { params: {}, requests: ["a small yacht", "a white cabin cruiser with a flybridge", "an 11 m motor yacht"] },
  navy: { params: { color: "carBlue" }, requests: ["a navy blue motor yacht", "a blue cabin cruiser for a marina scene"] },
  black: { params: { color: "carBlack" }, requests: ["a black cabin cruiser", "a dark motor yacht with a flybridge"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => {
  const L = HULL_LENGTH, cabinY = -L / 2 + CABIN.fromBow + CABIN.length / 2, deckZ = SPEC.depth, cabinTop = deckZ + CABIN.height;
  const glass = (name, at, size) => k.box(name, { at, size, mat: "darkGlass" });
  const flyY = cabinY - 0.2, flyZ = cabinTop + CABIN.roof;
  return [
    hull(k, { ...SPEC, L, mat: color, open: false }),
    k.group("Cabin",
      k.box("Walls", { at: [0, cabinY, deckZ], size: [CABIN.width, CABIN.length, CABIN.height], mat: "white" }),
      k.box("Roof", { at: [0, cabinY, cabinTop], size: [CABIN.width + 0.1, CABIN.length + 0.1, CABIN.roof], mat: color }),
      ...[-1, 1].flatMap((s) => [-1, 1].map((f) => glass(`Window ${s < 0 ? "port" : "starboard"} ${f < 0 ? "fore" : "aft"}`, [s * (CABIN.width / 2 + CABIN.glassT / 2), cabinY + f * CABIN.length * 0.25, deckZ + CABIN.windowZ], [CABIN.glassT, CABIN.length * 0.35, CABIN.windowH]))),
      windscreen(k, { from: [cabinY - CABIN.length / 2, deckZ + 0.1], to: [cabinY - CABIN.length / 2 + 0.4, cabinTop - 0.1], width: CABIN.width - 0.4 })),
    k.group("Flybridge",
      k.box("Deck", { at: [0, flyY, flyZ], size: [FLY.width, FLY.length, FLY.roof], mat: "white" }),
      k.box("Console", { at: [0, flyY - FLY.length / 2 + 0.4, flyZ + FLY.roof], size: [1.0, 0.5, 0.6], mat: "white" }),
      windscreen(k, { from: [flyY - FLY.length / 2 + 0.1, flyZ + FLY.roof + 0.55], to: [flyY - FLY.length / 2 + 0.3, FLY_TOP - FLY.roof - 0.02], width: FLY.width - 0.2 }),
      k.box("Canopy", { at: [0, flyY, FLY_TOP - FLY.roof], size: [FLY.width, FLY.length, FLY.roof], mat: color }),
      ...[-1, 1].map((s) => k.box(s < 0 ? "Port post" : "Starboard post", { at: [s * (FLY.width / 2 - RAIL.post), flyY + FLY.length / 2 - RAIL.post, flyZ + FLY.roof], size: [RAIL.post, RAIL.post, FLY_TOP - flyZ - 2 * FLY.roof], mat: "stainless" }))),
    k.group("Radar arch",
      ...[-1, 1].map((s) => k.box(s < 0 ? "Port leg" : "Starboard leg", { at: [s * (FLY.width / 2 - 0.2), flyY + FLY.length / 2 - 0.3, FLY_TOP], size: [ARCH.post, ARCH.post, ARCH.height], mat: "stainless" })),
      k.box("Bar", { at: [0, flyY + FLY.length / 2 - 0.3, FLY_TOP + ARCH.height - ARCH.post], size: [FLY.width - 0.4, ARCH.post, ARCH.post], mat: "stainless" })),
    k.box("Bow rail", { at: [0, -L / 2 + 1.2, deckZ], size: [SPEC.W * 0.4, RAIL.post, RAIL.height], mat: "stainless" }),
    k.box("Swim platform", { at: [0, L / 2 + PLATFORM.depth / 2 - PLATFORM.inset, PLATFORM.z], size: [SPEC.W * 0.6, PLATFORM.depth, PLATFORM.height], mat: "teak" }),
  ];
});
