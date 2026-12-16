# Design — bimanual pen + touch ownership

## Boundary

Only `app/src` pointer arbitration, a pure palm classifier, small setting/UI additions, docs and tests are
touched. No Rust, geometry engine, plugin sandbox, OS settings, raw evdev bridge or release workflow changes
belong in this change. The existing default `ViewportPointers` path stays the behavior when the opt-in is off.

## Opt-in

`MousePrefs.penTouchBimanual` (boolean, default `false`) is exposed in **Mouse, trackpad & pen/touch** as
**Pen edits, fingers move the view** (localized in all 16 locale files) and saved with the existing
preference migration (`cleanPrefs` defaults/sanitizes, presets preserve false). It implies fingers are
camera-only in this mode (same anchor-preserving semantics as `touchNav`), and enables concurrent pen tool
contacts. Turning it off restores existing mouse and touch tools. Touch contacts in this mode use
`ONE: TOUCH.ROTATE`, `TWO: TOUCH.DOLLY_PAN` (one-finger orbit, two-finger pan/pinch); existing default touch
mapping remains `DOLLY_ROTATE`. Optional rotation is left to existing default controls, not added as a new
custom orbit implementation.

## Ownership model

In bimanual mode there are two independent owners:

1. **Tool owner (pen/mouse):** tracked by the existing `ViewportPointers` (fed only pen/mouse in this mode).
   A pen tip contact owns the tool; mouse keeps its existing tool/camera behavior when no camera touch is
   active. Touches are never passed to `ViewportPointers.down` or tool listeners (marked in `gestureEvents`).
2. **Camera touch owner:** a set of accepted touch pointer IDs in `Viewport.tsx`, filtered by `PalmGuard`.
   Only these touch pointers reach OrbitControls. They never enter `ViewportPointers` or tool handlers.
   Pen pointers never enter OrbitControls while bimanual mode is active: on pen-tip `pointerdown` the
   controls are disabled only for that synchronous dispatch (restored in a microtask), and while any camera
   touch exists the document bubble filter stops pen/mouse events before OrbitControls's document listeners,
   after canvas tool listeners have run. This avoids heterogeneous pointer IDs inside OrbitControls.

Conflict rules:
- Touch down is ignored/swallowed while a pen barrel camera drag is active (no mixed OC pointer table).
- In bimanual mode, a pen barrel press while a camera touch is active or while a pen tip contact is down is
  blocked for camera/menu until release; a barrel press added during a tip stroke cancels the stroke as
  before. Without active camera touches/tip, pen barrel navigation and right-click still work as before.
- Rejected palm touches are swallowed on down/move/up and never affect tool ops or camera.

## Preview and confirmation semantics

- World anchors (`op.p0`, rectangle `p0/u/v/n`, etc.) stay in the existing tool `Op` and are never
  recomputed by touch input.
- Store the last pen pointer sample. On OrbitControls `change`, in bimanual mode with a pending line or
  rectangle and a pen sample, replay the existing `move()` path with a synthetic pen pointer sample at the
  same screen coordinates. This reuses existing snap/infer math, recomputes the preview from the fixed world
  anchor and redraws measure labels; no engine command runs during finger navigation.
- Touch release/cancel only changes camera ownership. A pen tip release commits a rectangle/line only through
  the existing explicit drag threshold (`press.fresh` + movement > 6 px) or second pen click; a stationary
  pen release leaves the anchored operation pending and a later pen click confirms. Pen `pointercancel` or
  early lost capture discards a fresh preview without commit. Undo remains one engine step per confirmed
  geometry action.

## Palm classifier

Pure module `app/src/palm.ts` (no DOM) with `PalmGuard` per-contact decisions and deterministic tests:

- `observePen(sample)`: keeps last pen tip/hover position, timestamp, down state, tiltX/tiltY degrees, and a
  short tilt history to detect stale/noisy/jumping tilt.
- `touchDown(sample, viewport, now)`: if geometry (`width`, `height`) is missing/zero or pen context is
  absent/stale or tilt is near-vertical/missing/unstable, **accept (fail open)** and record decision.
