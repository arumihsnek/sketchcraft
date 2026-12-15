// Scratchpad (#686): a drawing panel beside the model, for drawing an idea out. Pen, eraser, colours from the skin, a
// line width, undo of the last stroke, clear (asks first), and the picture out as PNG or SVG. In a room it is shared:
// each person's strokes are in their colour (the room's colour for them). Every stroke is a vector (model.ts).
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { confirm } from "../ask";
import { exec } from "../engine";
import { pickSave } from "../files";
import { useRoom } from "../group/store";
import { useLocale } from "../locale";
import { useMatches } from "../menubar";
import { BOARD_H, BOARD_W, onBoard, PEN_COLORS, WIDTHS } from "./model";
import { paint, pngOf, svgOf } from "./draw";
import { clampWidth, pad, PAD_DEFAULT_WIDTH, PAD_MIN_WIDTH, setPadKeep, setPadOpen, setPadWidth, usePadUi, usePadVersion } from "./store";

/** A key press on the divider moves the panel by this many pixels. */
const NUDGE = 24;
/** The picture is saved at this many times the board's size. */
const PNG_SCALE = 2;

/** A phone (a touch screen, upright or sideways): the same query as the stylesheet's `phone` mixin (styles/_mixins.scss). */
const PHONE_QUERY = "(pointer: coarse) and ((max-width: 639px) or (max-height: 500px))";

/** The board as it fits the canvas: its scale and where its corner is (centred). */
const fit = (w: number, h: number) => {
  const scale = Math.min(w / BOARD_W, h / BOARD_H);
  return { scale, x: (w - BOARD_W * scale) / 2, y: (h - BOARD_H * scale) / 2 };
};

/** Re-draw when the skin changes (it changes custom properties on the page's root). */
function useSkinTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ob = new MutationObserver(() => setTick((n) => n + 1));
    ob.observe(document.documentElement, { attributes: true });
    return () => ob.disconnect();
  }, []);
  return tick;
}

