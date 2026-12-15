import { assemble } from "../../../kit/model.mjs";
import { pot, potReach, SOIL_SLAB } from "../../../kit/plants.mjs";

// a saguaro's proportions as shares of its height
const SAGUARO = { trunk: 0.065, cap: 0.1, arm: 0.045, armCap: 0.04, reach: 0.3, lowArm: { z: 0.4, rise: 0.4 }, highArm: { z: 0.55, rise: 0.32 } };
const BARREL = { widthToHeight: 1.1, belly: 0.55, waist: 0.85, bloom: 0.12 }; // radius = widthToHeight / 2 of the height; the widest ring is at `belly` of the way up
const POT = { r1: 0.1, r2: 0.15, h: 0.22 };
const POT_LIFT = POT.h + SOIL_SLAB;

/** how far out and wide a cactus of this kind and height is: [half width x, half width y] */
const halfSpan = ({ kind, height, potted }) => {
  const own = kind === "barrel" ? [BARREL.widthToHeight * height / 2, BARREL.widthToHeight * height / 2] : [(SAGUARO.trunk + SAGUARO.reach) * height, SAGUARO.trunk * height];
  return potted ? own.map((v) => Math.max(v, potReach(POT.r2))) : own;
};

export const meta = {
  id: "cactus",
  name: "Cactus",
  category: "Landscape",
  pack: "Trees and plants",
  tags: ["cactus", "saguaro", "desert", "succulent", "plant", "garden", "xeriscape", "pot"],
  description: "A desert cactus: a tall saguaro with two upturned arms or a squat barrel cactus with a yellow bloom, standing in the ground or in a terracotta pot. The height is the cactus's own, so a potted one stands a pot higher. 1.6 m saguaro by default.",
  params: {
    kind: { default: "saguaro", options: ["saguaro", "barrel"] },
    height: { default: 1.6, min: 0.15, max: 4, unit: "m" },
    potted: { default: 0, options: [0, 1] },
  },
  size: (p) => { const [hx, hy] = halfSpan(p); return [2 * hx, 2 * hy, p.height + (p.potted ? POT_LIFT : 0)]; },
};

export const variants = {
  default: { params: {}, requests: ["a cactus", "a 1.6 m saguaro cactus", "a desert cactus with two arms"] },
  barrel: { params: { kind: "barrel", height: 0.3, potted: 1 }, requests: ["a potted barrel cactus", "a small round cactus in a terracotta pot"] },
  tall: { params: { height: 3 }, requests: ["a tall 3 m saguaro", "a big desert cactus for a landscape"] },
};

export const build = (input) => assemble(meta, input, (k, { kind, height: H, potted }) => {
  const z0 = potted ? POT_LIFT : 0, mat = "cactusGreen";
  const base = potted ? [pot(k, { at: [0, 0, 0], r1: POT.r1, r2: POT.r2, h: POT.h })] : [];
  if (kind === "barrel") {
    const r = (BARREL.widthToHeight * H) / 2, belly = H * BARREL.belly, bloom = H * BARREL.bloom;
    return [...base, k.group("Barrel",
      k.frustum("Lower", { at: [0, 0, z0], r1: r * BARREL.waist, r2: r, h: belly, mat }),
      k.frustum("Upper", { at: [0, 0, z0 + belly], r1: r, r2: r * BARREL.waist, h: H - belly - bloom, mat }),
      k.frustum("Bloom", { at: [0, 0, z0 + H - bloom], r1: r * BARREL.waist * 0.8, r2: r * 0.3, h: bloom, mat: "blossomYellow" }))];
  }
  const r = SAGUARO.trunk * H, cap = SAGUARO.cap * H, ar = SAGUARO.arm * H, out = SAGUARO.reach * H, armCap = SAGUARO.armCap * H;
  const arm = (side, { z, rise }) => k.group(side < 0 ? "Left arm" : "Right arm",
    k.cyl("Elbow", { at: [side < 0 ? -(r + out - ar) : 0, 0, z0 + z * H], r: ar, h: r + out - ar, axis: "x", mat }),
    k.cyl("Upturn", { at: [side * (r + out - ar), 0, z0 + z * H], r: ar, h: rise * H, mat }),
    k.frustum("Arm tip", { at: [side * (r + out - ar), 0, z0 + (z + rise) * H], r1: ar, r2: ar * 0.5, h: armCap, mat }));
  return [...base, k.group("Saguaro",
    k.cyl("Trunk", { at: [0, 0, z0], r, h: H - cap, mat }),
    k.frustum("Trunk tip", { at: [0, 0, z0 + H - cap], r1: r, r2: r * 0.5, h: cap, mat }),
    arm(-1, SAGUARO.lowArm), arm(1, SAGUARO.highArm))];
});
