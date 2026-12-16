import { expect, it } from "vitest";
import { ViewportPointers, touchMapping, refreshOnContact, contactButton, penContactKind } from "../src/touch";

const touch = (id: number) => ({ pointerId: id, pointerType: "touch" });
const TOUCH = { ROTATE: 0, PAN: 1, DOLLY_PAN: 2, DOLLY_ROTATE: 3 };

it("lets one finger use the tool, like the left mouse button", () => {
  const g = new ViewportPointers();
  expect(g.down(touch(1), false)).toBe(null);
  expect(g.ignore(touch(1))).toBe(false);
  g.up(touch(1));
  expect(g.touching()).toBe(false);
});

it("turns a second finger into a camera gesture until every finger lifts", () => {
  const g = new ViewportPointers();
  g.down(touch(1), false);
  expect(g.down(touch(2), false)).toBe("gesture-start");
  expect(g.cancelsOperation()).toBe(true); // what the first finger started is dropped
  expect(g.ignore(touch(1))).toBe(true);
  expect(g.ignore(touch(2))).toBe(true);
  g.up(touch(2));
  expect(g.ignore(touch(1))).toBe(true); // still the same gesture with one finger left
  g.up(touch(1));
  expect(g.down(touch(3), false)).toBe(null); // a fresh touch is the tool again
  expect(g.ignore(touch(3))).toBe(false);
});

it("keeps an operation that was already under way when the gesture began", () => {
  const g = new ViewportPointers();
  g.down(touch(1), true); // e.g. halfway through a line
  expect(g.down(touch(2), true)).toBe("gesture-start");
  expect(g.cancelsOperation()).toBe(false);
});

it("lets navigation-only fingers move the view without cancelling an anchored tool or starting one", () => {
  const g = new ViewportPointers();
  expect(g.down(touch(1), true, true)).toBe("gesture-start");
  expect(g.ignore(touch(1))).toBe(true);
  expect(g.cancelsOperation()).toBe(false);
  expect(g.down(touch(2), true, true)).toBe(null);
  g.up(touch(2));
  expect(g.ignore(touch(1))).toBe(true);
  g.up(touch(1));
  expect(g.down(touch(3), false)).toBe(null);
  expect(g.ignore(touch(3))).toBe(false);
  g.up(touch(3));
  // A pen is never treated as navigation-only touch.
  expect(g.down(pen, false, true)).toBe(null);
  expect(g.ignore(pen)).toBe(false);
});

const pen = { pointerId: 7, pointerType: "pen" };
const mouse = { pointerId: 1, pointerType: "mouse" };

it("keeps other contacts out of a drag, even if they outlast it", () => {
  for (const other of [touch(2), mouse, { ...pen, pointerId: 8 }]) {
    const g = new ViewportPointers();
    expect(g.down(pen, false)).toBe(null);
    expect(g.down(other, false)).toBe("blocked");
    expect(g.touching()).toBe(false);
    expect(g.tracks(pen)).toBe(true);
    expect(g.other(other)).toBe(true);
    expect(g.move({ ...other, buttons: 0 })).toBe(false);
    expect(g.up(pen)).toBe(true);
    expect(g.move({ ...other, buttons: 1 })).toBe(false);
    expect(g.up(other)).toBe(false);
    expect(g.other(other)).toBe(false);
    expect(g.move({ ...mouse, buttons: 0 })).toBe(true); // hover again
    expect(g.down(other, false)).toBe(null);
  }
});

it("ignores a pen through the last finger of a pinch", () => {
  const g = new ViewportPointers();
  g.down(touch(1), false);
  expect(g.down(pen, false)).toBe("blocked");
  expect(g.down(touch(2), true)).toBe("gesture-start");
  expect(g.up(pen)).toBe(false);
  g.up(touch(1));
  expect(g.down(pen, true)).toBe("blocked");
  g.up(touch(2));
  expect(g.down(pen, false)).toBe(null);
  expect(g.ignore(pen)).toBe(false);
});

it("orbits and zooms with two fingers; one finger moves the camera only with Orbit, Pan or navigation-only touch", () => {
  expect(touchMapping("line", TOUCH)).toEqual({ ONE: null, TWO: TOUCH.DOLLY_ROTATE });
  expect(touchMapping("orbit", TOUCH).ONE).toBe(TOUCH.ROTATE);
  expect(touchMapping("pan", TOUCH).ONE).toBe(TOUCH.PAN);
  expect(touchMapping("line", TOUCH, true)).toEqual({ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE });
  expect(touchMapping("line", TOUCH, false, true)).toEqual({ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN });
  expect(touchMapping("line", TOUCH, false, true, "pan", "rotateZoom")).toEqual({ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE });
  expect(touchMapping("line", TOUCH, false, true, "none", "panZoom")).toEqual({ ONE: null, TWO: TOUCH.DOLLY_PAN });
});

it("refreshes the snapped position on a pen tip contact even without prior hover", () => {
  expect(refreshOnContact({ ...pen, button: 0, buttons: 1 })).toBe(true);
  expect(refreshOnContact({ ...touch(1), button: 0, buttons: 1 })).toBe(true);
  expect(refreshOnContact({ ...mouse, button: 0, buttons: 1 })).toBe(false);
  expect(refreshOnContact({ ...pen, button: 2, buttons: 2 })).toBe(false);
  expect(refreshOnContact({ ...pen, button: 5, buttons: 32 })).toBe(false);
  expect(refreshOnContact({ ...pen, button: 0, buttons: 3 })).toBe(true); // tip with barrel held stays a tool contact
  expect(refreshOnContact({ ...pen, button: 0, buttons: 32 })).toBe(false); // eraser tip
  expect(refreshOnContact({ ...pen, button: 5, buttons: 1 })).toBe(false);
});

it("classifies pen tip, eraser tip and barrel contact without turning a held barrel tip into a camera button", () => {
  const pen = { pointerType: "pen" };
  expect(contactButton({ ...pen, button: 0, buttons: 1 })).toBe(0);
  expect(contactButton({ ...pen, button: 0, buttons: 3 })).toBe(0); // barrel held during tip contact
  expect(contactButton({ ...pen, button: 0, buttons: 32 })).toBe(5);
  expect(contactButton({ ...pen, button: 5, buttons: 32 })).toBe(5);
  expect(contactButton({ ...pen, button: 5, buttons: 0 })).toBe(5);
  expect(penContactKind({ ...pen, button: 0, buttons: 1 })).toBe("tip");
  expect(penContactKind({ ...pen, button: 0, buttons: 3 })).toBe("tip");
  expect(penContactKind({ ...pen, button: 5, buttons: 32 })).toBe("eraserTip");
  expect(penContactKind({ ...pen, button: 0, buttons: 32 })).toBe("eraserTip");
  expect(penContactKind({ ...pen, button: 2, buttons: 2 })).toBe("barrel");
  expect(penContactKind({ ...pen, button: 1, buttons: 4 })).toBe("barrel");
  expect(penContactKind({ pointerType: "touch", button: 0, buttons: 1 })).toBe("other");
});
