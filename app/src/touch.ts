// Touch screens (phones, tablets): one finger is the tool, like the left mouse button; two fingers move the
// camera (drag to orbit, pinch to zoom, through OrbitControls). A second finger landing turns the touch into a
// camera gesture: the tool stops hearing those fingers until all of them lift, and whatever the first finger
// had just started is cancelled. Mouse and pen input never come through here as a gesture.

type Pointer = Pick<PointerEvent, "pointerId" | "pointerType">;

// OrbitControls counts every pointer it sees, but only records positions for touch. Mixing a pen and a
// finger would start a pinch with a missing position. Only fingers may join a drag already in progress.
export class ViewportPointers {
  private active = new Set<number>();
  private type = "";
  private gesture = false;
  /** was a tool operation already under way when the first finger landed? (then a gesture leaves it alone) */
  private opBefore = false;
  /** fingers are navigating only, so even the first touch leaves an anchored tool alone */
  private navigation = false;

  down(e: Pointer, opInProgress: boolean, navigate = false): "blocked" | "gesture-start" | null {
    if (this.active.size && !(this.touching() && e.pointerType === "touch")) return "blocked";
    if (!this.active.size) {
      this.type = e.pointerType;
      this.opBefore = opInProgress;
      this.navigation = navigate && e.pointerType === "touch";
    }
    this.active.add(e.pointerId);
    if (!this.gesture && (this.navigation || this.active.size >= 2)) {
      this.gesture = true;
      return "gesture-start";
    }
    return null;
  }

  tracks(e: Pointer): boolean {
    return this.type === e.pointerType && this.active.has(e.pointerId);
  }

  other(e: Pointer): boolean {
    return this.active.size > 0 && !this.tracks(e);
  }

  /** Hover is fine between drags. A rejected contact never takes over when the first one lifts. */
  move(e: Pointer & Pick<PointerEvent, "buttons">): boolean {
    return this.tracks(e) || (!this.active.size && !e.buttons && e.pointerType !== "touch");
  }

  /** A pointer lifted or was cancelled. Only deliver the release if we delivered the press. */
  up(e: Pointer): boolean {
    if (!this.tracks(e)) return false;
    this.active.delete(e.pointerId);
    if (!this.active.size) {
      this.gesture = false;
      this.navigation = false;
    }
    return true;
  }

  touching(): boolean {
    return this.type === "touch" && this.active.size > 0;
  }

  /** Whether any pointer (of this tracker) is currently down; bimanual touch arbitration uses it. */
  hasActive(): boolean {
    return this.active.size > 0;
  }

  /** Should the tool ignore this pointer event? (true for every finger while a two-finger gesture lasts) */
  ignore(e: Pointer): boolean {
    return e.pointerType === "touch" && this.gesture;
  }

  /** On gesture start: cancel what the first finger started, but not an operation that was already going or navigation-only fingers. */
  cancelsOperation(): boolean {
    return !this.opBefore && !this.navigation;
  }
}

/** OrbitControls' touch mapping: default touch keeps one finger as the tool and two for dolly/rotate;
 * opt-in fingers-navigation and bimanual modes get their configured one/two-finger actions. */
export function touchMapping(tool: string, TOUCH: { ROTATE: number; PAN: number; DOLLY_PAN?: number; DOLLY_ROTATE: number }, navigation = false, bimanual = false, one: "orbit" | "pan" | "none" = "orbit", two: "panZoom" | "rotateZoom" = "panZoom") {
  return {
    ONE: bimanual
      ? one === "orbit" ? TOUCH.ROTATE : one === "pan" ? TOUCH.PAN : (null as unknown as number)
      : navigation || tool === "orbit" ? TOUCH.ROTATE : tool === "pan" ? TOUCH.PAN : (null as unknown as number),
    TWO: bimanual ? (two === "rotateZoom" ? TOUCH.DOLLY_ROTATE : (TOUCH.DOLLY_PAN ?? TOUCH.DOLLY_ROTATE)) : TOUCH.DOLLY_ROTATE,
  };
}

/** A digitizer reports an inverted eraser tip through button 5 / buttons bit 32. A barrel bit held while
 * the tip lands no longer turns the tip into a camera press: the tip still owns the tool, with the barrel
 * available as a modifier. */
export function contactButton(e: Pick<PointerEvent, "pointerType" | "button" | "buttons">): number {
  if (e.pointerType !== "pen") return e.button;
  if (e.buttons & 32) return 5; // eraser tip
  return e.button === 0 ? 0 : e.button;
}

/** Physical pen signal kind (tip contact, eraser tip, or barrel/button signal while hovering). */
export function penContactKind(e: Pick<PointerEvent, "pointerType" | "button" | "buttons">): "tip" | "eraserTip" | "barrel" | "other" {
  if (e.pointerType !== "pen") return "other";
  if (e.button === 5 || (e.buttons & 32) !== 0) return "eraserTip";
  if (e.button === 0) return "tip";
  if (e.button === 1 || e.button === 2 || (e.buttons & 6) !== 0) return "barrel";
  return "other";
}

/** A finger or pen tip can land without a preceding hover. */
export function refreshOnContact(e: Pick<PointerEvent, "pointerType" | "button" | "buttons">): boolean {
  return e.pointerType === "touch" || (e.pointerType === "pen" && contactButton(e) === 0);
}
