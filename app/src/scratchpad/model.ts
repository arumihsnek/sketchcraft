// Scratchpad (#686): the strokes and the rules about them. A stroke is a vector (points, colour, width), never a bitmap.
// This file is plain data and checks, with no page and no room in it: the panel, the file, the room's messages and the
// AI peer all use it. Whatever comes from outside (a file, a person in a room) is checked here before it is kept.
import { COLOR_RE, ULID_RE } from "../group/ids";

/** The drawing board in its own units: a stroke's points are whole numbers inside it, whatever size the panel is. */
export const BOARD_W = 1000;
export const BOARD_H = 1200;
/** Most points in one stroke (a longer one stops growing), most strokes in the whole pad, most one person may have. */
export const MAX_POINTS_PER_STROKE = 400;
export const MAX_STROKES = 300;
export const MAX_STROKES_PER_OWNER = 100;
/** Most points in the whole pad, so a room's pad stays small enough to send to a joiner in a few messages. */
export const MAX_TOTAL_POINTS = 40_000;
/** Line widths, in board units. */
export const MIN_WIDTH = 1;
export const MAX_WIDTH = 24;
export const WIDTHS = [2, 5, 10, 18] as const;
export const DEFAULT_WIDTH = WIDTHS[1];
/** A new point nearer than this to the last one is not kept (a slow hand makes hundreds of the same point). */
export const MIN_STEP = 2;

/** The pen colours: names, not colours, so a skin change recolours them (the panel's CSS says what each is). */
export const PEN_COLORS = ["ink", "accent", "red", "green", "blue", "amber"] as const;
export type PenColor = (typeof PEN_COLORS)[number];
export const DEFAULT_COLOR: PenColor = "ink";
/** Whose strokes these are when there is no room. */
export const LOCAL_OWNER = "local";

export interface Stroke {
  /** unique with its owner */
  id: string;
  owner: string;
  /** a `PenColor`, or `#RRGGBB` (a person's colour in a room) */
  color: string;
  width: number;
  /** x0, y0, x1, y1, ... as whole numbers on the board */
  pts: number[];
}

const STROKE_ID_RE = /^[0-9a-z]{6,16}$/;
const STROKE_ID_CHARS = 10;
const BASE36 = 36;
export const isStrokeId = (v: unknown): v is string => typeof v === "string" && STROKE_ID_RE.test(v);
export const newStrokeId = (random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string => Array.from(random(STROKE_ID_CHARS), (b) => (b % BASE36).toString(BASE36)).join("");

export const isOwner = (v: unknown): v is string => typeof v === "string" && (v === LOCAL_OWNER || ULID_RE.test(v));

/** A colour as it may be kept: a pen colour's name, or `#RRGGBB` (upper case); null for anything else. */
export function cleanPenColor(v: unknown): string | null {
  if (typeof v !== "string") return null;
  if ((PEN_COLORS as readonly string[]).includes(v)) return v;
  const up = v.toUpperCase();
  return COLOR_RE.test(up) ? up : null;
}

/** A width in range, as a whole number; null when it is not one. */
export const cleanWidth = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= MIN_WIDTH && v <= MAX_WIDTH ? v : null);

/** A flat list of points: an even count of whole numbers inside the board, at most `max` points. null when any of it is out. */
export function cleanPoints(v: unknown, max = MAX_POINTS_PER_STROKE): number[] | null {
  if (!Array.isArray(v) || v.length % 2 !== 0 || v.length > max * 2) return null;
  for (let i = 0; i < v.length; i++) {
    const n = v[i];
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > (i % 2 ? BOARD_H : BOARD_W)) return null;
  }
  return (v as number[]).map(Math.round);
}

/** A stroke's name across owners. */
export const strokeKey = (s: Pick<Stroke, "owner" | "id">): string => `${s.owner}:${s.id}`;

const pointCount = (s: Stroke) => s.pts.length / 2;

/** How near a point must come to a stroke's line to count as touching it, in board units, beside half its width. */
export const ERASE_REACH = 10;

const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/** Does a point touch this stroke (the eraser's test)? */
export function touches(s: Stroke, x: number, y: number, reach = ERASE_REACH): boolean {
  const r = reach + s.width / 2;
  if (s.pts.length === 2) return Math.hypot(x - s.pts[0], y - s.pts[1]) <= r;
  for (let i = 0; i + 3 < s.pts.length; i += 2) if (segDist(x, y, s.pts[i], s.pts[i + 1], s.pts[i + 2], s.pts[i + 3]) <= r) return true;
  return false;
}

/**
 * The strokes of the pad. Every way in checks the caps (points per stroke, strokes per person, strokes and points in all),
 * so a hostile peer fills no more than its share: past a cap the oldest stroke of whoever has the most goes.
 */
export class PadStore {
  private list: Stroke[] = [];
  /** the stroke each person is drawing now (it is in `list` already, so everyone sees it grow) */
  private drawing = new Map<string, Stroke>();
  private version_ = 0;
  private watchers = new Set<() => void>();

  get version(): number {
    return this.version_;
  }
  subscribe = (cb: () => void): (() => void) => {
    this.watchers.add(cb);
    return () => void this.watchers.delete(cb);
  };
  private touch(): void {
    this.version_++;
    for (const cb of this.watchers) cb();
  }

