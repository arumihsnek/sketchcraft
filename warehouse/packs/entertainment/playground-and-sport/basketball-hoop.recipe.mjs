import { assemble } from "../../../kit/model.mjs";
import { BASKETBALL } from "../../../kit/dimensions.mjs";

const [BOARD_W, BOARD_H] = BASKETBALL.backboard;
const BOARD = { thickness: 0.04, y: -1.1, target: [0.59, 0.45], line: 0.05 };
const POLE = { size: 0.15, arm: 0.1, armAbove: 0.4 }; // the arm runs at this height above the rim, over the board's middle
const FOOT = { size: 0.4, thickness: 0.04 };
const RIM = { tube: 0.01, bracket: [0.2, 0.15, 0.03] };
const NET = { height: 0.4, foot: 0.12 };
const RIM_MAJOR = BASKETBALL.rimDiameter / 2 + RIM.tube;
const RIM_Y = BOARD.y - BOARD.thickness / 2 - BASKETBALL.rimReach - RIM_MAJOR;
const POLE_FINISHES = ["steel", "castIron", "carBlue"];

export const meta = {
  id: "basketball-hoop",
  name: "Basketball hoop",
  category: "Entertainment",
  pack: "Playground and sport",
  tags: ["sport", "basketball", "hoop", "backboard", "court", "playground", "outdoor"],
  description: "A ground-mounted basketball hoop: a square steel pole on a base plate, an arm reaching toward -Y to a 1.83 x 1.07 m backboard with a target square, a 45.7 cm rim and a net. The rim is 3.05 m (10 ft) high by default and can be lowered for children.",
  params: {
    height: { default: BASKETBALL.rimHeight, min: 2.1, max: BASKETBALL.rimHeight, unit: "m" },
    board: { default: "glass", options: ["glass", "white"] },
    pole: { default: "steel", options: POLE_FINISHES },
  },
  size: (p) => [BOARD_W, FOOT.size / 2 - RIM_Y + RIM_MAJOR + RIM.tube, p.height - BASKETBALL.boardBottom + BOARD_H],
};

export const variants = {
  default: { params: {}, requests: ["a basketball hoop", "a basketball backboard, rim and net on a pole, 3.05 m", "a regulation outdoor basketball hoop"] },
  youth: { params: { height: 2.44, board: "white", pole: "carBlue" }, requests: ["a youth basketball hoop, 2.44 m", "a lower basketball hoop for kids with a blue pole"] },
  mini: { params: { height: 2.1, pole: "castIron" }, requests: ["a low basketball hoop for small children", "a 2.1 m basketball goal on a black pole"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, board, pole }) => {
  const boardZ = H - BASKETBALL.boardBottom, armZ = H + POLE.armAbove, front = -POLE.size / 2, boardBack = BOARD.y + BOARD.thickness / 2;
  const [tw, th] = BOARD.target, lineZ = H, centre = [0, RIM_Y, H - RIM.tube];
  const mark = (name, at, size) => k.box(name, { at, size, mat: "white" });
  const markY = BOARD.y - BOARD.thickness / 2 - 0.002;
  return [
    k.box("Base plate", { at: [0, 0, 0], size: [FOOT.size, FOOT.size, FOOT.thickness], mat: "castIron" }),
    k.box("Pole", { at: [0, 0, 0], size: [POLE.size, POLE.size, armZ + POLE.arm], mat: pole }),
    k.box("Arm", { at: [0, (front + boardBack) / 2, armZ], size: [POLE.arm, boardBack - front, POLE.arm], mat: pole }),
    k.group("Backboard",
      k.box("Board", { at: [0, BOARD.y, boardZ], size: [BOARD_W, BOARD.thickness, BOARD_H], mat: board }),
      mark("Target bottom", [0, markY, lineZ], [tw, 0.004, BOARD.line / 2]),
      mark("Target top", [0, markY, lineZ + th - BOARD.line / 2], [tw, 0.004, BOARD.line / 2]),
      ...[-1, 1].map((s) => mark("Target side", [s * (tw / 2 - BOARD.line / 4), markY, lineZ], [BOARD.line / 2, 0.004, th]))),
    k.group("Rim",
      k.box("Bracket", { at: [0, BOARD.y - BOARD.thickness / 2 - RIM.bracket[1] / 2, H - RIM.bracket[2]], size: RIM.bracket, mat: "safetyOrange" }),
      k.torus("Ring", { at: centre, major: RIM_MAJOR, minor: RIM.tube, mat: "safetyOrange" }),
      k.frustum("Net", { at: [0, RIM_Y, H - RIM.tube - NET.height], r1: NET.foot, r2: RIM_MAJOR, h: NET.height, mat: "netting" })),
  ];
});
