# Evidence — bimanual pen/touch change

## Automated verification (executed before the artifact build)

- `cd app && npx tsc --noEmit`: passed.
- `cd app && npm run check`: passed (`all checks passed`).
- Focused Vitest:
  `npx vitest run --maxWorkers=1 tests/palm.test.ts tests/touch.test.ts tests/touchmods.test.ts tests/mouseprefs.test.ts tests/cage.test.ts tests/rightclick.test.ts tests/pivot.test.ts tests/wheel.test.ts tests/locale.test.ts`
  → 9 files passed, 89 tests passed.
- Browser suites (`node tools/ui-tests/run.mjs ...` on scratch bridge + Vite/Chromium):
  `pen-input`, `touch-value`, `touch-tools`, `touch-radial`, `touch-bimanual`, `right-click` → all passed.
  `touch-bimanual` covers:
  - pen tip down + one-finger orbit and two-finger pan/pinch, anchor invariance, preview reprojection, no touch commit, one-step Undo;
  - finger-first pending anchor, touch release/cancel no commit, camera no snap-back, later pen confirmation;
  - finger already down while pen draws, separate ownership and commit/Undo;
  - Line anchor/preview reprojection while pen tip stays down;
  - barrel conflict during tip stroke/touch camera (no commit/menu/OC mixing), right-click menu and barrel navigation intact afterward;
  - explicit capture drop + `lostpointercapture` event path and synthetic `pointercancel` discarding a fresh preview;
  - selective palm rejection with CDP pen tilt and touch radius, fail-open finger inside zone, palm outside zone, palm-before-pen preserved, and two accepted fingers + rejected palm.
- `openspec validate bimanual-pen-touch`: valid.

## Observed browser boundary

Chromium 151 CDP delivered `tiltX`/`tiltY` for pen and mapped touch `radiusX`/`radiusY` to PointerEvent
`width`/`height` (2×radius). Explicit `releasePointerCapture` dropped real capture, but headless Chromium
did not emit `lostpointercapture` for that pen probe in this environment; the browser test asserts the real
capture drop and exercises the `lostpointercapture` event path separately. This is browser-level evidence,
not digitizer/WebKitGTK proof.

## Refinement automated verification (2026-12-16)

Executed after implementing the physical-failure fixes and the independent pen mappings on top of
`7692c716` / `3dcd3459`:

- `cd app && npx tsc --noEmit`: passed.
- `cd app && npm run check`: `all checks passed` (notably built-in skins/restore/plugin sandbox checks; earlier
  broad-suite baseline failures in `community-plugins`/`flythrough`/`subdivide` are pre-existing and untouched).
- Focused Vitest (10 files):
  `npx vitest run --maxWorkers=1 tests/palm.test.ts tests/touch.test.ts tests/touchmods.test.ts tests/mouseprefs.test.ts tests/cage.test.ts tests/rightclick.test.ts tests/pivot.test.ts tests/wheel.test.ts tests/locale.test.ts tests/peninput.test.ts`
  → **10 files passed, 95 tests passed**. This includes `peninput.test.ts` (editing-tool history/last-tool,
  `PressEdge`, rear-signal vs eraser-tip distinction, pointer overrides, persisted observations), new
  `touch.test.ts` contact kind/button cases, and `mouseprefs.test.ts` migration/default/validation coverage.
- Browser suites (`node tools/ui-tests/run.mjs ...` on scratch bridge + Vite/Chromium):
  `pen-input`, `touch-value`, `touch-tools`, `touch-radial`, `touch-bimanual`, `pen-mapping`, `right-click`
  all passed after the final source changes. `gestures-and-escape` also passed earlier in the same working
  tree before the final pen-only pointerUp guard/capture wrapper; its mouse/UI paths were not changed.
  `pen-mapping` covers:
  - Mouse/Trackpad/Touch/Pen sections and independent defaults/persistence in **Mouse, trackpad & pen/touch**;
  - `.viewport`/canvas `touch-action: none`, consumed touchmove/gesturestart/ctrl-wheel defaults, opt-in
    one-finger orbit and two-finger pan+pinch defaults with no twist, configurable rotate+zoom/pan, invariant
    app UI CSS size and `visualViewport.scale`, accepted/rejected touch IDs + OrbitControls pointer ownership in the metadata, and local diagnostic overlay/JSONL Save-trace export;
  - frozen pen-down selection view-projection/rect while fingers navigate the camera during a pen-held
    selection drag-box; touch never changes selection or commits, deliberate pen release selects face 2;
  - barrel default last-tool toggle once per explicit press (hover press), pending rectangle untouched/no
    commit/cancel, configured Ctrl-style add modifier across hover-button transition/tip-down/up order, and
    blur reset;
  - inverted eraser tip default None (no selection/action), temporary Eraser with prior-tool restoration and
    Undo, Hide with Undo restore, and rear distinct signal Undo once per press with no release/eraser-tip
    duplicate plus settings observability text.
