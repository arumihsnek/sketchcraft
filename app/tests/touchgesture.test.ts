import { describe, expect, it } from "vitest";
import { TouchGestureController, touchCameraOwner, touchContactGeometry, type TouchPoint } from "../src/touchgesture";
import { classifyTouch } from "../src/palm";
import { WEBKITGTK_TOUCH_REPLAY, type ReplayEvent } from "./fixtures/webkitgtk-touch-replay";

const VIEW = { width: 1168, height: 654 };
const DEFAULT_PREFS = { one: "orbit" as const, two: "panZoom" as const };

function replay(controller: TouchGestureController, events: ReplayEvent[], prefs = DEFAULT_PREFS, view = VIEW) {
  const map = new Map<number, TouchPoint>();
  const deltas = [];
  for (const ev of events) {
    if (ev.type === "pointermove-mouse") continue;
    const phase = ev.type === "touchstart" ? "start" : ev.type === "touchend" ? "end" : "move";
    for (const c of ev.changed) {
      if (ev.type === "touchend") map.delete(c.id);
      else map.set(c.id, { id: c.id, x: c.x, y: c.y });
    }
    const d = controller.update(phase, [...map.values()], prefs, view);
    deltas.push({ ev, d });
  }
  return deltas;
}

describe("TouchGestureController", () => {
  it("chooses a single touch path only in opt-in camera modes and preserves pointer fallback/default", () => {
    expect(touchCameraOwner({ touchNav: false, penTouchBimanual: false }, true)).toBe("default");
    expect(touchCameraOwner({ touchNav: false, penTouchBimanual: true }, true)).toBe("touch-events");
    expect(touchCameraOwner({ touchNav: true, penTouchBimanual: false }, true)).toBe("touch-events");
    expect(touchCameraOwner({ touchNav: false, penTouchBimanual: true }, false)).toBe("pointer");
    expect(touchCameraOwner({ touchNav: true, penTouchBimanual: false }, false)).toBe("pointer");
  });

  it("replays the real WebKitGTK alternating-changedTouches sequence: pan+pinch together, no twist/jumps", () => {
    const c = new TouchGestureController();
    const deltas = replay(c, WEBKITGTK_TOUCH_REPLAY);
    const first = deltas.slice(0, 16);
    expect(first[0].d.transition).toBe("to-one");
    expect(first[1].d.transition).toBe("to-two");
    expect(first[0].d.moved || first[1].d.moved).toBe(false);
    const firstMoves = first.filter((x) => x.ev.type === "touchmove");
    expect(firstMoves.length).toBe(12);
    // changedTouches alternated individual IDs; both centroid pan and distance zoom changed in the same gesture.
    const panX = firstMoves.reduce((a, x) => a + x.d.panX, 0);
    const panY = firstMoves.reduce((a, x) => a + x.d.panY, 0);
    const zoom = firstMoves.reduce((a, x) => a * x.d.zoom, 1);
    expect(Math.hypot(panX, panY)).toBeGreaterThan(50);
    expect(Math.abs(zoom - 1)).toBeGreaterThan(0.05);
    for (const { d } of firstMoves) {
      expect(d.yaw).toBe(0);
      expect(d.pitch).toBe(0);
      expect(d.panX === 0 && d.panY === 0 && d.zoom === 1).toBe(false);
    }
    const firstEndOne = first[14];
    expect(firstEndOne.ev.type).toBe("touchend");
    expect(firstEndOne.d.transition).toBe("to-one");
    expect(firstEndOne.d.moved).toBe(false);
    const firstEndAll = first[15];
    expect(firstEndAll.ev.type).toBe("touchend");
    expect(firstEndAll.d.transition).toBe("to-idle");
    expect(firstEndAll.d.moved).toBe(false);
    // Second pinch anchored at the real t=20963/20964 starts; order is independent of changedTouches ID.
    const second = deltas.slice(16);
    expect(second[0].d.transition).toBe("to-one");
    expect(second[1].d.transition).toBe("to-two");
    const secondMoves = second.filter((x) => x.ev.type === "touchmove");
    expect(secondMoves.length).toBe(10);
    const secondPan = secondMoves.reduce((a, x) => a + Math.hypot(x.d.panX, x.d.panY), 0);
    const secondZoom = secondMoves.reduce((a, x) => a * x.d.zoom, 1);
    expect(secondZoom).toBeLessThan(0.85);
    expect(secondPan).toBeGreaterThan(0);
    for (const { d } of secondMoves) expect(d.yaw === 0 && d.pitch === 0).toBe(true);
  });

  it("re-anchors 1→2→1 transitions and release/cancel without a camera jump", () => {
    const c = new TouchGestureController();
    const prefs = { one: "pan" as const, two: "panZoom" as const };
    const p = (id: number, x: number, y: number): TouchPoint => ({ id, x, y });
    expect(c.update("start", [p(1, 100, 100)], prefs, VIEW).moved).toBe(false);
    let d = c.update("move", [p(1, 140, 100)], prefs, VIEW);
    expect(d.panX).toBeCloseTo(40, 5);
    // second finger lands: re-anchor, no jump
    expect(c.update("start", [p(1, 140, 100), p(2, 240, 100)], prefs, VIEW).transition).toBe("to-two");
    d = c.update("move", [p(1, 140, 100), p(2, 260, 100)], prefs, VIEW);
    expect(d.panX).toBeCloseTo(10, 5);
    expect(d.zoom).toBeCloseTo(100 / 120, 5);
    // second finger lifts: remaining contact moved to 140; no delta, next move anchored there
    const end = c.update("end", [p(1, 140, 100)], prefs, VIEW);
    expect(end.transition).toBe("to-one");
    expect(end.moved).toBe(false);
    d = c.update("move", [p(1, 150, 100)], prefs, VIEW);
    expect(d.panX).toBeCloseTo(10, 5);
    // cancel clears all state and a fresh contact has no residual delta
    const cancel = c.update("cancel", [], prefs, VIEW);
    expect(cancel.transition).toBe("to-idle");
    expect(cancel.moved).toBe(false);
    expect(c.getMode()).toBe("idle");
    expect(c.activeIds()).toEqual([]);
    expect(c.update("start", [p(9, 300, 300)], prefs, VIEW).transition).toBe("to-one");
    expect(c.update("move", [p(9, 301, 300)], prefs, VIEW).panX).toBeCloseTo(1, 5);
  });

  it("maps one-finger orbit/pan/none and two-finger rotateZoom/panZoom preferences", () => {
    const c = new TouchGestureController();
    const h = VIEW.height;
    c.update("start", [{ id: 1, x: 100, y: 100 }], { one: "orbit", two: "panZoom" }, VIEW);
    let d = c.update("move", [{ id: 1, x: 120, y: 110 }], { one: "orbit", two: "panZoom" }, VIEW);
    expect(d.yaw).toBeCloseTo((-2 * Math.PI * 20) / h, 9);
    expect(d.pitch).toBeCloseTo((2 * Math.PI * 10) / h, 9);
    expect(d.zoom).toBe(1);
    c.reset();
    c.update("start", [{ id: 1, x: 100, y: 100 }], { one: "pan", two: "panZoom" }, VIEW);
    d = c.update("move", [{ id: 1, x: 130, y: 115 }], { one: "pan", two: "panZoom" }, VIEW);
    expect(d).toMatchObject({ yaw: 0, pitch: 0, panX: 30, panY: 15, zoom: 1 });
    c.reset();
    c.update("start", [{ id: 1, x: 100, y: 100 }], { one: "none", two: "panZoom" }, VIEW);
    expect(c.update("move", [{ id: 1, x: 130, y: 115 }], { one: "none", two: "panZoom" }, VIEW).moved).toBe(false);
    c.reset();
    const opts = { one: "orbit" as const, two: "rotateZoom" as const };
    c.update("start", [{ id: 1, x: 100, y: 100 }, { id: 2, x: 200, y: 100 }], opts, VIEW);
    d = c.update("move", [{ id: 1, x: 110, y: 100 }, { id: 2, x: 230, y: 100 }], opts, VIEW);
    expect(d.yaw).toBeCloseTo((-2 * Math.PI * 20) / h, 9);
    expect(d.panX).toBe(0);
    expect(d.panY).toBe(0);
    expect(d.zoom).toBeCloseTo(100 / 120, 6);
    expect(c.update("cancel", [], opts, VIEW).transition).toBe("to-idle");
    expect(c.update("start", [], opts, VIEW).transition).toBe("none");
  });

  it("uses CSS pixels and keeps missing touch geometry fail-open", () => {
    const c = new TouchGestureController();
    c.update("start", [{ id: 1, x: 10, y: 10 }], DEFAULT_PREFS, VIEW);
    const d = c.update("move", [{ id: 1, x: 20, y: 10 }], DEFAULT_PREFS, VIEW);
    // no DPR factor: 10 CSS px / 654 CSS px height
    expect(d.yaw).toBeCloseTo((-2 * Math.PI * 10) / 654, 9);
    expect(touchContactGeometry({})).toMatchObject({ width: 0, height: 0 });
    const missing = touchContactGeometry({});
    const decision = classifyTouch({ pointerId: 1, clientX: 100, clientY: 100, width: missing.width, height: missing.height, timeStamp: 1 }, VIEW, []);
    expect(decision.accepted).toBe(true);
    expect(decision.cues).toContain("missing-geometry");
    const broad = touchContactGeometry({ radiusX: 80, radiusY: 40, force: 0.8 });
    expect(broad.width).toBe(160);
    expect(broad.height).toBe(80);
  });
});
