import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL, SUBFLOOR_THICKNESS, joistCentres } from "../../../kit/framing.mjs";

const T = LUMBER["2x4"][0];
const FOOTING = { height: 0.2, projection: 0.15 }; // the footing is wider than the wall by this much each side
const FOUNDATION = { concrete: { thickness: 0.25, mat: "concrete" }, block: { thickness: 0.2, mat: "stone" } };
const FOUNDATION_HEIGHT = 0.5;
const SILL = { setback: 0.012, depth: LUMBER["2x6"][1] }; // a pressure-treated 2x6 sill, set back 1/2 in from the foundation's face
const SHEATHING = 0.012;
const JOIST_RUN = 1.2; // how far the joists are drawn from the outside face
const WALL_SHOWN = 0.6; // studs drawn above the bottom plate
const SHEATHING_LAP = 0.25; // the sheathing runs this far up the studs, so they show above it
const BOLT = { radius: 0.008, washer: 0.05, washerThickness: 0.004, above: 0.04 };

/** the numbers the size and the build share */
function layout({ joist, wall }) {
  const jd = LUMBER[joist][1], wallDepth = LUMBER[wall][1], sillTop = FOOTING.height + FOUNDATION_HEIGHT + T;
  const subfloorTop = sillTop + jd + SUBFLOOR_THICKNESS;
  return { jd, wallDepth, sillTop, subfloorTop, top: subfloorTop + T + WALL_SHOWN };
}

export const meta = {
  id: "sill-and-rim-detail",
  name: "Sill and rim detail",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "sill plate", "rim joist", "foundation", "anchor bolt", "floor framing", "carpentry"],
  description: "A section through the junction of foundation and floor: footing, concrete or block foundation wall, an anchor-bolted pressure-treated sill, rim joist, joists, plywood subfloor, the wall's bottom plate and studs, and sheathing lapping the rim. The house's outside face is the plane y = 0 and the building runs toward +Y; three joist bays wide. 2x10 joists and a 2x4 wall by default.",
  params: {
    joist: { default: "2x10", options: ["2x8", "2x10", "2x12"] },
    wall: { default: "2x4", options: ["2x4", "2x6"] },
    foundation: { default: "concrete", options: ["concrete", "block"] },
  },
  size: (p) => [3 * STUD_SPACING + T, JOIST_RUN + FOOTING.projection, layout(p).top],
};

export const variants = {
  default: { params: {}, requests: ["a sill and rim joist detail", "a foundation sill plate and rim joist section", "floor framing on a concrete foundation wall"] },
  block: { params: { foundation: "block", joist: "2x12", wall: "2x6" }, requests: ["a block foundation with a sill, 2x12 joists and a 2x6 wall", "a masonry foundation wall sill detail"] },
  light: { params: { joist: "2x8" }, requests: ["a 2x8 floor joist sill detail on a concrete wall", "a small floor frame section on a foundation"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const L = layout(p), mat = FRAMING_MATERIAL, found = FOUNDATION[p.foundation], length = 3 * STUD_SPACING + T;
  const sillBottom = FOOTING.height + FOUNDATION_HEIGHT, rimTop = L.sillTop + L.jd, plateTop = L.subfloorTop + T, joistRun = JOIST_RUN - SILL.setback - T;
  const sillY = SILL.setback + SILL.depth / 2, bayXs = joistCentres(4, STUD_SPACING);
  return [
    k.box("Footing", { at: [0, found.thickness / 2, 0], size: [length, found.thickness + 2 * FOOTING.projection, FOOTING.height], mat: "concrete" }),
    k.box("Foundation wall", { at: [0, found.thickness / 2, FOOTING.height], size: [length, found.thickness, FOUNDATION_HEIGHT], mat: found.mat }),
    k.box("Sill plate", { at: [0, sillY, sillBottom], size: [length, SILL.depth, T], mat: "cedar" }),
    k.group("Anchor bolt", k.cyl("Bolt", { at: [0, sillY, sillBottom - 0.1], r: BOLT.radius, h: 0.1 + T + BOLT.above, mat: "steel" }), k.box("Washer", { at: [0, sillY, L.sillTop], size: [BOLT.washer, BOLT.washer, BOLT.washerThickness], mat: "steel" })),
    k.box("Rim joist", { at: [0, SILL.setback + T / 2, L.sillTop], size: [length, T, L.jd], mat }),
    k.group("Joists", ...bayXs.map((x, i) => k.box(`Joist ${i + 1}`, { at: [x, SILL.setback + T + joistRun / 2, L.sillTop], size: [T, joistRun, L.jd], mat }))),
    k.box("Subfloor", { at: [0, SILL.setback + (JOIST_RUN - SILL.setback) / 2, rimTop], size: [length, JOIST_RUN - SILL.setback, SUBFLOOR_THICKNESS], mat: "birchPly" }),
    k.box("Bottom plate", { at: [0, SILL.setback + L.wallDepth / 2, L.subfloorTop], size: [length, L.wallDepth, T], mat }),
    k.group("Studs", ...bayXs.map((x, i) => k.box(`Stud ${i + 1}`, { at: [x, SILL.setback + L.wallDepth / 2, plateTop], size: [T, L.wallDepth, WALL_SHOWN], mat }))),
    k.box("Sheathing", { at: [0, SHEATHING / 2, L.sillTop], size: [length, SHEATHING, L.subfloorTop + T + SHEATHING_LAP - L.sillTop], mat: "birchPly" }),
  ];
});
