import { assemble } from "../../../kit/model.mjs";
import { PLAY_COLOURS } from "../../../kit/dimensions.mjs";
import { TORUS_TUBE_SEGMENTS } from "../../../kit/shapes.mjs";

const TUBE = 0.02; // radius of every bar
const HOOPS = 4; // half hoops over the top, each turned 180 / HOOPS degrees from the last
const LATITUDES = [30, 60]; // the rings between the ground ring and the top, as angles above the ground
const LIFT = TUBE * Math.cos(Math.PI / TORUS_TUBE_SEGMENTS); // the ring's centre height that rests its tube on z = 0
const UP = [0, 0, 1];

export const meta = {
  id: "climbing-dome",
  name: "Climbing dome",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["playground", "climbing dome", "climber", "jungle gym", "kids", "play", "park"],
  description: "A playground climbing dome: a steel-tube hemisphere of four crossing half hoops and three rings (the ground ring and two above it). 2.2 m across and 1.1 m tall by default; pick the colour of the tubes.",
  params: { radius: { default: 1.1, min: 0.7, max: 1.8, unit: "m" }, colour: { default: "carRed", options: PLAY_COLOURS } },
  size: (p) => [2 * (p.radius + TUBE), 2 * (p.radius + TUBE), p.radius + TUBE + LIFT],
};

export const variants = {
  default: { params: {}, requests: ["a climbing dome", "a playground climbing dome, 2.2 m across", "a hemisphere climber frame for kids"] },
  small: { params: { radius: 0.8, colour: "carYellow" }, requests: ["a small yellow climbing dome", "a toddler climbing dome, 1.6 m across"] },
  large: { params: { radius: 1.6, colour: "carBlue" }, requests: ["a large blue climbing dome", "a 3.2 m playground dome climber"] },
};

export const build = (input) => assemble(meta, input, (k, { radius: R, colour }) => {
  const ring = (name, angle) => k.torus(name, { at: [0, 0, LIFT + R * Math.sin((angle * Math.PI) / 180)], major: R * Math.cos((angle * Math.PI) / 180), minor: TUBE, mat: colour });
  return [
    k.group("Rings", ring("Ground ring", 0), ...LATITUDES.map((a) => ring(`Ring at ${a} degrees`, a))),
    k.group("Hoops", ...Array.from({ length: HOOPS }, (_, i) => k.torus(`Hoop ${i + 1}`, {
      at: [0, 0, LIFT], major: R, minor: TUBE, normal: [1, 0, 0], sweep: 180, mat: colour, rot: { center: [0, 0, LIFT], axis: UP, angle: (i * 180) / HOOPS },
    }))),
  ];
});
