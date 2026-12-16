# Bimanual pen editing and touch camera navigation (superseded physical assumptions)

## Why

SketchCraft's first bimanual increment (`5be42ec0` code, artifact source `8b52d8b3`) passed Chromium CDP
tests but **failed physical acceptance on Kahuku** (Surface Go 3 / Surface Pen, x86_64 GNOME Wayland,
WebKitGTK 2.54.2, GNOME accessibility `screen-magnifier-enabled=false` read-only, stock 0.3.19 untouched;
artifact `pen-linux-x64-8b52d8b3` at `/home/julio/Downloads/pen-linux-x64-8b52d8b3`). User-reported failures
supersede earlier hardware assumptions:

1. Fingers cannot navigate while the pen tip is down selecting.
2. Fingers do not navigate the 3D view; two-finger pinch scales the **entire app including menus**.
3. Thumb/barrel button causes orbit during hover, unwanted.
4. Wants barrel as a configurable modifier, e.g. Ctrl additive selection.
5. Rear eraser button/hover and inverted eraser-tip contact separately mappable.
6. Wants a unified **Mouse, trackpad & pen/touch** settings dialog with per-input mappings.

We do not yet know whether these come from WebKitGTK/Wayland event delivery, page-zoom/gesture consumption,
pointer arbitration, or Tauri/Wry settings. Do not claim compositor cause until traced with native events.

## What Changes

- Update this OpenSpec change first with actual user-reported failures and revised requirements; prior
  Chromium-only evidence is not physical acceptance.
- Add an opt-in **on-screen diagnostic** (and/or isolated native WebKitGTK probe) that records real
  pointer/touch/wheel/gesture/cancel events, `touch-action`, default/passive prevention, `visualViewport`
  scale, WebView zoom vs camera state, pen proximity/contact/selection chords and simultaneous fingers, with
  local trace export. No global OS/compositor/driver changes, no privileged raw evdev bridge.
- Make viewport gesture consumption isolate 3D camera gestures from browser/WebView page zoom so UI scale
  remains invariant (including menus); preserve intentional UI scale/accessibility elsewhere. Inspect and
  use native Tauri/Wry/WebKitGTK gesture controls only where needed and portable.
- In opt-in pen mode defaults: one finger orbits; two fingers use centroid translation pan + distance
  change zoom simultaneously; no default twist. Make supported actions configurable while preserving
  existing mouse and default touch semantics.
- Make pen selection (including drag-box) coexist with touch camera safely: define preview/box reproject or
  freeze/commit policy with no accidental selection changes.
- Map the pen barrel button while held to **Ctrl-style additive selection** by default (inspect existing
  selection semantics: `Alt/Ctrl` adds, `Shift` toggles, etc.; label truthfully), including hover-to-button
  transitions and tip-down/up ordering, with no action from hover alone and no stuck modifier after
  blur/cancel. Keep configurable alternate actions (none, Shift, Ctrl, Alt, orbit, pan, contextual/radial
  where feasible) without synthesizing fake OS key events.
- Separate rear eraser button (if the device reports a distinguishable event, possibly Bluetooth/keyboard)
  from inverted eraser-tip contact (`PointerEvent.button=5/buttons=32` or observed native signal), map each
  independently. Default eraser-tip temporarily uses the existing Eraser tool with restoration and normal
  undo (revised below: inverted eraser tip defaults None and rear button defaults Undo only when a distinct
  signal is observed); avoid destructive hover.
- Expand settings into a unified **Mouse, trackpad & pen/touch** dialog with sections Mouse / Trackpad /
  Touch / Pen, validated persisted settings, migration, 16-locale parity, clear labels, preset integration,
  configurable one/two-finger drag/pinch where sensible, and no duplicate preferences.
- Commit/push only to the fork feature branch, build the final x86_64 AppImage with the existing fork-only CI
  mechanism, verify source commit and SHA-256, and provide isolated Kahuku instructions. No upstream PR/merge
  or stock install; Kahuku has only 3.3 GB free and no local heavyweight Rust build is performed.
- No speculative palm tuning before actual native events. If WebKit/libinput suppresses touches, isolate the
  exact boundary and deliver a diagnostic artifact rather than claiming success.

## Discipline Skills

`doubt-driven-review`, `systematic-debugging`, `observability-instrumentation`, `performance-optimization`.

## Evidence levels and boundary

- User-reported physical failure on Kahuku is recorded above as the authoritative observed result.
- Chromium CDP tests are browser-level only, not digitizer/WebKitGTK proof.
- Native WebKitGTK/Wayland physical retest remains a human gate; the deliverable includes a diagnostic and
  fixed build, not a claim of hardware acceptance.


## Refinement 2026-12-16 — all pen actions configurable; last-tool and Undo defaults

Julio refined the physical-failure requirements before implementation:

