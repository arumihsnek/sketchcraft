import { assemble } from "../../../kit/model.mjs";
import { LIFE_RING } from "../../../kit/dimensions.mjs";
import { TORUS_TUBE_SEGMENTS } from "../../../kit/shapes.mjs";

const MAJOR = (LIFE_RING.outer + LIFE_RING.inner) / 2, MINOR = (LIFE_RING.outer - LIFE_RING.inner) / 2;
const BAND = { sweep: 38, grow: 0.004 }; // each white band spans this many degrees, a hair proud of the ring
const FLAT_HEIGHT = 2 * (MINOR + BAND.grow) * Math.cos(Math.PI / TORUS_TUBE_SEGMENTS); // the ring lying down is as tall as its tube is wide across the flats
const POST = { size: 0.1, height: 1.7, gap: 0.01 };
const RING_Z = 1.05; // the ring's middle above the ground when hung
const ARM = { size: 0.04, length: 0.14 };
const FACING_Y = [0, 1, 0];
const RING_COLOURS = ["safetyOrange", "signalRed"];

export const meta = {
  id: "life-ring",
  name: "Life ring",
  category: "Transportation",
  pack: "Boats",
  tags: ["life ring", "ring buoy", "lifebuoy", "safety", "dock", "marina", "previs"],
  description: "A life ring (ring buoy): a 72 cm ring, 44 cm across the hole, with four white reflective bands. By default it hangs on two hooks on a 1.7 m white post (the ring faces -Y, the post's foot on z = 0); the flat variant lies on the ground. Nothing below z = 0.",
  params: { color: { default: "safetyOrange", options: RING_COLOURS }, mount: { default: "post", options: ["post", "flat"] } },
  size: (p) => (p.mount === "post" ? [2 * LIFE_RING.outer, POST.size + POST.gap + 2 * MINOR, POST.height] : [2 * LIFE_RING.outer, 2 * LIFE_RING.outer, FLAT_HEIGHT]),
};

export const variants = {
  default: { params: {}, requests: ["a life ring", "an orange life ring on a post", "a lifebuoy hung on a dock post"] },
  red: { params: { color: "signalRed" }, requests: ["a red ring buoy on a post", "a red life ring for a pier"] },
  flat: { params: { mount: "flat" }, requests: ["a life ring lying on the ground", "an orange ring buoy lying flat"] },
};

export const build = (input) => assemble(meta, input, (k, { color, mount }) => {
  const hung = mount === "post", centre = hung ? [0, -(POST.size / 2 + POST.gap + MINOR), RING_Z] : [0, 0, FLAT_HEIGHT / 2], normal = hung ? FACING_Y : [0, 0, 1];
  const ring = k.group("Ring",
    k.torus("Body", { at: centre, major: MAJOR, minor: MINOR, normal, mat: color }),
    ...Array.from({ length: LIFE_RING.bands }, (_, i) => k.torus(`Band ${i + 1}`, { at: centre, major: MAJOR, minor: MINOR + BAND.grow, normal, sweep: BAND.sweep, mat: "white", rot: { center: centre, axis: normal, angle: (i * 360) / LIFE_RING.bands } })));
  if (!hung) return [ring];
  return [
    k.box("Post", { at: [0, 0, 0], size: [POST.size, POST.size, POST.height], mat: "white" }),
    k.group("Hooks", ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [s * 0.18, -POST.size / 2 - ARM.length / 2, RING_Z + MAJOR + MINOR - ARM.size], size: [ARM.size, ARM.length, ARM.size], mat: "steel" }))),
    ring,
  ];
});
