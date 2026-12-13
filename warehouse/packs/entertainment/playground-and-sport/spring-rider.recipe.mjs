import { assemble } from "../../../kit/model.mjs";
import { PLAY_COLOURS } from "../../../kit/dimensions.mjs";

const BASE = { size: [0.5, 0.7, 0.04] };
const SPRING = { major: 0.09, minor: 0.012, coils: 7, segments: 12, tubeSegments: 4 };
const BODY = { size: [0.3, 0.7, 0.25], z: 0.45 };
const NECK = { from: [-0.25, 0.65], to: [-0.42, 0.97], t: 0.2 };
const HEAD = { size: [0.18, 0.3, 0.2], y: -0.52, z: 0.87 };
const EAR = { size: [0.04, 0.06, 0.1], x: 0.06 };
const SADDLE = { size: [0.24, 0.3, 0.05], y: 0.1 };
const HANDLE = { y: -0.3, z: 0.84, length: 0.44, radius: 0.015 };
const FOOT = { bar: 0.55, y: -0.05, z: 0.5, radius: 0.012, plate: [0.08, 0.14, 0.02], plateZ: 0.46 };
const TAIL = { to: [0.52, 0.42], from: [0.35, 0.68], t: 0.05 };

export const meta = {
  id: "spring-rider",
  name: "Spring rider",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "spring rider", "rocker", "kids", "play", "park", "toy"],
  description: "A playground spring rider: a generic pony-shaped body with saddle, handlebar, footrests and a tail on a steel coil spring and a base plate, 1.05 m tall. The pony's head points to -Y; pick its colour.",
  params: { colour: { default: "carRed", options: PLAY_COLOURS } },
  size: () => [FOOT.bar + FOOT.plate[0], Math.abs(HEAD.y) + HEAD.size[1] / 2 + TAIL.to[0] + TAIL.t / 2, HEAD.z + HEAD.size[2] + EAR.size[2]],
};

export const variants = {
  default: { params: {}, requests: ["a spring rider", "a playground spring rocker pony", "a kids' spring horse"] },
  blue: { params: { colour: "carBlue" }, requests: ["a blue spring rider", "a blue spring rocker for a playground"] },
  yellow: { params: { colour: "carYellow" }, requests: ["a yellow spring rider", "a bright yellow spring pony for a park"] },
};

export const build = (input) => assemble(meta, input, (k, { colour }) => {
  const springTop = BODY.z, pitch = (springTop - BASE.size[2] - 2 * SPRING.minor) / (SPRING.coils - 1);
  return [
    k.box("Base plate", { at: [0, 0, 0], size: BASE.size, mat: "steel" }),
    k.group("Spring", ...Array.from({ length: SPRING.coils }, (_, i) => k.torus(`Coil ${i + 1}`, { at: [0, 0, BASE.size[2] + SPRING.minor + i * pitch], major: SPRING.major, minor: SPRING.minor, segments: SPRING.segments, tubeSegments: SPRING.tubeSegments, mat: "steel" }))),
    k.group("Pony",
      k.box("Body", { at: [0, 0, BODY.z], size: BODY.size, mat: colour }),
      k.beam("Neck", { across: "x", c: 0, width: NECK.t, from: NECK.from, to: NECK.to, t: NECK.t, mat: colour }),
      k.box("Head", { at: [0, HEAD.y, HEAD.z], size: HEAD.size, mat: colour }),
      ...[-1, 1].map((s) => k.box("Ear", { at: [s * EAR.x, HEAD.y + HEAD.size[1] / 2 - EAR.size[1], HEAD.z + HEAD.size[2]], size: EAR.size, mat: colour })),
      k.beam("Tail", { across: "x", c: 0, width: TAIL.t, from: TAIL.from, to: TAIL.to, t: TAIL.t, mat: "black" }),
      k.cushion("Saddle", { at: [0, SADDLE.y, BODY.z + BODY.size[2]], size: SADDLE.size, mat: "black", rise: 0.015 })),
    k.group("Handles and footrests",
      k.cyl("Handlebar", { at: [-HANDLE.length / 2, HANDLE.y, HANDLE.z], r: HANDLE.radius, h: HANDLE.length, axis: "x", mat: "chrome" }),
      k.cyl("Foot bar", { at: [-FOOT.bar / 2, FOOT.y, FOOT.z], r: FOOT.radius, h: FOOT.bar, axis: "x", mat: "chrome" }),
      ...[-1, 1].map((s) => k.box("Footrest", { at: [s * (FOOT.bar / 2), FOOT.y, FOOT.plateZ], size: FOOT.plate, mat: "black" }))),
  ];
});
