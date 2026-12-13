import { assemble } from "../../../kit/model.mjs";
import { polygonOutline, trunk } from "../../../kit/plants.mjs";

const WIDTH_SHARE = 0.5; // the lowest tier's width as a share of the tree's height
const CLEAR_SHARE = 0.1; // bare trunk under the lowest tier
const TIER_PER_METRE = 1.05; // one tier for about every metre of height
const TIER_OVERLAP = 0.45; // each tier reaches this share of its height up behind the next one
const TIER_TOP_TAPER = 0.22; // a tier narrows to this share of its foot
const NARROWING = 0.62; // the top tier's foot as a share of the lowest tier's foot
const TRUNK_RADIUS_SHARE = 0.018;
const KINDS = { spruce: ["pineGreen", "leafDark"], fir: ["leafDark", "leaf"], pine: ["leafDark", "pineGreen"] };

/** tiers a tree of this height is built from: one per TIER_PER_METRE metres, at least three */
const tiersOf = (height) => Math.max(3, Math.min(8, Math.round(height / TIER_PER_METRE)));
/** the height of one tier so that the tiers (each overlapping the next) end exactly at the tree's top */
const tierHeightOf = (height, tiers) => (height * (1 - CLEAR_SHARE)) / (1 + (tiers - 1) * (1 - TIER_OVERLAP));

export const meta = {
  id: "conifer",
  name: "Conifer",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["tree", "conifer", "spruce", "fir", "pine", "evergreen", "christmas tree", "plant", "low poly"],
  description: "An evergreen conifer: stacked cone tiers narrowing to a point on a short trunk, half as wide as it is tall. 7 m tall by default, with a 3 m fir and a 12 m spruce.",
  params: {
    height: { default: 7, min: 1.5, max: 25, unit: "m" },
    kind: { default: "spruce", options: Object.keys(KINDS) },
  },
  size: (p) => [WIDTH_SHARE * p.height, WIDTH_SHARE * p.height, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a conifer", "a 7 m spruce tree", "an evergreen pine tree"] },
  small: { params: { height: 3, kind: "fir" }, requests: ["a small fir tree, 3 m", "a young evergreen"] },
  tall: { params: { height: 12, kind: "pine" }, requests: ["a tall 12 m pine tree", "a big conifer for the forest edge"] },
};

export const build = (input) => assemble(meta, input, (k, { height, kind }) => {
  const tiers = tiersOf(height), tierH = tierHeightOf(height, tiers), foot = (WIDTH_SHARE * height) / 2, clear = height * CLEAR_SHARE;
  const tier = (i) => {
    const share = 1 - (i / (tiers - 1)) * (1 - NARROWING);
    return k.plan(`Tier ${i + 1}`, { points: polygonOutline(foot * share), z: clear + i * tierH * (1 - TIER_OVERLAP), h: tierH, taper: TIER_TOP_TAPER, mat: KINDS[kind][i % 2] });
  };
  return [
    trunk(k, { at: [0, 0, 0], r: height * TRUNK_RADIUS_SHARE, h: clear + tierH, taper: 0.8 }),
    k.group("Tiers", ...Array.from({ length: tiers }, (_, i) => tier(i))),
  ];
});