- `openspec validate bimanual-pen-touch`: valid (new requirements are under ADDED Requirements).

### Native investigation boundary recorded (no unverified native claim)

Read-only inspection of the locally available Tauri 2.12.5, Wry 0.57.2 and webkit2gtk 2.0.2 crate sources and
`app/src-tauri/tauri.conf.json`:
- `app/src-tauri/tauri.conf.json` does not enable `zoomHotkeysEnabled`; Wry defaults
  `zoom_hotkeys_enabled: false` and `back_forward_navigation_gestures: false`; Tauri injects its synthetic
  zoom-hotkey script only when zoom hotkeys are enabled.
- Wry's WebKitGTK backend applies `set_enable_back_forward_navigation_gestures(attributes.…)`; WebKitGTK exposes
  `zoom_text_only`, but no portable Tauri/Wry configuration was found that disables all WebKitGTK pinch zoom
  independently of web content. Wry's synthetic mouse-event code only scales coordinates if page zoom changed.
- Portable fix implemented in TS/UI: viewport `touch-action: none`/`overscroll-behavior: none`, active
  non-passive touch/gesture/ctrl-wheel default prevention, and diagnostic `visualViewport.scale`/CSS trace.
  No Rust/native change was made and no compositor cause is claimed; physical WebKitGTK 2.54.2 verification
  with a saved trace remains pending.

### Browser simulator limitation observed (not acceptance)

Chromium CDP `Input.dispatchMouseEvent` cannot express a pen eraser button: `button:'eraser'` is rejected as
an invalid mouse button, and `button:'left', buttons:32` is delivered to DOM as `button=0, buttons=1` (CDP's
buttons mask is normalized by the pressed button for pen). `pen-mapping` therefore dispatches explicit DOM
`PointerEvent`s with `button=5`/`buttons=32` for eraser-tip and rear-button cases and documents this in the
suite and `docs/dev/pen-input.md`. The unit tests cover `contactButton`/`penContactKind`/`isRearButtonSignal`.
This is a Chromium simulator boundary, not a relaxation of WebKitGTK/real-digitizer acceptance. Earlier
Chromium 151 findings (pen tilt delivered, touch radius→width/height 2×, explicit capture drop without
`lostpointercapture` event) still apply.

## Final x86_64 Linux artifact (TouchEvent camera correction)

- Fork-only CI builds an unsigned AppImage and deb from the exact feature commit without publishing a
  release, installing anything, or adding CI changes to the feature branch. The workflow lives only on a
  `build/pen-x64-*` fork branch and pins the exact feature SHA in checkout + `Verify exact source`.
- Exact source commit: `ec27fb0769aace339cc9b21afb11ae6fdfc181ab` (`feature/pen-pointer-input`;
  `Handle WebKitGTK touch camera through canonical TouchEvent snapshots and diagnostics`).
- GitHub Actions run: https://github.com/arumihsnek/sketchcraft/actions/runs/49711292280
- Workflow branch/commit: `build/pen-x64-ec27fb07` at `3efaa1d5fb179d6d92d552e0ff3af9cd74048ecd`
  (fork-only `.github/workflows/pen-linux-x64-artifact.yml`; not in feature branch).
- Artifact: `pen-linux-x64-ec27fb07`; local path on Eddy: `/home/ubuntu/sketchcraft-pen-build-ec27fb07/`
- AppImage SHA-256: `e41c88996470e3acb1e5a798fa18553f1826d7922f66f3cd94adf8cb0eea1e4e`
- deb SHA-256: `36a53ca530bcb03f85f8ed85b7c9089c4d515dd2b4f3d577c28e6403d99fc2dd`
- `BUILD-INFO.txt` records commit `ec27fb0769aace339cc9b21afb11ae6fdfc181ab`, Rust 1.99.1, Node 22.23.5,
  built 2026-12-16T03:45:00Z; `sha256sum -c SHA256SUMS` verified both files. The build step embedded
  `VITE_BUILD_ID=ec27fb0769aace339cc9b21afb11ae6fdfc181ab` into diagnostics build identity.
