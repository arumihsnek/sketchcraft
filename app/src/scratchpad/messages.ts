// Scratchpad (#686): what goes over a room and into a file. Everything that comes in is checked field by field and what
// does not fit is dropped whole, so a hostile peer or a damaged file draws nothing and fills nothing. Strokes ride the
// room's own `nudge` messages (group/wire.ts): `stroke` and `erase` come from anyone and are attributed to the relay-stamped
// sender; `wipe` (the host clears all) and `pad` (the host's whole pad for a joiner) are the host's and signed (group/hostkey.ts).
import { ULID_RE } from "../group/ids";
import { cleanPenColor, cleanPoints, cleanWidth, isOwner, isStrokeId, LOCAL_OWNER, MAX_POINTS_PER_STROKE, MAX_STROKES, MAX_TOTAL_POINTS, strokeKey, type Stroke } from "./model";

/** Points in one `stroke` message: a long stroke goes in several, so each message stays small. */
export const POINTS_PER_MESSAGE = 40;
/** Ids in one `erase` or `wipe` message. */
export const MAX_IDS_PER_MESSAGE = 100;
/** The characters of the pad's text in one `pad` message, and most messages one pad may take (a full pad is well inside it). */
export const PAD_CHUNK_CHARS = 32 * 1024;
export const PAD_MAX_CHUNKS = 16;
export const PAD_SNAPSHOT_MAX_CHARS = PAD_CHUNK_CHARS * PAD_MAX_CHUNKS;
const PAD_SID_RE = /^[0-9a-z]{4,32}$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const int = (v: unknown, min: number, max: number): number | null => (typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null);

export type PadMsg =
  | { kind: "stroke"; id: string; i: number; w: number | null; pts: number[]; end: boolean }
  | { kind: "erase"; ids: string[] | null }
  | { kind: "wipe"; ids: string[] | null }
  | { kind: "pad"; to: string; sid: string; i: number; n: number; data: string };

/** The names a stroke message may hold: a chunk's number (0 is the first, which says the width), its points, and whether it is the last. */
export function parseStrokeMsg(v: Record<string, unknown>): PadMsg | null {
  const i = int(v.i, 0, MAX_POINTS_PER_STROKE);
  const pts = cleanPoints(v.p, POINTS_PER_MESSAGE);
  if (!isStrokeId(v.id) || i == null || !pts) return null;
  const w = i === 0 ? cleanWidth(v.w) : null;
  if (i === 0 && (w == null || pts.length === 0)) return null;
  return { kind: "stroke", id: v.id, i, w, pts, end: v.end === true };
}

const idList = (v: unknown, one: (x: unknown) => boolean): string[] | null | undefined => {
  if (v === undefined) return null;
  return Array.isArray(v) && v.length <= MAX_IDS_PER_MESSAGE && v.every(one) ? (v as string[]) : undefined;
};

/** `erase`: some of the sender's own strokes by id, or all of them (no ids). */
export function parseEraseMsg(v: Record<string, unknown>): PadMsg | null {
  const ids = idList(v.ids, isStrokeId);
  return ids === undefined ? null : { kind: "erase", ids };
}

const isKey = (x: unknown): boolean => {
  if (typeof x !== "string") return false;
  const at = x.indexOf(":");
  return at > 0 && isOwner(x.slice(0, at)) && isStrokeId(x.slice(at + 1));
};
/** `wipe`: the host's, signed: strokes named `owner:id`, or all of them. */
export function parseWipeMsg(v: Record<string, unknown>): PadMsg | null {
  const ids = idList(v.ids, isKey);
  return ids === undefined ? null : { kind: "wipe", ids };
}

export function parsePadChunk(v: Record<string, unknown>): PadMsg | null {
  const i = int(v.i, 0, PAD_MAX_CHUNKS - 1), n = int(v.n, 1, PAD_MAX_CHUNKS);
  if (i == null || n == null || i >= n || typeof v.to !== "string" || !ULID_RE.test(v.to)) return null;
  if (typeof v.sid !== "string" || !PAD_SID_RE.test(v.sid) || typeof v.data !== "string" || v.data.length > PAD_CHUNK_CHARS) return null;
  return { kind: "pad", to: v.to, sid: v.sid, i, n, data: v.data };
}

// ---- the whole pad, as the host sends it to a joiner ----
/** Version of the pad's text on the wire. */
export const PAD_WIRE_VERSION = 1;

/** The strokes as text, in as many messages' worth of characters as it takes. */
export function packPad(strokes: readonly Stroke[]): string[] {
  const text = JSON.stringify({ v: PAD_WIRE_VERSION, strokes: strokes.map((s) => ({ id: s.id, o: s.owner, c: s.color, w: s.width, p: s.pts })) });
  const out: string[] = [];
  for (let i = 0; i < text.length; i += PAD_CHUNK_CHARS) out.push(text.slice(i, i + PAD_CHUNK_CHARS));
  return out.length ? out : [""];
}

