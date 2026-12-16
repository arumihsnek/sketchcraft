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
- **WHEN** the user enables **Pen edits, fingers move the view** in **Mouse & trackpad**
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
- **THEN** the tip stroke is interrupted without commit/menu, the barrel press does not enter the camera
  pointer table or open a menu, and barrel drag/right-click still work when no conflicting contact is active.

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
