# Pen input in the 3D view

The [pen setting](../guide/01-getting-started.md#finding-your-way-around) belongs in the viewport. It has to
work with every tool, before three.js handles the press. A [plugin tool](../PLUGINS.md#tools-sketchcrafttool)
gets snapped moves and clicks for its own tool, not the page, pointer capture or camera controls. Nothing here
changes that boundary, the snap rules in `viewmath` or the model.

- `touch.ts` admits one pointer, or several fingers. A rejected contact can't take over halfway through.
  OrbitControls tracks pointer IDs together but only stores touch positions for a pinch. Even a release over
  a panel reaches its document listener. Filtering just tool clicks or just `pointerdown` isn't enough.
- `Viewport.tsx` refreshes the tool's position on tip contact. A pen right or middle press uses `penBarrel`
  in `viewport/mouseprefs.ts`, including a tip landing with the button already held. A right press uses the
  existing click tolerance. A later button change arrives as a move: don't reinterpret a tool press as a new
  camera press. Cancellation or early capture loss ends the drag without sending a click or committing the
  preview. Commands already issued on press aren't rolled back.
- `touchNav` in `MousePrefs` (off by default) reserves fingers for camera navigation: one finger orbits
  instead of using the tool, two still pinch, and an anchored tool operation is left alone until all fingers
  lift. `ViewportPointers` still stops mixed devices reaching OrbitControls.
- `penTouchBimanual` (off by default) lets **the pen edit while fingers move the camera**, including while a
  world-space Line/Rectangle anchor is pending and while the pen tip stays physically down. Tool ownership
  (pen/mouse) and camera touch ownership are separate: accepted touches never reach tool listeners, pen
  pointers never enter OrbitControls's pointer table in this mode, and `penTouchBimanual` uses one-finger
  orbit plus two-finger pan/pinch (`touchMapping(..., bimanual=true)`). On camera `change`, a stored pen
  sample replays the existing `move()` snap path for Line/Rectangle so the preview reprojects from the
  unchanged world anchor without issuing geometry commands. Touch release/cancel never confirms; a moved pen
  release or second pen click confirms, and Undo is one step. Early capture loss/cancel discards a fresh
  preview; barrel presses during a tip stroke or active touch camera are blocked without menu/camera mixing,
  while right click and barrel navigation remain available with no conflict.
- The Value box remains the single parser. On touch, tapping its input opens the platform keyboard; its
  visible Enter and Cancel buttons call the existing submit and cancel paths, as Escape and form submit do on
  a computer. No second numeric grammar or custom keypad.
- On a touch-capable screen a small modifier toolbar exposes one-shot Shift and Copy plus red, green and
  blue axis locks through `viewport/touchmods.ts`. A one-shot applies only to the next primary contact;
  Escape, cancelling, changing tool or losing focus clears it and any axis lock. Keyboard shortcuts keep
  working while the toolbar is present.
- An optional radial menu (off by default) is enabled in Mouse & trackpad. Its Commands button opens
  Undo, Redo, Zoom extents and Select; the scrim or Escape closes it without reaching the canvas, and
  right click, the context menu and pen barrel navigation are unchanged.
- Bimanual mode adds conservative, selective palm handling in `palm.ts`: only a contact with broad/elongated
  geometry relative to the viewport, recent pen position/context, and a stable non-vertical screen-space tilt
  placing it on the asymmetric barrel/support side is rejected; any missing geometry, missing/stale/noisy
  tilt, near-vertical pen, thumb/finger outside the multi-cue match, or a contact accepted before pen context
  fails open. Decisions are immutable per contact until it lifts (never promoted or revoked mid-contact).
  The cue set follows the external Kahuku input-contract evidence (commit `3dbecf6`: independent evdev
  readers, `docs/phase2.3-input-contract-decision.md`, `docs/phase2-real-trace-baseline.md`,
  `docs/input-contract.md`); raw major/minor values are not copied into CSS/DOM units and no global OS
  palm rejection, privileged evdev bridge, pressure, eraser tool or hover-synthesized palm heuristic is used.
  A driver that sends only mouse events can't be distinguished from a mouse. Physical WebKitGTK tilt sign /
  axis / contact delivery and palm acceptance remain a calibration gate.

## Checking a device

Run `node tools/ui-tests/run.mjs pen-input touch-value touch-tools touch-radial touch-bimanual gestures-and-escape right-click` as in [CONTRIBUTING](../../CONTRIBUTING.md).
The pen suite uses Chromium's DevTools Protocol, not a digitizer. It injects `pointercancel` separately and
asks the browser to release real capture. On hardware, use a throwaway document and check:

1. Tap two Rectangle corners without hovering, then drag a rectangle. Check the corners and undo each.
2. Try Orbit, Pan and Nothing, then restart. Check a short right click and an out-and-back drag. Try a mouse afterwards.
3. Press the side button mid-stroke, release in both orders, drag off the view and interrupt capture. No stuck
   preview, extra face or unwanted menu. Check the next stroke.
4. Try pen first, then finger first. Lift all contacts between trials. Check single-finger drawing and two-finger
   orbit and pinch. Record the OS, web view and observed pointer type, button and buttons if they differ.
5. Turn on **Fingers navigate the view only**. Place a Rectangle corner, orbit and pinch, then check the
   corner is still there and can be finished after turning the option off.
6. Tap the Value box, check the platform keyboard opens, enter `2m,1m` and tap Enter; check Cancel drops a
   pending shape. Try a copy count like `x3` after a Move copy.
7. On a touch screen, use the modifier toolbar for Shift multi-select, Copy then Move, and an axis lock
   while drawing. Check each clears after use, Escape, tool change and losing window focus.
8. Turn on **Show the Commands button on touch screens**, open it, dismiss with Escape and a corner tap,
   and check a pending rectangle survives. Run each command; then confirm right click and pen barrel drag
   still open the context menu and orbit the camera.
9. Turn on **Pen edits, fingers move the view (can be at the same time)** and use a throwaway model. Check
   both orders: pen first then one-finger orbit and two-finger pan/pinch while the tip stays down; finger
   first then pen while the finger stays down. Confirm a pending Line/Rectangle anchor stays fixed, the
   preview reprojects, touch release/cancel never commits, a stationary pen release stays pending, a moved
   pen release/second click confirms once, and Undo is one step. Check barrel during stroke/touch and
   capture/synthetic cancel. Rest a palm after pen and before pen, try thumb/finger near the pen and palm
   outside the zone, mirror left/right hand and rotate the screen; record WebKitGTK version, `pointerType`,
   `tiltX`/`tiltY`, `width`/`height`, `pressure`, `button`/`buttons`, and any compositor-suppressed input.
   Hardware acceptance is pending until this is run on Kahuku (x86_64 GNOME Wayland, WebKitGTK 2.54.2).

## Possible follow-ups

1. **Hardware calibration for palm cues:** measure WebKitGTK contact geometry, tilt signs/axes/rotation and
   compositor delivery on Kahuku before tuning; compare accepted/rejected traces against the external
   instrument evidence. Do not promote heuristic size thresholds into CSS units without traces.
2. **Pressure/tilt/eraser tools:** remain unsupported pending real device data; no raw evdev bridge or global
   OS palm rejection is in scope.