- Physical checklist, isolated launch commands, diagnostic expected values and retest instructions are in
  `/home/ubuntu/sketchcraft-pen-build-ec27fb07/TESTING.md`. Physical WebKitGTK/digitizer acceptance remains
  **failed/pending** until Julio retests this artifact and confirms the TouchEvent camera/prevention trace;
  no upstream PR/merge/release/stock install was performed.

### Previous artifact (historical, WebKitGTK TouchEvent-only failure)

- Source `e37e2395a79c4228eae628dad15632b37cbfa097`, run
  https://github.com/arumihsnek/sketchcraft/actions/runs/49702447505, artifact `pen-linux-x64-e37e239`,
  AppImage SHA-256 `e933e9057d0e3017f32d024dbb924f26ebb5b06da67b9d86db1bf629f6596c36`,
  deb `98e321a2d9ff48726fbd18a37f293ee7b89bdc21827bb8f588bc2759a3418fbe`; physical failure #2 above.

## Human gate (pending)

Physical pen/touch calibration and acceptance on Kahuku (x86_64 GNOME Wayland, WebKitGTK 2.54.2, stock
0.3.19 untouched) remains pending. Required observations before tuning or an upstream PR: real
`pointerType`/`tiltX`/`tiltY`/`width`/`height`/`button`/`buttons`/pressure delivery, tilt sign/axis/rotation,
compositor-suppressed input boundary, palm after/before pen, thumb/finger near pen, palm outside zone,
left/right mirrored handedness and screen rotation, continuous pen+finger contact, confirmation/Undo,
barrel conflicts and cancellation/capture loss. External Kahuku instrument evidence at commit `3dbecf6`
is cited as design input, not as proof of DOM/WebKit delivery.


## Physical acceptance result (2026-12-16)

Physical acceptance **failed** on Kahuku with artifact `pen-linux-x64-8b52d8b3` (source `8b52d8b3`,
downloaded at `/home/julio/Downloads/pen-linux-x64-8b52d8b3`). Julio reported: (1) fingers cannot navigate
while pen tip is down selecting; (2) fingers do not navigate the 3D view; two-finger pinch scales the entire
app including menus; (3) thumb/barrel causes orbit during hover, unwanted; (4) wants barrel configurable
modifier e.g. Ctrl additive selection; (5) rear eraser button/hover and inverted eraser tip separately
mappable; (6) wants unified Mouse, trackpad & pen/touch settings with per-input mappings. Environment:
x86_64 GNOME Wayland, WebKitGTK 2.54.2, GNOME accessibility screen-magnifier-enabled=false read-only
verified, stock 0.3.19 untouched. Root cause not yet proven; do not claim compositor cause before native
event trace. This supersedes earlier "pending" wording: physical retest remains required after diagnostic
and fixes; earlier Chromium tests are not physical acceptance.


## Physical acceptance result #2 — WebKitGTK TouchEvent-only trace (2026-12-16)

Artifact `pen-linux-x64-e37e239` (source `e37e2395a79c4228eae628dad15632b37cbfa097`), Kahuku x86_64 GNOME
Wayland, WebKitGTK 2.54.2, stock 0.3.19 untouched. Julio reports finger orbit very poor and two-finger
pan/zoom still does not work. Exported diagnostic JSONL: 4001 records = 1 meta + 4000 retained events:
- 3589 touchmove (1237 one-touch, 2352 two-touch), 33 touchstart, 34 touchend, 0 touchcancel;
- 9 wheel, 329 pointermove, 3 pointerdown, 3 pointerup — all pointerType=mouse;
- 0 pointerType=touch, 0 pointerType=pen in retained export (ring buffer truncates start; do not infer
  pen/touch concurrency or pen identity; compositor is NOT blamed for captured gestures);
- canvas/viewport computed touch-action none; meta visualViewport.scale=1, DPR=2, canvas CSS 1168×654;
  acceptedTouches/orbitPointers empty at export (snapshot only);
- touch radiusX/Y/force absent; all recorded TouchEvents defaultPrevented=false / preventedAfter=false
  where recorded; prevention/capture ordering to be investigated rather than inferred;
- examples: touchstart t=19324 touches=1 id1(640,522); t=19337 touches=2 id2(567,624); touchmove t=19339+
  changedTouches alternates individual IDs; touchend t=20349 touches=1 id2(995,651), t=20356 touches=0
  id1(1063,576), t=20357 pointermove mouse id1 buttons=0 same location; second pinch t=20963 id1(752,742),
  t=20964 id2(962,441), touchmoves through t=21341.

