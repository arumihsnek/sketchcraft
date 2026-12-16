// Conservative palm contact classifier for the opt-in bimanual mode. It never decides from one cue:
// rejection needs recent pen context, stable non-vertical screen-space tilt placing the contact on the
// barrel/support side, and broad/elongated contact geometry relative to the viewport. Every unsupported
// path fails open, and each contact's decision never changes until it lifts.

export interface PenSample {
  pointerId: number;
  clientX: number;
  clientY: number;
  tiltX: number;
  tiltY: number;
  timeStamp: number;
  down?: boolean;
  width?: number;
  height?: number;
  pressure?: number;
}

export interface TouchSample {
  pointerId: number;
  clientX: number;
  clientY: number;
  width: number;
  height: number;
  timeStamp: number;
  motion?: number;
  pressure?: number;
  isPrimary?: boolean;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface PalmConfig {
  /** Recent pen hover/tip context window in milliseconds. */
  penRecencyMs: number;
  /** Below this tilt magnitude (degrees) the support zone is unavailable; fail open. */
  minTiltDeg: number;
  /** A pen tilt jump beyond this between recent samples makes tilt unreliable; fail open. */
  maxTiltDeltaDeg: number;
  /** Minimum recent pen samples before tilt is trusted (history stability). */
  minTiltSamples: number;
  /** Contact major span as a fraction of the viewport's smaller side. */
  minMajorRel: number;
  /** Elongation needed for a palm-shaped contact. */
  minAspect: number;
  /** A very broad contact can be palm-shaped without strong elongation. */
  veryBroadRel: number;
  /** Support zone radius as a fraction of the viewport's smaller side. */
  zoneRadiusRel: number;
  /** Contact motion above this fraction of the smaller side makes the contact a moving/deliberate finger. */
  maxMotionRel: number;
  /** Minimum combined confidence needed before rejecting. */
  rejectConfidence: number;
}

// Viewport-relative defaults, not device/evdev units. Hardware calibration remains a human gate.
export const DEFAULT_PALM_CONFIG: PalmConfig = {
  penRecencyMs: 400,
  minTiltDeg: 12,
  maxTiltDeltaDeg: 18,
  minTiltSamples: 2,
  minMajorRel: 0.085,
  minAspect: 1.45,
  veryBroadRel: 0.14,
  zoneRadiusRel: 0.35,
  maxMotionRel: 0.04,
  rejectConfidence: 0.72,
};

export interface PalmDecision {
  accepted: boolean;
  confidence: number;
  cues: string[];
}

export type Handedness = "left" | "right";

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const tiltMag = (x: number, y: number) => Math.hypot(x, y);
const tiltDelta = (a: { tiltX: number; tiltY: number }, b: { tiltX: number; tiltY: number }) => {
  const ux = Math.sin((a.tiltX * Math.PI) / 180), uy = Math.sin((a.tiltY * Math.PI) / 180);
  const vx = Math.sin((b.tiltX * Math.PI) / 180), vy = Math.sin((b.tiltY * Math.PI) / 180);
  const ul = Math.hypot(ux, uy), vl = Math.hypot(vx, vy);
  if (!(ul > 1e-9) || !(vl > 1e-9)) return 0;
  return (Math.acos(clamp((ux * vx + uy * vy) / (ul * vl), -1, 1)) * 180) / Math.PI;
};

/**
 * Predict the asymmetric support-hand zone toward the pen barrel side from a pen tilt sample.
 * Screen-space convention: positive tiltX leans toward +X, positive tiltY toward +Y (W3C Pointer
 * Events screen axes). Handedness rotates the support cone slightly toward the barrel side; mirrored
 * coordinates/tilt with flipped handedness give the same geometry. Units are CSS screen coordinates;
 * callers only use the boolean/relative result, never raw device units.
 */
export function supportZone(pen: Pick<PenSample, "clientX" | "clientY" | "tiltX" | "tiltY">, touch: Pick<TouchSample, "clientX" | "clientY">, viewport: ViewportSize, handedness: Handedness = "right", cfg: PalmConfig = DEFAULT_PALM_CONFIG) {
  const minDim = Math.min(viewport.width, viewport.height);
  if (!(minDim > 0) || !finite(pen.clientX) || !finite(pen.clientY) || !finite(pen.tiltX) || !finite(pen.tiltY)) return { available: false, inside: false, score: 0 };
  if (Math.abs(pen.tiltX) > 90 || Math.abs(pen.tiltY) > 90) return { available: false, inside: false, score: 0 };
  const deg = tiltMag(pen.tiltX, pen.tiltY);
  if (deg < cfg.minTiltDeg) return { available: false, inside: false, score: 0 };
  const tx = Math.sin((pen.tiltX * Math.PI) / 180);
  const ty = Math.sin((pen.tiltY * Math.PI) / 180);
  const len = Math.hypot(tx, ty);
  if (!(len > 1e-6)) return { available: false, inside: false, score: 0 };
  const ux = tx / len, uy = ty / len;
  // Rotate the lean direction toward one lateral side for the barrel/support hand; this is a directional
  // asymmetry, not a palm-size threshold. The sign is checked by unit tests and remains a calibration item.
  const side = handedness === "left" ? -1 : 1;
  const bx = ux + side * -uy * 0.35;
  const by = uy + side * ux * 0.35;
  const bl = Math.hypot(bx, by);
  const sx = bx / bl, sy = by / bl;
  const dx = touch.clientX - pen.clientX;
  const dy = touch.clientY - pen.clientY;
  const dist = Math.hypot(dx, dy);
  const radius = cfg.zoneRadiusRel * minDim;
  const along = dx * sx + dy * sy;
  const perp = Math.abs(dx * -sy + dy * sx);
  const inside = dist >= 0.015 * minDim && dist <= radius && along > 0 && perp <= along * 0.9 + 0.04 * minDim;
  const score = inside ? clamp(1 - dist / (radius * 1.5)) : 0;
  return { available: true, inside, score };
}

export function classifyTouch(sample: TouchSample, viewport: ViewportSize, penSamples: PenSample[], handedness: Handedness = "right", cfg: PalmConfig = DEFAULT_PALM_CONFIG): PalmDecision {
  const accept = (cues: string[], confidence = 0): PalmDecision => ({ accepted: true, confidence, cues });
  if (!finite(sample.width) || !finite(sample.height) || !(sample.width > 0) || !(sample.height > 0)) return accept(["missing-geometry"]);
  if (!(viewport.width > 0) || !(viewport.height > 0)) return accept(["missing-viewport"]);
  const minDim = Math.min(viewport.width, viewport.height);
  if (finite(sample.motion) && sample.motion > cfg.maxMotionRel * minDim) return accept(["moving-contact"]);
  if (!penSamples.length) return accept(["no-pen-context"]);
  const last = penSamples[penSamples.length - 1];
  if (!finite(last.clientX) || !finite(last.clientY) || !finite(last.timeStamp)) return accept(["no-pen-position"]);
  const age = sample.timeStamp - last.timeStamp;
  if (!(age >= 0) || age > cfg.penRecencyMs) return accept(["stale-pen"]);
  if (!finite(last.tiltX) || !finite(last.tiltY) || Math.abs(last.tiltX) > 90 || Math.abs(last.tiltY) > 90) return accept(["missing-tilt"]);
  if (tiltMag(last.tiltX, last.tiltY) < cfg.minTiltDeg) return accept(["near-vertical-pen"]);
  const recent = penSamples.slice(-Math.max(2, cfg.minTiltSamples));
  if (recent.length < cfg.minTiltSamples) return accept(["tilt-history-short"]);
  for (let i = 1; i < recent.length; i++) {
    if (tiltDelta(recent[i - 1], recent[i]) > cfg.maxTiltDeltaDeg) return accept(["noisy-tilt"]);
  }
  const major = Math.max(sample.width, sample.height);
  const minor = Math.min(sample.width, sample.height);
  const rel = major / minDim;
  const aspect = major / minor;
  const geometryCue = rel >= cfg.minMajorRel && (aspect >= cfg.minAspect || rel >= cfg.veryBroadRel);
  const geometryConf = geometryCue ? clamp(0.55 + 0.25 * clamp((rel - cfg.minMajorRel) / 0.08) + 0.2 * clamp((aspect - cfg.minAspect) / 1.0), 0, 1) : 0;
  const penCue = age <= cfg.penRecencyMs;
  const penConf = penCue ? 1 - (age / cfg.penRecencyMs) * 0.25 : 0;
  const zone = supportZone(last, sample, viewport, handedness, cfg);
  const zoneCue = zone.available && zone.inside;
  const zoneConf = zoneCue ? 0.65 + 0.35 * zone.score : 0;
  const cues = ["geometry", "pen-context", ...(zone.available ? ["tilt-zone"] : ["zone-unavailable"])];
  const confidence = (geometryConf + penConf + zoneConf) / 3;
  if (geometryCue && penCue && zoneCue && confidence >= cfg.rejectConfidence) return { accepted: false, confidence, cues };
  // One missing or weak cue fails open; never reject from a single cue.
  return accept(cues, confidence);
}

interface StoredPen {
  sample: PenSample;
  history: PenSample[];
  stableTilt: boolean;
}

export class PalmGuard {
  private pen: StoredPen | null = null;
  private decisions = new Map<number, PalmDecision>();
  readonly cfg: PalmConfig;
  readonly handedness: Handedness;

