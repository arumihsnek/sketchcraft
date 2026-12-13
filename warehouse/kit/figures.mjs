// Scale figures for architecture and previs: simple stylised low-poly people built from boxes, beams and a few octagon prisms.
// Every size is a fraction of the figure's height (dimensions.mjs PERSON, SHOE, FIGURE), so one set of proportions scales from a
// child to a tall adult. A figure faces -Y with its feet on z = 0 at `at`; a pose is the angle of each limb segment in the side
// view (0 = hanging straight down, positive swings forward toward -Y, 90 = horizontal forward, 180 = straight up).
// Generic: no faces, no likeness, no logos.
import { assemble } from "./model.mjs";
import { polygonOutline } from "./plants.mjs";
import { CLOTHING_COLOURS, FIGURE, HAIR_COLOURS, HELD, PEOPLE_HEIGHT, PERSON, SEATS, SHOE, SKIN_TONES, TROUSER_COLOURS } from "./dimensions.mjs";

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const FLAT = [0, 0];
const EPSILON = 1e-9;
const HAND_WIDTH = 1.1; // a hand is this much wider than the arm

/** the point reached from [y, z] by a segment of length `len` at `angle` (0 = down, positive = forward, toward -Y) */
const stepFrom = ([y, z], len, angle) => [y - len * Math.sin(rad(angle)), z - len * Math.cos(rad(angle))];

/** a side-view point [y, z] leaned forward (toward -Y) by `lean` degrees about the hip [0, hipZ] */
const leaned = ([y, z], hipZ, lean) => [y * Math.cos(rad(lean)) - (z - hipZ) * Math.sin(rad(lean)), hipZ + y * Math.sin(rad(lean)) + (z - hipZ) * Math.cos(rad(lean))];

const proportions = (kid) => (kid ? PERSON.child : PERSON.adult);

/** how far a figure's arm sits from its middle, as a fraction of its height */
export const armCentre = (kid = false) => (proportions(kid).shoulderW + proportions(kid).armW) / 2;

/** thigh and calf lengths of a figure of height H, and its shoe height: the leg from hip joint to sole is split by FIGURE.thighShare */
const legLengths = (P, H) => {
  const shoe = H * SHOE.height, leg = H * P.hip - shoe, thigh = leg * FIGURE.thighShare;
  return { shoe, thigh, calf: leg - thigh };
};

/**
 * How a figure sits with its thighs on a seat `seat` high: the hip's height, and the [thigh, calf] angles. The thigh is level, or slopes
 * down a little (at most FIGURE.sit.maxDrop) when a straight calf can then reach the floor; a low seat bends the knee instead, and a seat
 * too high to reach from leaves the calf hanging. `thigh` fixes the thigh's angle (knees up on the floor); `forward` swings the calf
 * ahead of the knee (feet stretched out) instead of tucking it back.
 */
export function sitPose(H, { kid = false, seat, thigh: fixed, forward = false }) {
  const P = proportions(kid), { shoe, thigh, calf } = legLengths(P, H), hipZ = seat + (P.legW * H) / 2;
  const need = (hipZ - shoe - calf) / thigh; // the cosine of the thigh's angle if a straight calf is to touch the floor
  const a1 = fixed ?? (need <= 0 ? 90 : Math.max(90 - FIGURE.sit.maxDrop, deg(Math.acos(Math.min(1, need)))));
  const drop = hipZ - thigh * Math.cos(rad(a1)) - shoe; // how far the knee is above the floor, less the shoe
  const swing = drop >= calf - EPSILON ? 0 : deg(Math.acos(Math.max(0, drop) / calf));
  return { hipZ, legs: [a1, forward ? swing : -swing] };
}

/** how far the legs reach in front of the hip (the knee block or the toe, whichever is further) for [thigh, calf] angles: a leg at an angle in the side view */
export function legReach(H, { kid = false, legs }) {
  const P = proportions(kid), { thigh, calf } = legLengths(P, H), [a1, a2] = legs;
  const ankle = thigh * Math.sin(rad(a1)) + calf * Math.sin(rad(a2));
  return Math.max(ankle + H * SHOE.length * FIGURE.heelLift.toeFraction, thigh * Math.sin(rad(a1)) + (P.legW * H) / 2);
}

/** how far in front of the body the middle of a hand reaches with an arm at [upper, lower] angles */
export const armReach = (H, { kid = false, arm }) => {
  const P = proportions(kid);
  return H * (P.upperArm * Math.sin(rad(arm[0])) + (P.forearm + P.handSize / 2) * Math.sin(rad(arm[1])));
};

