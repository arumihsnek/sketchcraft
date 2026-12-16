// Mouse, trackpad, touch and pen settings (#402): one persisted dialog with independent per-input mappings.
import { useSyncExternalStore } from "react";
import { useLocale } from "./locale";
import { Sheet, SheetHead } from "./sheet";
import { penObservations, subscribePenObservations } from "./peninput";
import {
  ERASER_TIP_ACTIONS,
  PEN_BARREL_ACTIONS,
  PEN_TOUCH_ONE,
  PEN_TOUCH_TWO,
  PRESET_IDS,
  presetOf,
  REAR_ERASER_ACTIONS,
  SPEED_RANGE,
  withPreset,
  type DragAction,
  type EraserTipAction,
  type MousePrefs,
  type PenBarrelAction,
  type PenTouchOne,
  type PenTouchTwo,
  type PresetId,
  type RearEraserAction,
  type ScrollAction,
  type ScrollSet,
} from "./viewport/mouseprefs";
import { WHEEL_MODES } from "./viewport/wheel";

const SCROLL: ScrollAction[] = ["zoom", "orbit", "pan"];
const DRAG: DragAction[] = ["orbit", "pan", "none"];
const ROWS: (keyof ScrollSet)[] = ["plain", "shift", "mod"];
const BARREL_LABEL: Record<PenBarrelAction, string> = {
  lastTool: "pen.act.lastTool",
  undo: "menu.undo",
  add: "pen.act.add",
  toggle: "pen.act.toggle",
  subtract: "pen.act.subtract",
  alt: "pen.act.alt",
  none: "mouse.drag.none",
  orbit: "mouse.drag.orbit",
  pan: "mouse.drag.pan",
  menu: "pen.act.menu",
};
const TIP_LABEL: Record<EraserTipAction, string> = {
  none: "mouse.drag.none",
  currentTool: "pen.act.currentTool",
  select: "tool.select",
  hide: "menu.hide",
  eraserTool: "pen.act.temporaryEraser",
};
const REAR_LABEL: Record<RearEraserAction, string> = {
  undo: "menu.undo",
  lastTool: "pen.act.lastTool",
  none: "mouse.drag.none",
  menu: "pen.act.menu",
};