  constructor(cfg: PalmConfig = DEFAULT_PALM_CONFIG, handedness: Handedness = "right") {
    this.cfg = cfg;
    this.handedness = handedness;
  }

  /** Record a pen hover/tip/barrel sample (including pointerup, so a palm resting right after a stroke still sees context). */
  observePen(sample: PenSample) {
    const validTilt = finite(sample.tiltX) && finite(sample.tiltY) && Math.abs(sample.tiltX) <= 90 && Math.abs(sample.tiltY) <= 90;
    const prior = this.pen?.history ?? [];
    const history = validTilt ? [...prior.slice(-(Math.max(2, this.cfg.minTiltSamples) - 1)), sample] : [];
    // Keep only fresh tilt history: an old jump does not poison a later stable pose.
    while (history.length > 1 && sample.timeStamp - history[0].timeStamp > this.cfg.penRecencyMs) history.shift();
    let stableTilt = validTilt && tiltMag(sample.tiltX, sample.tiltY) >= this.cfg.minTiltDeg;
    if (stableTilt && history.length >= this.cfg.minTiltSamples) {
      for (let i = 1; i < history.length; i++) if (tiltDelta(history[i - 1], history[i]) > this.cfg.maxTiltDeltaDeg) stableTilt = false;
    } else if (history.length < this.cfg.minTiltSamples) stableTilt = false;
    this.pen = { sample, history, stableTilt };
  }

