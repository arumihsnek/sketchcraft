# Test plan — bimanual pen editing + touch camera navigation

## Scope and evidence levels

- **Unit (Vitest, deterministic):** pure `PalmGuard` classification and pointer-ownership/touch-mapping helpers.
- **Browser integration (Chromium CDP + scratch model):** real DOM PointerEvents, pointer capture, OrbitControls,
  tool state/preview/undo. CDP pen/touch events are browser-level evidence, not a digitizer.
- **Physical (human gate, Kahuku):** WebKitGTK 2.54.2 on x86_64 GNOME Wayland, Surface Go 3 / Surface Pen.
  Must record OS/compositor, WebKitGTK version, raw pointer fields and any compositor-suppressed input.
  Injected evdev at `3dbecf6` is not proof of DOM/WebKit delivery.

## Unit cases (PalmGuard)

| Case | Input | Expected |
| --- | --- | --- |
| Multi-cue palm after pen | recent pen tip/hover, stable non-vertical tilt, broad/elongated contact in tilt/barrel-side zone | rejected, confidence high, reasons include geometry+pen+zone |
| Missing geometry | width/height 0 or absent | accepted, fail-open |
| Missing tilt / near vertical / stale / noisy history | no tilt, magnitude below floor, stale timestamp, jumping tilt | accepted (zone unavailable) |
| Palm before pen | no pen context | accepted; later moves stay accepted |
| Accepted then pen arrives | already accepted contact; pen appears | stays accepted, never rejected mid-contact |
| Rejected then geometry changes | rejected down; later smaller/rounder move | stays rejected until up; not promoted |
| Thumb/finger inside zone | geometry not strong or insufficient cues | accepted |
| Palm outside zone | strong geometry + pen context but opposite side | accepted |
| Left/right mirror | mirror coords + tilt; compare outcomes | same result |
| Rotation | rotate pen tip, touch and tilt by 90/180° in screen axes | same result |
| Scale/units | viewport ×2 with all lengths ×2 | same normalized confidence/outcome |
| Two fingers + palm | two accepted fingers; third strong palm contact | palm rejected, accepted fingers remain camera set |
| One cue only | geometry only or zone only or pen only | never rejected |

## Integration cases (Chromium CDP)

1. Default off: one-finger touch still draws, two-finger pinch/navigation works; mouse/pen unchanged.
2. Enable preference through dialog; reload persists; disable restores defaults.
3. Pen first: pen tip down/move on Rectangle/Line; finger touches and orbits/pinches while pen tip stays down;
   pen preview reprojects from fixed anchor; anchor world coords invariant; pen release does not commit unless
   moved past explicit drag threshold; second pen click confirms; Undo one step.
4. Finger first: pending anchor after first pen click; fingers orbit/pinch; preview updates from anchor; pen
   return click commits; no anchor drift.
5. Touch cancel/release never commits pending shape or adds undo; camera gesture ends cleanly.
6. Pen `pointercancel` synthetic and real Chromium early `releasePointerCapture` discard fresh preview without
   commit; next pen stroke works.
7. Pen barrel conflict during tip stroke and during active touch camera; no menu/camera mixing; right-click
   context menu and pen barrel orbit still work after release with no conflicting contact.
8. Palm selective cases with CDP `radiusX/radiusY` (if Chromium delivers width/height as expected) and pen
   `tiltX/tiltY` (CDP supports pen tilt): accepted finger vs rejected palm; palm before pen accepted; rejected
   pointer produces no camera movement/no tool action; no page errors. If browser does not expose a field,
   log boundary and rely on pure unit tests plus physical calibration gate.
9. Keyboard shortcuts, touch modifier/value/radial features from earlier commits still pass targeted suites.
10. Implemented suite `tools/ui-tests/touch-bimanual.mjs` covers both orders, continuous pen+finger while
    both stay down, line and rectangle anchor invariance, preview reprojection, stationary/moved/cancel/lost
    capture confirmation rules, one-step Undo, barrel conflicts, right click/barrel navigation, and
    selective palm rejection/acceptance with CDP pen tilt and touch radius (CDP touch radiusX/Y becomes
    PointerEvent width/height = 2×radius in Chromium 151). Headless Chromium dropped real capture on
    `releasePointerCapture` but did not emit `lostpointercapture` for that pen probe in this environment, so
    the integration asserts the real capture drop and exercises the `lostpointercapture` event path
    separately; WebKitGTK must be observed physically at the human gate.

