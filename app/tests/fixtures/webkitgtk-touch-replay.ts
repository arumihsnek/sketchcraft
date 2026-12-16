// Deterministic replay fixture reconstructed from Julio's WebKitGTK 2.54.2 trace on artifact
// pen-linux-x64-e37e239 (source e37e2395...). The real trace supplied exact anchors/events:
// - touchstart t=19324 touches=1 changed id1(640,522)
// - touchstart t=19337 touches=2 changed id2(567,624)
// - touchmove t=19339+ changedTouches alternates individual IDs
// - touchend t=20349 touches=1 changed id2(995,651)
// - touchend t=20356 touches=0 changed id1(1063,576)
// - pointermove mouse t=20357 id1 buttons=0 same location
// - second pinch touchstart t=20963 id1(752,742), t=20964 id2(962,441), touchmoves through t=21341
// The real middle touchmove coordinates were not all provided; intermediate points below are deterministic
// linear interpolation between those recorded anchors while preserving the observed alternating changedTouches
// shape (one changed contact per move event).

export interface ReplayTouch {
  id: number;
  x: number;
  y: number;
}

export interface ReplayEvent {
  t: number;
  type: "touchstart" | "touchmove" | "touchend" | "pointermove-mouse";
  touches: ReplayTouch[];
  changed: ReplayTouch[];
  touchesCount?: number;
  pointerType?: string;
  buttons?: number;
}

const lerp = (a: number, b: number, u: number) => Math.round(a + (b - a) * u);

function moveSeries(startT: number, endT: number, count: number, idStart: number, idEnd: number, start1: [number, number], end1: [number, number], start2: [number, number], end2: [number, number]): ReplayEvent[] {
  const events: ReplayEvent[] = [];
  for (let i = 1; i <= count; i++) {
    const u = i / (count + 1);
    const t = Math.round(startT + ((endT - startT) * i) / (count + 1));
    const p1 = { id: idStart, x: lerp(start1[0], end1[0], u), y: lerp(start1[1], end1[1], u) };
    const p2 = { id: idEnd, x: lerp(start2[0], end2[0], u), y: lerp(start2[1], end2[1], u) };
    const first = i % 2 === 1;
    events.push({
      t,
      type: "touchmove",
      touches: [p1, p2],
      changed: [first ? p1 : p2],
      touchesCount: 2,
    });
  }
  return events;
}

export const WEBKITGTK_TOUCH_REPLAY: ReplayEvent[] = [
  { t: 19324, type: "touchstart", touches: [{ id: 1, x: 640, y: 522 }], changed: [{ id: 1, x: 640, y: 522 }], touchesCount: 1 },
  { t: 19337, type: "touchstart", touches: [{ id: 1, x: 640, y: 522 }, { id: 2, x: 567, y: 624 }], changed: [{ id: 2, x: 567, y: 624 }], touchesCount: 2 },
  ...moveSeries(19339, 20340, 12, 1, 2, [640, 522], [1063, 576], [567, 624], [995, 651]),
  { t: 20349, type: "touchend", touches: [{ id: 1, x: 1063, y: 576 }], changed: [{ id: 2, x: 995, y: 651 }], touchesCount: 1 },
  { t: 20356, type: "touchend", touches: [], changed: [{ id: 1, x: 1063, y: 576 }], touchesCount: 0 },
  { t: 20357, type: "pointermove-mouse", touches: [], changed: [], pointerType: "mouse", buttons: 0 },
  { t: 20963, type: "touchstart", touches: [{ id: 1, x: 752, y: 742 }], changed: [{ id: 1, x: 752, y: 742 }], touchesCount: 1 },
  { t: 20964, type: "touchstart", touches: [{ id: 1, x: 752, y: 742 }, { id: 2, x: 962, y: 441 }], changed: [{ id: 2, x: 962, y: 441 }], touchesCount: 2 },
  ...moveSeries(20970, 21341, 10, 1, 2, [752, 742], [700, 742], [962, 441], [1040, 441]),
];