export function MouseDialog({ prefs, onChange, onClose }: { prefs: MousePrefs; onChange: (p: MousePrefs) => void; onClose: () => void }) {
  const { t } = useLocale();
  const set = (patch: Partial<MousePrefs>) => onChange({ ...prefs, ...patch });
  const current = presetOf(prefs);
  const observed = useSyncExternalStore(subscribePenObservations, penObservations, penObservations);
  const scrollCell = (which: "wheel" | "swipe", row: keyof ScrollSet) => (
    <select
      aria-label={`${t(which === "wheel" ? "mouse.wheel" : "mouse.swipe")}, ${t(`mouse.row.${row}`)}`}
      value={prefs[which][row]}
      onChange={(e) => set({ [which]: { ...prefs[which], [row]: e.target.value as ScrollAction } })}
    >
      {SCROLL.map((a) => (
        <option key={a} value={a}>
          {t(`mouse.act.${a}`)}
        </option>
      ))}
    </select>
  );
  const dragRow = (key: "middle" | "shiftMiddle" | "right") => (
    <label className="field">
      <span>{t(`mouse.${key}`)}</span>
      <select value={prefs[key]} onChange={(e) => set({ [key]: e.target.value as DragAction })}>
        {DRAG.map((a) => (
          <option key={a} value={a}>
            {t(`mouse.drag.${a}`)}
          </option>
        ))}
      </select>
    </label>
  );
  const actionRow = <K extends "penBarrel" | "penEraserTip" | "penRearEraser">(key: K, label: string, values: readonly MousePrefs[K][], labels: Record<string, string>) => (
    <label className="field">
      <span>{label}</span>
      <select value={prefs[key]} onChange={(e) => set({ [key]: e.target.value as MousePrefs[K] })}>
        {values.map((a) => (
          <option key={String(a)} value={String(a)}>
            {t(labels[String(a)])}
          </option>
        ))}
      </select>
    </label>
  );
  const obsEntries = (Object.entries(observed) as [string, boolean][]);
  return (
    <Sheet onClose={onClose} label={t("mouse.title")} className="mouse-settings" width={620}>
      <SheetHead title={t("mouse.title")} note={t("mouse.note")} />
      <div className="section-title">{t("mouse.presets")}</div>
      <div className="seg" role="radiogroup" aria-label={t("mouse.presets")}>
        {PRESET_IDS.map((id: PresetId) => (
          <button key={id} role="radio" aria-checked={current === id} className={current === id ? "on" : ""} onClick={() => onChange(withPreset(prefs, id))}>
            {t(`mouse.preset.${id}`)}
          </button>
        ))}
      </div>
      <p className="muted" role="status">
        {current ? t(`mouse.d.${current}`) : t("mouse.custom")}
      </p>

      <div className="section-title" style={{ marginTop: 10 }}>{t("mouse.sec.mouse")}</div>
      <table className="mouse-grid">
        <thead>
          <tr>
            <th />
            <th>{t("mouse.wheel")}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`mouse.row.${row}`)}</th>
              <td>{scrollCell("wheel", row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {dragRow("middle")}
      {dragRow("shiftMiddle")}
      {dragRow("right")}
      <label className="field">
        <span>
          {t("mouse.speed")} ({prefs.zoomSpeed.toFixed(2)}×)
        </span>
        <input type="range" min={SPEED_RANGE[0]} max={SPEED_RANGE[1]} step={0.05} value={prefs.zoomSpeed} onChange={(e) => set({ zoomSpeed: Number(e.target.value) })} />
      </label>
      <label className="field check">
        <input type="checkbox" checked={prefs.invertZoom} onChange={(e) => set({ invertZoom: e.target.checked })} />
        <span>{t("mouse.invert")}</span>
      </label>
      <label className="field check">
        <input type="checkbox" checked={prefs.zoomToCursor} onChange={(e) => set({ zoomToCursor: e.target.checked })} />
        <span>{t("mouse.cursor")}</span>
      </label>

      <div className="section-title" style={{ marginTop: 10 }}>{t("mouse.sec.trackpad")}</div>
      <table className="mouse-grid">
        <thead>
          <tr>
            <th />
            <th>{t("mouse.swipe")}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`mouse.row.${row}`)}</th>
              <td>{scrollCell("swipe", row)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t("mouse.pinch")}</th>
            <td>
              <select aria-label={t("mouse.pinch")} value={prefs.pinch} onChange={(e) => set({ pinch: e.target.value as MousePrefs["pinch"] })}>
                <option value="zoom">{t("mouse.act.zoom")}</option>
                <option value="off">{t("mouse.drag.none")}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
      <div className="seg" role="radiogroup" aria-label={t("menu.scrollWheel")} style={{ marginTop: 6 }}>
        {WHEEL_MODES.map((m) => (
          <button key={m} role="radio" aria-checked={prefs.device === m} className={prefs.device === m ? "on" : ""} onClick={() => set({ device: m })}>
            {t(`mouse.device.${m}`)}
          </button>
        ))}
      </div>

      <div className="section-title" style={{ marginTop: 10 }}>{t("mouse.sec.touch")}</div>
      <p className="muted">{t("mouse.touch")}</p>
      <label className="field check">
        <input type="checkbox" checked={prefs.touchNav} onChange={(e) => set({ touchNav: e.target.checked })} />
        <span>{t("mouse.touchNav")}</span>
      </label>
      <label className="field check">
        <input type="checkbox" checked={prefs.radialMenu} onChange={(e) => set({ radialMenu: e.target.checked })} />
        <span>{t("mouse.radial")}</span>
      </label>
      <label className="field">
        <span>{t("pen.touchOne")}</span>
        <select value={prefs.penTouchOne} onChange={(e) => set({ penTouchOne: e.target.value as PenTouchOne })}>
          {PEN_TOUCH_ONE.map((a) => (
            <option key={a} value={a}>
              {t(a === "none" ? "mouse.drag.none" : `mouse.act.${a}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{t("pen.touchTwo")}</span>
        <select value={prefs.penTouchTwo} onChange={(e) => set({ penTouchTwo: e.target.value as PenTouchTwo })}>
          {PEN_TOUCH_TWO.map((a) => (
            <option key={a} value={a}>
              {t(`pen.touchTwo.${a}`)}
            </option>
          ))}
        </select>
      </label>

      <div className="section-title" style={{ marginTop: 10 }}>{t("mouse.sec.pen")}</div>
      <label className="field check">
        <input type="checkbox" checked={prefs.penTouchBimanual} onChange={(e) => set({ penTouchBimanual: e.target.checked })} />
        <span>{t("mouse.bimanual")}</span>
      </label>
      {actionRow("penBarrel", t("pen.barrel"), PEN_BARREL_ACTIONS, BARREL_LABEL)}
      {actionRow("penEraserTip", t("pen.eraserTip"), ERASER_TIP_ACTIONS, TIP_LABEL)}
      {actionRow("penRearEraser", t("pen.rearEraser"), REAR_ERASER_ACTIONS, REAR_LABEL)}
      <p className="muted" role="status">
        {t("pen.observed")}: {obsEntries.map(([k, v]) => `${k}=${v ? t("pen.observed.yes") : t("pen.observed.no")}`).join(" · ")}
      </p>
      <p className={observed.rearEraser ? "muted" : "muted warn"}>{observed.rearEraser ? t("pen.rearObserved") : t("pen.rearNotObserved")}</p>
      <label className="field check">
        <input type="checkbox" checked={prefs.inputDiagnostics} onChange={(e) => set({ inputDiagnostics: e.target.checked })} />
        <span>{t("mouse.diag")}</span>
      </label>

      <div className="row gap" style={{ marginTop: 12 }}>
        <button className="btn small" onClick={() => onChange(withPreset(prefs, "sketchcraft"))}>
          {t("mouse.reset")}
        </button>
        <button className="btn small ghost" onClick={onClose}>
          {t("mouse.close")}
        </button>
      </div>
    </Sheet>
  );
}
