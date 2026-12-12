import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";

const PALLET = { length: 1.2, width: 1, stringer: 0.1, deckBoard: 0.019, boardWidth: 0.089, topBoards: 7, bottomBoards: 3 }; // a 48 x 40 in pallet
const STRINGER = LUMBER["2x4"][0];
const BLOCKS = { // [thickness, height] of the unit, laid with its 39 cm length along x
  "8-inch": [0.19, 0.19],
  "4-inch": [0.09, 0.19],
};
const BLOCK_LENGTH = 0.39;
const PITCH_ALLOWANCE = 0.01; // the least a unit and its neighbour need between them, for the count that fits
const GAP = 0.004; // the space left between blocks
const PALLET_HEIGHT = PALLET.stringer + 2 * PALLET.deckBoard;

export const meta = {
  id: "pallet-of-blocks",
  name: "Pallet of concrete blocks",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "concrete block", "cmu", "pallet", "masonry", "building materials", "site", "delivery"],
  description: "A delivered pallet of concrete masonry units: 39 cm long blocks, 8 in (19 cm) or 4 in (9 cm) thick and 19 cm high, stacked three across and in rows along the 1.2 x 1.0 m wooden pallet. A pallet is stacked six layers high by default (about 1.3 m); the pallet stands on z = 0.",
  params: {
    unit: { default: "8-inch", options: Object.keys(BLOCKS) },
    layers: { default: 6, min: 1, max: 9, unit: "layers" },
  },
  size: (p) => [PALLET.length, PALLET.width, PALLET_HEIGHT + p.layers * BLOCKS[p.unit][1]],
};

export const variants = {
  default: { params: {}, requests: ["a pallet of concrete blocks", "a pallet of 8 inch CMU, six layers", "a delivered pallet of masonry blocks"] },
  thin: { params: { unit: "4-inch", layers: 8 }, requests: ["a pallet of 4 inch concrete blocks, eight layers", "a pallet of thin partition blocks"] },
  half: { params: { layers: 3 }, requests: ["a half-used pallet of concrete blocks", "a pallet of blocks with three layers left"] },
};

export const build = (input) => assemble(meta, input, (k, { unit, layers }) => {
  const [thickness, height] = BLOCKS[unit], rows = Math.floor(PALLET.width / (thickness + PITCH_ALLOWANCE)), columns = Math.floor(PALLET.length / (BLOCK_LENGTH + PITCH_ALLOWANCE)); // 8 in: 5 rows by 3; 4 in: 10 by 3
  const pitchX = PALLET.length / columns, pitchY = PALLET.width / rows, x0 = -PALLET.length / 2 + pitchX / 2, y0 = -PALLET.width / 2 + pitchY / 2;
  const layer = (n) => k.group(`Layer ${n + 1}`, ...Array.from({ length: rows * columns }, (_, i) => k.box(`Block ${i + 1}`, {
    at: [x0 + (i % columns) * pitchX, y0 + Math.floor(i / columns) * pitchY, PALLET_HEIGHT + n * height], size: [pitchX - GAP, pitchY - GAP, height], mat: "concrete",
  })));
  const deckX = (count) => Array.from({ length: count }, (_, i) => -PALLET.length / 2 + PALLET.boardWidth / 2 + (i * (PALLET.length - PALLET.boardWidth)) / (count - 1));
  return [
    k.group("Pallet",
      k.group("Stringers", ...[-1, 0, 1].map((s) => k.box("Stringer", { at: [0, s * (PALLET.width / 2 - STRINGER / 2), PALLET.deckBoard], size: [PALLET.length, STRINGER, PALLET.stringer], mat: "pine" }))),
      k.group("Bottom boards", ...deckX(PALLET.bottomBoards).map((x, i) => k.box(`Board ${i + 1}`, { at: [x, 0, 0], size: [PALLET.boardWidth, PALLET.width, PALLET.deckBoard], mat: "pine" }))),
      k.group("Top boards", ...deckX(PALLET.topBoards).map((x, i) => k.box(`Board ${i + 1}`, { at: [x, 0, PALLET.deckBoard + PALLET.stringer], size: [PALLET.boardWidth, PALLET.width, PALLET.deckBoard], mat: "pine" })))),
    ...Array.from({ length: layers }, (_, n) => layer(n)),
  ];
});
