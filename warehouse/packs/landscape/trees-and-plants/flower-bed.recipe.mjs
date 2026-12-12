import { assemble } from "../../../kit/model.mjs";
import { cluster, clusterExtent, polygonOutline, ringLayout } from "../../../kit/plants.mjs";

const SOIL_HEIGHT = 0.08;
const EDGE = 0.04; // soil margin round the planting
const GOLDEN_ANGLE = 137.5; // degrees: the sunflower spiral spreads flowers evenly
const FLOWER = { stem: 0.012, head: 0.045, headHeight: 0.03, headTaper: 0.55, minHeight: 0.28, maxHeight: 0.5, perSquareMetre: 22 };
const BLOOMS = { pink: ["blossomPink", "paintedWhite"], yellow: ["blossomYellow", "safetyOrange"], purple: ["blossomPurple", "blossomPink"], mixed: ["blossomPink", "blossomYellow", "blossomPurple", "signalRed"] };
const FOLIAGE = ringLayout(4, 0.28, 0, 0.5, 0);
const FOLIAGE_RADIUS_SHARE = 0.3; // each foliage mound's radius as a share of the bed's shorter side
const rad = (deg) => (deg * Math.PI) / 180;
const flowersIn = (w, d) => Math.max(4, Math.round(w * d * FLOWER.perSquareMetre));
/** flower i's [x, y, top of its bloom above the ground]: spread over the bed in a spiral */
const flowerAt = (i, n, w, d) => {
  const t = Math.sqrt((i + 0.5) / n), a = rad(i * GOLDEN_ANGLE), rx = (w / 2 - EDGE - FLOWER.head) * t, ry = (d / 2 - EDGE - FLOWER.head) * t;
  return [rx * Math.cos(a), ry * Math.sin(a), FLOWER.minHeight + (FLOWER.maxHeight - FLOWER.minHeight) * ((i * 7) % 5) / 4];
};
const topOf = (w, d) => Math.max(...Array.from({ length: flowersIn(w, d) }, (_, i) => flowerAt(i, flowersIn(w, d), w, d)[2]));

export const meta = {
  id: "flower-bed",
  name: "Flower bed",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["flowers", "flower bed", "garden", "blooms", "plant", "border", "landscape", "perennials"],
  description: "A bed of flowering plants: a mound of soil with small green foliage mounds and a spread of upright flowers at mixed heights, in pink, yellow, purple or mixed colours. 1.2 x 0.8 m by default, about 60 cm tall in bloom.",
  params: {
    width: { default: 1.2, min: 0.5, max: 4, unit: "m" },
    depth: { default: 0.8, min: 0.4, max: 2, unit: "m" },
    bloom: { default: "mixed", options: Object.keys(BLOOMS) },
  },
  size: (p) => [p.width, p.depth, topOf(p.width, p.depth)],
};

export const variants = {
  default: { params: {}, requests: ["a flower bed", "a 1.2 m bed of mixed flowers", "a garden border with blooms"] },
  small: { params: { width: 0.7, depth: 0.5, bloom: "yellow" }, requests: ["a small bed of yellow flowers", "a little 70 cm flower patch"] },
  long: { params: { width: 2.4, depth: 0.7, bloom: "purple" }, requests: ["a long purple flower border, 2.4 m", "a lavender-coloured garden bed"] },
};

export const build = (input) => assemble(meta, input, (k, { width, depth, bloom }) => {
  const n = flowersIn(width, depth), colours = BLOOMS[bloom], mound = Math.min(width, depth) * FOLIAGE_RADIUS_SHARE;
  return [
    k.box("Soil", { at: [0, 0, 0], size: [width, depth, SOIL_HEIGHT], mat: "soil" }),
    cluster(k, { name: "Foliage", at: [0, 0, SOIL_HEIGHT], radius: mound, layout: FOLIAGE, mats: ["leaf", "leafDark"] }),
    k.group("Flowers", ...Array.from({ length: n }, (_, i) => {
      const [x, y, z] = flowerAt(i, n, width, depth), mat = colours[i % colours.length], stemTop = z - FLOWER.headHeight;
      return k.group(`Flower ${i + 1}`,
        k.box("Stem", { at: [x, y, SOIL_HEIGHT], size: [FLOWER.stem, FLOWER.stem, stemTop - SOIL_HEIGHT], mat: "leaf" }),
        k.plan("Bloom", { points: polygonOutline(FLOWER.head, [x, y]), z: stemTop, h: FLOWER.headHeight, taper: FLOWER.headTaper, mat }));
    })),
  ];
});