- Cues (never a single cue may reject):
  1. **Geometry:** valid contact width/height; major/minor aspect and major span relative to
     `min(viewport.width, viewport.height)` indicate a broad/elongated palm-like contact. Viewport-relative
     fractions only; no raw evdev `8/6` or CSS px constants copied from the device.
  2. **Pen context and support-side zone:** recent pen hover/tip (within a bounded recency window), coalesced
     motion samples when the browser provides them, valid
     fresh tilt (magnitude above near-vertical floor, finite, history stable), and contact on the asymmetric
     support-hand side toward the barrel inferred from the screen-space tilt direction: vector from pen tip
     to touch has positive projection along tilt vector and lies within a viewport-relative support radius.
     Sign/axis/rotation are explicit: `tiltX > 0` points screen +X, `tiltY > 0` points screen +Y, distances
     normalized by viewport min dimension; near-vertical/missing/stale/noisy data disables this cue.
  3. **History/confidence:** recent pen activity and stable tilt history; no rejected contact is ever
     promoted mid-contact, and an accepted contact is never retroactively rejected. Reject only when geometry
     + pen context + valid support-zone cue all agree and confidence exceeds threshold.
- Missing width/height, missing/stale tilt, near-vertical pen, palm arriving before pen, thumb/deliberate
  fingers outside/asymmetric zone, or a palm outside the predicted zone are accepted; documented as the
  conservative fallback. Physical hardware tilt sign/axis and WebKitGTK delivery remain a calibration gate.

## Settings and accessibility

- New checkbox uses existing `.field.check` dialog pattern; localized label, no raw units in UI.
- Radial/value/modifier toolbar behavior from prior commits remains unchanged.


## Revision 2026-12-16 — physical acceptance failure on Kahuku

The earlier automated-only assumptions above are superseded by physical reports. Artifact source
`8b52d8b3` (downloaded by Julio as `pen-linux-x64-8b52d8b3`) failed on x86_64 GNOME Wayland, WebKitGTK
2.54.2, with GNOME `screen-magnifier-enabled=false` verified read-only and stock 0.3.19 untouched.

Observed user-reported failures: (1) fingers cannot navigate while pen tip is down selecting; (2) fingers do
not navigate the 3D view and two-finger pinch scales the entire app including menus; (3) thumb/barrel causes
orbit during hover; (4) barrel should be a configurable modifier (e.g. Ctrl-style additive selection);
(5) rear eraser button/hover and inverted eraser tip need independent mappings; (6) unified Mouse, trackpad
& pen/touch settings with per-input mappings are requested. Root cause is not yet established; compositor
cause must not be claimed until native events are traced.

### Diagnostic first

Add an opt-in on-screen diagnostic panel (off by default) capturing `pointerdown/move/up/cancel`, raw
`pointerType`, `pointerId`, `button/buttons`, `tiltX/Y`, `width/height`, `pressure`, `isPrimary`, wheel
events (delta/mode/ctrlKey), `touchstart/touchmove/touchend/touchcancel` with passive/prevented status,
`gesturestart/change/end`, `touch-action` computed style, `visualViewport.scale/width`, window zoom/camera
state, pen hover vs tip/chord state, accepted/rejected touch IDs, and OrbitControls pointer IDs/state. Panel
has Copy/Save local trace (JSONL, no network) for physical reports. The diagnostic is the first artifact for
Kahuku to isolate whether WebKitGTK/Wayland delivers the expected events, suppresses them, or the app
misroutes/zooms them.

### Viewport gesture consumption and UI scale

Canvas keeps `touch-action: none`; also prevent default on touch/gesture events at the viewport boundary
and on non-passive wheel/touch listeners where needed, and inspect WebKitGTK/Wry settings (page zoom,
gesture handling, touch events, zoom hotkeys). Pinch/pan over the viewport must drive only the 3D camera
via our handlers/OrbitControls; menus and UI CSS scale must remain unchanged. Preserve intentional UI scale
(phone UI size, browser accessibility zoom outside viewport) and OS screen magnifier; no global GTK/WebKit
setting changes. If WebKitGTK consumes pinch before DOM, isolate native boundary and propose a portable
Tauri/Wry/WebKitGTK configuration/code fix only.

