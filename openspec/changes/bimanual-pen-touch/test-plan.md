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