- All pen inputs are independently configurable. Thumb/barrel button can **toggle the current and last
  distinct editing tool** (recommended default for bimanual mode instead of orbit or Ctrl); Ctrl/Shift/Alt
  modifier actions and other supported choices remain selectable everywhere semantically compatible.
- The tool toggle fires **once per explicit button press** (even if that press is reported while hovering),
  never from proximity alone, never on every move or release. It must not silently commit pending geometry;
  when a tool operation/contact is active it is ignored until the next fresh press.
- Rear eraser/cap button offers **Undo** as the preferred default **only when that button is actually
  distinguishable**, once per press, with no duplicate undo from eraser proximity/contact. Whether the rear
  button is observable (possibly a separate Bluetooth/keyboard signal) must be exposed by diagnostics; do
  not assume its identity.
- Inverted eraser-tip contact is a separate configurable input with actions: **None (safe non-destructive
  default pending physical feedback)**, Current tool, Select, Hide (reusing existing hide semantics if
  suitable), and temporary Eraser (optional, not mandated). Hide remains a tentative option, not forced.
- Every input lists valid actions; no fake OS key events. Mouse, trackpad, touch and pen settings stay in one
  persisted dialog with independent selectors. This refinement preserves the ongoing native WebKitGTK
  diagnostic, tests, final x86_64 build and physical gate; no duplicate mission or OpenAI usage.


## Physical acceptance result #2 — WebKitGTK TouchEvent-only touchscreen path (2026-12-16)

Julio physically tested the corrected diagnostic artifact (`pen-linux-x64-e37e239`, source
`e37e2395a79c4228eae628dad15632b37cbfa097`) on Kahuku (x86_64 GNOME Wayland, WebKitGTK 2.54.2):
**finger orbit is very poor and two-finger pan/zoom still does not work**.

He exported the complete WebKitGTK diagnostic JSONL (4001 records: 1 meta + 4000 retained events) and analyzed
it. Exact counts:
- 3589 `touchmove` (1237 with 1 touch, 2352 with 2 touches), 33 `touchstart`, 34 `touchend`, 0 `touchcancel`;
- 9 wheel, 329 `pointermove`, 3 `pointerdown`, 3 `pointerup`, all `pointerType=mouse`;
- **0** `pointerType=touch`, **0** `pointerType=pen` in the retained export (ring buffer truncates the start;
  do not infer pen/touch concurrency or pen identity from this trace);
- canvas/viewport computed `touch-action: none`; meta `visualViewport.scale=1`, DPR=2, canvas CSS 1168×654;
  `acceptedTouches`/`orbitPointers` empty at export (snapshot, not per-event proof);
- touch geometry radiusX/Y/force absent in these records;
- recorded TouchEvents show `defaultPrevented=false` and `preventedAfter=false` where recorded; investigate
  whether capture/microtask ordering or actual prevention failure; do not infer from snapshot alone.

Example real canvas sequence: touchstart t=19324 touches=1 changed id1(640,522); t=19337 touches=2
changed id2(567,624); t=19339+ touchmove `changedTouches` alternates individual IDs (not both in every
event); touchend t=20349 touches=1 id2(995,651), t=20356 touches=0 id1(1063,576), then t=20357
pointermove mouse id1 buttons=0 at same location. Another pinch starts t=20963 id1(752,742), t=20964
id2(962,441), touchmoves through t=21341.

This proves two simultaneous contacts reach the canvas via **TouchEvent**. It does NOT prove a compositor
cause for these captured gestures. The previous implementation subscribed camera touch handling only to
PointerEvents (OrbitControls pointer path); it missed WebKitGTK's TouchEvent-only delivery. Required
correction:
- Canonical **TouchEvent touchscreen camera controller** in WebKitGTK (and real TouchEvent engines):
  one stable finger orbit; two-finger centroid pan + pinch distance-ratio zoom simultaneously, no twist by
  default, using existing camera math (`orbitRad`/`dolly`/pan helpers) and mapping prefs. Single owner per
  gesture, no competing OrbitControls touch state; handle changedTouches individually, stable identifiers,
  1→2→1 transitions without jumps, CSS pixels (no DPR double scale), coalesced frame updates, capture/reset
  on release/outside/cancel/blur; missing radius/tilt fail open (no palm tuning yet).
- Deduplicate PointerEvent + TouchEvent + compatibility mouse/wheel on engines that emit both by choosing
  the TouchEvent camera owner and suppressing duplicate touch pointer/mouse camera paths; preserve pen,
  real mouse/trackpad and default touch mode/tools.
- Diagnose real prevention at the canvas (non-passive handler, record preventDefault outcome inside handler,
  chosen path, counts, effective prefs, camera deltas during contacts, build identity, concise start/end
  trace not lost to ring buffer, optional frame timing without affecting orbit).
- Add deterministic replay fixture from this exact trace sequence, TouchEvent-only integration (or honest
  native harness limitation), both-event dedup tests, and real pen/finger workflow checks. Physical
  acceptance remains failed until Julio retests a corrected x86_64 artifact.