### Opt-in gesture defaults

In pen/touch opt-in mode: one finger orbits; two fingers simultaneously pan by centroid translation and
zoom by distance change (no default twist). Supported actions configurable (one-finger orbit/pan/none,
two-finger pan+zoom/rotate options) with persisted validated settings. Existing mouse/default touch
semantics stay unchanged when opt-in is off.

### Selection + touch and pen buttons

Pen hover must not select, drag, orbit or change modifiers. Barrel held (pointer button 2 / buttons bit 2)
in opt-in mode defaults to Ctrl-style additive selection by default, including hover-then-press and
tip-down/up order; use the app's actual selection modifier union (inspect `Ctrl/Meta/Alt/Shift` semantics and
label truthfully; no fake keyboard events). No stuck modifier after blur/cancel/up; configurable alternate
barrel actions (none, additive/Ctrl, Alt, Shift, orbit, pan, contextual/radial where feasible). Pen selection
while fingers move the camera must preserve selection/box behavior safely: define whether box/preview
reprojects from fixed world anchor or freezes during camera gesture, and never commit or alter selection from
deliberate touch camera input.

Rear eraser button is separate from inverted eraser tip (`button=5`/`buttons&32` or native observed signal).
Both map independently; default eraser tip temporarily switches to existing Eraser tool and restores the
previous tool afterward (normal undo); rear button defaults none until diagnostic identifies its event
(possibly keyboard/Bluetooth). No destructive hover.

### Unified settings

One dialog **Mouse, trackpad & pen/touch** with Mouse / Trackpad / Touch / Pen sections, no duplicate
preferences; migrate existing `sketchcraft.mouse` and touchNav/radial/bimanual settings; validate persisted
values; all 16 locale files; presets integrate cleanly and device-specific overrides remain inspectable.


### Refinement 2026-12-16 — per-input pen mapping and safe trigger semantics

Add pure `peninput.ts` action/history/observability helpers and extend persisted preferences:

- Barrel action default `lastTool`: toggle current and last distinct editing tool exactly once per explicit
  press edge. Keep a bounded tool history in Viewport updated on React tool changes. If a pen tip contact,
  pending operation (`st.current.op`), plugin interaction or modal is active, ignore the toggle rather than
  cancelling or committing geometry; the next fresh press works. Hover-only barrel reports may trigger the
  toggle once on the rising edge (explicit press), never on movement/release/proximity. Other barrel actions:
  undo, add (Ctrl-style), toggle (Shift-style), subtract (Ctrl+Shift-style), alt, none, orbit, pan and menu;
  orbit/pan remain camera drag only when explicitly selected and blend with mouse right-click menu choice.
- Rear eraser/cap action default `undo` in preference, but fires only when a distinct rear-button event is
  observed; diagnostic overlay/settings show observed state (`barrel`, `barrelHover`, `eraserTip`, `rearEraser`,
  `tilt`, `contactGeometry`). The trigger is once per press edge, carries no proximity/contact aliasing, and
  never duplicates Undo for eraser-tip contact. Current distinct pointer path is button 5 with buttons bit 32
  clear; other native signals (keyboard/Bluetooth) are recorded by diagnostics and not assumed.
- Inverted eraser-tip actions: `none` (default; swallow all eraser-tip events, no hover/contact action),
  `currentTool` (treat contact as a normal tip with the current tool), `select` (temporary Select interaction
  with restoration), `hide` (existing Shift+Eraser hide semantics via event modifier, no deletion, normal undo),
  `eraserTool` (temporary existing Eraser tool with restoration and normal undo). Temporary actions are
  entered only on tip contact, restore previous tool after release/cancel/capture loss, and never act on
  proximity/hover.
- Final settings dialog title **Mouse, trackpad & pen/touch…** with explicit Mouse / Trackpad / Touch / Pen
  sections. Validation/persistence includes mappingVersion migration (legacy saved barrel `orbit` becomes
  `lastTool`; explicit pan/none preserved). All selectors independent per input.


