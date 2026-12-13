import { assemble } from "../../../kit/model.mjs";

const DECK = { length: 2.4, width: 1.2, z: 0.6, board: 0.14, gap: 0.03, thickness: 0.05 };
const PILE = { size: 0.22, x: 1.0, above: 0.3 }; // each pile stands this far above the deck, like a mooring post
const FENDER = { r: 0.1, length: 0.5, count: 3, rope: 0.015, base: 0.05 }; // each hangs with its foot this high above the ground
const FENDER_COLOURS = ["white", "postalBlue", "black"];

export const meta = {
  id: "dock-fenders",
  name: "Dock section with fenders",
  category: "Transportation",
  pack: "Boats",
  tags: ["dock", "pier", "fender", "marina", "mooring", "bumper", "previs"],
  description: "A 2.4 m section of timber dock, 1.2 m wide with its deck 60 cm up on two piles (standing on z = 0 and rising 30 cm above the deck as mooring posts), and three cylindrical boat fenders hung on ropes over the open edge (the -Y side). Colour the fenders white, blue or black.",
  params: { fenders: { default: "white", options: FENDER_COLOURS } },
  size: () => [DECK.length, DECK.width + 2 * FENDER.r, DECK.z + DECK.thickness + PILE.above],
};

export const variants = {
  default: { params: {}, requests: ["a dock section with fenders", "a pier edge with white boat fenders", "a marina dock with three fenders"] },
  blue: { params: { fenders: "postalBlue" }, requests: ["a dock with blue fenders", "a jetty section with blue boat bumpers"] },
  black: { params: { fenders: "black" }, requests: ["a dock with black fenders", "a wooden dock with black rubber fenders"] },
};

export const build = (input) => assemble(meta, input, (k, { fenders }) => {
  const boards = Math.round(DECK.width / (DECK.board + DECK.gap)), pitch = (DECK.width - DECK.board) / (boards - 1), edge = -DECK.width / 2;
  const fenderY = edge - FENDER.r, spacing = DECK.length / (FENDER.count + 1), top = FENDER.base + FENDER.length;
  return [
    k.slats("Deck", { at: [0, edge + DECK.board / 2, DECK.z], size: [DECK.length, DECK.board, DECK.thickness], count: boards, pitch: [0, pitch, 0], mat: "teak" }),
    k.group("Piles", ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [s * PILE.x, edge + DECK.board, 0], size: [PILE.size, PILE.size, DECK.z + DECK.thickness + PILE.above], mat: "bark" }))),
    k.group("Fenders", ...Array.from({ length: FENDER.count }, (_, i) => {
      const x = -DECK.length / 2 + spacing * (i + 1);
      return k.group(`Fender ${i + 1}`,
        k.cyl("Body", { at: [x, fenderY, FENDER.base], r: FENDER.r, h: FENDER.length, mat: fenders }),
        k.box("Rope", { at: [x, edge - FENDER.rope / 2, top], size: [FENDER.rope, FENDER.rope, DECK.z - top], mat: "linen" }));
    })),
  ];
});