/** A stroke list from any source of untrusted JSON (`wire`: with owners; else the file's, whose strokes get `owner`). Wrong ones are left out; too many are cut. */
function strokesFrom(list: unknown, owner: string | null): Stroke[] {
  if (!Array.isArray(list)) return [];
  const out: Stroke[] = [];
  let points = 0;
  for (const raw of list.slice(0, MAX_STROKES)) {
    if (!isObj(raw)) continue;
    const pts = cleanPoints(raw.p), color = cleanPenColor(raw.c), width = cleanWidth(raw.w);
    const who = owner ?? raw.o;
    const id = owner === null ? raw.id : out.length.toString(36).padStart(6, "0");
    if (!pts || pts.length === 0 || !color || width == null || !isOwner(who) || (owner === null && (typeof who !== "string" || !ULID_RE.test(who))) || !isStrokeId(id)) continue;
    if (points + pts.length / 2 > MAX_TOTAL_POINTS) break;
    if (out.some((s) => strokeKey(s) === `${who}:${id}`)) continue;
    points += pts.length / 2;
    out.push({ id, owner: who, color, width, pts });
  }
  return out;
}

/** The strokes in a joiner's pad text; null when it is not one. */
export function unpackPad(text: string): Stroke[] | null {
  if (text.length > PAD_SNAPSHOT_MAX_CHARS) return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  return isObj(v) && v.v === PAD_WIRE_VERSION ? strokesFrom(v.strokes, null) : null;
}

/** Puts the pieces of one pad back together; a new `sid` starts again. */
export class PadAssembler {
  private sid = "";
  private n = 0;
  private got = new Map<number, string>();
  accept(p: { sid: string; i: number; n: number; data: string }): string | null {
    if (p.sid !== this.sid || p.n !== this.n) ((this.sid = p.sid), (this.n = p.n), (this.got = new Map()));
    this.got.set(p.i, p.data);
    if (this.got.size < this.n) return null;
    let text = "";
    for (let i = 0; i < this.n; i++) text += this.got.get(i) ?? "";
    this.got = new Map();
    this.sid = "";
    return text;
  }
}

// ---- the file: sketches kept with the model ----
/** The name the sketches go under in the model's plugin notes (core/src/commands/annotate.rs: lowercase letters, digits, dashes). */
export const PAD_NOTE_KEY = "sketchcraft-scratchpad";
/** What the model keeps for one note at most (the engine refuses more). */
export const FILE_MAX_CHARS = 60 * 1024;
/** The version of the file's text. A reader that finds a newer one leaves it alone. */
export const FILE_VERSION = 1;

/** The strokes the file's text holds (all `LOCAL_OWNER`'s); null when it is not a version this app reads. */
export function decodeFile(text: string): Stroke[] | null {
  if (text.length > FILE_MAX_CHARS) return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  return isObj(v) && v.v === FILE_VERSION ? strokesFrom(v.strokes, LOCAL_OWNER) : null;
}

/** Does this text say it was written by a newer version (so it is kept as it is, never replaced)? */
export function isNewerFile(text: string): boolean {
  try {
    const v: unknown = JSON.parse(text);
    return isObj(v) && typeof v.v === "number" && v.v > FILE_VERSION;
  } catch {
    return false;
  }
}

const SIMPLIFY_START = 1;
const SIMPLIFY_GROWTH = 2;
const SIMPLIFY_LIMIT = 64;

/** Perpendicular distance of a point from the segment's line, for thinning. */
const away = (p: number[], a: number, b: number, k: number): number => {
  const [ax, ay, bx, by, px, py] = [p[a], p[a + 1], p[b], p[b + 1], p[k], p[k + 1]];
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy);
  return len === 0 ? Math.hypot(px - ax, py - ay) : Math.abs(dy * (px - ax) - dx * (py - ay)) / len;
};

/** Ramer-Douglas-Peucker: the stroke's points without those within `tol` of the line the others make. */
export function thin(pts: readonly number[], tol: number): number[] {
  const n = pts.length / 2;
  if (n <= 2) return [...pts];
  const keep = new Array<boolean>(n).fill(false);
  keep[0] = keep[n - 1] = true;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = -1, at = -1;
    for (let k = a + 1; k < b; k++) {
      const d = away(pts as number[], a * 2, b * 2, k * 2);
      if (d > worst) (worst = d), (at = k);
    }
    if (at >= 0 && worst > tol) {
      keep[at] = true;
      stack.push([a, at], [at, b]);
    }
  }
  const out: number[] = [];
  keep.forEach((k, i) => k && out.push(pts[i * 2], pts[i * 2 + 1]));
  return out;
}

const fileText = (strokes: readonly Stroke[]): string => JSON.stringify({ v: FILE_VERSION, strokes: strokes.map((s) => ({ c: s.color, w: s.width, p: s.pts })) });

/**
 * The strokes as the file's text. The model keeps at most `FILE_MAX_CHARS` for it, so a big pad is thinned (points that
 * barely change a line go) until it fits; null when even that is not enough.
 */
export function encodeFile(strokes: readonly Stroke[]): string | null {
  if (strokes.length === 0) return "";
  for (let tol = SIMPLIFY_START; tol <= SIMPLIFY_LIMIT; tol *= SIMPLIFY_GROWTH) {
    const text = fileText(tol === SIMPLIFY_START ? strokes : strokes.map((s) => ({ ...s, pts: thin(s.pts, tol) })));
    if (text.length <= FILE_MAX_CHARS) return text;
  }
  return null;
}