/** how far a figure's body stands behind the hip when leaned forward by `lean` degrees (negative leans back): the back of the torso or of the head */
const backReach = (P, lean) => Math.max(...[[P.torsoD / 2 / (P.shoulderW / P.hipW), -FIGURE.pelvis], [P.torsoD / 2, 1 - P.hip - P.head - P.neck], [P.headD / 2 + FIGURE.hairOver, 1 - P.hip - FIGURE.hairOver]]
  .map(([depth, up]) => depth * Math.cos(rad(lean)) - up * Math.sin(rad(lean))));

/**
 * The height of a figure sitting on a seat `seat` high, leaned by `lean` degrees (the hair's far corner rises as the head tips), from the
 * lowest point of its feet to the top of its head: the feet hang above the floor when the seat is too high for the legs to reach it.
 */
export const seatedHeight = (height, { kid = false, seat, lean = 0, legs }) => {
  const P = proportions(kid), { shoe, thigh, calf } = legLengths(P, height), hipZ = seat + (P.legW * height) / 2;
  const [a1, a2] = legs ?? sitPose(height, { kid, seat }).legs, footLift = Math.max(0, hipZ - thigh * Math.cos(rad(a1)) - calf * Math.cos(rad(a2)) - shoe);
  return hipZ + height * ((1 - P.hip) * Math.cos(rad(lean)) + (P.headD / 2 + FIGURE.hairOver) * Math.abs(Math.sin(rad(lean)))) - footLift;
};

/**
 * The `size` of a seated person recipe: width from `width` (a one-metre figure), depth from the legs' reach and the back, and the head's
 * height over the `seat` param (or `fixedSeat`). `pose` = { thigh, forward } passes to sitPose, `legs` fixes the leg angles instead,
 * `lean` is the body's tip, `behind` is a fraction of the height the arms reach behind the back and `forward(H)` is how far
 * a held thing reaches in front of the body (when that is further than the legs).
 */
export const seatedSize = (width, { kid = false, fixedSeat, pose, legs, lean = 0, behind = 0, forward = () => 0 } = {}) => (p) => {
  const seat = p.seat ?? fixedSeat, H = p.height, angles = legs ?? sitPose(H, { kid, seat, ...pose }).legs;
  return [width * H, Math.max(legReach(H, { kid, legs: angles }), forward(H)) + Math.max(backReach(proportions(kid), lean), behind) * H, seatedHeight(H, { kid, seat, lean, legs: angles })];
};

/**
 * One figure. o: H (height, metres), kid, at [x, y], facing (degrees about z), name, skin, hair, top, bottom, shoes (palette names),
 * sleeves ("short" | "long"), legwear ("long" | "shorts"), skirt, longHair, lean (forward, degrees),
 * arms { L, R } = [upper, lower] angles, legs { L, R } = [thigh, calf] angles (default straight),
 * seat (a seat height the thighs rest on, forward) with `pose` for sitPose's options, hipZ (the hip's height when the legs do not hold the figure up),
 * props (ctx => parts) where ctx = { u, hands: { L, R } (each [x, y, z]), hipZ }.
 */