## Acceptance gate / manual checklist (Kahuku, after final artifact)

1. Launch unsigned x86_64 AppImage isolated with throwaway HOME/XDG and throwaway model; stock 0.3.19 untouched.
2. Enable **Pen edits, fingers move the view**. Draw line/rect first corner; hold pen tip down; orbit with one
   finger and pan/pinch with two; verify anchor stays put, preview moves, no accidental commit; confirm with
   pen; Undo once. Release fingers/cancel without commit.
3. Reverse order: touch first then pen while pending anchor; verify same invariant and no camera jump.
4. Palm after pen: rest palm; verify no camera/tool action and next deliberate finger works. Palm before pen:
   verify accepted contact is preserved (not silently revoked).
5. Try mirrored left/right hand and device rotation; near-vertical pen; missing tilt/contact data if observable;
   record pointerType, tiltX/Y, width/height, pressure, button/buttons and WebKitGTK behavior.
6. Barrel during stroke/touch; right click; pen barrel navigation with no conflict; cancel and capture loss.
7. Record exact OS/compositor/WebKitGTK version and any compositor-suppressed pointer stream. Physical acceptance
   stays pending until this checklist is run by the human at Kahuku.


## Revision 2026-12-16 — physical failure diagnostics and new regressions

Physical failure observed by Julio on Kahuku with `pen-linux-x64-8b52d8b3`:
(1) fingers cannot navigate while pen tip is down selecting; (2) fingers do not navigate the 3D view and
two-finger pinch scales entire app including menus; (3) thumb/barrel causes orbit during hover; (4) wants
barrel configurable modifier e.g. Ctrl additive selection; (5) rear eraser button/hover and inverted eraser
tip separately mappable; (6) unified Mouse, trackpad & pen/touch settings with per-input mappings.
Environment: x86_64 GNOME Wayland, WebKitGTK 2.54.2, GNOME accessibility screen-magnifier-enabled=false
read-only verified, stock 0.3.19 untouched, artifact at `/home/julio/Downloads/pen-linux-x64-8b52d8b3`.
Compositor cause not claimed; native trace required.

New test requirements:
- Opt-in diagnostic records real WebKitGTK pointer/touch/wheel/gesture/cancel events, `touch-action`,
  default prevention, `visualViewport` scale/WebView zoom vs camera, pen hover/contact/chords, simultaneous
  fingers; local trace export works; disabled by default.
- Viewport gesture consumption: two-finger pinch over 3D view changes camera only; window/menu CSS scale
  and `visualViewport.scale` stay invariant in Chromium and native GTK; intentional UI scale unaffected.
- Opt-in defaults: one finger orbit; two fingers centroid pan + distance zoom simultaneously; no default
  twist; configurable actions validate/migrate/persist.
- Pen hover produces no selection/camera/destructive action; barrel default additive selection ("Ctrl-style"
  matching actual app selection semantics) across hover-button transition and tip-down/up order; no stuck
  modifier after blur/cancel; alternate actions configurable; no synthetic OS key events.
- Pen selection plus touch camera (including drag box) does not accidentally change selection or commit from
  touch; reproject/freeze/commit policy covered.
- Eraser tip contact (`button=5/buttons&32` or observed signal) defaults to None (superseded by refinement below)
  with optional current tool/select/hide/temporary Eraser and restoration/normal undo; rear button defaults to
  Undo preference only when a distinguishable event is observed, independent mapping; no destructive hover.
- Unified settings sections Mouse / Trackpad / Touch / Pen, migration, validation, 16-locale parity, no
  duplicate prefs, accessible labels.
- Chromium CDP tests plus native WebKitGTK physical/diagnostic gate; no claim of physical acceptance from
  Chromium or injected evdev.


## Refinement tests (2026-12-16)

- Barrel last-tool toggle: once on a press edge (pointerdown/button bit transition even while hovering), never
  on repeated moves/release/proximity, toggles between current and last distinct editing tool; ignored safely
  while tip contact/pending op is active with no geometry commit or cancellation side effect; fresh press works.
