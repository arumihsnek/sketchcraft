import { assemble } from "../../../kit/model.mjs";
import { cluster, clusterExtent, ringLayout } from "../../../kit/plants.mjs";

// a low mound of lumps: a ring round a taller middle, [dx, dy, dz, share] as multiples of the shrub's radius
const LAYOUT = [...ringLayout(8, 0.62, 0, 0.5, 22), ...ringLayout(4, 0.25, 0.2, 0.6, 0), ...ringLayout(1, 0, 0.5, 0.45)];
const KINDS = { evergreen: ["leafDark", "leaf", "leafDark", "pineGreen"], flowering: ["leaf", "blossomPink", "leafDark", "blossomPink"], boxwood: ["leaf", "leafDark", "leaf", "leafLight"] };
/** the cluster radius that makes the shrub `width` across */
const radiusOf = (width) => width / 2 / clusterExtent({ radius: 1, layout: LAYOUT }).halfX;
const reach = (width) => clusterExtent({ radius: radiusOf(width), layout: LAYOUT });

export const meta = {
  id: "shrub",
  name: "Shrub",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["shrub", "bush", "plant", "garden", "foliage", "landscape", "flowering", "low poly"],
  description: "A garden shrub: a rounded mound of faceted foliage lumps resting on the ground, in evergreen, boxwood or flowering colours. 90 cm across by default.",
  params: {
    width: { default: 0.9, min: 0.3, max: 3, unit: "m" },
    kind: { default: "evergreen", options: Object.keys(KINDS) },
  },
  size: (p) => { const e = reach(p.width); return [2 * e.halfX, 2 * e.halfY, e.top]; },
};

export const variants = {
  default: { params: {}, requests: ["a shrub", "a 90 cm evergreen bush", "a garden shrub for a flower bed"] },
  flowering: { params: { width: 1.2, kind: "flowering" }, requests: ["a flowering shrub, 1.2 m", "a pink blossom bush"] },
  boxwood: { params: { width: 0.5, kind: "boxwood" }, requests: ["a small boxwood shrub", "a 50 cm round topiary bush"] },
};

export const build = (input) => assemble(meta, input, (k, { width, kind }) => [
  cluster(k, { name: "Foliage", at: [0, 0, 0], radius: radiusOf(width), layout: LAYOUT, mats: KINDS[kind] }),
]);
