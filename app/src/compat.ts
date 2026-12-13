// Older WebKit (macOS 10.15's Safari 13, #665) lacks a few built-ins the interface and three.js call. Each is added only
// where it is missing, so a current web view is untouched. Syntax is lowered by the build (build-targets.mjs); these
// are the library calls that no build step can lower. Imported first, by main.tsx.

type Global = Record<string, unknown>;

/** Adds `name` to `target` when the web view has none. */
function addMissing(target: object, name: string, value: unknown) {
  if (name in target) return;
  Object.defineProperty(target, name, { value, writable: true, configurable: true });
}

const TYPED_ARRAYS = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];

/** Array, string and typed-array `.at(i)`: negative counts from the end. */
function at(this: ArrayLike<unknown>, index: number) {
  const n = Math.trunc(index) || 0;
  const i = n < 0 ? this.length + n : n;
  return i < 0 || i >= this.length ? undefined : this[i];
}

export function installCompat() {
  const g = globalThis as unknown as Global;
  addMissing(Object, "hasOwn", (o: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(o, key));
  for (const proto of [Array.prototype, String.prototype, ...TYPED_ARRAYS.map((t) => t.prototype)]) addMissing(proto, "at", at);
  addMissing(String.prototype, "replaceAll", function (this: string, find: string | RegExp, by: string | ((...a: string[]) => string)) {
    if (find instanceof RegExp) {
      if (!find.global) throw new TypeError("replaceAll must be called with a global RegExp");
      return this.replace(find, by as string);
    }
    return this.split(String(find)).join(typeof by === "string" ? by : String(by(String(find))));
  });
  // three.js keeps geometries and textures in weak references and cleans up through a registry. Without them (Safari
  // before 14.1) it can hold on to what it would have let go, which is only memory; it must not stop the viewport.
  if (typeof g.WeakRef === "undefined") {
    g.WeakRef = class<T extends object> {
      constructor(private target: T) {}
      deref() {
        return this.target;
      }
    };
  }
  if (typeof g.FinalizationRegistry === "undefined") {
    g.FinalizationRegistry = class {
      register() {}
      unregister() {
        return false;
      }
    };
  }
}

installCompat();
