import { assemble } from "../../../kit/model.mjs";
import { PAINT_THICKNESS, PAVEMENT_THICKNESS, STALL } from "../../../kit/dimensions.mjs";
import { stallLayout } from "../../../kit/parking.mjs";

const KINDS = { standard: [STALL.width, STALL.length], compact: [STALL.compactWidth, STALL.compactLength] };
const AISLE = 6.1; // a 20 ft drive aisle between two facing rows

export const meta = {
  id: "stall-row",
  name: "Parking stall row",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "stalls", "row", "lot", "parking lot", "markings", "pavement", "aisle"],
  description: "A row of parking stalls on asphalt with shared 10 cm white lines, or two rows facing each other across a 6.1 m (20 ft) drive aisle. Four standard 2.74 x 5.49 m stalls by default.",
  params: {
    count: { default: 4, min: 2, max: 20, unit: "stalls" },
    rows: { default: 1, min: 1, max: 2, unit: "rows" },
    kind: { default: "standard", options: Object.keys(KINDS) },
  },
  size: (p) => { const [w, l] = KINDS[p.kind]; return [p.count * w, p.rows * l + (p.rows - 1) * AISLE, PAVEMENT_THICKNESS + PAINT_THICKNESS]; },
};

export const variants = {
  default: { params: {}, requests: ["a row of parking stalls", "four marked parking spaces side by side", "a parking lot row with white lines"] },
  facing: { params: { count: 6, rows: 2 }, requests: ["two rows of parking with a drive aisle", "six stalls facing six across a 20 ft aisle"] },
  compact: { params: { count: 8, kind: "compact" }, requests: ["eight compact parking spaces in a row", "a row of small car bays"] },
};

export const build = (input) => assemble(meta, input, (k, { count, rows, kind }) => {
  const [stallWidth, length] = KINDS[kind];
  return stallLayout(k, { count, rows, stallWidth, length, aisle: AISLE, line: STALL.lineWidth });
});
