import { afterEach, describe, expect, it } from "vitest";
import { installCompat } from "../src/compat";

// Older WebKit (Safari 13, #665) lacks these built-ins; installCompat adds them only where they are missing.
type Slot = { owner: object; name: string };
const slots: Slot[] = [
  { owner: Object, name: "hasOwn" },
  { owner: Array.prototype, name: "at" },
  { owner: String.prototype, name: "at" },
  { owner: Uint8Array.prototype, name: "at" },
  { owner: String.prototype, name: "replaceAll" },
  { owner: globalThis, name: "WeakRef" },
  { owner: globalThis, name: "FinalizationRegistry" },
];
const saved = slots.map((s) => Object.getOwnPropertyDescriptor(s.owner, s.name));
const restore = () => slots.forEach((s, i) => (saved[i] ? Object.defineProperty(s.owner, s.name, saved[i]!) : delete (s.owner as Record<string, unknown>)[s.name]));
const remove = () => slots.forEach((s) => delete (s.owner as Record<string, unknown>)[s.name]);
afterEach(restore);

describe("installCompat", () => {
  it("leaves a web view that has everything untouched", () => {
    const before = slots.map((s) => (s.owner as Record<string, unknown>)[s.name]);
    installCompat();
    expect(slots.map((s) => (s.owner as Record<string, unknown>)[s.name])).toEqual(before);
  });

  it("fills in what an old web view lacks", () => {
    remove();
    installCompat();
    expect(Object.hasOwn({ a: 1 }, "a")).toBe(true);
    expect(Object.hasOwn(Object.create({ a: 1 }), "a")).toBe(false);
    expect([1, 2, 3].at(-1)).toBe(3);
    expect([1, 2, 3].at(5)).toBeUndefined();
    expect("abc".at(0)).toBe("a");
    expect(new Uint8Array([4, 5]).at(-2)).toBe(4);
    expect("a-b-c".replaceAll("-", "+")).toBe("a+b+c");
    expect("a-b-c".replaceAll(/-/g, "")).toBe("abc");
    expect(() => "a".replaceAll(/a/, "b")).toThrow(TypeError);
    const o = {};
    expect(new WeakRef(o).deref()).toBe(o);
    const registry = new FinalizationRegistry(() => {});
    expect(registry.unregister({})).toBe(false);
  });
});
