import { expect, it } from "vitest";
import { DEFAULT_PALM_CONFIG, PalmGuard, classifyTouch, supportZone, type PenSample, type TouchSample } from "../src/palm";

const vp = { width: 1280, height: 800 };
const pen = (over: Partial<PenSample> = {}): PenSample => ({ pointerId: 9, clientX: 500, clientY: 400, tiltX: 25, tiltY: 20, timeStamp: 1000, ...over });
const touch = (over: Partial<TouchSample> = {}): TouchSample => ({ pointerId: 1, clientX: 620, clientY: 510, width: 110, height: 75, timeStamp: 1050, ...over });
const penPair = () => [pen({ timeStamp: 900 }), pen({ timeStamp: 1000 })];

it("rejects only when geometry, recent pen context and a stable tilt support-zone all agree", () => {
  const d = classifyTouch(touch(), vp, penPair());
  expect(d.accepted).toBe(false);
  expect(d.cues).toEqual(expect.arrayContaining(["geometry", "pen-context", "tilt-zone"]));
  expect(d.confidence).toBeGreaterThanOrEqual(DEFAULT_PALM_CONFIG.rejectConfidence);
});

it("fails open for missing geometry, missing viewport, stale or short pen history and moving contacts", () => {
  expect(classifyTouch(touch({ width: 0, height: 75 }), vp, penPair()).cues).toContain("missing-geometry");
  expect(classifyTouch(touch({ width: 110, height: NaN }), vp, penPair()).accepted).toBe(true);
  expect(classifyTouch(touch(), { width: 0, height: 0 }, penPair()).accepted).toBe(true);
  expect(classifyTouch(touch({ timeStamp: 1500 }), vp, penPair()).accepted).toBe(true);
  expect(classifyTouch(touch(), vp, [pen()]).accepted).toBe(true);
  expect(classifyTouch(touch({ motion: 80 }), vp, penPair()).cues).toContain("moving-contact");
  expect(classifyTouch(touch(), vp, []).accepted).toBe(true);
});

it("fails open for missing, near-vertical, stale and noisy tilt", () => {
  expect(classifyTouch(touch(), vp, [pen({ tiltX: NaN, timeStamp: 900 }), pen({ tiltX: NaN, timeStamp: 1000 })]).cues).toContain("missing-tilt");
  expect(classifyTouch(touch(), vp, [pen({ tiltX: 3, tiltY: -4, timeStamp: 900 }), pen({ tiltX: 2, tiltY: -4, timeStamp: 1000 })]).cues).toContain("near-vertical-pen");
  expect(classifyTouch(touch({ timeStamp: 2000 }), vp, penPair()).cues).toContain("stale-pen");
  expect(classifyTouch(touch(), vp, [pen({ tiltX: -30, tiltY: 0, timeStamp: 900 }), pen({ tiltX: 30, tiltY: 0, timeStamp: 1000 })]).cues).toContain("noisy-tilt");
  expect(classifyTouch(touch(), vp, [pen({ tiltX: -30, timeStamp: 900 }), pen({ tiltX: 30, timeStamp: 1000 })]).accepted).toBe(true);
});

it("keeps a contact decision immutable until lift, including mixed orderings and palm before pen", () => {
  const g = new PalmGuard();
  const first = g.down(touch(), vp);
  expect(first.accepted).toBe(true); // no pen context yet
  g.observePen(pen({ timeStamp: 900 }));
  g.observePen(pen({ timeStamp: 1000 }));
  expect(g.down({ ...touch(), width: 180, height: 150 }, vp).accepted).toBe(true); // accepted contact is preserved
  expect(g.down(touch({ pointerId: 1 }), vp).accepted).toBe(true);
  g.up(1);
  expect(g.down(touch({ pointerId: 2 }), vp).accepted).toBe(false); // a fresh contact can be classified now
  expect(g.isRejected(2)).toBe(true);
  // Shrinking/moving later does not promote it.
  expect(g.down(touch({ pointerId: 2, width: 20, height: 20, motion: 100 }), vp).accepted).toBe(false);
  g.up(2);
  expect(g.isRejected(2)).toBe(false);
});

