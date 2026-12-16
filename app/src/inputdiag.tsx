// Opt-in on-screen input diagnostic for physical WebKitGTK reports. It observes only (no preventDefault,
// no network, no OS changes) and exports a local JSONL trace with a retained lifecycle, counts, chosen
// input path, effective preferences, build identity, camera deltas and post-dispatch prevention state.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "./locale";
import { penObservations, subscribePenObservations } from "./peninput";

interface TraceEntry {
  t: number;
  kind: string;
  [key: string]: unknown;
}

const MAX_TRACE = 4000;
const MAX_LIFECYCLE = 1000;
const LIFECYCLE_KINDS = new Set(["touchstart", "touchend", "touchcancel", "pointerdown", "pointerup", "pointercancel", "gesturestart", "gesturechange", "gestureend", "wheel", "contextmenu"]);
const touchActionCache = new WeakMap<Element, string>();

function describeTarget(target: EventTarget | null): string {
  const el = target as Element | null;
  if (!el || typeof el.tagName !== "string") return String(target ?? "");
  const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
  return `${el.tagName.toLowerCase()}${cls}`;
}

function touchActionOf(target: EventTarget | null): string | undefined {
  const el = target as Element | null;
  if (!el || typeof el.tagName !== "string") return undefined;
  let v = touchActionCache.get(el);
  if (v === undefined) {
    try {
      v = getComputedStyle(el).touchAction;
    } catch {
      v = undefined;
    }
    if (v !== undefined) touchActionCache.set(el, v);
  }
  return v;
}

function buildInfo() {
  let version = "unknown";
  try {
    version = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "unknown";
  } catch {
    /* non-Vite test context */
  }
  const env = (import.meta as unknown as { env?: Record<string, unknown> }).env ?? {};
  const build = typeof env.VITE_BUILD_ID === "string" ? env.VITE_BUILD_ID : "";
  const nav = typeof navigator !== "undefined" ? navigator : null;
  return {
    version,
    build,
    userAgent: nav?.userAgent ?? null,
    platform: nav?.platform ?? null,
    deviceMemory: (nav as unknown as { deviceMemory?: number } | null)?.deviceMemory ?? null,
  };
}

function viewportInfo() {
  const vv = typeof window !== "undefined" ? window.visualViewport : null;
  const canvas = typeof document !== "undefined" ? document.querySelector(".viewport canvas") : null;
  const viewport = typeof document !== "undefined" ? document.querySelector(".viewport") : null;
  let camera: unknown = null;
  try {
    const probe = (window as unknown as { __sketchcraftCameraProbe?: () => unknown }).__sketchcraftCameraProbe;
    camera = probe ? probe() : null;
  } catch {
    camera = null;
  }
  let input: unknown = null;
  try {
    const probe = (window as unknown as { __sketchcraftInputProbe?: () => unknown }).__sketchcraftInputProbe;
    input = probe ? probe() : null;
  } catch {
    input = null;
  }
  return {
    t: Date.now(),
    type: "meta",
    build: buildInfo(),
    visualViewport: vv ? { scale: vv.scale, width: vv.width, height: vv.height, offsetLeft: vv.offsetLeft, offsetTop: vv.offsetTop } : null,
    innerWidth: typeof window !== "undefined" ? window.innerWidth : null,
    innerHeight: typeof window !== "undefined" ? window.innerHeight : null,
    devicePixelRatio: typeof window !== "undefined" ? window.devicePixelRatio : null,
    canvas: canvas ? { touchAction: getComputedStyle(canvas).touchAction, width: canvas.clientWidth, height: canvas.clientHeight } : null,
    viewportTouchAction: viewport ? getComputedStyle(viewport).touchAction : null,
    camera,
    input,
    penObserved: penObservations(),
  };
}

