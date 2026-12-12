import { assemble } from "../../../kit/model.mjs";
import { TRIM_WOOD_PARAM, crownProfile } from "../../../kit/trim.mjs";

export const meta = {
  id: "crown-molding",
  name: "Crown molding",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "crown molding", "cornice", "trim", "moulding", "ceiling", "millwork", "wall unit"],
  description: "A length of crown moulding where wall meets ceiling, on the usual 45 degree spring so it is as tall as it projects: a scooped cove, or three flat steps built up. The wall is the plane y = 0 and the top edge is the ceiling at z = the moulding's height. 1.5 m long and 10 cm by default.",
  params: {
    length: { default: 1.5, min: 0.3, max: 3.6, unit: "m" },
    projection: { default: 0.1, min: 0.05, max: 0.25, unit: "m" },
    profile: { default: "cove", options: ["cove", "stepped"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [p.length, p.projection, p.projection],
};

export const variants = {
  default: { params: {}, requests: ["a crown molding", "a cove crown moulding, 1.5 m", "a white ceiling cornice section"] },
  large: { params: { projection: 0.2, length: 2.4 }, requests: ["a large 20 cm cove crown moulding", "a deep cornice moulding for a tall room, 2.4 m"] },
  stepped: { params: { profile: "stepped", projection: 0.12, wood: "oak" }, requests: ["a stepped oak crown moulding", "a built-up three step cornice in oak"] },
};

export const build = (input) => assemble(meta, input, (k, { length, projection, profile, wood }) => [
  k.prism("Crown", { across: "x", width: length, outline: crownProfile(profile, projection), mat: wood }),
]);