Root cause at DOM boundary: touchscreen camera handling relied on PointerEvents/OrbitControls; WebKitGTK
delivers these contacts via TouchEvent only. Prior Chromium PointerEvent tests missed this path. Physical
acceptance remains failed until corrected TouchEvent path is retested on Kahuku.


## Physical failure #2 implementation and source-review evidence (2026-12-16)

### TouchEvent canonical camera and diagnostics v2 (implemented)

- `app/src/touchgesture.ts`: pure `TouchGestureController` with stable contact identifiers, coherent
  active-contact snapshots, `changedTouches` merge, 1→2→1 re-anchoring without jumps, CSS-pixel orbit
  (`yaw=-2π·dx/height`, `pitch=2π·dy/height`), pan+pinch distance-ratio zoom simultaneously with no twist,
  configurable `orbit/pan/none` and `panZoom/rotateZoom`, zoomSpeed, missing-geometry-tolerant contact sample
  conversion, and `touchCameraOwner` selecting `touch-events` vs `pointer` vs `default`.
- `app/src/Viewport.tsx`: in opt-in camera modes (`touchNav` or `penTouchBimanual`) when TouchEvent exists,
  TouchEvent is the single camera owner: OrbitControls `touches` are both null; touch PointerEvents and
  touch-generated compatibility mouse (`sourceCapabilities.firesTouchEvents` or during active contact) are
  swallowed before tools/controls; recent/active touch compatibility wheel is ignored after preventing its
  default; direct camera helpers (`orbitRad`, new `panCamera` matching OrbitControls pan, `dolly`) call
  `camera.updateMatrixWorld()` + `controls.update()` so preview reprojection sees current camera state;
  updates are coalesced into one rAF frame and flushed on end/cancel/blur; window touch move/end/cancel
  listeners are installed only during an active gesture for outside release; blur/cancel reset all state,
  cameraTouches and pending deltas. Existing pointer fallback and default touch mode/tool path are preserved.
  PalmGuard consumes Touch.radiusX/Y converted to width/height (2×radius, CSS pixels); missing radius/force
  yields width/height 0 and fails open (no palm tuning).
- `app/src/inputdiag.tsx` v2: window-capture recording + window-bubble finish (no microtask before downstream
  listeners), records handler `preventedInHandler`, final `defaultPrevented`/`preventedAfter`, path/handler,
  active ids, per-event deltas; meta includes counts, retained `lifecycle` (max 1000 start/end entries not
  lost to 4000-event ring buffer), build version/build id/user agent, effective prefs, touch gesture stats
  (frames, counts, active/rejected ids, pending, last camera delta and apply ms, suppressed pointer/compat
  counts), visualViewport/canvas touch-action/camera/pen observations. Overlay shows chosen path/counts/
  camera delta/build; attach at window bubble avoids per-event timers and keeps overhead bounded.
- Tauri/Wry/WebKitGTK native investigation remains as recorded above; no Rust/native/OS change and no
  privileged evdev bridge. Honest harness limitation: this environment has Chromium, not WebKitGTK 2.54.2;
  `tools/ui-tests/touch-webevents.mjs` dispatches real DOM `Touch`/`TouchEvent` objects only (no fabricated
  PointerEvents) plus trusted CDP touch for both-event dedup; physical WebKitGTK acceptance remains failed
  until Julio retests the new artifact and returns its JSONL trace.

### Trace prevention timing (root cause of old `preventedAfter=false`)

The old diagnostic recorded a TouchEvent at window capture and scheduled `queueMicrotask` to fill
`preventedAfter`/`defaultPrevented`. A microtask scheduled there can run before later listeners in the same
event dispatch (after the window-capture callback returns), so `false` in the exported old trace was not
reliable evidence that `preventDefault` failed at the canvas. v2 instead records `preventedInHandler` inside
the actual canvas handler (`__sketchcraftHandled`) and final `defaultPrevented`/`preventedAfter` at window
bubble after target listeners. Tests assert both are true for TouchEvent start/move/end and that dispatchEvent
returns false for cancelable touch events.

### Source review — Kahuku Resonance repo @ `3dbecf6` (read-only, reuse ideas only)

