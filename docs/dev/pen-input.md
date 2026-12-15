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
- No pressure, tilt, eraser tool or palm detection. A palm arriving first can still start a tool. A driver
  that sends only mouse events can't be distinguished from a mouse.

## Checking a device

Run `node tools/ui-tests/run.mjs pen-input gestures-and-escape right-click` as in [CONTRIBUTING](../../CONTRIBUTING.md).
The pen suite uses Chromium's DevTools Protocol, not a digitizer. It injects `pointercancel` separately and
asks the browser to release real capture. On hardware, use a throwaway document and check:

1. Tap two Rectangle corners without hovering, then drag a rectangle. Check the corners and undo each.
2. Try Orbit, Pan and Nothing, then restart. Check a short right click and an out-and-back drag. Try a mouse afterwards.
3. Press the side button mid-stroke, release in both orders, drag off the view and interrupt capture. No stuck
   preview, extra face or unwanted menu. Check the next stroke.
4. Try pen first, then finger first. Lift all contacts between trials. Check single-finger drawing and two-finger
   orbit and pinch. Record the OS, web view and observed pointer type, button and buttons if they differ.

## Possible follow-ups, one change at a time

1. **Touch navigation:** try an opt-in navigation-only finger mode. Keep today's one-finger tool by default;
   verify a pinch never commits a pending shape and navigation preserves a previously placed first corner.
2. **Palm rejection:** measure contact order and hover on real devices first. Compare against navigation-only
   mode; test intentional finger input immediately after pen use. Don't assume a contact-size threshold.
3. **Numeric input:** open the existing Value box from touch, with Enter and Cancel. Test units, decimal input,
   rectangle pairs and copy counts through the existing parser, without a second grammar.
4. **Virtual modifiers:** try a visible, one-shot Shift or copy modifier and axis locks. Clear on use, cancel,
   tool change and focus loss; verify keyboard shortcuts still work.
5. **Radial menu:** only after testing button conflicts, offer a small optional set of existing commands.
   Keep right click and camera drag available; dismissing the menu must never issue a tool click.
