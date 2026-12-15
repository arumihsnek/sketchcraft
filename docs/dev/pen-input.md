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
- No pressure, tilt, eraser tool or palm detection. A palm arriving first can still start a tool. A driver
  that sends only mouse events can't be distinguished from a mouse.

## Checking a device

Run `node tools/ui-tests/run.mjs pen-input touch-value touch-tools touch-radial gestures-and-escape right-click` as in [CONTRIBUTING](../../CONTRIBUTING.md).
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

## Possible follow-ups

1. **Palm rejection:** measure contact order and hover on real devices first. Compare against navigation-only
   mode; test intentional finger input immediately after pen use. Don't assume a contact-size threshold.
