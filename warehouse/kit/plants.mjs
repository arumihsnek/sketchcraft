// Plant parts shared by the trees-and-plants pack: faceted canopy lumps, tiers, trunks and pots. Everything is a low-poly
// octagon outline (kit/dimensions.mjs TREE_TRUNK_SIDES) so a tree stays a few hundred faces and reads as a tree at thumbnail size.
import { TREE_TRUNK_SIDES } from "./dimensions.mjs";

const HALF_TURN = Math.PI / TREE_TRUNK_SIDES;
/** a lump's lower tier starts this fraction of its width and swells to the full width; its upper tier narrows to the crown */
const LUMP = { foot: 0.55, crown: 0.45, belly: 0.45, aspect: 1.3 };
const SOIL_DEPTH = 0.02;
const POT_RIM = 0.025;
/** the soil disc lying on a pot's rim stands this far above it */
export const SOIL_SLAB = 0.004;
const RIM_FLARE = 0.006;

/** outline of a regular polygon whose flats face the axes, so `apothem` is exactly its half width: [[x, y]] about `at` */
export const polygonOutline = (apothem, [x, y] = [0, 0], sides = TREE_TRUNK_SIDES) => {
  const radius = apothem / Math.cos(Math.PI / sides);
  return Array.from({ length: sides }, (_, i) => [x + radius * Math.cos(Math.PI / sides + (2 * Math.PI * i) / sides), y + radius * Math.sin(Math.PI / sides + (2 * Math.PI * i) / sides)]);
};

/** a faceted lump of foliage (a ball cut low-poly): `half` wide each way, `half * 1.3` tall, resting on z at (x, y) */
export function lump(k, { name = "Lump", at: [x, y, z], half, mat = "leaf" }) {
  const height = half * LUMP.aspect, belly = height * LUMP.belly;
  return k.group(name,
    k.plan("Belly", { points: polygonOutline(half * LUMP.foot, [x, y]), z, h: belly, taper: 1 / LUMP.foot, mat }),
    k.plan("Crown", { points: polygonOutline(half, [x, y]), z: z + belly, h: height - belly, taper: LUMP.crown, mat }));
}

/** a lump's height */
export const lumpHeight = (half) => half * LUMP.aspect;

/**
 * Lumps clustered into a canopy or a shrub. layout = [[dx, dy, dz, share]]: each lump's offset from the centre and its half width as
 * multiples of `radius`; `mats` colours them in turn (a lighter lump among darker ones gives the canopy depth).
 */
export function cluster(k, { name = "Canopy", at: [x, y, z], radius, layout, mats }) {
  return k.group(name, ...layout.map(([dx, dy, dz, share], i) => lump(k, { name: `Lump ${i + 1}`, at: [x + dx * radius, y + dy * radius, z + dz * radius], half: share * radius, mat: mats[i % mats.length] })));
}

/** `count` lumps evenly round a ring `offset` out from the centre at height `dz`, each `share` wide, the first turned `phase` degrees: layout rows for `cluster` */
export const ringLayout = (count, offset, dz, share, phase = 0) => Array.from({ length: count }, (_, i) => {
  const angle = ((phase + (360 * i) / count) * Math.PI) / 180;
  return [offset * Math.cos(angle), offset * Math.sin(angle), dz, share];
});

/** how far a cluster reaches from its centre: half widths along x and y, and the bottom and top heights relative to `at` z */
export function clusterExtent({ radius, layout }) {
  const reach = (axis) => Math.max(...layout.map((l) => Math.abs(l[axis]) + l[3])) * radius;
  return { halfX: reach(0), halfY: reach(1), bottom: Math.min(...layout.map((l) => l[2])) * radius, top: Math.max(...layout.map((l) => l[2] * radius + lumpHeight(l[3] * radius))) };
}

/** a trunk or stem: an octagon of half width `r` at the foot narrowing to `taper` of it at the top */
export const trunk = (k, { name = "Trunk", at: [x, y, z], r, h, taper = 0.7, mat = "bark" }) =>
  k.plan(name, { points: polygonOutline(r, [x, y]), z, h, taper, mat });

/** the radius of a pot's rim ring, which is the widest part of the pot */
export const potReach = (rimRadius) => rimRadius + RIM_FLARE;

/** a tapered flower pot with a soil disc: at = the centre of its foot, r1 the foot radius, r2 the rim radius */
export function pot(k, { name = "Pot", at: [x, y, z], r1, r2, h, mat = "terracotta" }) {
  return k.group(name,
    k.frustum("Body", { at: [x, y, z], r1, r2, h, mat }),
    k.cyl("Rim", { at: [x, y, z + h - POT_RIM], r: potReach(r2), h: POT_RIM, mat }),
    k.cyl("Soil", { at: [x, y, z + h], r: r2 - SOIL_DEPTH, h: SOIL_SLAB, mat: "soil" }));
}