export function ScratchpadPanel({ name, onToast }: { name: string; onToast: (text: string, bad?: boolean) => void }) {
  const { t } = useLocale();
  const ui = usePadUi();
  const version = usePadVersion();
  const skin = useSkinTick();
  const room = useRoom();
  const [view, setView] = useState(room?.view());
  useEffect(() => (setView(room?.view()), room?.onView(setView)), [room]);
  const [tool, setTool] = useState(pad.tool);
  const [color, setColor] = useState(pad.color);
  const [width, setWidth] = useState<number>(pad.width);
  const phone = useMatches(PHONE_QUERY);
  const canvas = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const choose = (next: { tool?: typeof tool; color?: string; width?: number }) => {
    if (next.tool) setTool((pad.tool = next.tool));
    if (next.color) setColor((pad.color = next.color));
    if (next.width) setWidth((pad.width = next.width));
  };

  // the canvas takes the room the panel gives it
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ui.open]);

  // drawing the board and its strokes
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || size.w === 0) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(size.w * dpr);
    c.height = Math.round(size.h * dpr);
    const style = getComputedStyle(c);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const f = fit(size.w, size.h);
    ctx.fillStyle = style.getPropertyValue("--pad-paper").trim() || "transparent";
    ctx.fillRect(f.x, f.y, BOARD_W * f.scale, BOARD_H * f.scale);
    ctx.strokeStyle = style.getPropertyValue("--line-strong").trim() || "transparent";
    ctx.strokeRect(f.x - 0.5, f.y - 0.5, BOARD_W * f.scale + 1, BOARD_H * f.scale + 1);
    paint(ctx, pad.store.strokes(), style, f.scale, f.x, f.y);
  }, [size, version, skin, ui.open]);

  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    const f = fit(r.width, r.height);
    return [(e.clientX - r.left - f.x) / f.scale, (e.clientY - r.top - f.y) / f.scale];
  };
  const erase = (e: PointerEvent) => {
    const [x, y] = at(e);
    const hit = pad.strokeAt(x, y);
    if (hit) pad.erase(hit);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (pad.tool === "eraser") return erase(e);
    // a stroke starts on the sheet
    const [x, y] = at(e);
    if (onBoard(x, y)) pad.begin(x, y);
  };
  const move = (e: PointerEvent) => {
    if (!(e.buttons & 1)) return;
    if (pad.tool === "eraser") return erase(e);
    // the pointer's in-between positions too, so a fast stroke is not a few straight pieces
    const list = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [];
    const r = canvas.current!.getBoundingClientRect();
    const f = fit(r.width, r.height);
    for (const p of list.length ? list : [e.nativeEvent]) pad.move((p.clientX - r.left - f.x) / f.scale, (p.clientY - r.top - f.y) / f.scale);
  };
  const up = () => pad.end();

  // ---- the divider: drag (or use the arrow keys) to make the panel wider or narrower ----
  const drag = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const h = e.currentTarget as HTMLElement;
    h.setPointerCapture(e.pointerId);
    const [x0, w0] = [e.clientX, ui.width];
    const onMove = (m: globalThis.PointerEvent) => setPadWidth(clampWidth(w0 + (x0 - m.clientX), window.innerWidth));
    const stop = () => {
      h.removeEventListener("pointermove", onMove);
      h.removeEventListener("pointerup", stop);
      h.removeEventListener("pointercancel", stop);
    };
    h.addEventListener("pointermove", onMove);
    h.addEventListener("pointerup", stop);
    h.addEventListener("pointercancel", stop);
  };
  const nudge = (e: KeyboardEvent) => {
    const d = e.key === "ArrowLeft" ? NUDGE : e.key === "ArrowRight" ? -NUDGE : 0;
    if (!d) return;
    e.preventDefault();
    setPadWidth(clampWidth(ui.width + d, window.innerWidth));
  };

  // ---- clear, with a question first ----
  const everyone = !room || pad.isHost;
  const clear = useCallback(async () => {
    const scope = !pad.inRoom ? "" : pad.isHost ? "All" : "Mine";
    if (pad.store.strokes().length === 0) return;
    if (await confirm(t(`pad.clearQ${scope}`), t(`pad.clearBody${scope}`), t(`pad.clear${scope}`))) pad.clear(true);
  }, [t]);

  // ---- the picture out ----
  const save = async (kind: "png" | "svg") => {
    const style = getComputedStyle(canvas.current!);
    const path = await pickSave(`${name} sketch.${kind}`, kind, t(kind === "png" ? "render.savePng" : "pad.saveSvg"));
    if (!path) return;
    const r = kind === "png" ? await exec({ cmd: "save_image", path, data: pngOf(pad.store.strokes(), style, PNG_SCALE) }) : await exec({ cmd: "save_text", path, text: svgOf(pad.store.strokes(), style) });
    if (r.ok) onToast(t("render.saved").replace("{file}", () => String(path.split("/").pop())));
    else onToast(String(r.error ?? t("pad.saveFailed")), true);
  };

  if (!ui.open) return null;
  const empty = pad.store.strokes().length === 0;
  const mine = pad.penColor;
  const panel = (
    <aside className="scratchpad" data-testid="scratchpad" aria-label={t("pad.title")}>
      <div className="pad-divider" role="separator" aria-orientation="vertical" aria-label={t("pad.resize")} aria-valuenow={ui.width} aria-valuemin={PAD_MIN_WIDTH} tabIndex={0} onPointerDown={drag} onKeyDown={nudge} onDoubleClick={() => setPadWidth(PAD_DEFAULT_WIDTH)} data-testid="pad-divider" />
      <header className="pad-head">
        <strong>{t("pad.title")}</strong>
        {view && (
          <span className="pad-people" title={t("pad.inRoom")} data-testid="pad-people">
            {view.people.map((p) => (
              <span key={p.userId} className="group-avatar" style={{ "--peer": p.color } as CSSProperties} title={p.name}>
                {Array.from(p.name.trim())[0]?.toUpperCase() ?? "?"}
              </span>
            ))}
          </span>
        )}
        <button className="pad-x" onClick={() => setPadOpen(false)} aria-label={t("pad.close")} title={t("pad.close")} data-testid="pad-close">
          ×
        </button>
      </header>
      <div className="pad-tools" role="toolbar" aria-label={t("pad.tools")}>
        <div className="seg">
          <button className={tool === "pen" ? "on" : ""} aria-pressed={tool === "pen"} onClick={() => choose({ tool: "pen" })} data-testid="pad-pen">
            {t("pad.pen")}
          </button>
          <button className={tool === "eraser" ? "on" : ""} aria-pressed={tool === "eraser"} onClick={() => choose({ tool: "eraser" })} data-testid="pad-eraser">
            {t("pad.eraser")}
          </button>
        </div>
        {room ? (
          <span className="pad-yours" title={t("pad.yourColor")} data-testid="pad-yours">
            <i className="pad-swatch on" style={{ "--swatch": mine } as CSSProperties} />
            {t("pad.yourColor")}
          </span>
        ) : (
          <div className="pad-colors" role="radiogroup" aria-label={t("pad.color")}>
            {PEN_COLORS.map((c) => (
              <button key={c} className={`pad-swatch pad-c-${c}${color === c ? " on" : ""}`} role="radio" aria-checked={color === c} aria-label={t(`pad.color.${c}`)} title={t(`pad.color.${c}`)} onClick={() => choose({ color: c, tool: "pen" })} data-testid={`pad-color-${c}`} />
            ))}
          </div>
        )}
        <div className="pad-widths" role="radiogroup" aria-label={t("pad.width")}>
          {WIDTHS.map((w) => (
            <button key={w} className={width === w ? "on" : ""} role="radio" aria-checked={width === w} aria-label={`${t("pad.width")} ${w}`} title={`${t("pad.width")} ${w}`} onClick={() => choose({ width: w, tool: "pen" })} data-testid={`pad-width-${w}`}>
              <i style={{ "--dot": `${Math.max(3, w * 0.8)}px` } as CSSProperties} />
            </button>
          ))}
        </div>
        <div className="pad-actions">
          <button className="btn small" onClick={() => pad.undo()} disabled={empty} data-testid="pad-undo">
            {t("pad.undo")}
          </button>
          <button className="btn small" onClick={() => void clear()} disabled={empty} data-testid="pad-clear">
            {t(!room ? "pad.clear" : everyone ? "pad.clearAll" : "pad.clearMine")}
          </button>
        </div>
      </div>
      <div className={`pad-board${tool === "eraser" ? " erasing" : ""}`} ref={holder}>
        <canvas ref={canvas} className="pad-canvas" role="img" aria-label={t("pad.board")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="pad-canvas" />
        {empty && <p className="pad-hint">{t(room ? "pad.hintRoom" : "pad.hint")}</p>}
      </div>
      <footer className="pad-foot">
        <label className="pad-keep" title={t("pad.keepHint")}>
          <input type="checkbox" checked={ui.keep} onChange={(e) => setPadKeep(e.target.checked)} data-testid="pad-keep" />
          {t("pad.keep")}
        </label>
        <span className="pad-export">
          <button className="btn small" onClick={() => void save("png")} disabled={empty} data-testid="pad-png">
            {t("pad.exportPng")}
          </button>
          <button className="btn small" onClick={() => void save("svg")} disabled={empty} data-testid="pad-svg">
            {t("pad.exportSvg")}
          </button>
        </span>
      </footer>
    </aside>
  );
  // a phone has no room beside the model: the pad is a sheet at the foot of the screen, above the page's own panels
  return phone ? createPortal(panel, document.body) : panel;
}