export function InputDiagnostic({ enabled }: { enabled: boolean }) {
  const { t } = useLocale();
  const trace = useRef<TraceEntry[]>([]);
  const lifecycle = useRef<TraceEntry[]>([]);
  const startedAt = useRef(0);
  const counts = useRef<Record<string, number>>({});
  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState("");
  const lastPaint = useRef(0);
  const observations = useSyncExternalStore(subscribePenObservations, penObservations, penObservations);

  useEffect(() => {
    if (!enabled) return;
    trace.current = [];
    lifecycle.current = [];
    counts.current = {};
    startedAt.current = performance.now();
    const byEvent = new WeakMap<Event, TraceEntry>();
    const push = (kind: string, data: Record<string, unknown>, e: Event) => {
      const entry: TraceEntry = { t: Math.round((performance.now() - startedAt.current) * 10) / 10, kind, target: describeTarget(e.target), ...data };
      trace.current.push(entry);
      if (trace.current.length > MAX_TRACE) trace.current.splice(0, trace.current.length - MAX_TRACE);
      if (LIFECYCLE_KINDS.has(kind)) {
        lifecycle.current.push(entry);
        if (lifecycle.current.length > MAX_LIFECYCLE) lifecycle.current.splice(0, lifecycle.current.length - MAX_LIFECYCLE);
      }
      byEvent.set(e, entry);
      counts.current[kind] = (counts.current[kind] ?? 0) + 1;
      const now = performance.now();
      if (kind !== "pointermove" && kind !== "touchmove" && kind !== "wheel" && now - lastPaint.current > 80) {
        lastPaint.current = now;
        setTick((v) => v + 1);
        return;
      }
      if (kind === "pointermove" || kind === "touchmove" || kind === "wheel") {
        if (now - lastPaint.current > 250) {
          lastPaint.current = now;
          setTick((v) => v + 1);
        }
      }
    };
    // Window bubble runs after the canvas/viewport handlers, so it sees whether preventDefault succeeded
    // and the handler's own record without a microtask firing between capture and target listeners.
    const finish = (e: Event) => {
      const entry = byEvent.get(e);
      if (!entry) return;
      entry.preventedAfter = e.defaultPrevented;
      entry.defaultPrevented = e.defaultPrevented;
      const h = (e as unknown as { __sketchcraftHandled?: Record<string, unknown> }).__sketchcraftHandled;
      if (h) {
        entry.handled = h;
        if (typeof h.path === "string") entry.path = h.path;
        if (typeof h.handler === "string") entry.handler = h.handler;
        if (typeof h.preventedInHandler === "boolean") entry.preventedInHandler = h.preventedInHandler;
      }
    };
    const ptr = (e: PointerEvent) => {
      const sc = (e as PointerEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } }).sourceCapabilities;
      const rec: Record<string, unknown> = {
        pointerType: e.pointerType,
        pointerId: e.pointerId,
        isPrimary: e.isPrimary,
        button: e.button,
        buttons: e.buttons,
        clientX: e.clientX,
        clientY: e.clientY,
        width: e.width,
        height: e.height,
        pressure: e.pressure,
        tiltX: e.tiltX,
        tiltY: e.tiltY,
        twist: e.twist,
        defaultPrevented: e.defaultPrevented,
        preventedAtCapture: e.defaultPrevented,
        firesTouchEvents: sc?.firesTouchEvents ?? null,
      };
      if (e.type === "pointerdown" || e.type === "pointerup" || e.type === "pointercancel") rec.touchAction = touchActionOf(e.target);
      push(e.type, rec, e);
    };
    const touch = (e: TouchEvent) => {
      push(e.type, {
        touches: e.touches.length,
        targetTouches: e.targetTouches.length,
        changed: Array.from(e.changedTouches).map((x) => ({ id: x.identifier, x: Math.round(x.clientX), y: Math.round(x.clientY), rx: x.radiusX, ry: x.radiusY, force: x.force })),
        touchAction: touchActionOf(e.target),
        defaultPrevented: e.defaultPrevented,
        preventedAtCapture: e.defaultPrevented,
        cancelable: e.cancelable,
      }, e);
    };
    const wheel = (e: WheelEvent) => {
      const sc = (e as WheelEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } }).sourceCapabilities;
      push("wheel", {
        deltaX: e.deltaX,
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        clientX: e.clientX,
        clientY: e.clientY,
        defaultPrevented: e.defaultPrevented,
        preventedAtCapture: e.defaultPrevented,
        firesTouchEvents: sc?.firesTouchEvents ?? null,
        touchAction: touchActionOf(e.target),
      }, e);
    };
    const gesture = (e: Event) => {
      const g = e as Event & { scale?: number; rotation?: number };
      push(e.type, { scale: g.scale, rotation: g.rotation, defaultPrevented: e.defaultPrevented, preventedAtCapture: e.defaultPrevented, cancelable: e.cancelable, touchAction: touchActionOf(e.target) }, e);
    };
    const context = (e: Event) => push("contextmenu", { defaultPrevented: e.defaultPrevented, preventedAtCapture: e.defaultPrevented }, e);
    const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
    const touchKinds = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    const gestureKinds = ["gesturestart", "gesturechange", "gestureend"] as const;
    const cap = { capture: true, passive: true } as AddEventListenerOptions;
    const bub = { capture: false, passive: true } as AddEventListenerOptions;
    for (const k of kinds) {
      window.addEventListener(k, ptr as EventListener, cap);
      window.addEventListener(k, finish as EventListener, bub);
    }
    for (const k of touchKinds) {
      window.addEventListener(k, touch as EventListener, cap);
      window.addEventListener(k, finish as EventListener, bub);
    }
    window.addEventListener("wheel", wheel as EventListener, cap);
    window.addEventListener("wheel", finish as EventListener, bub);
    for (const k of gestureKinds) {
      window.addEventListener(k, gesture as EventListener, cap);
      window.addEventListener(k, finish as EventListener, bub);
    }
    window.addEventListener("contextmenu", context as EventListener, cap);
    window.addEventListener("contextmenu", finish as EventListener, bub);

    const buildTrace = () => {
      const meta = { ...viewportInfo(), counts: { ...counts.current }, lifecycle: lifecycle.current.map((x) => ({ ...x })) };
      return [JSON.stringify(meta), ...trace.current.map((x) => JSON.stringify(x))].join("\n") + "\n";
    };
    (window as unknown as Record<string, unknown>).__inputDiagExport = buildTrace;
    (window as unknown as Record<string, unknown>).__inputDiagClear = () => {
      trace.current = [];
      lifecycle.current = [];
      counts.current = {};
      startedAt.current = performance.now();
      setTick((v) => v + 1);
    };
    return () => {
      for (const k of kinds) {
        window.removeEventListener(k, ptr as EventListener, cap);
        window.removeEventListener(k, finish as EventListener, bub);
      }
      for (const k of touchKinds) {
        window.removeEventListener(k, touch as EventListener, cap);
        window.removeEventListener(k, finish as EventListener, bub);
      }
      window.removeEventListener("wheel", wheel as EventListener, cap);
      window.removeEventListener("wheel", finish as EventListener, bub);
      for (const k of gestureKinds) {
        window.removeEventListener(k, gesture as EventListener, cap);
        window.removeEventListener(k, finish as EventListener, bub);
      }
      window.removeEventListener("contextmenu", context as EventListener, cap);
      window.removeEventListener("contextmenu", finish as EventListener, bub);
      delete (window as unknown as Record<string, unknown>).__inputDiagExport;
      delete (window as unknown as Record<string, unknown>).__inputDiagClear;
    };
  }, [enabled]);

  if (!enabled) return null;
  const info = viewportInfo();
  const total = Object.values(counts.current).reduce((a, b) => a + b, 0);
  const last = trace.current.slice(-6).reverse();
  const buildTrace = () => {
    const meta = { ...viewportInfo(), counts: { ...counts.current }, lifecycle: lifecycle.current.map((x) => ({ ...x })) };
    return [JSON.stringify(meta), ...trace.current.map((x) => JSON.stringify(x))].join("\n") + "\n";
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildTrace());
      setStatus(t("diag.copied"));
    } catch {
      setStatus(t("diag.copyFailed"));
    }
  };
  const save = () => {
    const blob = new Blob([buildTrace()], { type: "application/x-ndjson" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sketchcraft-input-trace-${new Date().toISOString().replace(/[:.]/g, "-")}.jsonl`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(t("diag.saved"));
  };
  const clear = () => {
    trace.current = [];
    lifecycle.current = [];
    counts.current = {};
    startedAt.current = performance.now();
    setStatus("");
    setTick((v) => v + 1);
  };
  const vv = info.visualViewport;
  const obs = Object.entries(observations).map(([k, v]) => `${k}:${v ? "yes" : "no"}`).join(" ");
  const inp = info.input as { path?: string; touchGesture?: { activeIds?: number[]; starts?: number; moves?: number; ends?: number; cancels?: number; frames?: number; lastCameraDelta?: { dAz?: number; dDist?: number; ms?: number } | null }; effectivePrefs?: { touchNav?: boolean; penTouchBimanual?: boolean; penTouchOne?: string; penTouchTwo?: string } } | null;
  const tg = inp?.touchGesture;
  const cd = tg?.lastCameraDelta;
  const inputLine = `path=${inp?.path ?? "?"} active=${tg?.activeIds?.join(",") || "-"} touch=${tg?.starts ?? 0}/${tg?.moves ?? 0}/${tg?.ends ?? 0} frames=${tg?.frames ?? 0} Δaz=${cd?.dAz?.toFixed(4) ?? "0"} Δdist=${cd?.dDist?.toFixed(4) ?? "0"} ${cd?.ms != null ? `apply=${cd.ms.toFixed(2)}ms` : ""}`;
  return (
    <aside className="input-diag" role="region" aria-label={t("diag.title")} data-testid="input-diag" data-tick={tick}>
      <div className="diag-head">
        <b>{t("diag.title")}</b>
        <span className="diag-count">{total}</span>
      </div>
      <div className="diag-meta">
        {t("diag.scale")}: {vv ? vv.scale.toFixed(3) : "?"} · {t("diag.touchAction")}: {info.canvas?.touchAction ?? "?"} · {info.innerWidth}×{info.innerHeight} · v{info.build.version}{info.build.build ? `@${info.build.build.slice(0, 8)}` : ""}
      </div>
      <div className="diag-meta" data-testid="diag-input">
        {inputLine}
      </div>
      <div className="diag-meta" data-testid="diag-observed">
        {t("diag.observed")}: {obs}
      </div>
      <pre className="diag-last">{last.map((e) => JSON.stringify(e)).join("\n")}</pre>
      <div className="diag-actions">
        <button type="button" className="btn small" onClick={copy}>{t("diag.copy")}</button>
        <button type="button" className="btn small" onClick={save}>{t("diag.save")}</button>
        <button type="button" className="btn small" onClick={clear}>{t("diag.clear")}</button>
      </div>
      {status && <div className="diag-status" role="status">{status}</div>}
    </aside>
  );
}