export function figure(k, o) {
  const { H, kid = false, at = FLAT, facing = 0, name = "Person", skin, hair, top, bottom, shoes = "black", sleeves = "short", legwear = "long", skirt = false, longHair = false, lean = 0, seat, props } = o;
  const P = proportions(kid), u = (f) => f * H, [ax, ay] = at;
  const shoeH = u(SHOE.height), shoeL = u(SHOE.length), shoeW = u(SHOE.width);
  const { thigh, calf } = legLengths(P, H);
  const hang = ([a1, a2]) => thigh * Math.cos(rad(a1)) + calf * Math.cos(rad(a2)); // how far the ankle hangs below the hip
  let legs = { L: FLAT, R: FLAT, ...o.legs }, hipZ = o.hipZ;
  if (seat != null) {
    const pose = sitPose(H, { kid, seat, ...o.pose });
    hipZ = pose.hipZ;
    legs = { L: pose.legs, R: pose.legs, ...o.legs };
  }
  hipZ ??= shoeH + Math.max(hang(legs.L), hang(legs.R));
  const topZ = H + hipZ - u(P.hip); // the top of the head: the whole upper body rides on the hip, so a sitter is shorter than a stander
  const shoulderZ = topZ - u(P.head) - u(P.neck), armAngles = { L: FLAT, R: FLAT, ...o.arms };

  const box = (n, { x = 0, y = 0, z, size, mat, rot }) => k.box(n, { at: [ax + x, ay + y, z], size, mat, rot });
  /** a two-segment limb hanging from [y, z] at x: a beam per segment and a block at a sharp bend; returns { part, joint, end } */
  const limb = (n, { x, from, lens, angles, thick, mats }) => {
    const joint = stepFrom(from, lens[0], angles[0]), end = stepFrom(joint, lens[1], angles[1]);
    const seg = (label, a, b, t, mat) => k.beam(label, { across: "x", c: ax + x, width: t, from: [ay + a[0], a[1]], to: [ay + b[0], b[1]], t, mat });
    const bend = Math.abs(angles[0] - angles[1]) > FIGURE.jointFor ? [box("Joint", { x, y: joint[0], z: joint[1] - thick[0] / 2, size: [thick[0], thick[0], thick[0]], mat: mats[1] })] : [];
    return { part: [seg("Upper", from, joint, thick[0], mats[0]), seg("Lower", joint, end, thick[1], mats[1]), ...bend], joint, end };
  };

  const bare = legwear === "shorts" || skirt;
  const legX = u(P.hipW) / 2 - u(P.legW) / 2;
  const legSide = (s, key) => {
    const l = limb(`${key} leg`, { x: s * legX, from: [0, hipZ], lens: [thigh, calf], angles: legs[key], thick: [u(P.legW), u(P.calfW)], mats: [skirt ? skin : bottom, bare ? skin : bottom] });
    const [ankleY, ankleZ] = l.end, lift = Math.max(0, ankleZ - shoeH), reach = shoeL * FIGURE.heelLift.toeFraction;
    const pitch = deg(Math.asin(Math.min(1, lift / reach)));
    const raised = pitch > FIGURE.heelLift.maxPitch || (pitch > 1 && seat != null), tilted = pitch > 1 && !raised;
    const toeY = ankleY - reach * (tilted ? Math.cos(rad(pitch)) : 1);
    const turn = tilted ? { rot: { center: [ax + s * legX, ay + toeY, 0], axis: [1, 0, 0], angle: pitch } } : {};
    return k.group(`${key} leg`, ...l.part, box("Shoe", { x: s * legX, y: toeY + shoeL / 2, z: raised ? lift : 0, size: [shoeW, shoeL, shoeH], mat: shoes, ...turn }));
  };

  const armX = u(P.shoulderW) / 2 + u(P.armW) / 2, hs = u(P.handSize), hands = {};
  const armSide = (s, key) => {
    const a = limb(`${key} arm`, { x: s * armX, from: [0, shoulderZ - u(P.armW) / 2], lens: [u(P.upperArm), u(P.forearm)], angles: armAngles[key], thick: [u(P.armW), u(P.armW)], mats: [top, sleeves === "long" ? top : skin] });
    const hand = stepFrom(a.end, hs / 2, armAngles[key][1]), [hy, hz] = leaned(hand, hipZ, lean);
    hands[key] = [ax + s * armX, ay + hy, hz];
    return k.group(`${key} arm`, ...a.part, box("Hand", { x: s * armX, y: hand[0], z: hand[1] - hs / 2, size: [u(P.armW) * HAND_WIDTH, hs, hs], mat: skin }));
  };

  const headH = u(P.head), headW = u(P.headW), headD = u(P.headD), headBase = topZ - headH, over = u(FIGURE.hairOver);
  const octagon = (w, d, [x, y] = [0, 0]) => polygonOutline(w / 2, [ax + x, ay + y]).map(([px, py]) => [px, ay + y + ((py - ay - y) * d) / w]);
  const capH = headH * FIGURE.hairCap, [noseW, noseD, noseH] = FIGURE.nose.map(u);
  const torsoBase = hipZ - u(FIGURE.pelvis), flare = P.shoulderW / P.hipW;
  const trunk = [
    k.plan("Torso", { points: rectOutline(u(P.hipW), u(P.torsoD) / flare, ax, ay), z: torsoBase, h: shoulderZ - torsoBase, taper: flare, mat: top }),
    box("Neck", { z: shoulderZ - u(FIGURE.torsoReach), size: [u(FIGURE.neckW), u(FIGURE.neckW), u(P.neck) + headH * FIGURE.neckIntoHead + u(FIGURE.torsoReach)], mat: skin }),
    k.plan("Head", { points: octagon(headW / FIGURE.headTaper, headD / FIGURE.headTaper), z: headBase, h: headH - over, taper: FIGURE.headTaper, mat: skin }),
    box("Nose", { y: -headD / 2 - noseD / 2 + noseD * FIGURE.noseSunk, z: headBase + headH * FIGURE.noseHeight, size: [noseW, noseD, noseH], mat: skin }),
    k.plan("Hair", { points: octagon(headW + 2 * over, headD + 2 * over), z: topZ - capH, h: capH, mat: hair }),
    ...(longHair ? [box("Hair back", { y: headD / 2 + u(FIGURE.longHair.depth) / 2, z: topZ - headH * FIGURE.longHair.drop, size: [headW + 2 * over, u(FIGURE.longHair.depth), headH * FIGURE.longHair.drop - capH * FIGURE.hairTuck], mat: hair })] : []),
    armSide(-1, "L"), armSide(1, "R"),
  ];
  const body = k.turned("Upper body", { center: [ax, ay, hipZ], axis: [1, 0, 0], angle: lean }, ...trunk);
  const skirtParts = !skirt ? [] : [k.plan("Skirt", { points: rectOutline(u(P.hipW) * FIGURE.skirt.wide, u(P.torsoD) * FIGURE.skirt.depth, ax, ay), z: hipZ - u(FIGURE.skirt.reach), h: u(FIGURE.skirt.reach) + u(FIGURE.pelvis), taper: FIGURE.skirt.narrow, mat: top })];
  const extra = props ? props({ u, hands, hipZ }) : [];
  return k.turned(name, { center: [ax, ay, 0], axis: [0, 0, 1], angle: facing }, legSide(-1, "L"), legSide(1, "R"), ...skirtParts, body, ...extra);
}

