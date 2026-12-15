// Visible one-shot pointer modifiers for touch and pen. The armed flag is consumed by the next primary
// contact, which keeps it for that whole contact; cancel, tool change and focus loss clear both flags.
export class VirtualMods {
  shift = false;
  copy = false;
  shiftContact = false;
  copyContact = false;

  begin(primary: boolean) {
    this.shiftContact = false;
    this.copyContact = false;
    if (!primary) return;
    if (this.shift) {
      this.shift = false;
      this.shiftContact = true;
    }
    if (this.copy) {
      this.copy = false;
      this.copyContact = true;
    }
  }

  end() {
    this.shiftContact = false;
    this.copyContact = false;
  }

  reset() {
    this.shift = false;
    this.copy = false;
    this.shiftContact = false;
    this.copyContact = false;
  }

  toggleShift() {
    this.shift = !this.shift;
    if (!this.shift) this.shiftContact = false;
  }

  toggleCopy() {
    this.copy = !this.copy;
    if (!this.copy) this.copyContact = false;
  }
}

/** Read a pointer event with any held virtual modifier treated like its keyboard equivalent. */
export function withVirtualMods<T extends object>(e: T, mods: VirtualMods): T {
  if (!mods.shiftContact && !mods.copyContact) return e;
  const shift = mods.shiftContact;
  const copy = mods.copyContact;
  return new Proxy(e, {
    get(target, prop) {
      if (prop === "shiftKey") return Boolean(Reflect.get(target, prop, target)) || shift;
      if (prop === "altKey") return Boolean(Reflect.get(target, prop, target)) || copy;
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
