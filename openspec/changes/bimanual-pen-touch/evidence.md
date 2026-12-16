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

## Final x86_64 Linux artifact

- Fork-only CI builds an unsigned AppImage and deb from the final feature commit without publishing a
  release, installing anything, or adding CI changes to the feature branch. The workflow lives only on a
  `build/pen-x64-*` fork branch and pins the exact feature SHA in checkout + `Verify exact source`.
- Exact source commit, GitHub Actions run URL, artifact name/path, SHA-256 of AppImage and deb, and the
  physical checklist are recorded in the artifact directory `TESTING.md` next to the downloaded files
  (`/home/ubuntu/sketchcraft-pen-build-<sha7>/TESTING.md` on Eddy).
- The final source commit for this evidence is the HEAD of `feature/pen-pointer-input` when the final
  fork-only build is triggered; its `BUILD-INFO.txt` records that exact SHA.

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
