import { assemble } from "../../../kit/model.mjs";

const POST = 0.08;
const FRAME = { thickness: 0.06, border: 0.04, height: 1.3, bottom: 0.8 };
const HEADER = { height: 0.18 };
const FACE_T = 0.006;
const ROUTES = [{ mat: "signalRed", row: 0.3, w: 0.012 }, { mat: "parkGreen", row: 0.55, w: 0.012 }, { mat: "accessBlue", row: 0.8, w: 0.012 }]; // each route: a fraction of the way up the map
const STOP_DOT = 0.035;

export const meta = {
  id: "map-board",
  name: "Transit map board",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "map", "route map", "info board", "wayfinding", "bus stop", "sign", "street"],
  description: "A free-standing route map board for a stop or platform: a framed white panel on two steel posts with a blue header band, three coloured route lines and their stops. 1 m wide, 2.1 m tall by default; the wide one is 1.6 m for a network map.",
  params: { width: { default: 1, min: 0.6, max: 2, unit: "m" } },
  size: (p) => [p.width, POST / 2 + FRAME.thickness / 2 + 3 * FACE_T, FRAME.bottom + FRAME.height],
};

export const variants = {
  default: { params: {}, requests: ["a transit map board", "a route map on two posts for a bus stop", "a framed station map sign, 1 m wide"] },
  narrow: { params: { width: 0.7 }, requests: ["a narrow transit map board", "a 70 cm route map sign on a post"] },
  wide: { params: { width: 1.6 }, requests: ["a wide network map board", "a big 1.6 m transit map for a platform"] },
};

export const build = (input) => assemble(meta, input, (k, { width }) => {
  const top = FRAME.bottom + FRAME.height, mapH = FRAME.height - 2 * FRAME.border - HEADER.height, mapW = width - 2 * FRAME.border;
  const mapBase = FRAME.bottom + FRAME.border, faceY = -FRAME.thickness / 2 - FACE_T / 2;
  const routeY = faceY - FACE_T;
  const stops = ROUTES.flatMap((r, i) => [0.2, 0.5, 0.8].map((f, j) => k.box(`Stop ${i + 1}.${j + 1}`, { at: [-mapW / 2 + f * mapW, routeY - FACE_T, mapBase + r.row * mapH - STOP_DOT / 2 + r.w / 2], size: [STOP_DOT, FACE_T, STOP_DOT], mat: "black" })));
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.box("Post", { at: [s * (width / 2 - 0.12), 0, 0], size: [POST, POST, top], mat: "steel" }))),
    k.box("Frame", { at: [0, 0, FRAME.bottom], size: [width, FRAME.thickness, FRAME.height], mat: "steel" }),
    k.box("Map", { at: [0, faceY, mapBase], size: [mapW, FACE_T, mapH], mat: "white" }),
    k.box("Header", { at: [0, faceY, FRAME.bottom + FRAME.height - FRAME.border - HEADER.height], size: [mapW, FACE_T, HEADER.height], mat: "accessBlue" }),
    k.group("Routes", ...ROUTES.map((r, i) => k.box(`Route ${i + 1}`, { at: [0, routeY, mapBase + r.row * mapH], size: [mapW - 0.1, FACE_T, r.w], mat: r.mat }))),
    k.group("Stops", ...stops),
  ];
});