- Barrel alternatives: Undo, add/toggle/subtract/alt modifiers reflected in selection semantics (no fake OS
  key events), none, orbit/pan only when explicitly selected, menu preserves context behavior.
- Rear eraser: default Undo preference fires only when distinct rear signal is observed, once per press, no
  duplicate Undo from eraser-tip contact/proximity; observability flag visible in diagnostics/settings.
- Eraser-tip actions: None default swallows eraser-tip contact with no action; Current tool behaves like tip;
  Select temporary select restores tool; Hide hides without delete and Undo unhides; temporary Eraser erases
  with normal Undo and restores prior tool after release/cancel/capture loss; no action on proximity/hover.
- Unified dialog: sections Mouse / Trackpad / Touch / Pen; every per-input action selectable independently;
  frozen legacy migration (legacy barrel orbit -> lastTool, explicit pan/none preserved); invalid values fall
  back; 16 locale parity; accessible labels/observability text; no duplicate preference keys.


## Physical failure #2 — WebKitGTK TouchEvent-only path (2026-12-16)

Failure: finger orbit poor; two-finger pan/zoom still does not work with artifact
`pen-linux-x64-e37e239` (source `e37e2395a79c4228eae628dad15632b37cbfa097`) on Kahuku WebKitGTK 2.54.2.
Trace counts (4001 = 1 meta + 4000 retained): 3589 touchmove (1237 one-touch, 2352 two-touch), 33
touchstart, 34 touchend, 0 touchcancel; 9 wheel, 329 pointermove + 3 pointerdown + 3 pointerup all
pointerType=mouse; 0 pointerType touch/pen in retained buffer (start truncated; do not infer pen/coexistence
from it). CSS touch-action none, visualViewport.scale=1, DPR=2, canvas CSS 1168×654; touch radius/force
absent; recorded defaultPrevented/preventedAfter false (investigate real prevention). Real sequence:
touchstart t=19324 id1(640,522), t=19337 id2(567,624), alternating changedTouches touchmoves t=19339+,
touchend t=20349 id2(995,651), t=20356 id1(1063,576), mouse pointermove id1 t=20357; second pinch
t=20963 id1(752,742), t=20964 id2(962,441), touchmoves through t=21341.

New tests required:
1. Pure touch gesture state replay fixture with exact sequence above (and both-contact/full-changed
   variant): 1-finger orbit, 2-finger centroid pan + distance zoom simultaneously, no twist, zero camera
   jump on 1→2 and 2→1 transitions, CSS pixel scale/no DPR factor, missing radius/force fail-open, cancel/blur
   reset, frame coalescing.
2. Chromium CDP integration: TouchEvent-only synthetic `Touch`/`TouchEvent` dispatch to real canvas (no
   touch PointerEvents) in opt-in mode: one-finger orbit, two-finger pan+zoom, menu/UI scale and
   `visualViewport.scale` invariant, no tool/selection/undo; both-event CDP touch path deduplicated to one
   camera delta and no duplicated camera/orbit; pointer-only fallback remains when TouchEvent absent (unit);
   default touch mode one-finger tool/two-finger pointer behavior unchanged; real pen events alongside
   active TouchEvent camera still draw/reproject/release safely.
3. Native WebKitGTK TouchEvent-only behavior cannot be executed in this Linux container if WebKitGTK not
   available; document honest harness limitation and provide the isolated artifact + exact physical test.
4. Diagnostics: chosen path, effective prefs, build identity, per-event `preventedInHandler`,
   post-dispatch prevented (microtask + timeout), active touch ids/counts, camera deltas during contacts,
   concise start/end lifecycle retained even when ring buffer truncates middle; overhead bounded.
5. Default prevention at real canvas target: non-passive listeners hit canvas target, preventDefault
   actually sets defaultPrevented inside handler; test duplicate viewport/canvas listeners don't double
   count; compatibility mouse events after touch suppressed from camera/tool paths.
6. Physical retest checklist: enable diagnostic, one finger orbit (smooth/stable), two-finger centroid pan +
   pinch zoom simultaneously, no twist, no app scale, release outside/cancel/blur, both orders pen
   separately, default touch mode unchanged; save trace and report exact counts/deltas.
