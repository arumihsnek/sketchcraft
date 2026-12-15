import { assemble } from "../../../kit/model.mjs";
import { CASTER, casters } from "../../../kit/fixtures.mjs";

const DECK = { size: [0.7, 0.55, 0.04], inset: [0.05, 0.05] }; // the lower deck sits on the casters; casters stand this far in from its edges
const SHELF = { z: 0.85, thickness: 0.03 };
const POST = { radius: 0.02, inset: 0.04 };
const RECORDER = [0.4, 0.3, 0.12];
const MAST = { radius: 0.025, gap: 0.04, clearance: 0.05 };
const MONITOR = { thickness: 0.035, screenInset: 0.02, screen: 0.004 };
const MONITOR_SIZES = Object.freeze({ 1: [0.62, 0.4], 2: [0.34, 0.24] }); // [width, height] of each monitor on the mast

export const meta = {
  id: "monitor-cart",
  name: "Monitor cart",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "monitor", "cart", "video village", "previs", "set", "trolley"],
  description: "A rolling video-village cart: a 70 x 55 cm deck on four swivel casters, two posts carrying an equipment shelf with a recorder box, and a mast reaching up behind one large monitor or two small ones facing -Y. The height is the top of the monitor (1.5 m by default).",
  params: { height: { default: 1.5, min: 1.2, max: 1.8, unit: "m" }, monitors: { default: 1, options: [1, 2] } },
  size: (p) => [DECK.size[0], DECK.size[1], p.height],
};

export const variants = {
  default: { params: {}, requests: ["a monitor cart", "a rolling video village cart with a monitor", "a film monitor trolley on casters"] },
  twin: { params: { monitors: 2 }, requests: ["a monitor cart with two monitors", "a video village cart with twin small monitors"] },
  tall: { params: { height: 1.8 }, requests: ["a tall monitor cart, 1.8 m", "a rolling cart with a monitor up high"] },
};

export const build = (input) => assemble(meta, input, (k, { height, monitors }) => {
  const [dw, dd, dt] = DECK.size, deckZ = CASTER.height, deckTop = deckZ + dt, [mw, mh] = MONITOR_SIZES[monitors];
  const postX = dw / 2 - POST.inset, backY = dd / 2 - POST.inset, mastY = backY, monitorY = mastY - MAST.radius - MONITOR.thickness / 2 - MAST.gap, monitorZ = height - mh;
  const screenOf = (x, name) => [
    k.box(`${name} body`, { at: [x, monitorY, monitorZ], size: [mw, MONITOR.thickness, mh], mat: "black" }),
    k.box(`${name} screen`, { at: [x, monitorY - MONITOR.thickness / 2 - MONITOR.screen / 2, monitorZ + MONITOR.screenInset], size: [mw - 2 * MONITOR.screenInset, MONITOR.screen, mh - 2 * MONITOR.screenInset], mat: "display" }),
  ];
  const offsets = monitors === 1 ? [0] : [-1, 1].map((s) => s * (mw / 2 + 0.01));
  return [
    casters(k, { positions: [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [sx * (dw / 2 - DECK.inset[0]), sy * (dd / 2 - DECK.inset[1])])) }),
    k.box("Deck", { at: [0, 0, deckZ], size: DECK.size, mat: "steel" }),
    k.group("Frame",
      ...[-1, 1].map((s) => k.cyl("Post", { at: [s * postX, backY, deckTop], r: POST.radius, h: SHELF.z - deckTop, mat: "steel" })),
      k.box("Shelf", { at: [0, 0, SHELF.z], size: [dw, dd, SHELF.thickness], mat: "steel" }),
      k.cyl("Mast", { at: [0, mastY, SHELF.z + SHELF.thickness], r: MAST.radius, h: height - MAST.clearance - SHELF.z - SHELF.thickness, mat: "chrome" })),
    k.box("Recorder", { at: [0, -dd / 6, SHELF.z + SHELF.thickness], size: RECORDER, mat: "castIron" }),
    k.group("Monitors", ...offsets.flatMap((x, i) => screenOf(x, monitors === 1 ? "Monitor" : `Monitor ${i + 1}`))),
  ];
});
