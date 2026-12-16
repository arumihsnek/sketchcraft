# Pen and touch input in the 3D view

The [pen and touch settings](../guide/01-getting-started.md#finding-your-way-around) belong in the viewport.
They have to work with every tool, before three.js handles the press. A
[plugin tool](../PLUGINS.md#tools-sketchcrafttool) gets snapped moves and clicks for its own tool, not the
page, pointer capture or camera controls. Nothing here changes that boundary, the snap rules in `viewmath`,
the engine or the model.

- `touch.ts` admits one pointer, or several fingers. A rejected contact can't take over halfway through.
  OrbitControls tracks pointer IDs together but only stores touch positions for a pinch. Even a release over
  a panel reaches its document listener. Filtering just tool clicks or just `pointerdown` isn't enough.
  `contactButton` / `penContactKind` distinguish tip, barrel and inverted eraser-tip contact; a barrel bit
  held while the tip lands no longer turns that tip into a camera or eraser press.
- `Viewport.tsx` refreshes the tool's position on tip contact. Mouse, pen tip and right click retain their
  existing paths; pen barrel behaviour is selected per input in `MousePrefs` (below). A later button change
  arrives as a move: a barrel release during a tip contact only changes modifier state and never ends the
  tool contact. Cancellation or early capture loss ends the drag without sending a click or committing the
  preview. Commands already issued on press aren't rolled back. `capturePointer` guards pointer capture so
  a lost/synthetic release cannot abort the tool handler.
- `touchNav` in `MousePrefs` (off by default) reserves fingers for camera navigation: one finger orbits
  instead of using the tool, two still pinch, and an anchored tool operation is left alone until all fingers
  lift. `ViewportPointers` still stops mixed devices reaching OrbitControls.
- **Canonical TouchEvent touchscreen camera (WebKitGTK):** physical WebKitGTK 2.54.2 delivered real
  two-finger contacts only as `TouchEvent` (zero `pointerType=touch` PointerEvents). In opt-in camera modes
  (`touchNav` or `penTouchBimanual`) when TouchEvent exists, `app/src/touchgesture.ts` and `Viewport.tsx`
  make TouchEvent the single camera owner: OrbitControls's touch table is disabled (`ONE/TWO` null), touch
  PointerEvents are swallowed before tools/controls, and touch-generated compatibility mouse events
  (`sourceCapabilities.firesTouchEvents` or during an active touch contact) and recent compatibility wheel
  events are ignored after default prevention. Contacts keep stable identifiers from `changedTouches` and a
  coherent active-contact snapshot; 1→2→1 transitions re-anchor with zero camera jump. One finger uses
  `orbitRad` (or configured pan/none); two fingers use centroid translation pan (new `panCamera` matching
  OrbitControls' CSS-pixel screen-space pan) plus distance-ratio `dolly` zoom simultaneously, with no twist
  in default `panZoom`; `rotateZoom` maps centroid drag to orbit plus pinch zoom. All math uses CSS pixels
  (no DPR scaling). Updates accumulate per touch event and apply once per animation frame (flushed on
  end/cancel/blur) via `camera.updateMatrixWorld()` + `controls.update()`, so anchored previews reproject from
  the current camera. Window touch move/end/cancel listeners exist only while a gesture is active (outside
  release), and cancel/blur reset contacts, pending deltas and `cameraTouches`. Missing Touch radius/force
  geometry fails open for palm classification; no palm thresholds were tuned. Default touch mode and the
  pointer-only fallback (no TouchEvent API) keep the existing pointer/OrbitControls path, and pen/mouse/
  trackpad handling is unchanged.
- `penTouchBimanual` (off by default) lets **the pen edit while fingers move the camera**, including while a
  Line/Rectangle anchor is pending and while the pen tip stays physically down. Tool ownership (pen/mouse)
  and camera touch ownership are separate: accepted touches never reach tool listeners, pen pointers never
  enter OrbitControls's pointer table in this mode, and one-finger/two-finger actions come from the Touch
  section of the settings. Defaults are one-finger orbit and two-finger centroid pan + distance zoom
  simultaneously, with no default twist; one finger can be configured Pan/None and two fingers
  Rotate+zoom instead of pan+zoom. Existing mouse and default non-bimanual touch semantics are untouched.
- Selection has an explicit freeze policy during finger navigation: on pen-down `downSelect` stores the
  view-projection matrix and canvas rect in the box operation. Finger camera changes during a pen-held
  drag-box move the camera and reproject/generate the view normally, but pen release commits the box
  against the pen-down view. Touch movement/release never changes selection, cancels the box or commits
  geometry. A deliberate pen release selects from the frozen view; a pen cancel discards the fresh box.
- Pen preview reprojection uses the existing `move()` snap path from unchanged world anchors (`op.p0`,
  rectangle axes) on OrbitControls `change`; no engine command runs during finger navigation. Touch
  release/cancel never confirms; a moved pen release or second pen click confirms, and Undo is one step.
- **Per-input pen actions** (all in `app/src/peninput.ts`, `app/src/viewport/mouseprefs.ts` and the Pen
  section of the settings dialog):
  - **Barrel / side button** (`penBarrel`, default `lastTool`): toggles the current and last distinct
    editing tool exactly once per explicit press edge (`PressEdge`), including a press reported while
    hovering; never from movement, proximity or release. While a tip contact, pending operation, plugin
    interaction or modal is active, the default toggle is ignored — no geometry commit or cancel — and the
    next fresh press works. Blur/cancel clears held state. Alternatives: Undo, Ctrl-style add, Shift-style
    toggle, Ctrl+Shift-style subtract, Alt modifier, None, explicit Orbit/Pan camera drag, and context menu.
    Modifier actions are applied as event-view overrides only (`withPointerOverrides`); no OS key events are
    synthesized. Explicit camera/menu barrel conflicts during a tip stroke or active touch camera retain the
    safe conflict rule (interrupt without commit/menu; no pointer-table mixing). Right click and mouse
    semantics are unchanged.
  - **Rear eraser / cap button** (`penRearEraser`, preference default `undo`): fires only when a distinct
    rear signal is observed (`isRearButtonSignal`: pen button 5 with buttons bit 32 clear) and never from
    eraser-tip contact or proximity. Trigger is once per press edge; release is a no-op, so Undo is never
    duplicated. Observations (`barrel`, `barrelHover`, `eraserTip`, `rearEraser`, `tilt`, `contactGeometry`)
    are persisted locally and displayed in the dialog and diagnostic overlay; the dialog warns when the
    rear button has not been observed separately. Other signals (e.g. Bluetooth/keyboard) are recorded by
    the diagnostic and not assumed. Alternatives: last tool, None, context menu.
  - **Inverted eraser tip** (`penEraserTip`, default `none`): detected from `button=5` or `buttons & 32`.
    `none` swallows all eraser-tip events (no hover/contact action, no selection, no Undo). `currentTool`
    treats contact as a normal tip; `select` temporarily uses Select; `hide` invokes the existing Eraser-hide
    semantics (Shift modifier via event override, no delete, normal Undo); `eraserTool` temporarily uses the
    existing Eraser tool. Temporary modes start only on tip contact, restore the prior tool on release or
    cancel/blur/capture loss, and have no destructive hover.
- **Viewport gesture consumption and UI scale:** `.viewport` and its canvas set `touch-action: none` and
  `overscroll-behavior: none`; `Viewport.tsx` registers active non-passive listeners on the canvas for
  `touchstart`/`touchmove`/`gesturestart`/`gesturechange` and on the viewport parent for Ctrl-wheel,
  calling `preventDefault` only when cancelable. Camera gestures therefore do not become WebKitGTK page
  zoom; menus and app UI CSS scale stay invariant while intentional UI scale/OS accessibility elsewhere is
  preserved. Native inspection (Tauri 2.12.5, Wry 0.57.2, webkit2gtk 2.0.2 in the crate cache;
  `app/src-tauri/tauri.conf.json`): SketchCraft does not enable `zoomHotkeysEnabled`; Wry defaults
  `zoom_hotkeys_enabled` and `back_forward_navigation_gestures` to false and injects its synthetic zoom
  hotkey/button polyfill only when zoom hotkeys are enabled. Wry sets the WebKitGTK
  `enable_back_forward_navigation_gestures` attribute and `zoom_text_only` is a WebKitGTK setting, but no
  portable Tauri/Wry option was found that disables all WebKitGTK pinch zoom independently of web content.
  No Rust/native change was made; the TS viewport boundary is the portable fix. Physical WebKitGTK 2.54.2
  delivery/gesture consumption still needs the human trace below before claiming hardware acceptance.
- **Opt-in input diagnostic** (`inputdiagnostics`, off by default; `app/src/inputdiag.tsx`): a local-only
  overlay with Copy/Save JSONL trace (no network). It records pointer down/move/up/cancel with
  `pointerType`, id, button/buttons, client coords, width/height, pressure, tilt/twist, touch-action,
  `sourceCapabilities.firesTouchEvents`; touchstart/move/end/cancel with touches/changed radii/force/
  prevent/cancelable; wheel delta/modifiers; gesture events; contextmenu. A window-capture listener records
  every event (including events later stopped before window bubble), and a window-bubble finish records the
  final `defaultPrevented`/`preventedAfter` plus the handler's own `preventedInHandler`, path/handler and
  active ids/delta; this avoids the old capture+`queueMicrotask` timing artifact that could run before
  downstream listeners and falsely report `preventedAfter=false`. The metadata header includes chosen path,
  counts, effective prefs, build version/build id/user agent, `visualViewport.scale`, viewport/canvas CSS
  touch-action, camera probe, accepted/rejected/blocked touch ids, OrbitControls pointer ids/state, touch
  gesture counts/frames/active ids/pending/last camera delta/apply ms/suppressed-pointer counts, and a
  concise retained `lifecycle` (start/end entries are kept separately from the 4000-event ring buffer so
  starts are not truncated). The overlay shows path/counts/camera delta/build; it observes passively and
  never blocks input; the viewport's own listeners enforce prevention.
- **Unified settings dialog** (`app/src/mousedialog.tsx`, title **Mouse, trackpad & pen/touch**): sections
  Mouse, Trackpad, Touch, Pen with independent validated selectors. `MousePrefs` persists
  `penBarrel`/`penEraserTip`/`penRearEraser`/`penTouchOne`/`penTouchTwo`/`inputDiagnostics` alongside
  `touchNav`/`radialMenu`/`penTouchBimanual`; `cleanPrefs` validates values and `mappingVersion` migrates a
  legacy saved barrel `orbit` to `lastTool` while preserving explicit pan/none and allows new explicit
  orbit. All 16 locale catalogs keep key parity. Presets remain based on mouse/trackpad settings; changing
  pen/touch overrides shows a mixed custom preset as before.
- The Value box remains the single parser. On touch, tapping its input opens the platform keyboard; its
  visible Enter and Cancel buttons call the existing submit and cancel paths, as Escape and form submit do on
  a computer. No second numeric grammar or custom keypad.
- On a touch-capable screen a small modifier toolbar exposes one-shot Shift and Copy plus red, green and
  blue axis locks through `viewport/touchmods.ts`. A one-shot applies only to the next primary contact;
  Escape, cancelling, changing tool or losing focus clears it and any axis lock. Keyboard shortcuts keep
  working while the toolbar is present.
- An optional radial menu (off by default) is enabled in these settings. Its Commands button opens Undo,
  Redo, Zoom extents and Select; the scrim or Escape closes it without reaching the canvas, and right click,
  the context menu and explicitly configured pen barrel navigation are unchanged.
- Bimanual mode adds conservative, selective palm handling in `palm.ts`: only a contact with broad/elongated
  geometry relative to the viewport, recent pen position/context, and a stable non-vertical screen-space tilt
  placing it on the asymmetric barrel/support side is rejected; any missing geometry, missing/stale/noisy
  tilt, near-vertical pen, thumb/finger outside the multi-cue match, or a contact accepted before pen context
  fails open. Decisions are immutable per contact until it lifts (never promoted or revoked mid-contact).
  The cue set follows the external Kahuku input-contract evidence (commit `3dbecf6`: independent evdev
  readers, `docs/phase2.3-input-contract-decision.md`, `docs/phase2-real-trace-baseline.md`,
  `docs/input-contract.md`); raw major/minor values are not copied into CSS/DOM units and no global OS palm
  rejection, privileged evdev bridge or pressure-based heuristic is used. Physical WebKitGTK tilt sign/axis
  and contact delivery remain a calibration gate.

## Checking a device

Run `node tools/ui-tests/run.mjs pen-input touch-value touch-tools touch-radial touch-bimanual pen-mapping touch-webevents` plus the related regression suites as in [CONTRIBUTING](../../CONTRIBUTING.md). The pen suites use Chromium's DevTools Protocol, not a digitizer. `pen-mapping` covers defaults, migration, unified dialog, configurable gesture mappings, UI-scale invariance, diagnostic export, frozen selection with concurrent touch, last-tool toggling, modifier overlays, eraser-tip actions and rear Undo dedupe. `touch-webevents` exercises the TouchEvent-only camera path (`new Touch`/`TouchEvent` DOM dispatch, no fabricated PointerEvents), trusted CDP both-event dedup, frame coalescing, 1→2→1 re-anchoring, prevention diagnostics, ring-buffer lifecycle retention, missing-geometry fail-open and real pen + TouchEvent camera workflow. Unit `tests/touchgesture.test.ts` replays a deterministic fixture reconstructed from the real WebKitGTK trace (exact anchors/counts/structure; intermediate move coordinates are linear interpolation where raw points were not supplied). This container has Chromium, not WebKitGTK 2.54.2; real native acceptance stays a human gate.

Kahuku Resonance source review (`/home/julio/code/kahuku-friction-resonance` @ `3dbecf6`, read-only, ideas
only): independent evdev touch/stylus streams and `SYN_REPORT` coherent snapshots motivated stable contact
ids + frame-coalesced snapshots; the baseline documents five concurrent fingers (six including palm), geometry
vs pressure and raw finger/palm bounds (never used as CSS units). Legacy decoders in that repo use wrong
`BTN_STYLUS=0x146`/`BTN_STYLUS2=0x14b` (kernel has `0x14b`/`0x14c`; `BTN_TOOL_RUBBER=0x141`,
`BTN_TOUCH=0x14a`), so its captured "btn_stylus2" transitions are actually `BTN_STYLUS` and do not prove a
distinct rear click. We did not copy those constants or add raw evdev access; if native pen data is still
missing after physical retest, a bounded read-only comparison against existing-permission Resonance captures
can follow under an explicit human gate before any raw-device bridge/permission change.

Browser-simulator boundary: Chromium CDP `Input.dispatchMouseEvent` cannot express a pen eraser button
(only left/middle/right; its `buttons` mask is overwritten), so `pen-mapping` dispatches explicit DOM
`PointerEvent`s with `button=5`/`buttons=32` for eraser-tip and rear-button simulation. That is a simulator
limit, not a relaxation of WebKitGTK acceptance. The suite also asserts that viewport `touch-action` is
`none`, touch/gesture/ctrl-wheel defaults are consumed, app UI CSS size and `visualViewport.scale` stay
invariant during touch pinch, and the diagnostic trace exports JSONL with metadata and events.

On hardware (throwaway model, isolated launch), turn on **Show input diagnostic overlay**, reproduce the
gesture or pen action, and use **Save trace** or **Copy trace**; record OS/compositor, WebKitGTK version,
app/build SHA, whether the trace shows real `pointerdown/move/up`, `touchstart/move/end`, `gesture*`, wheel
and `visualViewport.scale` changes. Check:

1. Tap two Rectangle corners without hovering, then drag a rectangle. Check the corners and undo each.
2. In the Pen section: barrel default toggles current/last editing tool once per explicit press, including
   hovering; hover alone does nothing; a press during a pending shape is ignored without losing it; try
   Undo, add/toggle/subtract/Alt modifiers, None, explicit Orbit/Pan and Menu. Check no stuck modifier after
   blur/cancel/tool change.
3. Inverted eraser tip: default None must do nothing; try Current tool, Select, Hide (Undo unhides), and
   temporary Eraser (Undo restores). Check hover/proximity never acts and prior tool is restored.
4. Rear eraser/cap button: check whether the diagnostic/settings report it observed separately; if your
   device reports it as a distinct pen signal, default Undo should run once per press, never duplicated by
   eraser-tip contact or release. Record any keyboard/Bluetooth signal the browser does not expose.
5. Enable **Pen edits, fingers move the view (can be at the same time)**. Check one-finger orbit and
   two-finger centroid pan + pinch with no twist; try changing one/two-finger actions. Verify menus and UI do
   not scale on viewport pinch, `visualViewport.scale` stays stable, and a pen-held selection drag-box
   selects the pen-down view's contents while fingers navigate. Check touch never changes selection or
   commits, and a deliberate pen release commits once with one-step Undo.
6. Try pen first then finger, finger first then pen, continuous pen tip down + finger camera, anchors,
   cancellation/lost capture, explicit Orbit/Pan/Menu barrel conflicts, right click afterwards, palm and
   thumb/finger acceptance, mirrored/rotated cases. Read the diagnostic trace for raw
   `pointerType`/`button`/`buttons`/`tiltX/Y`/`width`/`height`/`pressure` and any missing events. If
   WebKitGTK/libinput suppresses touches, preserve the trace and isolate the boundary; do not tune palm
   thresholds speculatively or change global OS/compositor/driver settings.

Physical acceptance on Kahuku (x86_64 GNOME Wayland, WebKitGTK 2.54.2, stock 0.3.19 untouched) remains a
human gate.

## Possible follow-ups

1. **Hardware calibration for palm cues:** measure WebKitGTK contact geometry, tilt signs/axes/rotation and
   compositor delivery on Kahuku before tuning; compare accepted/rejected traces against the external
   instrument evidence. Do not promote heuristic size thresholds into CSS units without traces.
2. **Pressure/tilt tools and unknown rear signals:** remain unsupported pending real device data; no raw
   evdev bridge or global OS palm rejection is in scope.
