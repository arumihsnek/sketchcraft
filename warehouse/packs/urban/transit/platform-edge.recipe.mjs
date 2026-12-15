import { assemble } from "../../../kit/model.mjs";

const TACTILE = { width: 0.6, rib: 0.025, pitch: 0.075, height: 0.008 };
const LINE = { width: 0.1, gap: 0.1, height: 0.004 }; // the white safety line behind the tactile strip
const TRACK = { gauge: 1.435, rail: 0.07, railHeight: 0.15, ballastWidth: 3.2, ballastHeight: 0.15, offset: 1.6 }; // offset: the track's centre line from the platform edge

const railHead = TRACK.ballastHeight + TRACK.railHeight;

export const meta = {
  id: "platform-edge",
  name: "Platform edge",
  category: "Urban",
  pack: "Transit",
  tags: ["transit", "platform", "rail", "tactile strip", "station", "edge", "train", "tram"],
  description: "A section of rail platform: a concrete slab, a 60 cm yellow tactile warning strip with raised ribs along the edge, a white line behind it, and (optionally) the track beside it: ballast and two standard-gauge rails. 3 m long and 1.2 m deep, the surface 1 m above the rail head by default; a 30 cm light-rail platform is a variant.",
  params: {
    length: { default: 3, min: 1, max: 8, unit: "m" },
    depth: { default: 1.2, min: 0.9, max: 3, unit: "m" },
    height: { default: 1, min: 0.2, max: 1.2, unit: "m" },
    track: { default: "track", options: ["track", "none"] },
  },
  size: (p) => [p.length, p.depth + (p.track === "track" ? TRACK.ballastWidth : 0), railHead + p.height + TACTILE.height],
};

export const variants = {
  default: { params: {}, requests: ["a platform edge", "a rail platform with a yellow tactile strip and track", "a train station platform section, 3 m long"] },
  low: { params: { height: 0.3, depth: 1.5 }, requests: ["a low light rail platform edge", "a 30 cm tram platform with a tactile strip"] },
  long: { params: { length: 6, track: "none" }, requests: ["a long 6 m platform edge without track", "a station platform slab with a tactile warning strip"] },
};

export const build = (input) => assemble(meta, input, (k, { length, depth, height, track }) => {
  const top = railHead + height, withTrack = track === "track", edge = withTrack ? TRACK.ballastWidth : 0;
  const ribs = Math.floor(TACTILE.width / TACTILE.pitch);
  return [
    k.box("Platform slab", { at: [0, edge + depth / 2, 0], size: [length, depth, top], mat: "concrete" }),
    k.group("Tactile strip", ...Array.from({ length: ribs }, (_, i) => k.box(`Rib ${i + 1}`, { at: [0, edge + (i + 0.5) * TACTILE.pitch, top], size: [length, TACTILE.rib, TACTILE.height], mat: "safetyYellow" }))),
    k.box("Safety line", { at: [0, edge + TACTILE.width + LINE.gap + LINE.width / 2, top], size: [length, LINE.width, LINE.height], mat: "white" }),
    ...(withTrack ? [k.group("Track",
      k.box("Ballast", { at: [0, edge - TRACK.offset, 0], size: [length, TRACK.ballastWidth, TRACK.ballastHeight], mat: "gravel" }),
      ...[-1, 1].map((s) => k.box("Rail", { at: [0, edge - TRACK.offset + s * TRACK.gauge / 2, TRACK.ballastHeight], size: [length, TRACK.rail, TRACK.railHeight], mat: "steel" })))] : []),
  ];
});
