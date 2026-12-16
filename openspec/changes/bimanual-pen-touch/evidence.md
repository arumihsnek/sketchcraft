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

## Final x86_64 Linux artifact

- Fork-only CI builds an unsigned AppImage and deb from the final feature commit without publishing a
  release, installing anything, or adding CI changes to the feature branch. The workflow lives only on a
  `build/pen-x64-*` fork branch and pins the exact feature SHA in checkout + `Verify exact source`.
- Exact source commit: `e37e2395a79c4228eae628dad15632b37cbfa097` (`feature/pen-pointer-input`, implementation
  and docs/OpenSpec commit).
- GitHub Actions run: https://github.com/arumihsnek/sketchcraft/actions/runs/49702447505
- Workflow branch/commit: `build/pen-x64-e37e239` at `44629b70b132f56d5e7c4f4f86c5eab373601db3`
  (fork-only `.github/workflows/pen-linux-x64-artifact.yml`; not in feature branch).
- Artifact: `pen-linux-x64-e37e239`; local path on Eddy: `/home/ubuntu/sketchcraft-pen-build-e37e239/`
- AppImage SHA-256: `e933e9057d0e3017f32d024dbb924f26ebb5b06da67b9d86db1bf629f6596c36`
- deb SHA-256: `98e321a2d9ff48726fbd18a37f293ee7b89bdc21827bb8f588bc2759a3418fbe`
- `BUILD-INFO.txt` records commit `e37e2395a79c4228eae628dad15632b37cbfa097`, Rust 1.99.1, Node 22.23.5,
  built 2026-12-16T02:43:15Z; `sha256sum -c SHA256SUMS` verified both files.
- Physical checklist, isolated launch commands and diagnostic instructions are in
  `/home/ubuntu/sketchcraft-pen-build-e37e239/TESTING.md`. Physical WebKitGTK/digitizer acceptance on
  Kahuku remains pending; no upstream PR/merge/release/stock install was performed.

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
