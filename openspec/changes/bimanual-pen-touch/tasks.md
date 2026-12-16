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
- [ ] Build final x86_64 Linux AppImage through fork-only CI mechanism from final feature SHA; verify SHA-256,
      download artifact and update TESTING.md exact run/checksum/manual checklist.
- [ ] Record pending human gate: physical pen/touch calibration on Kahuku (WebKitGTK 2.54.2, GNOME Wayland, stock 0.3.19 untouched),
      tilt sign/axis verification, compositor input boundary, palm/pen acceptance. Do not claim physical acceptance.
