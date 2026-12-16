# Tasks

## OpenSpec and baseline
- [x] Record proposal, design, requirements spec, tasks and test plan before concurrent pointer code.
- [x] Inspect current `ViewportPointers`, OrbitControls pointer tables/listeners, tool anchor ops and existing CDP tests.
- [x] Preserve prior published increment `5f63eb4e` and its x86_64 baseline artifact as evidence.

## Implementation
- [x] Add `penTouchBimanual` preference (default false, sanitized, persisted, 16 locales) and Mouse & trackpad checkbox.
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
- [ ] Native WebKitGTK/Wry investigation: touch/pointer/gesture/page-zoom handling, touch-action, passive/
      default prevention, visualViewport/WebView zoom vs camera; no unproven compositor claim.
- [ ] Opt-in on-screen diagnostic panel with local trace export (pointer/touch/wheel/gesture/cancel, pen
      hover/contact/chords, simultaneous fingers, touch-action/prevented, visualViewport scale, OrbitControls).
- [ ] Viewport gesture consumption fix: isolate 3D camera from page/WebView zoom; UI/menus scale invariant;
      preserve intentional UI scale/accessibility; native Tauri/Wry/WebKitGTK handling where needed.
- [ ] Opt-in gesture defaults/config: one-finger orbit; two-finger centroid pan + distance zoom, no twist;
      configurable actions; existing mouse/default touch untouched.
- [ ] Selection + touch camera: pen held/selection/drag-box coexist safely; reproject/freeze/commit policy;
      no accidental selection changes.
- [ ] Barrel modifier: default Ctrl-style additive multi-select matching actual selection semantics; hover
      transitions/tip order; hover alone no action; reset on blur/cancel; configurable alternates; no fake
      OS key events.
- [ ] Eraser separation: inverted eraser tip default temporary Eraser tool with restoration/undo; rear button
      default none until identified; independent mapping; no destructive hover.
- [ ] Unified Mouse / Trackpad / Touch / Pen settings dialog, validated persisted settings, migration, 16
      locale parity, preset integration, configurable touch mappings, no duplicate prefidences.
- [ ] Unit + Chromium CDP regressions (selection+touch, no page zoom, hover/chord/barrel modifier, eraser
      mapping, defaults/settings migration/locales); native WebKitGTK diagnostic/physical gate remains human.
- [ ] Commit/push only fork feature branch; build final x86_64 AppImage via fork-only CI, verify source/SHA,
      update TESTING.md and report exact artifact/diagnostic instructions; no upstream PR/merge/stock install.


## Refinement 2026-12-16 — configurable per-input pen actions

- [x] Update OpenSpec/design/spec/test plan before implementing the refinement.
- [ ] Add pure peninput helpers: editing-tool history/last-tool toggle, modifier/action compatibility, once-per-press
      edge trigger, rear-signal observability store, eraser-tip action handling.
- [ ] Barrel default last-tool toggle once per press; hover/release/proximity safe; pending operation ignored,
      no commit/cancel; configurable undo/modifiers/none/orbit/pan/menu.
- [ ] Rear eraser default Undo only on distinguishable signal; observe/store rear observable flag in diagnostics
      and settings; no duplicate undo from eraser tip proximity/contact.
- [ ] Eraser-tip action setting default None with currentTool/select/hide/eraserTool; temporary tool restoration
      and normal Undo; no destructive hover.
- [ ] Unified Mouse/Trackpad/Touch/Pen dialog sections, all actions independently selectable, validation/migration,
      16 locale parity, observable hints.
- [ ] Regressions for hover/button edge once, tip-down/up order, pending tool safety, rear undo dedupe, eraser-tip
      actions/temporary restoration, selection+touch, no page zoom, diagnostic trace export, settings migration/locales.
- [ ] Final commit/push fork + x86_64 AppImage build/verification/TESTING.md; physical gate pending.
