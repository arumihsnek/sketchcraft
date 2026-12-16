# Spec: bimanual pen editing and touch camera navigation

## ADDED Requirements

### Requirement: Opt-in bimanual mode preserves defaults
The application SHALL keep `penTouchBimanual` off by default and SHALL preserve existing mouse and default
touch drawing/navigation behavior when it is off.

#### Scenario: Default settings
- **WHEN** a fresh profile opens a model
- **THEN** one finger draws with the current tool and two fingers navigate as before, and no bimanual
  toolbar behavior changes existing mouse or pen interactions.

#### Scenario: Enable and persist opt-in
- **WHEN** the user enables **Pen edits, fingers move the view** in **Mouse, trackpad & pen/touch**
- **THEN** the preference is saved with existing mouse preferences, sanitized by `cleanPrefs`, and shown
  checked after reload; turning it off restores default touch tools.

### Requirement: Concurrent independent tool and camera ownership
In bimanual mode, touch fingers SHALL only own camera gestures and pen tip SHALL own tool editing; touch
points SHALL NOT reach tool listeners and pen pointers SHALL NOT enter OrbitControls's pointer table.

#### Scenario: Pen then finger while pen tip stays down
- **WHEN** a pen tip is down and moving in a Line or Rectangle operation and one or more fingers land and
  orbit/pan/pinch
- **THEN** the camera moves, the tool continues receiving pen moves, the world anchor and pending operation
  remain intact, and no touch pointer appears in OrbitControls as a pen pointer.

#### Scenario: Finger then pen with pending anchor
- **WHEN** a line/rectangle anchor is pending (pen lifted after first click) and fingers start a camera
  gesture before the pen returns
- **THEN** fingers navigate, the anchor stays at the same world coordinates, and the next pen click
  confirms geometry from the updated projection.

#### Scenario: Touch release never confirms geometry
- **WHEN** fingers move or lift during a pending line/rectangle
- **THEN** the camera gesture ends/changes without issuing an engine command, committing geometry, or
  adding an undo step.

#### Scenario: Pen confirmation and undo
- **WHEN** the pen drags past the threshold and releases (or clicks a second time) after finger navigation
- **THEN** one geometry action is committed using the current preview and Undo removes it in one step; a
  stationary pen release leaves the operation pending and never commits accidentally.

#### Scenario: Pen cancel or lost capture
- **WHEN** a pen `pointercancel` or early `lostpointercapture` occurs during a fresh pending preview
- **THEN** the preview is discarded without geometry commit or click, and the next pen contact works.

#### Scenario: Barrel conflicts
- **WHEN** a pen barrel button is pressed during a tip stroke or while touch camera contacts are active in
  bimanual mode
- **THEN** the default last-tool action is ignored without commit/cancel/menu while an edit is active; an
  explicitly mapped Orbit/Pan/Menu conflict interrupts without commit/menu, the barrel press does not enter
  the camera pointer table or open a menu, and explicit barrel drag/right-click still work when no
  conflicting contact is active.

### Requirement: Camera preview reprojection without anchor drift
While a line or rectangle anchor is pending and pen tip is down or hovering, camera changes SHALL recompute
the preview in screen space from the stored world anchor using existing snap/camera math and SHALL NOT
modify the anchor.

#### Scenario: Finger orbit during pen stroke
- **WHEN** the pen holds a fixed screen position while fingers orbit the view
- **THEN** the preview endpoint/dimensions update from the unchanged world anchor, the anchor world
  coordinates remain invariant within numeric tolerance, and the camera does not jump on transition.

#### Scenario: Missing pen sample or non-line/rect tool
- **WHEN** no reliable pen pointer sample exists or another tool is active
- **THEN** camera changes do not synthesize geometry previews or mutate tool state.

### Requirement: Conservative tilt-aware selective palm handling
In bimanual mode, palm classification SHALL combine multiple independent cues (recent pen position/history,
reliable tilt direction/magnitude, contact geometry relative to viewport, confidence), SHALL fail open when
data is missing/unreliable, SHALL never reject on one cue, and SHALL keep each contact's accepted/rejected
decision fixed for its lifetime.

#### Scenario: Palm after pen with reliable tilt and geometry
- **WHEN** a pen was recently hovering/down with valid stable non-vertical tilt and a touch contact has
  broad/elongated geometry in the predicted asymmetric support-side barrel zone
- **THEN** the contact is rejected (stopped before camera and tools) and cannot become accepted until it lifts.

#### Scenario: Missing geometry, missing/stale/noisy tilt, or near-vertical pen
- **WHEN** width/height is absent/zero, tilt is absent/stale/jumping, or pen is near vertical
- **THEN** the touch is accepted (fail open) and no palm rejection occurs; no raw evdev threshold is used
  as a CSS pixel value.

