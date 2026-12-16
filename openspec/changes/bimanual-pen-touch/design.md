# Design — bimanual pen + touch ownership

## Boundary

Only `app/src` pointer arbitration, a pure palm classifier, small setting/UI additions, docs and tests are
touched. No Rust, geometry engine, plugin sandbox, OS settings, raw evdev bridge or release workflow changes
belong in this change. The existing default `ViewportPointers` path stays the behavior when the opt-in is off.

## Opt-in

`MousePrefs.penTouchBimanual` (boolean, default `false`) is exposed in **Mouse & trackpad** as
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
