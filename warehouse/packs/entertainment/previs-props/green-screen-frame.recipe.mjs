import { assemble } from "../../../kit/model.mjs";

const FOOT = { size: [0.08, 0.7, 0.04] };
const UPRIGHT = 0.02; // radius of the uprights and the cross bar
const FABRIC = { thickness: 0.012, bottom: 0, topGap: 0.05, edge: 0.04 };
const SWEEP = { length: 1.6, thickness: 0.006 };
const SCREENS = ["chromaGreen", "chromaBlue", "white", "canvasBlack"];

export const meta = {
  id: "green-screen-frame",
  name: "Green-screen backdrop frame",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "green screen", "backdrop", "chroma key", "stand", "previs", "studio", "vfx"],
  description: "A backdrop stand: two steel uprights on T feet carrying a cross bar and a hanging cloth that reaches the floor, 3 m wide and 2.6 m tall by default. The cloth is chroma green, blue, white or black; the sweep variant lets it run out across the floor toward -Y.",
  params: {
    width: { default: 3, min: 1.5, max: 4, unit: "m" },
    height: { default: 2.6, min: 1.6, max: 3, unit: "m" },
    screen: { default: "chromaGreen", options: SCREENS },
    floor: { default: "wall", options: ["wall", "sweep"] },
  },
  size: (p) => [p.width + FOOT.size[0] - 2 * UPRIGHT, p.floor === "sweep" ? SWEEP.length + FOOT.size[1] / 2 : FOOT.size[1], p.height],
};

export const variants = {
  default: { params: {}, requests: ["a green screen on a frame", "a chroma key green backdrop stand, 3 m wide", "a green-screen backdrop for a film set"] },
  sweep: { params: { floor: "sweep" }, requests: ["a green screen with a floor sweep", "a chroma green backdrop that runs onto the floor"] },
  blue: { params: { screen: "chromaBlue", width: 2.4, height: 2.2 }, requests: ["a blue screen backdrop frame, 2.4 m", "a small blue chroma key stand"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, screen, floor }) => {
  const x = W / 2 - UPRIGHT, clothW = 2 * x - FABRIC.edge;
  return [
    k.group("Stand",
      ...[-1, 1].flatMap((s) => [
        k.box("Foot", { at: [s * x, 0, 0], size: FOOT.size, mat: "steel" }),
        k.cyl("Upright", { at: [s * x, 0, FOOT.size[2]], r: UPRIGHT, h: H - FOOT.size[2] - UPRIGHT, mat: "steel" })]),
      k.cyl("Cross bar", { at: [-x - UPRIGHT, 0, H - UPRIGHT], r: UPRIGHT, h: 2 * (x + UPRIGHT), axis: "x", mat: "steel" })),
    k.group("Backdrop",
      k.box("Cloth", { at: [0, 0, FABRIC.bottom], size: [clothW, FABRIC.thickness, H - FABRIC.topGap], mat: screen }),
      ...(floor === "sweep" ? [k.box("Floor sweep", { at: [0, -SWEEP.length / 2, 0], size: [clothW, SWEEP.length, SWEEP.thickness], mat: screen })] : [])),
  ];
});