it("preserves deliberate thumbs/fingers inside the zone and accepts a palm outside the zone", () => {
  // Two accepted fingers plus a strong palm: palm rejected, fingers unaffected (classifier is per contact).
  expect(classifyTouch(touch({ pointerId: 11, width: 30, height: 26, clientX: 610, clientY: 500 }), vp, penPair()).accepted).toBe(true);
  expect(classifyTouch(touch({ pointerId: 12, width: 28, height: 25, clientX: 540, clientY: 520 }), vp, penPair()).accepted).toBe(true);
  expect(classifyTouch(touch({ pointerId: 13 }), vp, penPair()).accepted).toBe(false);
  // Any single cue alone is accepted.
  expect(classifyTouch(touch(), vp, []).accepted).toBe(true);
  expect(classifyTouch(touch({ width: 28, height: 24 }), vp, penPair()).accepted).toBe(true);
  const p = penPair();
  expect(classifyTouch(touch({ width: 40, height: 32, clientX: 610, clientY: 500 }), vp, p).accepted).toBe(true);
  expect(classifyTouch(touch({ width: 110, height: 75, clientX: 350, clientY: 250 }), vp, p).accepted).toBe(true);
  expect(classifyTouch(touch({ width: 55, height: 38 }), vp, p).accepted).toBe(true); // a finger inside the zone lacks strong geometry
  expect(classifyTouch(touch(), vp, []).accepted).toBe(true); // geometry+zone? no pen context; single cue cannot reject
});

it("mirrors left/right handedness and rotates with the screen; scales with viewport units", () => {
  const a = classifyTouch(touch(), vp, penPair(), "right");
  const mirrored = { width: vp.width, height: vp.height };
  const m = classifyTouch(
    { ...touch(), clientX: mirrored.width - 620, clientY: 510 },
    mirrored,
    [pen({ clientX: mirrored.width - 500, tiltX: -25, timeStamp: 900 }), pen({ clientX: mirrored.width - 500, tiltX: -25, timeStamp: 1000 })],
    "left",
  );
  expect(m.accepted).toBe(a.accepted);
  expect(m.confidence).toBeCloseTo(a.confidence, 5);
  const scaled = classifyTouch(
    { ...touch({ clientX: 1240, clientY: 1020, width: 220, height: 150, timeStamp: 1050 }) },
    { width: 2560, height: 1600 },
    [pen({ clientX: 1000, clientY: 800, timeStamp: 900 }), pen({ clientX: 1000, clientY: 800, timeStamp: 1000 })],
  );
  expect(scaled.accepted).toBe(false);
  expect(scaled.confidence).toBeCloseTo(a.confidence, 5);
  // Screen-space signs: positive X tilt points support zone toward +X, positive Y toward +Y.
  const p = { clientX: 100, clientY: 100, tiltX: 25, tiltY: 0 };
  expect(supportZone(p, { clientX: 220, clientY: 100 }, vp).inside).toBe(true);
  expect(supportZone(p, { clientX: 0, clientY: 100 }, vp).inside).toBe(false);
  const py = { clientX: 100, clientY: 100, tiltX: 0, tiltY: 25 };
  expect(supportZone(py, { clientX: 100, clientY: 220 }, vp).inside).toBe(true);
  expect(supportZone(py, { clientX: 100, clientY: 0 }, vp).inside).toBe(false);
  // 90-degree rotation of pen/touch/tilt preserves the result.
  const rot = classifyTouch({ ...touch(), clientX: 800 - 510, clientY: 620 }, { width: 800, height: 1280 }, [pen({ clientX: 800 - 400, clientY: 500, tiltX: -20, tiltY: 25, timeStamp: 900 }), pen({ clientX: 800 - 400, clientY: 500, tiltX: -20, tiltY: 25, timeStamp: 1000 })]);
  expect(rot.accepted).toBe(false);
});
