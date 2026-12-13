// The pictures of the Warehouse and the plugin library come from the engine one request each (a download on a phone). Asking
// for hundreds at once held up everything behind them, so they are asked for in turn: a few at a time, only for the cards
// that are (nearly) on screen, and a card scrolled away before its turn is dropped from the line. Each is fetched once per run.

/** The most pictures asked of the engine at once. */
export const MAX_PICTURES_IN_FLIGHT = 4;

/** What the engine's picture reply holds: its data: URL when it is a picture the app will show, else null. */
export function pictureData(r: { ok?: boolean; data?: unknown }): string | null {
  return r.ok && typeof r.data === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(r.data) ? r.data : null;
}

export interface PictureRequest {
  /** the picture (null when there is none or it couldn't be had) */
  picture: Promise<string | null>;
  /** this asker no longer needs it: if nobody else does and its turn hasn't come, it is never fetched */
  cancel: () => void;
}

interface Entry {
  fetch: () => Promise<string | null>;
  picture: Promise<string | null>;
  settle: (src: string | null) => void;
  askers: number;
  started: boolean;
}

export function createPictureQueue(limit = MAX_PICTURES_IN_FLIGHT) {
  const entries = new Map<string, Entry>();
  const line: string[] = [];
  let inFlight = 0;
  const pump = () => {
    while (inFlight < limit && line.length) {
      const entry = entries.get(line.shift() as string);
      if (!entry) continue;
      entry.started = true;
      inFlight++;
      void Promise.resolve()
        .then(entry.fetch)
        .catch(() => null)
        .then((src) => {
          inFlight--;
          entry.settle(src);
          pump();
        });
    }
  };
  return {
    /** The picture under `key`, fetched with `fetch` when its turn comes (at once when fewer than the limit are in flight). */
    request(key: string, fetch: () => Promise<string | null>): PictureRequest {
      let entry = entries.get(key);
      if (!entry) {
        let settle: (src: string | null) => void = () => {};
        const picture = new Promise<string | null>((resolve) => (settle = resolve));
        entry = { fetch, picture, settle, askers: 0, started: false };
        entries.set(key, entry);
        line.push(key);
      }
      entry.askers++;
      const mine = entry;
      let cancelled = false;
      pump();
      return {
        picture: mine.picture,
        cancel() {
          if (cancelled) return;
          cancelled = true;
          mine.askers--;
          if (!mine.started && mine.askers === 0) {
            entries.delete(key);
            line.splice(line.indexOf(key), 1);
          }
        },
      };
    },
  };
}

/** The one line every picture waits in, so the Warehouse and the plugin library share the same limit. */
export const pictureQueue = createPictureQueue();
