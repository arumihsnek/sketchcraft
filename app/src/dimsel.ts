// Which model dimension is picked (#445). A dimension is a note, not geometry, so it is not in the selection
// (`Sel`); clicking its number picks it here, and Entity Info shows it for editing. Picking geometry lets go of it.
import { createPickStore } from "./pickstore";

const store = createPickStore();

export const pickedDimension = store.get;
export const pickDimension = store.pick;
export const subscribeDimension = store.subscribe;

/** The picked dimension's id, kept up to date. */
export const usePickedDimension = store.use;
