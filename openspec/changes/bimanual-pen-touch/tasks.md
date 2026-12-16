# Tasks

## OpenSpec and baseline
- [x] Record proposal, design, requirements spec, tasks and test plan before concurrent pointer code.
- [x] Inspect current `ViewportPointers`, OrbitControls pointer tables/listeners, tool anchor ops and existing CDP tests.
- [x] Preserve prior published increment `5f63eb4e` and its x86_64 baseline artifact as evidence.

## Implementation
- [x] Add `penTouchBimanual` preference (default false, sanitized, persisted, 16 locales) and the Touch checkbox in Mouse, trackpad & pen/touch.
- [x] Add pure `PalmGuard` in `app/src/palm.ts` with history, tilt sign/axis/rotation checks, viewport-relative
      geometry, confidence, fail-open paths and immutable per-contact decisions.
- [x] Implement split tool/camera ownership in `Viewport.tsx`: touch camera set separate from `ViewportPointers`,
      OrbitControls receives only touches, pen tool events bypass OC pointer table; barrel conflict policy.
- [x] Implement camera-change reprojection for line/rectangle via stored pen sample and existing `move()` path;
      preserve anchor, confirmation/release, cancel/lost capture and undo semantics.
- [x] Update `docs/dev/pen-input.md`, getting-started guide and local AGENTS rows; no `.pi`/planning artifacts in commits.

## Tests
- [x] Unit tests in `app/tests/palm.test.ts`: multi-cue rejection, fail-open missing geometry/tilt/near-vertical/stale/noisy,
      palm before/after pen, accepted contact preserved, no promotion, thumb/finger inside zone, palm outside zone,
      rotation/mirroring, two fingers+palm, scale/unit normalization, barrel side asymmetry.
- [x] Unit tests in `app/tests/touch.test.ts` (or new pure module test) for bimanual pointer ownership and touch mapping.
- [x] CDP integration in `tools/ui-tests/pen-input.mjs` or new `tools/ui-tests/touch-bimanual.mjs`:
      pen-then-finger and finger-then-pen ordering, continuous pen tip down + finger camera, anchor invariant,
      preview reprojection, touch release/cancel no commit, pen confirm/undo, barrel conflict, right click/barrel nav intact,
      palm rejection/acceptance via CDP touch radius and pen tilt where browser delivers it (else explicitly synthetic).
- [x] Run targeted `tsc --noEmit`, `npm run check`, focused Vitest files and targeted browser suites; avoid unrelated baseline fixes.

## Artifact and acceptance
- [x] Commit logical changes to fork `feature/pen-pointer-input` only; no upstream PR/merge.
- [x] Build final x86_64 Linux AppImage through fork-only CI mechanism from final feature SHA; verify SHA-256,
      download artifact and update TESTING.md exact run/checksum/manual checklist.
- [ ] Record pending human gate: physical pen/touch calibration on Kahuku (WebKitGTK 2.54.2, GNOME Wayland, stock 0.3.19 untouched),
      tilt sign/axis verification, compositor input boundary, palm/pen acceptance. Do not claim physical acceptance.


## Revision 2026-12-16 — physical acceptance failures (supersedes prior acceptance assumptions)

- [x] Record user-reported physical failures and updated OpenSpec artifacts before code changes.
- [x] Native WebKitGTK/Wry investigation: inspected Tauri 2.12.5, Wry 0.57.2 and webkit2gtk 2.0.2 plus
      `app/src-tauri/tauri.conf.json`; zoom hotkeys default false and not enabled, Wry sets back/forward
      gesture attribute false by default, and no portable native setting disables all WebKitGTK pinch zoom;
      TS viewport boundary used; physical WebKitGTK trace remains human gate (see docs/dev/pen-input.md).
- [x] Opt-in on-screen diagnostic panel with local trace export (pointer/touch/wheel/gesture/cancel, pen
      hover/contact/chords, simultaneous fingers, touch-action/prevented, visualViewport scale, camera/pen
      observations) in `inputdiag.tsx`, wired off by default in `App.tsx`.
- [x] Viewport gesture consumption fix: touch-action none + non-passive touch/gesture/ctrl-wheel default
      prevention isolate 3D camera from page/WebView zoom; UI/menus scale invariant; intentional UI scale
      and OS accessibility untouched; no native Rust change required/verified.
- [x] Opt-in gesture defaults/config: one-finger orbit; two-finger centroid pan + distance zoom, no twist;
      configurable one/two-finger actions; existing mouse/default touch untouched.
- [x] Selection + touch camera: frozen pen-down view-projection + canvas rect for drag-box; fingers navigate
      safely, touch never changes selection/commits, deliberate pen release commits; no accidental changes.
