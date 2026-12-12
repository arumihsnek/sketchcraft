import { assemble } from "../../../kit/model.mjs";
import { cluster, clusterExtent, polygonOutline, ringLayout, trunk } from "../../../kit/plants.mjs";

const TRUNK_SHARE = 0.38;
const TRUNK_RADIUS_SHARE = 0.022;
const TRUNK_INTO_CANOPY = 0.8;
const MARKS = { count: 6, height: 0.05, flare: 0.004 }; // dark bands on the bark: count, height in metres, how far they stand out
// a slim, tall crown: a lower ring, a middle ring and a tall cap
const LAYOUT = [...ringLayout(4, 0.5, 0, 0.5, 45), ...ringLayout(4, 0.3, 0.55, 0.45, 0), ...ringLayout(1, 0, 1.1, 0.45)];
const TINTS = ["leaf", "leafLight", "leaf", "leafDark"];

const layoutOf = (height) => {
  const clear = height * TRUNK_SHARE, probe = clusterExtent({ radius: 1, layout: LAYOUT }), radius = (height - clear) / (probe.top - probe.bottom);
  return { clear, radius, ...clusterExtent({ radius, layout: LAYOUT }) };
};

export const meta = {
  id: "birch-tree",
  name: "Birch tree",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["tree", "birch", "white bark", "slim", "canopy", "plant", "landscape", "low poly"],
  description: "A slender birch: a white trunk with dark bark bands under a narrow, tall crown of light-green foliage lumps. 7 m tall by default, 3 m for a young one and 12 m for a mature stand tree.",
  params: { height: { default: 7, min: 2, max: 20, unit: "m" } },
  size: (p) => { const { halfX, halfY } = layoutOf(p.height); return [2 * halfX, 2 * halfY, p.height]; },
};

export const variants = {
  default: { params: {}, requests: ["a birch tree", "a 7 m white birch", "a slim tree with white bark"] },
  young: { params: { height: 3 }, requests: ["a young birch, 3 m", "a small white-barked tree"] },
  mature: { params: { height: 12 }, requests: ["a tall mature birch, 12 m", "a big birch for a woodland scene"] },
};

export const build = (input) => assemble(meta, input, (k, { height }) => {
  const { clear, radius, bottom } = layoutOf(height), r = height * TRUNK_RADIUS_SHARE, trunkH = clear + TRUNK_INTO_CANOPY * (height - clear);
  return [
    trunk(k, { at: [0, 0, 0], r, h: trunkH, taper: 0.6, mat: "paintedWhite" }),
    k.group("Bark marks", ...Array.from({ length: MARKS.count }, (_, i) => {
      const z = ((i + 0.5) * clear) / MARKS.count, shrink = 1 - 0.4 * (z / trunkH);
      return k.plan(`Mark ${i + 1}`, { points: polygonOutline(r * shrink + MARKS.flare), z, h: MARKS.height, mat: "black" });
    })),
    cluster(k, { name: "Canopy", at: [0, 0, clear - bottom], radius, layout: LAYOUT, mats: TINTS }),
  ];
});