/** a rectangle's corners [[x, y]] about (cx, cy) */
const rectOutline = (w, d, cx, cy) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + (a * w) / 2, cy + (b * d) / 2]);

/** a flat thing held at a hand (a phone, a book): its middle `lift` above the hand, tipped back `tilt` degrees about X */
export const held = (k, name, { hand: [x, y, z], size, mat, lift = 0, tilt = 0 }) => k.box(name, {
  at: [x, y, z + lift - size[2] / 2], size, mat, ...(tilt ? { rot: { center: [x, y, z + lift], axis: [1, 0, 0], angle: tilt } } : {}),
});

/** a bag hanging from a hand by its handle: `size` = [width, depth, height] of the bag, its top one handle-length below the hand */
export const carried = (k, name, { hand: [x, y, z], size, mat, handleMat = mat }) => k.group(name,
  k.box("Handle", { at: [x, y, z - HELD.handle], size: [HELD.handleT, HELD.handleT, HELD.handle], mat: handleMat }),
  k.box("Bag", { at: [x, y, z - HELD.handle - size[2]], size, mat }));

/** poses shared by the walking and running models: { legs, arms, lean } for `figure`; `swapSides` gives the mirror image (the other foot forward) */
export const POSES = Object.freeze({
  walk: { legs: { L: [20, 20], R: [-14, -40] }, arms: { L: [-20, -12], R: [22, 40] } },
  jog: { lean: 8, legs: { L: [48, 8], R: [-30, -85] }, arms: { L: [-35, 30], R: [45, 100] } },
});
export const swapSides = ({ legs, arms, ...rest }) => ({ ...rest, legs: { L: legs.R, R: legs.L }, arms: { L: arms.R, R: arms.L } });

/** the colour and height params every person shares */
export const personParams = ({ kid = false, height, top, bottom, skin = "skinTan", hair = "hairBrown" }) => {
  const range = kid ? PEOPLE_HEIGHT.child : PEOPLE_HEIGHT.adult;
  return {
    height: { default: height ?? range.default, min: range.min, max: range.max, unit: "m" },
    top: { default: top, options: CLOTHING_COLOURS }, bottom: { default: bottom, options: TROUSER_COLOURS },
    skin: { default: skin, options: SKIN_TONES }, hair: { default: hair, options: HAIR_COLOURS },
  };
};

/** the `seat` param a sitting figure takes: the height of the seat its thighs rest on, so it drops onto a chair or bench of that height */
export const seatParam = (fallback = SEATS.chair) => ({ seat: { default: fallback, min: SEATS.min, max: SEATS.max, unit: "m" } });

/** the outfit options a figure takes from the resolved params */
export const outfit = (p, kid = false) => ({ H: p.height, kid, skin: p.skin, hair: p.hair, top: p.top, bottom: p.bottom });

/**
 * A whole person recipe: `meta` fields (id, name, pack, tags, description), the colour defaults, `unit` ([width, depth, height] for a figure one
 * metre tall: everything scales with the height) or a `size(params)` of its own, the variants and `parts(k, params, outfit)`, which returns the figures.
 */
export function personRecipe({ id, name, pack, tags, description, kid = false, defaults, unit, size, variants, parts, extraParams = {} }) {
  const meta = {
    id, name, category: "People", pack, tags, description,
    params: { ...personParams({ kid, ...defaults }), ...extraParams },
    size: size ?? ((p) => unit.map((v) => v * p.height)),
  };
  const build = (input) => assemble(meta, input, (k, p) => parts(k, p, outfit(p, kid)));
  return { meta, variants, build };
}