- [x] Barrel configurable actions: default last-tool toggle once per explicit press, ignored while pending
      or tip contact active (no commit/cancel), hover-safe, blur reset; add/toggle/subtract/alt modifiers
      plus undo/none/orbit/pan/menu without fake OS keys (see refinement below).
- [x] Eraser separation: inverted eraser tip default None with currentTool/select/hide/temporary Eraser,
      restoration and normal Undo; rear eraser default Undo only on distinct observable signal; independent
      mapping, observability flag, no destructive hover.
- [x] Unified Mouse / Trackpad / Touch / Pen settings dialog titled Mouse, trackpad & pen/touch, validated
      persisted settings, migration (`mappingVersion`), 16-locale parity, preset integration, configurable
      touch mappings, no duplicate preference keys.
- [x] Unit + Chromium CDP regressions (`pen-mapping`, updated `pen-input`/`touch-bimanual`/`touch-radial`/
      `mouse-settings`; selection+touch, no page zoom, hover/chord/barrel modifier, eraser mapping, defaults/
      settings migration/locales); native WebKitGTK diagnostic/physical gate remains human.
- [x] Commit/push only fork feature branch; build final x86_64 AppImage via fork-only CI, verify source/SHA,
      update TESTING.md and report exact artifact/diagnostic instructions; no upstream PR/merge/stock install.


## Refinement 2026-12-16 — configurable per-input pen actions

- [x] Update OpenSpec/design/spec/test plan before implementing the refinement.
- [x] Add pure peninput helpers: editing-tool history/last-tool toggle, modifier/action compatibility, once-per-press
      edge trigger, rear-signal observability store, eraser-tip action handling.
- [x] Barrel default last-tool toggle once per press; hover/release/proximity safe; pending operation ignored,
      no commit/cancel; configurable undo/modifiers/none/orbit/pan/menu.
- [x] Rear eraser default Undo only on distinguishable signal; observe/store rear observable flag in diagnostics
      and settings; no duplicate undo from eraser tip proximity/contact.
- [x] Eraser-tip action setting default None with currentTool/select/hide/eraserTool; temporary tool restoration
      and normal Undo; no destructive hover.
- [x] Unified Mouse/Trackpad/Touch/Pen dialog sections, all actions independently selectable, validation/migration,
      16 locale parity, observable hints.
- [x] Regressions for hover/button edge once, tip-down/up order, pending tool safety, rear undo dedupe, eraser-tip
      actions/temporary restoration, selection+touch, no page zoom, diagnostic trace export, settings migration/locales.
- [x] Final commit/push fork + x86_64 AppImage build/verification/TESTING.md; physical gate pending.


## Revision 2026-12-16 — WebKitGTK TouchEvent-only physical failure #2

- [x] Record exact physical failure and diagnostic JSONL counts in OpenSpec/evidence before code.
- [x] Pure TouchEvent gesture controller: stable identifiers, changedTouches individually, 1→2→1 no jumps,
      one finger orbit, two-finger centroid pan + distance ratio zoom simultaneously, no twist default,
      mapping prefs, CSS pixels, coalesced frame updates, release/outside/cancel/blur reset.
- [x] Single owner/dedup: opt-in TouchEvent controller disables OrbitControls touch mapping and suppresses
      duplicate touch PointerEvents/compatibility mouse camera/tool handling; pointer-only fallback and
      default touch mode/pen/mouse/trackpad preserved.
- [x] Prevention audit: non-passive canvas/viewport touch/gesture/ctrl-wheel prevention; diagnostic records
      preventedInHandler + post-dispatch state; verify canvas target and duplicate handling.
- [x] Diagnostics v2: chosen path, effective prefs, build identity, counts/active touch ids, camera deltas,
      concise start/end lifecycle retained across ring buffer truncation, bounded overhead/frame timing.
- [x] Deterministic replay fixture from real WebKitGTK sequence + both-event dedup tests + CDP integration +
      real pen+finger workflow checks; honest native WebKitGTK harness limitation documented.
- [x] Implement, run tsc/check/focused unit/CDP suites, commit/push fork only, build corrected x86_64 AppImage
      via fork-only CI, verify source/SHA/TESTING.md; physical gate remains failed pending Julio retest.

- [x] Read-only source review of Kahuku Resonance @ 3dbecf6 recorded in `evidence.md` (stable contact/SNY
      snapshot ideas, five-finger baseline, geometry/pressure/raw-unit boundary, legacy BTN_STYLUS/2 decoder bug
      and actual trace limitation, no raw evdev bridge or OS change, honest no shared-clock pen+finger trace).
