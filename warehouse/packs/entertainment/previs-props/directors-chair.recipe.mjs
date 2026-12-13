import { assemble } from "../../../kit/model.mjs";

const WIDTH = 0.55, DEPTH = 0.45;
const POST = 0.03;
const BACK_ABOVE_SEAT = 0.45, ARM_ABOVE_SEAT = 0.22;
const ARM = { width: 0.05, thickness: 0.025 };
const CANVAS = { thickness: 0.012, seatInset: 0.1, band: 0.1, bands: [0.17, 0.32] }; // bands: how far above the seat each back band's foot stands
const BRACE = 0.025;
const RAIL = { height: 0.04, inset: 0.05 };
const FOOTREST_Z = 0.28;
const CANVAS_COLOURS = ["canvasTan", "canvasBlack", "signalRed", "parkGreen"];

export const meta = {
  id: "directors-chair",
  name: "Director's chair",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "director", "chair", "folding", "canvas", "previs", "set", "seating"],
  description: "A folding director's chair: a timber frame with crossed folding legs, arm rests, a canvas seat and two canvas back bands. 55 cm wide and 45 cm deep, with the seat 45 cm up by default (a tall bar-height version has a footrest). Pick the canvas colour.",
  params: {
    seat: { default: 0.45, min: 0.4, max: 0.8, unit: "m" },
    canvas: { default: "canvasBlack", options: CANVAS_COLOURS },
    footrest: { default: "none", options: ["none", "bars"] },
  },
  size: (p) => [WIDTH, DEPTH, p.seat + BACK_ABOVE_SEAT],
};

export const variants = {
  default: { params: {}, requests: ["a director's chair", "a folding director's chair with a black canvas seat", "a film director chair, 45 cm seat"] },
  tall: { params: { seat: 0.76, footrest: "bars", canvas: "canvasTan" }, requests: ["a tall director's chair with a footrest", "a bar-height director chair in tan canvas"] },
  red: { params: { canvas: "signalRed" }, requests: ["a red canvas director's chair", "a folding director chair with a red seat"] },
};

export const build = (input) => assemble(meta, input, (k, { seat, canvas, footrest }) => {
  const sideX = WIDTH / 2 - POST / 2, frontY = -(DEPTH / 2 - POST / 2), backY = -frontY, armZ = seat + ARM_ABOVE_SEAT, topZ = seat + BACK_ABOVE_SEAT;
  const brace = (side, flip) => k.beam("Cross brace", { across: "x", c: side * (sideX - POST), width: BRACE, from: [flip * (frontY + POST), 0.04], to: [-flip * (backY - POST), seat - RAIL.height - 0.01], t: BRACE, mat: "oak" });
  return [
    k.group("Frame",
      ...[-1, 1].flatMap((s) => [
        k.box("Front post", { at: [s * sideX, frontY, 0], size: [POST, POST, armZ], mat: "oak" }),
        k.box("Rear post", { at: [s * sideX, backY, 0], size: [POST, POST, topZ], mat: "oak" }),
        k.box("Arm rest", { at: [s * (WIDTH / 2 - ARM.width / 2), 0, armZ], size: [ARM.width, DEPTH - POST, ARM.thickness], mat: "oak" }),
        k.box("Seat rail", { at: [s * (WIDTH / 2 - RAIL.inset), 0, seat - RAIL.height], size: [POST, DEPTH - 2 * POST, RAIL.height], mat: "oak" }),
        brace(s, 1), brace(s, -1),
      ]),
      k.box("Top rail", { at: [0, backY, topZ - POST], size: [WIDTH, POST, POST], mat: "oak" }),
      ...(footrest === "bars" ? [-1, 1].map((s) => k.box("Footrest", { at: [0, s * frontY, FOOTREST_Z], size: [WIDTH - 2 * POST, POST, POST], mat: "oak" })) : [])),
    k.group("Canvas",
      k.box("Seat", { at: [0, 0, seat], size: [WIDTH - CANVAS.seatInset, DEPTH - 2 * POST, CANVAS.thickness], mat: canvas }),
      ...CANVAS.bands.map((rise) => k.box("Back band", { at: [0, backY, seat + rise], size: [WIDTH - CANVAS.seatInset, CANVAS.thickness, CANVAS.band], mat: canvas }))),
  ];
});
