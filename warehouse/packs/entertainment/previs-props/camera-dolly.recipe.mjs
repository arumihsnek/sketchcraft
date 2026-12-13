import { assemble } from "../../../kit/model.mjs";

const RAIL = { gauge: 0.6, width: 0.04, height: 0.04 };
const SLEEPER = { length: 0.8, width: 0.1, height: 0.03, pitch: 0.5 };
const WHEEL = { radius: 0.07, width: 0.05, trackY: 0.38 };
const DECK = { size: [0.7, 1, 0.04] };
const COLUMN = { radius: 0.045, plate: [0.22, 0.22, 0.03], y: -0.2 };
const HANDLE = { y: 0.45, post: 0.03, height: 0.4, bar: 0.016 };
const SEAT = { post: 0.03, height: 0.3, size: [0.3, 0.3, 0.05], y: 0.2 };
const RAIL_TOP = SLEEPER.height + RAIL.height;
const DECK_Z = RAIL_TOP + 2 * WHEEL.radius + 0.0;

export const meta = {
  id: "camera-dolly",
  name: "Camera dolly on track",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "dolly", "track", "camera", "previs", "set", "movie"],
  description: "A camera dolly rolling on straight track: a 70 x 100 cm deck on four wheels sitting on two steel rails 60 cm apart, on timber sleepers every 50 cm, with a camera riser column and a push bar at the back; an optional operator seat. The track runs along Y (4 m by default).",
  params: {
    length: { default: 4, min: 2, max: 8, unit: "m" },
    riser: { default: 0.6, min: 0.3, max: 0.9, unit: "m" },
    seat: { default: "none", options: ["none", "operator"] },
  },
  size: (p) => [SLEEPER.length, p.length, DECK_Z + DECK.size[2] + p.riser + COLUMN.plate[2]],
};

export const variants = {
  default: { params: {}, requests: ["a camera dolly on track", "a film dolly on 4 m of track", "a dolly and rails for a tracking shot"] },
  short: { params: { length: 2.4, riser: 0.4 }, requests: ["a short camera dolly track, 2.4 m", "a small film dolly with a low riser"] },
  seat: { params: { length: 6, seat: "operator" }, requests: ["a long camera dolly with an operator seat", "a 6 m dolly track with a seat for the operator"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, riser, seat }) => {
  const count = Math.round(L / SLEEPER.pitch) + 1, step = (L - SLEEPER.width) / (count - 1), deckTop = DECK_Z + DECK.size[2];
  const wheels = [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [sx * RAIL.gauge / 2, sy * WHEEL.trackY]));
  return [
    k.group("Track",
      k.slats("Sleepers", { at: [0, -L / 2 + SLEEPER.width / 2, 0], size: [SLEEPER.length, SLEEPER.width, SLEEPER.height], count, pitch: [0, step, 0], mat: "pine" }),
      ...[-1, 1].map((s) => k.box("Rail", { at: [s * RAIL.gauge / 2, 0, SLEEPER.height], size: [RAIL.width, L, RAIL.height], mat: "steel" }))),
    k.group("Dolly",
      k.group("Wheels", ...wheels.map(([x, y]) => k.cyl("Wheel", { at: [x - WHEEL.width / 2, y, RAIL_TOP], r: WHEEL.radius, h: WHEEL.width, axis: "x", mat: "black" }))),
      k.box("Deck", { at: [0, 0, DECK_Z], size: DECK.size, mat: "castIron" }),
      k.cyl("Riser", { at: [0, COLUMN.y, deckTop], r: COLUMN.radius, h: riser, mat: "chrome" }),
      k.box("Camera plate", { at: [0, COLUMN.y, deckTop + riser], size: COLUMN.plate, mat: "steel" }),
      k.group("Push bar",
        ...[-1, 1].map((s) => k.box("Post", { at: [s * (DECK.size[0] / 2 - HANDLE.post), HANDLE.y, deckTop], size: [HANDLE.post, HANDLE.post, HANDLE.height], mat: "steel" })),
        k.cyl("Bar", { at: [-DECK.size[0] / 2 + HANDLE.post / 2, HANDLE.y + HANDLE.post / 2, deckTop + HANDLE.height - HANDLE.bar], r: HANDLE.bar, h: DECK.size[0] - HANDLE.post, axis: "x", mat: "rubber" })),
      ...(seat === "operator" ? [k.group("Operator seat",
        k.cyl("Post", { at: [0, SEAT.y, deckTop], r: SEAT.post, h: SEAT.height, mat: "steel" }),
        k.cushion("Seat", { at: [0, SEAT.y, deckTop + SEAT.height], size: SEAT.size, mat: "black" }))] : [])),
  ];
});
