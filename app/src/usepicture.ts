// A card's picture, asked for only while the card is within reach of the screen (see picturequeue.ts).
import { useEffect, useRef, useState, type RefObject } from "react";
import type { PictureRequest } from "./picturequeue";

/** How far outside the scrolling area a card may be and still have its picture asked for (about a screen of cards ahead). */
export const NEAR_MARGIN = "400px";
/** The window body the cards scroll in (the plugin library's and the Warehouse's share it). */
const SCROLL_AREA = ".lib-body";

/** True while `ref` is within `NEAR_MARGIN` of its scroll area. (Where there is no IntersectionObserver: always.) */
function useNear(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const watcher = new IntersectionObserver((seen) => setNear(seen[seen.length - 1].isIntersecting), { root: el.closest(SCROLL_AREA), rootMargin: NEAR_MARGIN });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [ref]);
  return near;
}

/** The picture under `key` once the engine has it: null until then, while the card is far off screen, or when there is none. */
export function usePicture(ref: RefObject<Element | null>, key: string, request: () => PictureRequest): string | null {
  const near = useNear(ref);
  const [loaded, setLoaded] = useState<{ key: string; src: string | null } | null>(null);
  const ask = useRef(request);
  ask.current = request;
  useEffect(() => {
    if (!near) return;
    const asked = ask.current();
    let live = true;
    void asked.picture.then((src) => live && setLoaded({ key, src }));
    return () => {
      live = false;
      asked.cancel();
    };
  }, [near, key]);
  return loaded?.key === key ? loaded.src : null;
}
