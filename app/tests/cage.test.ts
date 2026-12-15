import { describe, expect, it, vi } from "vitest";
import { Group, OrthographicCamera } from "three";
import { CageEditor } from "../src/cage";
import { smoothCage } from "../src/viewmath";

// a unit cube
const points = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2]);
const faces = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];

it("discards a cancelled cage drag instead of committing it on the next release", async () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  camera.updateMatrixWorld();
  const run = vi.fn();
  const editor = new CageEditor({
    group: 1, root: new Group(), camera: () => camera, run,
    data: { points, faces, materials: [], creases: [], levels: 1, symmetry: null },
    host: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) } as HTMLElement,
    colorOf: () => [1, 1, 1], onUi: () => {}, toast: () => {},
  });
  const tip = { button: 0, clientX: 50, clientY: 50 } as PointerEvent;
  editor.pointerDown(tip);
  editor.pts[4][0] += 0.5;
  editor.pointerCancel();
  expect(editor.pts).toEqual(points);
  expect(await editor.pointerUp(tip)).toBe(false);
  expect(run).not.toHaveBeenCalled();
  editor.dispose();
});

describe("the SubD preview", () => {
  it("has two triangles a quad, four times as many quads each level", () => {
    expect(smoothCage(points, faces, [], 1)).toHaveLength(24 * 18);
    expect(smoothCage(points, faces, [], 3)).toHaveLength(24 * 16 * 18);
  });
  it("rounds the corners, but not where the edges are creased", () => {
    const low = (creased: number[][]) => Math.min(...smoothCage(points, faces, creased, 2));
    expect(low([])).toBeGreaterThan(0);
    const all = faces.flatMap((f) => f.map((a, k) => [a, f[(k + 1) % 4]]));
    expect(low(all)).toBe(0);
  });
  it("is empty for a cage without faces or with a corner that isn't there", () => {
    expect(smoothCage(points, [], [], 2)).toHaveLength(0);
    expect(smoothCage(points, [[0, 1, 9]], [], 2)).toHaveLength(0);
  });
});
