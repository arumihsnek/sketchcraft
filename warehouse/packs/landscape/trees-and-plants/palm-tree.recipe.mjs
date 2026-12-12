import { assemble } from "../../../kit/model.mjs";
import { leafRing } from "../../../kit/fixtures.mjs";
import { lump, lumpHeight, trunk } from "../../../kit/plants.mjs";

const TRUNK_RADIUS_SHARE = 0.03;
const TRUNK_TAPER = 0.65;
const FROND_RISE = 0.002; // half a frond's thickness (leafRing's leaf is 4 mm thick)
// fronds in rings at the crown, as shares of the tree's height: count (a multiple of 4), length, width, tilt above horizontal in degrees (negative droops)
const RINGS = [
  { count: 4, length: 0.2, width: 0.06, tilt: 68 },
  { count: 8, length: 0.3, width: 0.085, tilt: 32 },
  { count: 8, length: 0.34, width: 0.085, tilt: -20 },
];
const NUTS = { count: 3, half: 0.018, drop: 0.012 }; // coconuts clustered under the crown: half width and the drop as shares of the height
const rad = (deg) => (deg * Math.PI) / 180;
const reachOf = (height) => Math.max(...RINGS.map((r) => r.length * height * Math.cos(rad(r.tilt)) + FROND_RISE));

const rise = (ring, height) => ring.length * height * Math.sin(rad(ring.tilt)) + FROND_RISE;
/** how far the crown's highest frond tip stands above where the fronds start */
const crownRise = (height) => Math.max(...RINGS.map((r) => rise(r, height)));

export const meta = {
  id: "palm-tree",
  name: "Palm tree",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["tree", "palm", "tropical", "coconut", "fronds", "beach", "plant", "low poly"],
  description: "A palm tree: a slim tapering trunk under a crown of long fronds, upright at the middle and drooping at the edge, with a cluster of coconuts. 6 m tall by default, with a 3 m garden palm and a 10 m date palm.",
  params: { height: { default: 6, min: 2, max: 18, unit: "m" } },
  size: (p) => [2 * reachOf(p.height), 2 * reachOf(p.height), p.height],
};

export const variants = {
  default: { params: {}, requests: ["a palm tree", "a 6 m coconut palm", "a tropical palm with fronds"] },
  small: { params: { height: 3 }, requests: ["a small garden palm, 3 m", "a short palm tree"] },
  tall: { params: { height: 10 }, requests: ["a tall 10 m date palm", "a big palm tree for a beach scene"] },
};

export const build = (input) => assemble(meta, input, (k, { height }) => {
  const crownZ = height - crownRise(height), nutHalf = NUTS.half * height;
  return [
    trunk(k, { at: [0, 0, 0], r: height * TRUNK_RADIUS_SHARE, h: crownZ, taper: TRUNK_TAPER }),
    k.group("Coconuts", ...Array.from({ length: NUTS.count }, (_, i) => lump(k, {
      name: `Coconut ${i + 1}`, half: nutHalf, mat: "walnut",
      at: [Math.cos(rad(120 * i)) * nutHalf * 1.4, Math.sin(rad(120 * i)) * nutHalf * 1.4, crownZ - NUTS.drop * height - lumpHeight(nutHalf) / 2],
    }))),
    k.group("Fronds", ...RINGS.map((ring, i) => leafRing(k, { name: `Ring ${i + 1}`, at: [0, 0, crownZ], count: ring.count, length: ring.length * height, width: ring.width * height, tilt: ring.tilt, mat: i === 2 ? "leafDark" : "leaf" }))),
  ];
});
