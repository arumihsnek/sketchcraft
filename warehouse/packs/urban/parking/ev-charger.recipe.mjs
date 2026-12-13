import { assemble } from "../../../kit/model.mjs";

const PEDESTAL = { width: 0.34, depth: 0.2, plinth: [0.42, 0.34, 0.1] };
const WALL = { width: 0.3, depth: 0.15 };
const FACE = { thickness: 0.012, screen: [0.2, 0.14], led: [0.2, 0.025], holster: [0.12, 0.2], connector: [0.05, 0.05, 0.2] };
const CONNECTOR_REACH = FACE.thickness * 2.5; // the connector stands this far out from the body's face
const COLOURS = { white: "paintedWhite", green: "parkGreen", black: "charcoal" };
const KINDS = ["pedestal", "wall"];

export const meta = {
  id: "ev-charger",
  name: "EV charger",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "ev charger", "electric vehicle", "charging station", "charger", "ev", "pedestal", "wall box"],
  description: "An electric-vehicle charger: a pedestal on a plinth (single or dual port, 1.4 m tall) or a wall box (back on y = 0, 50 cm tall), each face with a display, a green status light, and a holster holding a charging connector. The front faces -Y.",
  params: {
    kind: { default: "pedestal", options: KINDS },
    ports: { default: 1, min: 1, max: 2, unit: "ports" },
    colour: { default: "white", options: Object.keys(COLOURS) },
  },
  size: (p) => p.kind === "wall" ? [WALL.width, WALL.depth + CONNECTOR_REACH, 0.5] : [PEDESTAL.plinth[0], PEDESTAL.plinth[1], 1.4],
};

export const variants = {
  default: { params: {}, requests: ["an EV charger", "a pedestal electric vehicle charging station", "a car charging point"] },
  dual: { params: { ports: 2, colour: "green" }, requests: ["a dual port EV charging pedestal", "a two-car charging station in green"] },
  wall: { params: { kind: "wall", colour: "black" }, requests: ["a wall mounted EV charger", "a home garage EV wall box"] },
};

export const build = (input) => assemble(meta, input, (k, { kind, ports, colour }) => {
  const mat = COLOURS[colour], wall = kind === "wall";
  const body = wall ? { w: WALL.width, d: WALL.depth, h: 0.5, z: 0, y: WALL.depth / 2 } : { w: PEDESTAL.width, d: PEDESTAL.depth, h: 1.3, z: PEDESTAL.plinth[2], y: 0 };
  const face = (s) => {
    const frontY = body.y + s * (body.d / 2 + FACE.thickness / 2), h = body.h, base = body.z;
    const at = (share, size) => [0, frontY, base + h * share - size / 2];
    return k.group("Face",
      k.box("Display", { at: at(0.78, FACE.screen[1]), size: [FACE.screen[0], FACE.thickness, FACE.screen[1]], mat: "display" }),
      k.box("Status light", { at: at(0.58, FACE.led[1]), size: [FACE.led[0], FACE.thickness, FACE.led[1]], mat: "leafLight" }),
      k.box("Holster", { at: at(0.38, FACE.holster[1]), size: [FACE.holster[0], FACE.thickness * 2, FACE.holster[1]], mat: "black" }),
      k.box("Connector", { at: [0, frontY + s * FACE.thickness * 1.5, base + h * 0.38 - FACE.connector[2] / 2], size: [FACE.connector[0], FACE.thickness, FACE.connector[2]], mat: "castIron" }));
  };
  return [
    ...(wall ? [] : [k.box("Plinth", { at: [0, 0, 0], size: PEDESTAL.plinth, mat: "castIron" })]),
    k.box("Body", { at: [0, body.y, body.z], size: [body.w, body.d, body.h], mat }),
    face(-1),
    ...(ports === 2 && !wall ? [face(1)] : []),
  ];
});
