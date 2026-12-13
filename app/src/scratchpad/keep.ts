// Scratchpad (#686): when do the sketches count as a change to the model's file? Only when they are kept with it. Sketches
// left as they are (the default) are temporary: they never make the model "changed", so nothing asks about them on close
// and autosave leaves them out. With "Save sketches with the model" on, a stroke drawn or cleared since the last save is
// a change, as is switching it on or off when that changes what the file holds.
export class KeepTracker {
  private keeping = false;
  private dirty = false;
  /** the file (as last opened or saved) holds sketches */
  private held = false;

  get keep(): boolean {
    return this.keeping;
  }
  /** Is there something to save that the file does not hold yet? */
  get needsSaving(): boolean {
    return this.dirty;
  }

  /** The strokes changed (drawn, erased, cleared, or a person's in the room). */
  strokesChanged(): void {
    if (this.keeping) this.dirty = true;
  }
  /** The switch was turned: a change only when the file would then hold something different. */
  setKeep(on: boolean, strokes: number): void {
    if (on === this.keeping) return;
    this.keeping = on;
    if (on ? strokes > 0 : this.held) this.dirty = true;
  }
  /** A model was opened (`kept`: how many sketches its file held) or made (0): nothing is waiting. */
  modelReplaced(kept: number): void {
    this.keeping = kept > 0;
    this.held = kept > 0;
    this.dirty = false;
  }
  /** The file was saved with `strokes` sketches in it (none when keeping is off). */
  saved(strokes: number): void {
    this.held = this.keeping && strokes > 0;
    this.dirty = false;
  }
}