#### Scenario: Palm before pen or already accepted contact
- **WHEN** a palm-like touch arrives before any pen context, or a contact was accepted and then pen arrives
- **THEN** the accepted contact is preserved (not promoted/reclassified mid-contact), and a later fresh
  contact can be classified with the new pen context.

#### Scenario: Thumb, deliberate finger, mirrored and rotated/left-right cases
- **WHEN** a deliberate thumb/finger is inside the predicted zone but lacks geometry/other cues, or the same
  geometry/pen/tilt is mirrored left/right or rotated with the screen
- **THEN** classification is symmetric under coordinate rotation/mirroring, a single cue does not reject,
  and the palm outside the zone or a finger inside the zone with insufficient cues is accepted.

#### Scenario: Two accepted fingers plus palm
- **WHEN** two accepted fingers plus a palm-like contact arrive with strong multi-cue evidence
- **THEN** the palm is rejected while the two accepted fingers continue pan/zoom, and no rejected palm is
  promoted mid-contact.

### Requirement: Verification evidence and human gate
The change SHALL include deterministic unit tests, targeted CDP integration tests, updated documentation,
and an unsigned x86_64 Linux CI AppImage built from the final feature commit with recorded SHA-256 and
manual instructions; hardware/WebKitGTK acceptance SHALL remain explicitly pending.

#### Scenario: Final artifact
- **WHEN** the final feature commit is pushed to the fork
- **THEN** a fork-only x86_64 Linux CI run builds an AppImage from that exact source commit, and the
  SHA-256, run URL, artifact path and manual checklist are recorded without opening an upstream PR or
  claiming physical acceptance.



### Requirement: Viewport gesture isolation and page-zoom diagnosis
Touch/gesture/wheel events over the 3D view SHALL be consumed at the viewport boundary so camera gestures
never scale the whole app, while intentional UI scale and OS accessibility remain unaffected.

#### Scenario: Two-finger pinch over the viewport
- **WHEN** two fingers pinch or move over the 3D canvas
- **THEN** only the 3D camera changes, `.viewport`/canvas `touch-action` is `none`, touch/gesture/ctrl-wheel
  defaults are prevented when cancelable, and menu/panel CSS size and `visualViewport.scale` stay invariant.

#### Scenario: Native boundary remains evidence-based
- **WHEN** native WebKitGTK behavior is assessed
- **THEN** Tauri/Wry/WebKitGTK settings and crate behavior are inspected, no unverified compositor claim or
  global OS/driver change is made, and the opt-in diagnostic overlay can export a local JSONL trace with raw
  pointer/touch/wheel/gesture/cancel events, `touch-action`, default prevention, `visualViewport`, camera and
  pen observations; physical confirmation remains a human gate.

### Requirement: Opt-in touch camera defaults and configuration
In opt-in bimanual mode, default touch navigation SHALL be one-finger orbit and two-finger centroid pan +
distance zoom simultaneously with no default twist, with configurable supported actions and unchanged
mouse/default-touch behavior outside opt-in mode.

#### Scenario: Default two-finger gesture
- **WHEN** two accepted fingers move together or apart over the 3D view in opt-in mode
- **THEN** centroid translation pans and distance change zooms in the same gesture without twist; one finger
  orbits; configuring one finger to pan/none or two fingers to rotate+zoom is validated and persisted.

### Requirement: Safe pen selection with concurrent touch camera
Touch camera motion SHALL NEVER alter selection or commit geometry; box selection SHALL use an explicit
freeze/commit policy.

#### Scenario: Pen-held drag-box with fingers navigating
- **WHEN** a pen tip is down dragging a selection box and fingers orbit/pan/zoom the camera
- **THEN** the box selection is evaluated against the frozen pen-down view-projection and canvas rect,
  fingers move the camera without changing selection or cancelling the box, touch release commits nothing,
  and the deliberate pen release commits the selection from that frozen view; pen cancel discards it.

### Requirement: Independent per-input pen mappings and safe triggers
Barrel/side button, rear eraser/cap button and inverted eraser tip SHALL be independently configurable,
validated and persisted, with no synthetic OS key events and no actions from proximity alone.

#### Scenario: Barrel default last-tool toggle
- **WHEN** the barrel makes an explicit press edge, including while hovering
- **THEN** the current and last distinct editing tool toggle exactly once per press; repeated moves,
  proximity and release do nothing; while a tip contact, pending operation, plugin interaction or modal is
  active the toggle is ignored with no commit or cancellation; blur/cancel resets held state.

