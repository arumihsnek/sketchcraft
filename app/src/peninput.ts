// Per-input pen helpers: distinct editing-tool history, explicit press edges, and local observability of
// pen signals for settings/diagnostics. No OS key events are synthesized and no raw evdev is read.

export interface ToolHistory {
  current: string;
  last: string | null;
}

const NOT_EDITING = new Set(["orbit", "pan", "zoom", "zoomwindow", "position", "walk", "lookaround", "place", "door", "window", "plugin"]);

/** A tool that edits/selects in the model (not a camera, placement or plugin transient). */
export function isEditingTool(tool: string): boolean {
  return !NOT_EDITING.has(tool);
}

/** Remember the last distinct editing tool whenever the active tool changes. */
export function rememberTool(history: ToolHistory, next: string): ToolHistory {
  if (history.current === next) return history;
  const last = isEditingTool(history.current) && history.current !== next ? history.current : history.last;
  return { current: next, last };
}

/** The tool a last-tool toggle should switch to, or null when there is no distinct previous editing tool. */
export function lastToolTarget(history: ToolHistory, currentTool: string): string | null {
  const target = history.last;
  return target && target !== currentTool && isEditingTool(target) ? target : null;
}

/** Rising-edge detector: true exactly once per explicit press, never on repeated moves or release. */
export class PressEdge {
  private down = false;

  update(isDown: boolean): boolean {
    const edge = isDown && !this.down;
    this.down = isDown;
    return edge;
  }

  reset() {
    this.down = false;
  }
}

/**
 * A distinguishable rear-eraser/cap signal candidate (not an inverted eraser-tip contact, which carries
 * buttons bit 32). Actual hardware identity still needs the physical diagnostic trace.
 */
export function isRearButtonSignal(e: { pointerType: string; button: number; buttons: number }): boolean {
  return e.pointerType === "pen" && e.button === 5 && (e.buttons & 32) === 0;
}

/** Overlay boolean modifier flags (ORd with physical modifiers) and/or replace button/buttons for app handlers.
 * This mutates only the event view seen by tools; it never dispatches OS key events. */
export function withPointerOverrides<T extends object>(e: T, overrides: Partial<Record<"shiftKey" | "ctrlKey" | "altKey" | "metaKey" | "button" | "buttons", boolean | number>>): T {
  const keys = Object.keys(overrides);
  if (!keys.length) return e;
  return new Proxy(e, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof prop === "string" && prop in overrides) {
        const o = overrides[prop as keyof typeof overrides];
        if (typeof o === "boolean") return Boolean(value) || o;
        if (o !== undefined) return o;
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

export type PenObservationKey = "barrel" | "barrelHover" | "eraserTip" | "rearEraser" | "tilt" | "contactGeometry";
export type PenObservations = Record<PenObservationKey, boolean>;

const OBSERVED_KEY = "sketchcraft.penObserved";
const EMPTY: PenObservations = { barrel: false, barrelHover: false, eraserTip: false, rearEraser: false, tilt: false, contactGeometry: false };
let snapshot: PenObservations = loadObserved();
const listeners = new Set<() => void>();

function loadObserved(): PenObservations {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(OBSERVED_KEY);
    if (!raw) return { ...EMPTY };
    const o = JSON.parse(raw) as Record<string, unknown>;
    const out = { ...EMPTY };
    for (const k of Object.keys(out) as PenObservationKey[]) out[k] = o[k] === true;
    return out;
  } catch {
    return { ...EMPTY };
  }
}

export function penObservations(): PenObservations {
  return snapshot;
}

export function subscribePenObservations(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export function notePenObservation(key: PenObservationKey) {
  if (snapshot[key]) return;
  snapshot = { ...snapshot, [key]: true };
  try {
    localStorage.setItem(OBSERVED_KEY, JSON.stringify(snapshot));
  } catch {
    /* private window: keep the in-memory observation only */
  }
  listeners.forEach((f) => f());
}

/** Clear local observations (tests or the diagnostic Clear button). */
export function resetPenObservations() {
  snapshot = { ...EMPTY };
  try {
    localStorage.removeItem(OBSERVED_KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((f) => f());
}
