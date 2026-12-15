// The plain JavaScript copy of the view's maths (for a web view that blocks WebAssembly) gives the same answers
import { afterAll, describe, expect, it, vi } from "vitest";
import { loadViewMath, openingSpot, splinePoints, type P3 } from "../src/viewmath";

const pts: P3[] = [[0, 0, 0], [4, 3, 0], [8, 0, 1], [9.5, -2.25, 3]];
const wall: P3[] = [[0, -0.1, 0], [6, -0.1, 0], [6, -0.1, 2.7], [0, -0.1, 2.7]];
const answers = () => [
  splinePoints(pts, false, 12),
  splinePoints(pts, true, 7),
  // more than the memory it starts with
  splinePoints(Array.from({ length: 60 }, (_, i): P3 => [i, Math.sin(i), i % 3]), false, 256),
  splinePoints([[1, 1, 0], [1, 1, 0]], false, 12),
  openingSpot("window", wall, [0, -1, 0], [2, -0.1, 1.7], 1, 1.2, 0.9),
  openingSpot("door", wall, [0, -1, 0], [5.9, -0.1, 1], 0.9, 2.1, 1),
  openingSpot("door", wall, [0, -1, 0], [3, -0.1, 1], 7, 2.1, 0),
  openingSpot("window", wall, [0, -1, 0], [3, -0.1, 1], 1, 2.5, 0.9),
  openingSpot("door", wall, [0, 0, 1], [3, -0.1, 1], 1, 2, 0),
];

describe("the view's maths without WebAssembly", () => {
  afterAll(() => vi.unstubAllGlobals());
  it("is the same, to the last bit", async () => {
    const want = answers();
    expect(want[2]).toHaveLength(59 * 256 + 1);
    await loadViewMath(true);
    expect(answers()).toEqual(want);
  });
  it("is what runs when the web view refuses WebAssembly", async () => {
    vi.resetModules();
    vi.stubGlobal("WebAssembly", { instantiate: () => Promise.reject(new Error("Refused to create a WebAssembly object")) });
    const fresh = await import("../src/viewmath");
    await fresh.loadViewMath();
    expect(fresh.splinePoints(pts, false, 12)).toHaveLength(37);
  });
});
