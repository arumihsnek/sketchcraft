// The workspace tabs give way when the menus need their room. How wide the menus are depends on the language and the
// system's font, so it is measured: a width that suits English put the last Spanish menu under the first tab.
import { useLayoutEffect, type RefObject } from "react";

/** Marks the top bar `data-crowded` while its menus reach the workspace tabs (which are also in View > Workspaces). */
export function useHeaderFit(header: RefObject<HTMLElement | null>, key: unknown) {
  useLayoutEffect(() => {
    const el = header.current;
    const menus = el?.querySelector(".menubar");
    const tabs = el?.querySelector(".ws-switch");
    if (!el || !menus || !tabs) return;
    // (hidden tabs keep their place, so this doesn't flip back and forth)
    const look = () => el.toggleAttribute("data-crowded", menus.getBoundingClientRect().right > tabs.getBoundingClientRect().left);
    const watch = new ResizeObserver(look);
    for (const x of [el, menus, tabs]) watch.observe(x);
    look();
    return () => watch.disconnect();
  }, [header, key]);
}
