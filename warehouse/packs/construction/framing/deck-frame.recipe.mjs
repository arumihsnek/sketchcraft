import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL, studCentres } from "../../../kit/framing.mjs";

const T = LUMBER["2x8"][0];
const BEAM = { thickness: 2 * T, depth: LUMBER["2x10"][1] }; // a doubled 2x10
const POST = LUMBER["6x6"][0];
const FOOTING = { radius: 0.2, height: 0.15 };
const BEAM_SETBACK = 0.5; // the beam stands this far behind the deck's front edge
const POST_INSET = 0.3;
const MAX_POST_SPAN = 2.4;
const DECKING = { thickness: 0.032, width: 0.14, gap: 0.006 }; // 5/4 x 6 boards

export const meta = {
  id: "deck-frame",
  name: "Deck frame",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "deck", "deck frame", "ledger", "joists", "footings", "carpentry"],
  description: "A ground-level or raised deck frame: a ledger on the house wall (the +Y side), joists on 16 in centres to a front band joist, a doubled 2x10 beam on 6x6 posts and concrete footings, and 5/4 x 6 decking boards if you like. Joists are 2x8 or 2x10; height is the top of the joists above the ground. 3.6 x 2.4 m and 75 cm by default.",
  params: {
    width: { default: 3.6, min: 2.4, max: 7.2, unit: "m" },
    depth: { default: 2.4, min: 1.8, max: 4.8, unit: "m" },
    height: { default: 0.75, min: 0.7, max: 1.5, unit: "m" },
    joist: { default: "2x8", options: ["2x8", "2x10"] },
    decking: { default: "none", options: ["none", "boards"] },
  },
  size: (p) => [p.width, p.depth, p.height + (p.decking === "boards" ? DECKING.thickness : 0)],
};

export const variants = {
  default: { params: {}, requests: ["a deck frame", "a 3.6 by 2.4 m deck frame with joists and a beam", "deck framing with posts and footings"] },
  decked: { params: { decking: "boards", width: 4.8, depth: 3 }, requests: ["a deck with decking boards, 4.8 by 3 m", "a finished backyard deck frame with 5/4 boards"] },
  raised: { params: { height: 1.2, joist: "2x10", width: 6, depth: 3.6 }, requests: ["a raised deck frame, 1.2 m high, 6 by 3.6 m", "a tall deck frame with 2x10 joists"] },
};

export const build = (input) => assemble(meta, input, (k, { width, depth, height, joist, decking }) => {
  const [, jd] = LUMBER[joist], mat = FRAMING_MATERIAL, joistBottom = height - jd, beamTop = joistBottom, beamBottom = beamTop - BEAM.depth;
  const beamY = -depth / 2 + BEAM_SETBACK, inner = depth - 2 * T;
  const postCount = Math.max(2, Math.ceil((width - 2 * POST_INSET) / MAX_POST_SPAN) + 1);
  const postXs = Array.from({ length: postCount }, (_, i) => -width / 2 + POST_INSET + (i * (width - 2 * POST_INSET)) / (postCount - 1));
  const joistXs = studCentres(width, T, STUD_SPACING).map((x) => x - width / 2);
  const boards = Math.floor((depth + DECKING.gap) / (DECKING.width + DECKING.gap));
  return [
    k.group("Footings", ...postXs.map((x, i) => k.cyl(`Footing ${i + 1}`, { at: [x, beamY, 0], r: FOOTING.radius, h: FOOTING.height, mat: "concrete" }))),
    k.group("Posts", ...postXs.map((x, i) => k.box(`Post ${i + 1}`, { at: [x, beamY, FOOTING.height], size: [POST, POST, beamBottom - FOOTING.height], mat }))),
    k.box("Beam", { at: [0, beamY, beamBottom], size: [width, BEAM.thickness, BEAM.depth], mat }),
    k.box("Ledger", { at: [0, depth / 2 - T / 2, joistBottom], size: [width, T, jd], mat }),
    k.box("Band joist", { at: [0, -depth / 2 + T / 2, joistBottom], size: [width, T, jd], mat }),
    k.group("Joists", ...joistXs.map((x, i) => k.box(`Joist ${i + 1}`, { at: [x, 0, joistBottom], size: [T, inner, jd], mat }))),
    ...(decking === "boards" ? [k.slats("Decking", { at: [0, -depth / 2 + DECKING.width / 2, height], size: [width, DECKING.width, DECKING.thickness], count: boards, pitch: [0, DECKING.width + DECKING.gap, 0], mat: "cedar" })] : []),
  ];
});
