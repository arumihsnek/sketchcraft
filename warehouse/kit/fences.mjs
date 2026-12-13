// Fence and gate parts shared by the fences-and-gates pack.
import { corners } from "./shapes.mjs";

const IRON = { bar: 0.02, rail: 0.03, pitch: 0.12, spearHeight: 0.07, spearFlare: 1.6, spearTaper: 0.1, railFromEnds: 0.12 };
/** the thickness (y) of an iron panel: its rails */
export const IRON_DEPTH = IRON.rail;

/**
 * A wrought-iron panel standing on z, centred on x: two stiles, a top and a bottom rail, and square pickets between them with a pointed
 * spear on each. `width` and `height` are its outer size; `spears` off leaves the picket tops flat.
 */
export function ironPanel(k, { name = "Iron panel", at: [x, y, z = 0], width, height, pitch = IRON.pitch, spears = true, mat = "castIron" }) {
  const { bar, rail, spearHeight, spearFlare, spearTaper, railFromEnds } = IRON, inner = width - 2 * rail, count = Math.max(1, Math.round(inner / pitch) - 1);
  const step = inner / (count + 1), picketH = height - (spears ? spearHeight : 0) - railFromEnds;
  return k.group(name,
    k.group("Stiles", ...[-1, 1].map((s) => k.box("Stile", { at: [x + s * (width / 2 - rail / 2), y, z], size: [rail, rail, height], mat }))),
    k.group("Rails", ...[railFromEnds - rail, height - railFromEnds - (spears ? spearHeight : 0) * 0.5].map((rz, i) => k.box(`Rail ${i + 1}`, { at: [x, y, z + rz], size: [inner, rail, rail], mat }))),
    k.slats("Pickets", { at: [x - inner / 2 + step, y, z + railFromEnds - rail], size: [bar, bar, picketH + rail], count, pitch: [step, 0, 0], mat }),
    ...(spears ? [k.group("Spears", ...Array.from({ length: count }, (_, i) => k.plan(`Spear ${i + 1}`, {
      points: corners(bar * spearFlare / 2, bar * spearFlare / 2).map(([a, b]) => [x - inner / 2 + step * (i + 1) + a, y + b]).sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x)),
      z: z + height - spearHeight, h: spearHeight, taper: spearTaper, mat })))] : []));
}