  strokes(): readonly Stroke[] {
    return this.list;
  }
  get totalPoints(): number {
    return this.list.reduce((n, s) => n + pointCount(s), 0);
  }
  isDrawing(owner: string): boolean {
    return this.drawing.has(owner);
  }
  /** The newest stroke of one person that is finished. */
  lastOf(owner: string): Stroke | undefined {
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].owner === owner && this.drawing.get(owner) !== this.list[i]) return this.list[i];
    return undefined;
  }

  /** Start a stroke. false when it is not valid, or this person already has one with this id. A stroke they had under way is finished first. */
  begin(s: Stroke): boolean {
    const color = cleanPenColor(s.color), width = cleanWidth(s.width), pts = cleanPoints(s.pts);
    if (!isStrokeId(s.id) || !isOwner(s.owner) || !color || width == null || !pts || pts.length === 0) return false;
    if (this.list.some((x) => x.owner === s.owner && x.id === s.id)) return false;
    const stroke: Stroke = { id: s.id, owner: s.owner, color, width, pts };
    this.drawing.delete(s.owner);
    this.list.push(stroke);
    this.drawing.set(s.owner, stroke);
    this.enforce();
    this.touch();
    return true;
  }

  /** More points on the stroke this person is drawing (`id` must be it). false when there is none, or it is full. */
  extend(owner: string, id: string, more: number[]): boolean {
    const s = this.drawing.get(owner);
    const pts = cleanPoints(more);
    if (!s || s.id !== id || !pts) return false;
    const room = MAX_POINTS_PER_STROKE - pointCount(s);
    if (room <= 0) return false;
    s.pts.push(...pts.slice(0, room * 2));
    this.enforce();
    this.touch();
    return true;
  }

  /** The stroke is finished. */
  end(owner: string, id: string): void {
    const s = this.drawing.get(owner);
    if (s && s.id === id) this.drawing.delete(owner);
    this.touch();
  }

  /** Take out some of this person's strokes (all of them with no ids). Returns how many went. */
  eraseOwn(owner: string, ids?: readonly string[]): number {
    const gone = (s: Stroke) => s.owner === owner && (!ids || ids.includes(s.id));
    return this.remove(gone);
  }
  /** Take out strokes whoever's they are (the host's, or no room): those named (`owner:id`), or all. */
  wipe(ids?: readonly string[]): number {
    return this.remove((s) => !ids || ids.includes(strokeKey(s)));
  }
  private remove(pred: (s: Stroke) => boolean): number {
    const before = this.list.length;
    this.list = this.list.filter((s) => !pred(s));
    for (const [o, s] of this.drawing) if (!this.list.includes(s)) this.drawing.delete(o);
    if (this.list.length !== before) this.touch();
    return before - this.list.length;
  }

  /** The whole pad is these (what the host sent a joiner, or a file held). Whatever does not pass the checks is left out. */
  replaceAll(strokes: readonly Stroke[]): void {
    this.list = [];
    this.drawing.clear();
    for (const s of strokes) {
      const pts = cleanPoints(s.pts);
      const color = cleanPenColor(s.color), width = cleanWidth(s.width);
      if (!pts || pts.length === 0 || !color || width == null || !isStrokeId(s.id) || !isOwner(s.owner)) continue;
      if (this.list.some((x) => x.owner === s.owner && x.id === s.id)) continue;
      this.list.push({ id: s.id, owner: s.owner, color, width, pts });
      this.enforce();
    }
    this.touch();
  }

  /** Give the strokes of one person to another (the pad's own strokes become the room's host's, and back). */
  reown(from: string, to: string): void {
    for (const s of this.list) if (s.owner === from) s.owner = to;
    const d = this.drawing.get(from);
    if (d) (this.drawing.delete(from), this.drawing.set(to, d));
    this.touch();
  }

  /** Keep to the caps: while over, the oldest stroke of whoever has the most goes (a stroke being drawn is the last to go). */
  private enforce(): void {
    const over = () => this.list.length > MAX_STROKES || this.totalPoints > MAX_TOTAL_POINTS || this.countBy(this.heaviest()) > MAX_STROKES_PER_OWNER;
    for (let guard = this.list.length; guard > 0 && over(); guard--) {
      const owner = this.heaviest();
      const at = this.list.findIndex((s) => s.owner === owner && this.drawing.get(owner) !== s);
      const drop = at >= 0 ? at : this.list.findIndex((s) => s.owner === owner);
      if (drop < 0) break;
      const [gone] = this.list.splice(drop, 1);
      if (this.drawing.get(gone.owner) === gone) this.drawing.delete(gone.owner);
    }
  }
  private countBy(owner: string | undefined): number {
    return owner === undefined ? 0 : this.list.filter((s) => s.owner === owner).length;
  }
  /** Whoever has the most strokes (ties: most points). */
  private heaviest(): string | undefined {
    const by = new Map<string, [number, number]>();
    for (const s of this.list) {
      const [n, p] = by.get(s.owner) ?? [0, 0];
      by.set(s.owner, [n + 1, p + pointCount(s)]);
    }
    let best: string | undefined;
    for (const [o, v] of by) {
      const b = best === undefined ? undefined : by.get(best);
      if (!b || v[0] > b[0] || (v[0] === b[0] && v[1] > b[1])) best = o;
    }
    return best;
  }
}

/** A new point, kept only when it is far enough from the last (`pts` is the stroke so far). */
export function worthKeeping(pts: readonly number[], x: number, y: number): boolean {
  const n = pts.length;
  return n < 2 || Math.hypot(x - pts[n - 2], y - pts[n - 1]) >= MIN_STEP;
}

/** Is the point on the board? */
export const onBoard = (x: number, y: number): boolean => x >= 0 && x <= BOARD_W && y >= 0 && y <= BOARD_H;

/** The point inside the board (a stroke that runs off the sheet goes along its edge). */
export const toBoard = (x: number, y: number): [number, number] => [Math.round(Math.max(0, Math.min(BOARD_W, x))), Math.round(Math.max(0, Math.min(BOARD_H, y)))];
