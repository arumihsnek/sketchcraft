import { assemble } from "../../../kit/model.mjs";
import { cluster, clusterExtent, ringLayout, trunk } from "../../../kit/plants.mjs";

const TRUNK_SHARE = 0.4; // the clear trunk is this share of the tree's height
const TRUNK_RADIUS_SHARE = 0.03; // the trunk's half width at the foot, as a share of the height
const TRUNK_INTO_CANOPY = 0.6; // the trunk carries on this share of the way up through the canopy
// a round crown in three layers of lumps, [dx, dy, dz, share] as multiples of the canopy radius: a wide skirt, a middle ring, a cap
const LAYOUT = [...ringLayout(8, 0.62, 0, 0.5, 22), ...ringLayout(4, 0.34, 0.42, 0.55, 45), ...ringLayout(1, 0, 0.8, 0.5)];
const SEASONS = { summer: ["leaf", "leafDark", "leafLight", "leaf"], autumn: ["autumn", "brick", "autumn", "safetyYellow"], spring: ["blossomPink", "leafLight", "blossomPink", "paintedWhite"] };

const layoutOf = (height) => {
  const clear = height * TRUNK_SHARE, probe = clusterExtent({ radius: 1, layout: LAYOUT }), radius = (height - clear) / (probe.top - probe.bottom);
  return { clear, radius, ...clusterExtent({ radius, layout: LAYOUT }) };
};

export const meta = {
  id: "deciduous-tree",
  name: "Deciduous tree",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["tree", "deciduous", "oak", "maple", "canopy", "landscape", "plant", "low poly"],
  description: "A broadleaf shade tree: a tapering trunk under a round canopy of faceted foliage lumps, a few hundred faces so it can be placed many times. 6 m tall and about 6.5 m across by default; choose the season.",
  params: {
    height: { default: 6, min: 2, max: 20, unit: "m" },
    season: { default: "summer", options: Object.keys(SEASONS) },
  },
  size: (p) => { const { halfX, halfY } = layoutOf(p.height); return [2 * halfX, 2 * halfY, p.height]; },
};

export const variants = {
  default: { params: {}, requests: ["a tree", "a 6 m shade tree", "a leafy deciduous tree"] },
  small: { params: { height: 3.5, season: "spring" }, requests: ["a small flowering tree", "a 3.5 m ornamental blossom tree"] },
  large: { params: { height: 12, season: "autumn" }, requests: ["a big autumn tree, 12 m tall", "a large oak in autumn colours"] },
};

export const build = (input) => assemble(meta, input, (k, { height, season }) => {
  const { clear, radius, bottom } = layoutOf(height), centreZ = clear - bottom;
  return [
    trunk(k, { at: [0, 0, 0], r: height * TRUNK_RADIUS_SHARE, h: clear + TRUNK_INTO_CANOPY * (height - clear), taper: 0.6 }),
    cluster(k, { name: "Canopy", at: [0, 0, centreZ], radius, layout: LAYOUT, mats: SEASONS[season] }),
  ];
});
