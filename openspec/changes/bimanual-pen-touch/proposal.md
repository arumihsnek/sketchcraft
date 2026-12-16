# Bimanual pen editing and touch camera navigation

## Why

SketchCraft already has pen editing, mouse navigation, and touch navigation, plus the opt-in `touchNav`
and touch modifier/Value/radial features. On a pen-first tablet (Surface Go 3 / Surface Pen class) the
person can steady or move the view with the non-dominant hand while the pen keeps editing, but the current
`ViewportPointers` arbiter allows only one device owner at a time. A finger is rejected while a pen tip is
down, and a finger camera gesture cancels or blocks pen work. The OS/browser may also deliver a resting
palm as a touch pointer, which can drive the camera during pen work.

Existing camera/snap code already keeps anchors in world space and OrbitControls can navigate while an
operation is pending, so this change is an opt-in ownership and conservative input-classification change in
TypeScript — not a Rust geometry, sandbox, or driver change.

## What Changes

- Add an opt-in bimanual mode (off by default) where **fingers move the camera and the pen edits**, including
  **at the same time** while a line/rectangle anchor is pending and while the pen tip stays physically down.
- Split pointer ownership explicitly: tool ownership (pen/mouse) and camera ownership (touch) are separate.
  OrbitControls receives only touch pointers for the touch gesture in this mode; pen pointers never enter its
  pointer table. Default mouse and default touch behavior remain untouched when the option is off.
- Recompute line/rectangle previews from the fixed world anchor when the camera moves, without moving the
  anchor, committing geometry, adding undo steps, or jumping the camera on transition.
- Define explicit pen confirmation/release semantics: release commits a moved drag once; a stationary tip
  release leaves the operation pending; touch release/cancel never confirms geometry; pen cancellation or
  lost capture discards a fresh preview without commit; barrel conflicts block camera/menu as specified.
- Add a conservative, tilt-aware palm classifier for touch contacts in bimanual mode. It combines pen/tip/hover
  position and recent history, tilt magnitude/direction (azimuth/altitude with sign, axis and rotation
  verification; near-vertical/missing/stale/noisy tilt disables the zone cue), contact shape/motion relative
  to the viewport, and confidence. It rejects only when multiple independent cues agree, fails open when
  geometry or tilt is missing/unreliable, preserves accepted contacts and thumbs/deliberate fingers, and
  never promotes a rejected contact mid-contact. No raw evdev thresholds are copied into CSS units and no OS
  palm-rejection or raw evdev bridge is introduced.
- Record OpenSpec artifacts and deterministic unit + CDP integration regressions, and publish an unsigned
  x86_64 Linux CI AppImage built from the final feature commit for physical testing at Kahuku. Hardware /
  WebKitGTK calibration and physical acceptance remain a human gate; Chromium and injected evdev are not
  proof of physical DOM/WebKit delivery.

## Discipline Skills

`doubt-driven-review` (pointer ownership and palm classification cross-boundary decision before it stands),
`systematic-debugging` (mixed-device/capture failures during implementation), `performance-optimization`
(avoid hot-path regressions in pointer-move reprojection).

## Evidence and boundaries

- External hardware evidence (provided by Julio; Kahuku instrument repo commit `3dbecf6`):
  `tools/duo-instrument/README.md` + `run-duo-instrument.sh` (independent raw evdev streams),
  `tools/mapping_lab/sensors.py` (independent tilt/contact/pressure readers),
  `docs/phase2.3-input-contract-decision.md` (finger raw major/minor 5/5 vs palm-inclusive 8/6),
  `docs/phase2-real-trace-baseline.md` (5 fingers / 6 palm-inclusive slots), `docs/input-contract.md`
  (candidate cues; no aggressive filtering before traces). These raw thresholds are evidence only and are
  not copied into CSS or DOM units.
- No global OS palm rejection, no privileged raw evdev bridge, no driver/installation changes, no stock
  app/CLI replacement, no upstream PR or merge before physical validation.
