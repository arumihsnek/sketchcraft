// The quick test that skips most of a big model when snapping must never skip something the full measure would take
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { nearCursor } from "../src/inference";

const rect = { width: 1000, height: 700 };
const cameras = () => {
  const persp = new THREE.PerspectiveCamera(50, rect.width / rect.height, 0.1, 500);
  const ortho = new THREE.OrthographicCamera(-10, 10, 7, -7, -100, 500);
  for (const c of [persp, ortho]) {
    c.up.set(0, 0, 1);
    c.position.set(6, -8, 5);
    c.lookAt(0, 0, 0);
    c.updateMatrixWorld();
  }
  return [persp, ortho];
};
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

describe("nearCursor", () => {
  it("passes every point and edge that is within reach on screen", () => {
    let reached = 0, skipped = 0;
    for (const camera of cameras()) {
      const on = (v: THREE.Vector3) => {
        const q = v.clone().project(camera);
        return { x: (q.x * 0.5 + 0.5) * rect.width, y: (-q.y * 0.5 + 0.5) * rect.height, behind: q.z > 1 };
      };
      for (let n = 0; n < 4000; n++) {
        const a = new THREE.Vector3(rnd() * 12, rnd() * 12, rnd() * 12);
        const b = new THREE.Vector3(rnd() * 12, rnd() * 12, rnd() * 12);
        // the cursor near a point along the edge, or anywhere
        const at = on(a.clone().lerp(b, (rnd() + 1) / 2));
        const [mx, my] = n % 2 ? [at.x + rnd() * 9, at.y + rnd() * 9] : [(rnd() + 1) * 500, (rnd() + 1) * 350];
        const near = nearCursor({ camera, rect }, mx, my);
        const dist = (v: THREE.Vector3) => ((s) => (s.behind ? Infinity : Math.hypot(s.x - mx, s.y - my)))(on(v));
        const ends = dist(a) < 12;
        if (ends) expect(near.point(a.x, a.y, a.z, 12)).toBe(true);
        let d = Infinity;
        for (let k = 0; k <= 60; k++) d = Math.min(d, dist(a.clone().lerp(b, k / 60)));
        const pass = near.segment([...a.toArray(), ...b.toArray()], 0, 7);
        if (d < 7) (reached++, expect(pass).toBe(true));
        else if (!pass) skipped++;
      }
    }
    expect(reached).toBeGreaterThan(500);
    expect(skipped).toBeGreaterThan(500);
  });
});
