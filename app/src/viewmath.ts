// The view's per-move maths, which is Rust (viewmath/, #729): the engine uses the same code, so what is previewed is what
// is made. It runs here as a small WebAssembly module, called directly, because an engine command is a round trip and a
// drag can't wait for one. This file only carries numbers across: new maths goes in viewmath/src, not here.
//
// The module doesn't allocate: the page writes the numbers past `__heap_base`, and reads the answer from the room it left.
import { VIEWMATH } from "./viewmath.wasm";

export type P3 = [number, number, number];

interface Exports {
  memory: WebAssembly.Memory;
  __heap_base: WebAssembly.Global;
  spline(pts: number, n: number, closed: number, segments: number, out: number, room: number): number;
  opening(outer: number, n: number, given: number, out: number): number;
}

let wasm: Exports | null = null;

/** Start it. Where the web view blocks WebAssembly (macOS 10.15's doesn't know the policy word that allows it, #665), the
 *  same module as plain JavaScript, made from the same Rust; `plain` asks for that one (the tests). */
export async function loadViewMath(plain = false): Promise<void> {
  if (wasm && !plain) return;
  if (!plain) {
    try {
      const bytes = Uint8Array.from(atob(VIEWMATH), (c) => c.charCodeAt(0));
      wasm = (await WebAssembly.instantiate(bytes)).instance.exports as unknown as Exports;
      return;
    } catch {
      /* blocked, or no WebAssembly */
    }
  }
  wasm = (await import("./viewmath.plain")) as unknown as Exports;
}

const PAGE = 65536;
const POINT = 24; // three f64

/** Room for `points` points: where it starts, and the memory as numbers (`at` says where a place is in them). */
function room(w: Exports, points: number): { base: number; f64: Float64Array } {
  const base = Math.ceil((w.__heap_base.value as number) / 8) * 8;
  const short = base + points * POINT - w.memory.buffer.byteLength;
  if (short > 0) w.memory.grow(Math.ceil(short / PAGE));
  return { base, f64: new Float64Array(w.memory.buffer) };
}
// (plain loops: `Array.from` and `set` here took longer than the maths)
function put(f64: Float64Array, ptr: number, pts: readonly ArrayLike<number>[]) {
  let j = ptr / 8;
  for (const p of pts) {
    f64[j++] = p[0];
    f64[j++] = p[1];
    f64[j++] = p[2];
  }
}
function take(f64: Float64Array, ptr: number, n: number): P3[] {
  const out: P3[] = new Array(n);
  for (let i = 0, j = ptr / 8; i < n; i++, j += 3) out[i] = [f64[j], f64[j + 1], f64[j + 2]];
  return out;
}

// ---- the Curve tool (viewmath/src/curve.rs) ---------------------------------

/** What the Curve tool uses until a number is typed (pieces between each two clicked points). */
export const DEFAULT_SPLINE_SEGMENTS = 12;
/** The engine's cap on pieces per span; typed numbers are held to it. */
export const MAX_SPAN_SEGMENTS = 256;

/** A typed segment count, as the engine will take it (whole number, 1 to 256); null when it is not one. */
export function segmentCount(raw: number): number | null {
  if (!Number.isFinite(raw)) return null;
  return Math.min(MAX_SPAN_SEGMENTS, Math.max(1, Math.round(raw)));
}

/** Points along the curve through `points`: `segments` pieces a span, the clicked points exactly. `closed` ends on the first
 *  point. Too few points for a curve: those there are. */
export function splinePoints(points: P3[], closed: boolean, segments: number): P3[] {
  const k = segmentCount(segments);
  if (!wasm || k == null) return points;
  const n = points.length;
  const most = n * k + 1;
  const { base, f64 } = room(wasm, n + most);
  put(f64, base, points);
  const out = base + n * POINT;
  const made = wasm.spline(base, n, closed ? 1 : 0, k, out, most);
  return made > 0 ? take(f64, out, made) : take(f64, base, -made);
}

// ---- the Door and Window tools (viewmath/src/opening.rs) --------------------

export type OpeningSpot = { ok: true; corners: [P3, P3, P3, P3] } | { ok: false; why: string };

/** Where a `w` x `h` door or window goes on an upright face `outer` (outward `normal`), near `point`. */
export function openingSpot(kind: "door" | "window", outer: P3[], normal: P3, point: P3, w: number, h: number, sill: number): OpeningSpot {
  const no = (why: string): OpeningSpot => ({ ok: false, why });
  if (!wasm) return no("Hover the side of a wall");
  const n = outer.length;
  const { base, f64 } = room(wasm, n + 3 + 4);
  put(f64, base, outer);
  const given = base + n * POINT;
  put(f64, given, [normal, point, [w, h, kind === "door" ? 0 : sill]]);
  const out = given + 3 * POINT;
  const said = wasm.opening(base, n, given, out);
  if (said === 0) return { ok: true, corners: take(f64, out, 4) as [P3, P3, P3, P3] };
  return no(said === 1 ? "Hover the side of a wall" : said === 2 ? `Wider than this wall (${f64[out / 8].toFixed(2)} m)` : "Doesn't fit under the top of the wall");
}