  /** Classify a new touch contact once. Existing decisions are immutable until up(). */
  down(sample: TouchSample, viewport: ViewportSize): PalmDecision {
    const existing = this.decisions.get(sample.pointerId);
    if (existing) return existing;
    const history = this.pen?.history ?? [];
    const decision = classifyTouch(sample, viewport, history, this.handedness, this.cfg);
    // The history helper above keeps stable tilt; combine it conservatively without allowing a single cue.
    if (!decision.accepted && !this.pen?.stableTilt) {
      const cues = [...decision.cues.filter((c) => c !== "tilt-zone"), "tilt-unstable"];
      const accepted = { accepted: true, confidence: decision.confidence, cues };
      this.decisions.set(sample.pointerId, accepted);
      return accepted;
    }
    this.decisions.set(sample.pointerId, decision);
    return decision;
  }

  decide(sample: TouchSample, viewport: ViewportSize): PalmDecision {
    return this.down(sample, viewport);
  }

  isRejected(id: number) {
    return this.decisions.get(id)?.accepted === false;
  }

  isTracked(id: number) {
    return this.decisions.has(id);
  }

  /** Returns the immutable decision for an active contact without reclassifying it. */
  current(id: number) {
    return this.decisions.get(id) ?? null;
  }

  up(id: number) {
    this.decisions.delete(id);
  }

  reset() {
    this.decisions.clear();
    this.pen = null;
  }
}
