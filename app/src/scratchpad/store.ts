// Scratchpad (#686): the one pad this window has, the panel's settings, and how it meets the model file. Sketches are
// temporary: they last for the session (and the room) and are gone when the model is closed. Only when the person
// switches "Save sketches with the model" on do they go into the .sketchcraft file (as a small note, see messages.ts).
import { useSyncExternalStore } from "react";
import { execHere, onModelReplaced, setAlsoUnsaved } from "../engine";
import { decodeFile, encodeFile, isNewerFile, PAD_NOTE_KEY } from "./messages";
import { KeepTracker } from "./keep";
import { Scratchpad } from "./pad";

export const pad = new Scratchpad();
/** whether the sketches are a change to the file (keep.ts) */
const keeping = new KeepTracker();
pad.store.subscribe(() => keeping.strokesChanged());

const OPEN_KEY = "sketchcraft.scratchpad.open";
const WIDTH_KEY = "sketchcraft.scratchpad.width";
/** The panel's width in pixels: what it starts at, and the least and most (a share of the window) it may be. */
export const PAD_DEFAULT_WIDTH = 380;
export const PAD_MIN_WIDTH = 240;
export const PAD_MAX_SHARE = 0.6;

const read = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private window: it lasts this session */
  }
};

export const clampWidth = (w: number, windowWidth: number): number => Math.round(Math.max(PAD_MIN_WIDTH, Math.min(w, Math.max(PAD_MIN_WIDTH, windowWidth * PAD_MAX_SHARE))));

interface PadUi {
  open: boolean;
  width: number;
  /** keep the sketches in the model's file (per model: it is on again when a file that holds sketches is opened) */
  keep: boolean;
}
const storedWidth = Number(read(WIDTH_KEY));
let ui: PadUi = { open: read(OPEN_KEY) === "1", width: Number.isFinite(storedWidth) && storedWidth >= PAD_MIN_WIDTH ? storedWidth : PAD_DEFAULT_WIDTH, keep: false };
const watchers = new Set<() => void>();
const subscribeUi = (cb: () => void) => (watchers.add(cb), () => void watchers.delete(cb));
const setUi = (next: Partial<PadUi>) => {
  ui = { ...ui, ...next };
  watchers.forEach((cb) => cb());
};

export const usePadUi = (): PadUi => useSyncExternalStore(subscribeUi, () => ui);
/** The strokes' version, so the panel draws again when they change. */
export const usePadVersion = (): number => useSyncExternalStore(pad.store.subscribe, () => pad.store.version);
export const setPadOpen = (open: boolean) => (write(OPEN_KEY, open ? "1" : "0"), setUi({ open }));
export const setPadWidth = (width: number) => (write(WIDTH_KEY, String(width)), setUi({ width }));
export const setPadKeep = (keep: boolean) => {
  keeping.setKeep(keep, pad.store.strokes().length);
  setUi({ keep });
};
/** Do the sketches need saving into the file (only ever when they are kept with it)? What an unsaved-changes check asks besides the model. */
export const padNeedsSaving = (): boolean => keeping.needsSaving;
/** The file was saved: the sketches in it are as they are now. */
export const padSaved = (): void => keeping.saved(ui.keep ? pad.store.strokes().length : 0);
export const padUi = (): PadUi => ui;

// ---- the model's file ----
/**
 * Put the sketches into the model before it is saved (or take them out, when keeping is off). Returns false when they are
 * too big to keep (the caller says so); the model is not changed when what it holds is already right, so this adds no step to Undo.
 */
export async function writePadToModel(): Promise<boolean> {
  const held = await execHere({ cmd: "plugin_data", plugin: PAD_NOTE_KEY });
  const stored = held.ok && typeof held.value === "string" ? held.value : "";
  // a note written by a newer version is not ours to change
  if (stored && isNewerFile(stored)) return true;
  const want = ui.keep ? encodeFile(pad.store.strokes()) : "";
  if (want === null) return false;
  if (want === stored) return true;
  return !!(await execHere({ cmd: "plugin_data", plugin: PAD_NOTE_KEY, value: want })).ok;
}

/** A model was opened or made: the pad starts again, with the sketches the file kept (and keeping on when it kept any). */
async function modelReplaced(cmd: string): Promise<void> {
  // in a room the pad is the room's: the host's new model clears it for everyone; a guest never replaces the model itself
  if (pad.inRoom) return void (pad.isHost && pad.clear(true));
  pad.reset();
  setUi({ keep: false });
  keeping.modelReplaced(0);
  if (cmd === "new") return;
  const held = await execHere({ cmd: "plugin_data", plugin: PAD_NOTE_KEY });
  const strokes = held.ok && typeof held.value === "string" ? decodeFile(held.value) : null;
  if (!strokes?.length) return;
  pad.load(strokes);
  setUi({ keep: true });
  keeping.modelReplaced(strokes.length);
}
onModelReplaced((cmd) => void modelReplaced(cmd));
setAlsoUnsaved(padNeedsSaving);
