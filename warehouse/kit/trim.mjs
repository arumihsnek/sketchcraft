// Mouldings and trim drawn as side-view profiles [[y, z]]: the wall is the plane y = 0 and trim projects toward -Y (the front).
// A run is a profile pushed along x with `k.prism` (across "x").
export const TRIM_WOOD_PARAM = Object.freeze({ default: "paintedWhite", options: ["paintedWhite", "oak", "walnut", "pine"] });
/** the thickness of flat casing, base and rails: 3/4 in stock */
export const TRIM_THICKNESS = 0.019;

const ARC_STEPS = 8;
/** points along a quarter ellipse from (y0, z0) to (y1, z1): "cove" scoops toward the corner, anything else bulges away from it */
export const quarterCurve = (y0, z0, y1, z1, cove = true) => Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
  const t = (i / ARC_STEPS) * (Math.PI / 2);
  return cove ? [y0 + (y1 - y0) * (1 - Math.cos(t)), z0 + (z1 - z0) * Math.sin(t)] : [y0 + (y1 - y0) * Math.sin(t), z0 + (z1 - z0) * (1 - Math.cos(t))];
});

const BASE_CAP = { drop: 0.022, overhang: 0.01, lip: 0.012 };
const BASE_SHOE = 0.02;
const SHOE_LIP_SHARE = 0.4; // the shoe's front face is this share of its height
const BEVEL_RUN = 0.015;
const BEVEL_SHARE = 0.4; // a bevelled baseboard's top edge leaves this share of the thickness

/** base board profiles by style: "square" (plain), "beveled" (rounded top edge), "stepped" (board, cap moulding and shoe) */
export function baseProfile(style, height) {
  const t = TRIM_THICKNESS;
  if (style === "square") return [[0, 0], [-t, 0], [-t, height], [0, height]];
  if (style === "beveled") return [[0, 0], [-t, 0], [-t, height - BEVEL_RUN], [-t * BEVEL_SHARE, height], [0, height]];
  const o = BASE_CAP.overhang;
  return [[0, 0], [-t, 0], [-t, height - BASE_CAP.drop], [-t - o, height - BASE_CAP.drop], [-t - o, height - BASE_CAP.lip], [-t, height], [0, height]];
}
/** how far a base profile projects from the wall */
export const baseDepth = (style) => TRIM_THICKNESS + (style === "stepped" ? BASE_CAP.overhang : 0);
/** the small shoe moulding along the floor in front of a stepped base board */
export const baseShoe = () => [[-TRIM_THICKNESS, 0], [-TRIM_THICKNESS - BASE_CAP.overhang, 0], [-TRIM_THICKNESS - BASE_CAP.overhang, BASE_SHOE * SHOE_LIP_SHARE], [-TRIM_THICKNESS, BASE_SHOE]];

const COVE_FOOT = 0.012; // a cove crown leaves the wall this far at its lower edge
/** crown profiles by style on a 45 degree spring (as tall as it projects): "cove" (one scooped curve), "stepped" (three flat steps) */
export function crownProfile(style, projection) {
  const p = projection;
  if (style === "cove") return [[0, 0], [-COVE_FOOT, 0], ...quarterCurve(-COVE_FOOT, 0, -p, p).slice(1), [0, p]];
  return [[0, 0], [-p * 0.4, 0], [-p * 0.4, p * 0.35], [-p * 0.7, p * 0.35], [-p * 0.7, p * 0.65], [-p, p * 0.65], [-p, p], [0, p]];
}
