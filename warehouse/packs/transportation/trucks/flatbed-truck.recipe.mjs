import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, CAB_GAP, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { mirrored } from "../../../kit/vehicles.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const F = RIGID.flatbed;
const DECK_TOP = F.deckZ + F.deckT;
const RACK = { post: 0.08, thickness: 0.1 };
const STAKE = { size: 0.06, rail: 0.1 };
const lengthOf = (deck) => CAB_OVER.len + CAB_GAP + deck + F.rearOverhang;

export const meta = {
  id: "flatbed-truck",
  name: "Flatbed truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "flatbed", "stake bed", "lumber truck", "lorry", "haulage", "previs", "site plan"],
  description: "A generic cab-over flatbed truck: a plank deck 2.4 m wide on the frame, a steel headache rack behind the cab and dual rear tyres. The deck runs 4.2 to 6.8 m: 5.5 m by default. The stake version adds posts and two rails down each side. No logos.",
  params: { length: { default: F.defaultLength, min: F.minLength, max: F.maxLength, unit: "m" }, sides: { default: "open", options: ["open", "stake"] }, color: { default: "carGreen", options: [...VEHICLE_COLOURS] } },
  size: (p) => [TRUCK.W, lengthOf(p.length), CAB_OVER.roof],
};

export const variants = {
  default: { params: {}, requests: ["a flatbed truck", "a green flatbed truck with a plank deck", "a cab-over flatbed lorry with a headache rack"] },
  stake: { params: { sides: "stake", color: "carWhite" }, requests: ["a white stake bed truck", "a flatbed truck with stake sides and rails"] },
  long: { params: { length: 6.8, color: "carOrange" }, requests: ["a long orange flatbed truck, 6.8 m deck", "a big flatbed haulage truck"] },
};

export const build = (input) => assemble(meta, input, (k, { length, sides, color }) => {
  const total = lengthOf(length), { parts, bodyY } = rigid(k, { length: total, color, rears: F.rear });
  const mid = bodyY + length / 2, rackY = bodyY + RACK.thickness / 2, half = F.deckW / 2;
  const stakeCount = Math.floor(length / F.stakeSpacing) + 1, stakeStep = (length - STAKE.size) / (stakeCount - 1);
  const stakes = Array.from({ length: stakeCount }, (_, i) => mirrored(k, `Stake ${i + 1}`, { x: half - STAKE.size / 2, y: bodyY + STAKE.size / 2 + i * stakeStep, z: DECK_TOP, size: [STAKE.size, STAKE.size, F.stakeH], mat: "steel" }));
  const rails = [0.3, 0.7].map((f, i) => mirrored(k, `Rail ${i + 1}`, { x: half - STAKE.size / 2, y: mid, z: DECK_TOP + f * F.stakeH, size: [STAKE.size, length, STAKE.rail], mat: "pine" }));
  return [
    ...parts,
    k.box("Deck", { at: [0, mid, F.deckZ], size: [F.deckW, length, F.deckT], mat: "pine" }),
    k.group("Headache rack",
      mirrored(k, "Posts", { x: half - RACK.post / 2, y: rackY, z: DECK_TOP, size: [RACK.post, RACK.thickness, F.rackH], mat: "steel" }),
      k.box("Top bar", { at: [0, rackY, DECK_TOP + F.rackH - RACK.post], size: [F.deckW, RACK.thickness, RACK.post], mat: "steel" }),
      k.box("Mid bar", { at: [0, rackY, DECK_TOP + F.rackH / 2], size: [F.deckW, RACK.thickness, RACK.post], mat: "steel" })),
    ...(sides === "stake" ? [k.group("Stake sides", ...stakes, ...rails)] : []),
  ];
});
