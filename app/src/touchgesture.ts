// Canonical TouchEvent touchscreen camera state for WebKitGTK and other engines that deliver touch
// contacts as TouchEvent. One owner per gesture: identifiers are stable, changedTouches may update one
// contact at a time, and 1↔2 transitions re-anchor without a camera jump. Coordinates are CSS pixels;
// DPR is never applied. This module is pure so the real WebKitGTK sequence can be replayed in tests.

export type TouchOneAction = "orbit" | "pan" | "none";
export type TouchTwoAction = "panZoom" | "rotateZoom";

export interface TouchPoint {
  id: number;
  x: number;
  y: number;
  rx?: number;
  ry?: number;
  force?: number;
}

export interface TouchViewport {
  width: number;
  height: number;
}

export interface TouchGesturePrefs {
  one: TouchOneAction;
  two: TouchTwoAction;
  zoomSpeed?: number;
}

export interface TouchGestureDelta {
  mode: "idle" | "one" | "two";
  count: number;
  yaw: number;
  pitch: number;
  panX: number;
  panY: number;
  zoom: number;
  at: { x: number; y: number } | null;
  moved: boolean;
  transition: "none" | "reanchored" | "to-one" | "to-two" | "to-idle";
}

const TWO_PI = Math.PI * 2;

/** Which touch camera path owns gestures for the effective preferences and engine capability. */
export function touchCameraOwner(prefs: { touchNav?: boolean; penTouchBimanual?: boolean }, hasTouchEvent: boolean): "default" | "touch-events" | "pointer" {
  if (!prefs.touchNav && !prefs.penTouchBimanual) return "default";
  return hasTouchEvent ? "touch-events" : "pointer";
}

/** Touch.radiusX/Y are CSS radii; the palm classifier uses full contact width/height like PointerEvent.
 * Missing/zero geometry stays 0 so palm classification fails open. */
export function touchContactGeometry(t: { radiusX?: number; radiusY?: number; force?: number }) {
  const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  const rx = finite(t.radiusX) && t.radiusX > 0 ? t.radiusX : 0;
  const ry = finite(t.radiusY) && t.radiusY > 0 ? t.radiusY : 0;
  return { width: rx * 2, height: ry * 2, rx, ry, force: finite(t.force) ? t.force : undefined };
}

function emptyDelta(mode: TouchGestureDelta["mode"], count: number): TouchGestureDelta {
  return { mode, count, yaw: 0, pitch: 0, panX: 0, panY: 0, zoom: 1, at: null, moved: false, transition: "none" };
}

export class TouchGestureController {
  private mode: TouchGestureDelta["mode"] = "idle";
  private one: { id: number; x: number; y: number } | null = null;
  private two: { ids: [number, number]; cx: number; cy: number; dist: number } | null = null;
  private ids: number[] = [];

  reset() {
    this.mode = "idle";
    this.one = null;
    this.two = null;
    this.ids = [];
  }

  getMode(): TouchGestureDelta["mode"] {
    return this.mode;
  }

  activeIds(): number[] {
    return [...this.ids];
  }

  /** Feed the currently accepted contacts after a TouchEvent has been reconciled by identifier.
   * start/move/end/cancel all go through this same entry point; only same-mode move emits camera deltas. */
  update(phase: "start" | "move" | "end" | "cancel", active: TouchPoint[], prefs: TouchGesturePrefs, viewport: TouchViewport): TouchGestureDelta {
    const sorted = active.map((p) => ({ ...p })).sort((a, b) => a.id - b.id);
    const count = sorted.length;
    const nextMode: TouchGestureDelta["mode"] = count === 0 ? "idle" : count === 1 ? "one" : "two";
    const chosen = count >= 2 ? sorted.slice(0, 2) : sorted.slice(0, 1);
    const base = emptyDelta(nextMode, count);
    const nextIds = chosen.map((p) => p.id);
    const sameIds = nextIds.length === this.ids.length && nextIds.every((id, i) => id === this.ids[i]);
    if (nextMode !== this.mode || !sameIds) {
      const transition: TouchGestureDelta["transition"] = nextMode === "idle" ? "to-idle" : nextMode === this.mode ? "reanchored" : nextMode === "one" ? "to-one" : "to-two";
      this.mode = nextMode;
      this.ids = nextIds;
      this.one = nextMode === "one" ? { id: chosen[0].id, x: chosen[0].x, y: chosen[0].y } : null;
      this.two = nextMode === "two" ? (() => {
        const [a, b] = chosen;
        return { ids: [a.id, b.id] as [number, number], cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) };
      })() : null;
      return { ...base, transition };
    }
    this.ids = nextIds;
    if (phase !== "move" || nextMode === "idle") return base;

    if (nextMode === "one") {
      const p = chosen[0];
      const ref = this.one!;
      const dx = p.x - ref.x;
      const dy = p.y - ref.y;
      ref.x = p.x;
      ref.y = p.y;
      if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return base;
      if (prefs.one === "orbit") {
        const h = Math.max(1, viewport.height);
        return { ...base, yaw: (-TWO_PI * dx) / h, pitch: (TWO_PI * dy) / h, moved: true };
      }
      if (prefs.one === "pan") return { ...base, panX: dx, panY: dy, moved: true };
      return base;
    }

    const [a, b] = chosen;
    const ref = this.two!;
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const dx = cx - ref.cx;
    const dy = cy - ref.cy;
    const prevDist = ref.dist;
    ref.cx = cx;
    ref.cy = cy;
    ref.dist = dist;
    if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9 && Math.abs(dist - prevDist) < 1e-9) return base;
    let yaw = 0;
    let pitch = 0;
    let panX = 0;
    let panY = 0;
    let zoom = 1;
    if (dist > 1 && prevDist > 1) {
      const speed = typeof prefs.zoomSpeed === "number" && Number.isFinite(prefs.zoomSpeed) ? prefs.zoomSpeed : 1;
      zoom = Math.pow(Math.min(5, Math.max(0.2, prevDist / dist)), speed);
    }
    if (prefs.two === "rotateZoom") {
      const h = Math.max(1, viewport.height);
      yaw = (-TWO_PI * dx) / h;
      pitch = (TWO_PI * dy) / h;
    } else {
      panX = dx;
      panY = dy;
    }
    return { ...base, yaw, pitch, panX, panY, zoom, at: { x: cx, y: cy }, moved: true };
  }
}
