import { assemble } from "../../../kit/model.mjs";

const PITCH = 0.7; // a docking post every 70 cm
const BASE = { width: 0.5, height: 0.03 };
const POST = { width: 0.14, depth: 0.2, height: 0.85, y: -0.08 };
const SLOT = { width: 0.06, height: 0.14, z: 0.55, t: 0.01 };
const LED = { width: 0.02, height: 0.12, z: 0.3, t: 0.005 };
const KIOSK = { width: 0.5, depth: 0.35, height: 1.5, screen: 0.3, screenHeight: 0.25, screenZ: 0.95, gap: 0.2 };
const dockLength = (p) => p.docks * PITCH;
const lengthOf = (p) => dockLength(p) + (p.kiosk === "kiosk" ? KIOSK.width + KIOSK.gap : 0);

export const meta = {
  id: "bike-share-dock",
  name: "Bike share dock",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "bike share", "dock", "bicycle", "docking station", "rental", "street"],
  description: "A bike-share docking station: a row of steel docking posts 70 cm apart on a low base, each with a lock slot and a green status light, and (for the station) a payment kiosk at one end. 5 posts by default.",
  params: { docks: { default: 5, min: 2, max: 12, unit: "docks" }, kiosk: { default: "kiosk", options: ["kiosk", "none"] } },
  size: (p) => [lengthOf(p), p.kiosk === "kiosk" ? Math.max(BASE.width, KIOSK.depth) : BASE.width, p.kiosk === "kiosk" ? KIOSK.height : POST.height],
};

export const variants = {
  default: { params: {}, requests: ["a bike share dock", "a bike share station with five docking posts and a kiosk", "a row of bike rental docks"] },
  small: { params: { docks: 3, kiosk: "none" }, requests: ["a small bike share dock with three posts", "three bicycle docking posts, no kiosk"] },
  big: { params: { docks: 10 }, requests: ["a big bike share station, ten docks", "a long bike docking station with a payment kiosk"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const len = lengthOf(p), x0 = -len / 2, withKiosk = p.kiosk === "kiosk";
  const dock = (i) => {
    const x = x0 + (i + 0.5) * PITCH;
    return k.group(`Dock ${i + 1}`,
      k.box("Post", { at: [x, POST.y, BASE.height], size: [POST.width, POST.depth, POST.height - BASE.height], mat: "stainless" }),
      k.box("Lock slot", { at: [x, POST.y - POST.depth / 2 - SLOT.t / 2, SLOT.z], size: [SLOT.width, SLOT.t, SLOT.height], mat: "black" }),
      k.box("Status light", { at: [x, POST.y - POST.depth / 2 - LED.t / 2, LED.z], size: [LED.width, LED.t, LED.height], mat: "lampGlow" }));
  };
  return [
    k.box("Base", { at: [x0 + dockLength(p) / 2, 0, 0], size: [dockLength(p), BASE.width, BASE.height], mat: "concrete" }),
    k.group("Docks", ...Array.from({ length: p.docks }, (_, i) => dock(i))),
    ...(withKiosk ? [k.group("Kiosk",
      k.box("Body", { at: [len / 2 - KIOSK.width / 2, 0, 0], size: [KIOSK.width, KIOSK.depth, KIOSK.height], mat: "postalBlue" }),
      k.box("Screen", { at: [len / 2 - KIOSK.width / 2, -KIOSK.depth / 2 - 0.005, KIOSK.screenZ], size: [KIOSK.screen, 0.01, KIOSK.screenHeight], mat: "display" }))] : []),
  ];
});
