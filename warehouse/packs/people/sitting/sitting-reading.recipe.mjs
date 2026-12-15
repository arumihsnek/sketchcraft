import { figure, held, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";
import { HELD } from "../../../kit/dimensions.mjs";

const BOOK_ARM = [30, 118]; // both forearms rise so the book is at chest height
const BOOK = { tilt: -18, lift: 0.03 }; // the book's top edge leans back toward the reader
const BOOK_COLOURS = ["clothRust", "postalBlue", "parkGreen", "signalRed"];

export const { meta, variants, build } = personRecipe({
  id: "sitting-reading", name: "Sitting, reading a book", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "reading", "book", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting and reading a book held in both hands at chest height: the thighs rest at seat height (0.45 m by default, set with `seat`) so it drops onto a chair, sofa edge or bench. 1.75 m standing, facing -Y. About 170 faces, no likeness.",
  defaults: { top: "clothMustard", bottom: "clothDenim", skin: "skinTan", hair: "hairBlack" },
  extraParams: { ...seatParam(), book: { default: "clothRust", options: BOOK_COLOURS } },
  size: seatedSize(0.3234, { behind: 0 }),
  variants: {
    default: { params: {}, requests: ["a person sitting reading a book", "a seated reader holding a book", "someone reading on a chair"] },
    green: { params: { book: "parkGreen", top: "white", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde", height: 1.66 }, requests: ["a person reading a green book", "a 1.66 m seated reader"] },
    sofa: { params: { seat: 0.42, top: "clothPlum", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.8 }, requests: ["a person reading on a sofa, seat 42 cm", "a 1.8 m figure seated with a book"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", seat: p.seat, arms: { L: BOOK_ARM, R: BOOK_ARM },
    props: ({ hands }) => [held(k, "Book", { hand: [0, hands.R[1], hands.R[2]], size: HELD.book, mat: p.book, ...BOOK })],
  })],
});