Verified repo `/home/julio/code/kahuku-friction-resonance` at `3dbecf6` (no code copied and no Kahuku device
changes):
- `tools/duo-instrument/run-duo-instrument.sh`: independent evdev touch frame stream -> normalize -> OSC and
  stylus stream separately; `tools/mapping_lab/sensors.py` SensorHub has independent nonblocking reader
  threads, tracks slot/tracking_id, and publishes coherent `SYN_REPORT` snapshots; consumer aggregates
  separately. Adopted as design input: stable contact identities, coherent per-frame snapshots and frame
  coalescing in our TouchEvent controller (camera applies one frame delta, not per alternating
  `changedTouches`), plus replay/trace-first validation.
- `docs/phase2-real-trace-baseline.md`: five concurrent real fingers (six contacts including palm);
  `docs/input-contract.md` separates contact geometry from pressure, raw touch major/minor finger bounds
  0..5 vs palm 8/6, no `ABS_MT_PRESSURE`, and explicitly forbids treating raw evdev units as CSS pixels. Our
  palm classifier keeps viewport-relative CSS geometry and fails open on missing geometry/tilt; no raw evdev
  units used.
- Legacy decoder bug found in `tools/stylus-capture/stylus_capture.py` and `tools/mapping_lab/sensors.py`:
  both define `BTN_STYLUS=0x146` and `BTN_STYLUS2=0x14b`; current Kahuku
  `/usr/include/linux/input-event-codes.h` has `BTN_STYLUS=0x14b`, `BTN_STYLUS2=0x14c`,
  `BTN_TOOL_RUBBER=0x141`, `BTN_TOUCH=0x14a`. `tools/stylus-capture/stylus_test_suite.py` uses correct
  values. Captured `full-test_20260611_175024` (5414 frames) contains real `tool_rubber` transitions,
  pressure 0..4095, tiltX 0..3642, tiltY -1532..2577 in raw hundredths-degree units, and "btn_stylus2"
  transitions that under the corrected codes are kernel `BTN_STYLUS` — no proof of a distinct rear click.
  This is recorded for button diagnosis only; we did not copy the incorrect constants, add raw evdev access,
  or change the rear-button default assumption (observability remains explicit and socket/Bluetooth signals
  are recorded by diagnostics, not assumed).
- Duo README proves simultaneous injected events and Julio reports historical physical concurrence; there is
  no shared-clock physical trace yet proving pen+finger concurrency in WebKitGTK. The current WebKitGTK
  trace proves real two-finger DOM TouchEvent contacts, so the portable TouchEvent adapter/one canonical
  camera state remains the priority; no compositor cause is claimed for captured gestures and no
  pen+touch/pen identity is inferred from that touch-only retained trace.
- If physical retest still misses native pen data, the bounded next diagnostic is a read-only comparison of
  available GTK/WebKit event traces against existing-permission Resonance evdev captures (explicit human
  review of any raw-device bridge/permission change; no OS/compositor/driver modifications).

### Automated verification for failure #2 changes (executed)

- `cd app && npx tsc --noEmit`: passed.
- `cd app && npm run check`: `all checks passed`.
- Focused Vitest (11 files, 100 tests passed): includes new `tests/touchgesture.test.ts` replaying
  `tests/fixtures/webkitgtk-touch-replay.ts` (real anchors/count structure from the WebKitGTK trace, linear
  synthetic intermediate coordinates where the prompt did not include every raw move; no fabricated
  PointerEvents), 1→2→1 no-jump, CSS pixels/no DPR, missing geometry fail-open, action mappings and pointer
  fallback owner selection.
- Browser suites post-change: `pen-input`, `touch-value`, `touch-tools`, `touch-radial`, `touch-bimanual`,
  `pen-mapping`, `touch-webevents`, `right-click` all passed on scratch bridge + Vite/Chromium. New
  `touch-webevents` covers TouchEvent-only one-finger orbit + real canvas prevention; two-finger centroid
  pan+pinch ratio zoom simultaneously/no twist/four alternating changedTouches coalesced into 1 frame;
  1→2→1 re-anchoring no jumps; cancel/outside release/blur reset; missing radius/force fail-open; trusted CDP
  both-event dedup (one delta, touch pointers suppressed); compat mouse/wheel suppression; 4000-event ring
  buffer start/end lifecycle retention; separate real pen tool + TouchEvent-only camera anchor/reproject/
  commit/Undo; diagnostics build/path/effectivePrefs/lifecycle/preventedInHandler/preventedAfter/camera deltas.
- `touch-bimanual` section 1 now uses an Iso (non-pole) view so finger orbit actually tilts the camera and
  preview reprojection is geometrically non-degenerate; top-view test geometry had depended on the old stale
  camera-matrix preview behavior.
- `openspec validate bimanual-pen-touch`: valid.