#### Scenario: Barrel alternatives and modifier semantics
- **WHEN** the barrel is configured to Undo, add/toggle/subtract/Alt modifier, None, Orbit, Pan or Menu
- **THEN** modifiers apply through event-view overrides matching the app selection union (Ctrl/Alt add,
  Shift toggle, both subtract), explicit Orbit/Pan/Menu camera/menu behavior works, and no fake OS keys are
  dispatched.

#### Scenario: Rear eraser observability and Undo
- **WHEN** the rear button preference is Undo (default) and a distinguishable rear signal (pen button 5 with
  eraser-tip bit 32 clear) is observed once per press
- **THEN** Undo runs once, release and eraser-tip contact/proximity do not duplicate it, and the settings and
  diagnostic display whether the rear button has been observed separately.

#### Scenario: Inverted eraser tip actions
- **WHEN** eraser-tip contact is detected (`button=5` or `buttons & 32`)
- **THEN** default None swallows contact and hover with no action/selection/Undo; Current tool, Select, Hide
  (existing Eraser hide semantics, Undo unhides) and temporary Eraser are selectable; temporary modes restore
  the prior tool after release/cancel/capture loss and never act on hover/proximity.

### Requirement: Unified persisted settings dialog
One dialog titled **Mouse, trackpad & pen/touch** SHALL expose independent Mouse, Trackpad, Touch and Pen
sections, validated persisted preferences, migration and 16-locale key parity.

#### Scenario: Persistence and migration
- **WHEN** preferences load from older or malformed values
- **THEN** legacy saved barrel `orbit` migrates to `lastTool`, explicit new orbit/pan/none and valid
  eraser/touch/diagnostic values survive or fall back safely, no duplicate keys exist, and all 16 locale
  catalogs keep parity with accessible labels and rear-observability text.

### Requirement: WebKitGTK TouchEvent canonical touchscreen camera
When TouchEvents are delivered to the viewport in opt-in touch camera modes (`touchNav` or
`penTouchBimanual`), the application SHALL own touchscreen camera gestures through a canonical TouchEvent
gesture controller rather than relying on PointerEvents/OrbitControls touch handling, and SHALL NOT
duplicate camera/tool handling from concurrent PointerEvents, TouchEvents or compatibility mouse events.

#### Scenario: TouchEvent-only two-finger pan and zoom
- **WHEN** WebKitGTK delivers two simultaneous contacts only as TouchEvents (touchstart/touchmove/touchend)
  with `changedTouches` alternating individual identifiers and no touch PointerEvents
- **THEN** the camera pans by centroid translation and zooms by distance ratio simultaneously (default
  `panZoom`, no twist), using CSS-pixel coordinates and existing camera helpers, with no template 1→2→1
  camera jump, no DPR double-scaling, no tool/selection/undo command, and the final contacts release cleanly.

#### Scenario: One-finger orbit and configured mappings
- **WHEN** a single contact moves in opt-in touch camera mode (or one/two-finger actions are configured)
- **THEN** one finger orbits stably (or pans/stays idle as configured) and two fingers use the configured
  pan+zoom or orbit+zoom mapping; camera deltas are frame-coalesced and no twist occurs by default.

#### Scenario: Both TouchEvent and PointerEvent engines
- **WHEN** an engine emits both TouchEvents and touch PointerEvents (and compatibility mouse events) for a
  gesture
- **THEN** exactly one owner (TouchEvent controller) moves the camera, duplicate pointer/mouse handling is
  suppressed, tools receive no touch tool events in opt-in camera modes, and default touch mode/pen/mouse/
  trackpad behavior is preserved when opt-in camera modes are off.

#### Scenario: Capture, cancel, blur and prevention
- **WHEN** a touch moves outside the canvas, ends/cancels, or the window blurs during a gesture
- **THEN** active gesture state resets without stuck deltas or jumps; non-passive viewport handlers prevent
  default on cancelable touch/gesture/ctrl-wheel events (diagnosed inside the handler as well as after
  dispatch) without globally disabling OS gestures/accessibility.

#### Scenario: Real diagnostic replay and observability
- **WHEN** the exported WebKitGTK trace sequence (touchstart t=19324/19337, alternating changedTouches
  touchmoves, touchend t=20349/20356, and the second pinch t=20963/20964) or the deterministic replay
  fixture is processed
- **THEN** deterministic camera deltas are produced for both gestures, tests cover TouchEvent-only,
  both-event dedup, 1→2→1 transitions, CSS coordinates, missing radius/force fail-open, and diagnostics
  expose chosen path, handler/post-dispatch preventDefault, counts, effective prefs, build identity,
  camera deltas and start/end lifecycle without losing starts to the ring buffer; physical acceptance
  remains failed until Julio retests the corrected artifact.
