import { armReach, figure, personRecipe, POSES } from "../../../kit/figures.mjs";

const PUSH = { arms: { L: [30, 62], R: [30, 62] } }; // both hands forward on the handle
const STROLLER = { width: 0.56, handle: [0.46, 0.03], wheelbase: 0.78, rearR: 0.12, frontR: 0.09, wheelW: 0.03, frame: 0.03, seat: [0.4, 0.5, 0.22], seatZ: 0.42, canopy: [0.46, 0.5, 0.04], canopyZ: 0.88, canopyTilt: 20, canopyBack: 0.12 };
const FABRIC_COLOURS = ["postalBlue", "clothTeal", "signalRed", "charcoal", "clothMustard", "parkGreen"];
const BACK = 0.2514; // how far a walker's trailing foot and arm reach behind the middle (a fraction of the height)

export const { meta, variants, build } = personRecipe({
  id: "pushing-stroller", name: "Pushing a stroller", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "stroller", "pram", "pushchair", "parent", "baby", "previs"],
  description: "A stylised low-poly adult pushing a baby stroller (0.56 m wide, 0.78 m wheelbase, a hooded seat; the fabric colour is an option) with both hands on the handle. 1.75 m by default, facing -Y, feet and wheels on z = 0. About 300 faces, no likeness or brand.",
  defaults: { top: "clothPlum", bottom: "charcoal", skin: "skinFair", hair: "hairBrown" },
  extraParams: { fabric: { default: "postalBlue", options: FABRIC_COLOURS } },
  size: (p) => [Math.max(0.3234 * p.height, STROLLER.width), armReach(p.height, { arm: PUSH.arms.R }) + STROLLER.wheelbase + STROLLER.frontR + BACK * p.height, 0.9709 * p.height],
  variants: {
    default: { params: {}, requests: ["a person pushing a stroller", "a parent with a baby pram", "someone pushing a pushchair"] },
    red: { params: { fabric: "signalRed", top: "clothTeal", bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack", height: 1.66 }, requests: ["a parent pushing a red stroller", "a 1.66 m person with a red pram"] },
    grey: { params: { fabric: "charcoal", top: "white", bottom: "black", skin: "skinTan", hair: "hairGrey", height: 1.82 }, requests: ["a tall parent pushing a grey stroller", "a 1.82 m person with a pushchair"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...POSES.walk, ...PUSH,
    props: ({ hands }) => {
      const [, hy, hz] = hands.R, S = STROLLER, frontY = hy - S.wheelbase, mat = p.fabric;
      const side = (x, name, from, to, t) => k.beam(name, { across: "x", c: x, width: t, from, to, t, mat: "steel" });
      const wheels = [[-1, hy - 0.05, S.rearR, "Rear"], [1, frontY, S.frontR, "Front"]].flatMap(([, y, r, label]) => [-1, 1].map((sx) => k.cyl(`${label} wheel ${sx < 0 ? "L" : "R"}`, { at: [sx * (S.width / 2 - S.wheelW / 2) - S.wheelW / 2, y, r], r, h: S.wheelW, axis: "x", mat: "rubber" })));
      return [k.group("Stroller",
        k.box("Handle", { at: [0, hy, hz - S.handle[1] / 2], size: [S.handle[0], S.handle[1], S.handle[1]], mat: "black" }),
        k.group("Frame", ...[-1, 1].flatMap((sx) => [side(sx * (S.width / 2 - S.frame), `Side ${sx < 0 ? "L" : "R"}`, [hy, hz], [frontY, S.frontR + S.seatZ - 0.1], S.frame), side(sx * (S.width / 2 - S.frame), `Leg ${sx < 0 ? "L" : "R"}`, [hy - 0.2, S.seatZ - 0.1], [hy - 0.05, S.rearR], S.frame)])),
        k.group("Wheels", ...wheels),
        k.box("Seat", { at: [0, hy - S.wheelbase / 2 - 0.05, S.seatZ], size: S.seat, mat }),
        k.box("Hood", { at: [0, hy - S.wheelbase / 2 - 0.1, S.canopyZ - S.canopy[2]], size: S.canopy, mat, rot: { center: [0, hy - S.wheelbase / 2 - 0.1, S.canopyZ], axis: [1, 0, 0], angle: S.canopyTilt } }))];
    },
  })],
});
