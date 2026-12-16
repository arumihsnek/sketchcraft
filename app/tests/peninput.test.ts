import { expect, it } from "vitest";
import { isRearButtonSignal, lastToolTarget, notePenObservation, penObservations, PressEdge, rememberTool, resetPenObservations, withPointerOverrides } from "../src/peninput";

it("toggles between the current and last distinct editing tool only", () => {
  let h = { current: "select", last: null as string | null };
  expect(lastToolTarget(h, "select")).toBeNull();
  h = rememberTool(h, "line");
  expect(h).toEqual({ current: "line", last: "select" });
  expect(lastToolTarget(h, "line")).toBe("select");
  h = rememberTool(h, "orbit"); // camera tools do not replace the last editing tool
  expect(h.last).toBe("line");
  expect(lastToolTarget(h, "orbit")).toBe("line");
  h = rememberTool(h, "line"); // entering line again keeps orbit out of history
  h = rememberTool(h, "rect");
  expect(h.last).toBe("line");
  expect(lastToolTarget(h, "rect")).toBe("line");
  expect(lastToolTarget({ current: "rect", last: "rect" }, "rect")).toBeNull();
});

it("fires an explicit press edge once per press, not on moves or release", () => {
  const e = new PressEdge();
  expect(e.update(true)).toBe(true);
  expect(e.update(true)).toBe(false);
  expect(e.update(true)).toBe(false);
  expect(e.update(false)).toBe(false);
  expect(e.update(true)).toBe(true);
  e.reset();
  expect(e.update(true)).toBe(true);
});

it("distinguishes rear-button candidate signals from eraser-tip contacts", () => {
  expect(isRearButtonSignal({ pointerType: "pen", button: 5, buttons: 0 })).toBe(true);
  expect(isRearButtonSignal({ pointerType: "pen", button: 5, buttons: 32 })).toBe(false);
  expect(isRearButtonSignal({ pointerType: "pen", button: 0, buttons: 1 })).toBe(false);
  expect(isRearButtonSignal({ pointerType: "mouse", button: 5, buttons: 0 })).toBe(false);
});

it("overlays modifier flags by union and replaces button fields without dispatching keys", () => {
  const base = { pointerType: "pen", button: 5, buttons: 32, shiftKey: false, ctrlKey: false, altKey: false };
  const o = withPointerOverrides(base, { button: 0, buttons: 1, ctrlKey: true });
  expect(o.button).toBe(0);
  expect(o.buttons).toBe(1);
  expect(o.ctrlKey).toBe(true);
  expect(base.button).toBe(5);
  const physical = withPointerOverrides({ ...base, ctrlKey: true }, { ctrlKey: false });
  expect(physical.ctrlKey).toBe(true);
});

it("records local pen observability and resets for tests", () => {
  resetPenObservations();
  expect(penObservations().rearEraser).toBe(false);
  notePenObservation("rearEraser");
  expect(penObservations().rearEraser).toBe(true);
  resetPenObservations();
  expect(penObservations().rearEraser).toBe(false);
});
