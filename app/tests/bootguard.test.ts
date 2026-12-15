import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

// public/boot-guard.js shows a notice when the app's script cannot start (#665), instead of an empty (black) window.
const source = fs.readFileSync(path.resolve(__dirname, "../public/boot-guard.js"), "utf8");

function page(mountedChildren: number) {
  const state = { mountedChildren };
  const shownNodes: { className: string; text: string[]; node: unknown }[] = [];
  const listeners: Record<string, (e: unknown) => void> = {};
  const el = (tag: string) => {
    const node = { tag, className: "", textContent: "", children: [] as unknown[], setAttribute() {}, appendChild(c: unknown) { this.children.push(c); } };
    return node;
  };
  const document = {
    getElementById: () => ({ childElementCount: state.mountedChildren }),
    createElement: el,
    body: {
      appendChild(n: { className: string; children: { textContent: string }[]; parentNode?: unknown }) {
        n.parentNode = this;
        shownNodes.push({ className: n.className, text: n.children.map((c) => c.textContent), node: n });
      },
      removeChild(n: unknown) {
        shownNodes.splice(shownNodes.findIndex((s) => s.node === n), 1);
      },
    },
  };
  const window = { addEventListener: (type: string, fn: (e: unknown) => void) => (listeners[type] = fn) };
  vm.runInNewContext(source, { window, document, navigator: { userAgent: "Old Safari" }, setTimeout, setInterval, clearInterval });
  return { shownNodes, state, fail: (message: string) => listeners.error({ message, filename: "index.js", lineno: 7 }) };
}

describe("boot guard", () => {
  it("shows what went wrong when the script fails and nothing appeared", () => {
    vi.useFakeTimers();
    try {
      const p = page(0);
      p.fail("SyntaxError: Unexpected token '?'");
      expect(p.shownNodes).toHaveLength(0);
      vi.advanceTimersByTime(4100);
      expect(p.shownNodes).toHaveLength(1);
      expect(p.shownNodes[0].className).toBe("boot-failed");
      expect(p.shownNodes[0].text.join("\n")).toContain("SyntaxError: Unexpected token '?' (index.js:7)");
      expect(p.shownNodes[0].text.join("\n")).toContain("Old Safari");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows it once, and stays out of the way when the app has started", () => {
    vi.useFakeTimers();
    try {
      const p = page(0);
      p.fail("a");
      p.fail("b");
      vi.advanceTimersByTime(30000);
      expect(p.shownNodes).toHaveLength(1);
      const ok = page(3);
      ok.fail("a stray error after the app started");
      vi.advanceTimersByTime(30000);
      expect(ok.shownNodes).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("takes the notice away when a slow start mounts after it", () => {
    vi.useFakeTimers();
    try {
      const p = page(0);
      vi.advanceTimersByTime(20100);
      expect(p.shownNodes).toHaveLength(1);
      p.state.mountedChildren = 1;
      vi.advanceTimersByTime(1100);
      expect(p.shownNodes).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("gives up when nothing ever appeared, and has no inline styles", () => {
    vi.useFakeTimers();
    try {
      const p = page(0);
      vi.advanceTimersByTime(20100);
      expect(p.shownNodes).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
    expect(source).not.toMatch(/\.style\b|style=|setAttribute\(["']style/);
  });
});
