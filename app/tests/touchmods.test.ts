import { expect, it } from "vitest";
import { VirtualMods, withVirtualMods } from "../src/viewport/touchmods";

it("arms one-shot modifiers and consumes each on the next primary contact only", () => {
  const m = new VirtualMods();
  m.toggleShift();
  m.begin(true);
  expect(m.shift).toBe(false);
  expect(m.shiftContact).toBe(true);
  expect(withVirtualMods({ shiftKey: false, altKey: true, n: 1 }, m)).toMatchObject({ shiftKey: true, altKey: true, n: 1 });
  m.end();
  expect(withVirtualMods({ shiftKey: false, altKey: false }, m)).toEqual({ shiftKey: false, altKey: false });

  m.toggleCopy();
  m.begin(false);
  expect(m.copy).toBe(true);
  expect(m.copyContact).toBe(false);
  m.begin(true);
  expect(m.copy).toBe(false);
  expect(withVirtualMods({ shiftKey: false, altKey: false }, m).altKey).toBe(true);
});

it("clears armed and active modifiers on reset and toggling off", () => {
  const m = new VirtualMods();
  m.toggleShift();
  m.begin(true);
  m.reset();
  expect([m.shift, m.copy, m.shiftContact, m.copyContact]).toEqual([false, false, false, false]);
  m.toggleCopy();
  m.toggleCopy();
  expect(m.copy).toBe(false);
});