## Revision 2026-12-16 — WebKitGTK TouchEvent-only camera path

Physical trace evidence: WebKitGTK 2.54.2 delivered real fingers to the canvas as TouchEvents (3589
touchmove, 33 touchstart, 34 touchend, 0 touchcancel) while all retained pointer events were pointerType
mouse (329 move, 3 down, 3 up) and none were pointerType touch/pen. CSS touch-action was none and
visualViewport.scale was 1, yet recorded TouchEvents were not defaultPrevented. This is a DOM event-path
failure: camera touch handling was attached to PointerEvents/OrbitControls, not TouchEvents.

Design decision:
- **Canonical owner:** in opt-in camera modes (`touchNav` or `penTouchBimanual`), when the environment exposes
  TouchEvent (WebKitGTK, Chromium), the TouchEvent controller owns touchscreen camera gestures exclusively.
  OrbitControls touch mapping is disabled (ONE/TWO null) and touch PointerEvents are swallowed before
  tools/controls/compatibility mouse paths. Default touch mode keeps its tool semantics and existing path;
  pen/mouse/trackpad paths are unchanged. If a future environment has PointerEvents only and no TouchEvent,
  preserve the existing pointer camera fallback (feature-detect TouchEvent, not browser-name sniffing).
- **Gesture state machine (`app/src/touchgesture.ts` or pure module):** tracks active touch contacts by
  stable identifier from `changedTouches` merged with `touches`; anchors first contact for one-finger orbit;
  on second contact re-anchor centroid and distance without applying a jump; on 1→2 and 2→1 transitions
  re-anchor remaining contact from its current position (no jump); on touchend/cancel/blur release all
  state; capture outside canvas via document/window touch listeners during a gesture (and stop/reset on
  cancel/lost focus). Individual changedTouches updates are accumulated per frame; no dependency on both
  contacts appearing in one event. Coordinates are clientX/clientY CSS pixels (no DPR/devicePixelRatio math).
- **Camera math:** reuse existing functions, not OrbitControls: one finger uses `orbitRad` (or configured
  one-finger pan/none) scaled by CSS pixels and viewport/pane height; two fingers use centroid delta for pan
  (same pan formula/scale as wheel/navigate, using camera right/up and target) and distance ratio for
  `dolly()` zoom simultaneously, with no twist in default `panZoom`; optional configured `rotateZoom` uses
  orbitRad about centroid delta + dolly. Call existing controls.update()/camera update paths so preview
  reprojection and near-plane sync still run; no engine commands, no selection change, no undo. Opt-in
  mapping prefs `penTouchOne` (orbit/pan/none) and `penTouchTwo` (panZoom/rotateZoom) apply to both touchNav
  and bimanual modes. One canonical gesture state; never mix with OrbitControls touch state.
- **Coalescing:** pointer/touch move events update latest contact positions; a single requestAnimationFrame
  (or per-frame scheduled apply) computes camera delta from previous applied sample to latest sample, so
  high-rate touchmove events coalesce without per-event camera jitter and no extra work when unchanged.
- **Prevention:** non-passive listeners on the canvas (and viewport parent as fallback for target) and
  document/window move/end during active gesture call preventDefault on cancelable touchstart/move/end,
  gesturestart/change/end and ctrl-wheel; verify with actual event target in tests. Diagnostic records
  `preventedInHandler` (inside handler after preventDefault), post-dispatch `defaultPrevented` via
  microtask and/or setTimeout(0), path chosen, gesture counts, effective prefs, camera deltas, build SHA,
  and keeps concise start/end events intact (separate `lifecycle`/`summary` array or ring-buffer excludes
  start/end; max retained events still bounded). Overhead bounded; no per-touchmove React state updates.
- **Palm/missing geometry:** TouchEvent Touch objects may lack radius/force; palm classifier continues
  fail-open on missing geometry/tilt. Do not tune palm thresholds before physical evidence.
- **Palm/pen concurrency:** do not assume this trace contains pen events; work with pen pointer events
  separately and keep bimanual pen ownership while TouchEvent camera moves; reprojection listens to camera
  updates.
