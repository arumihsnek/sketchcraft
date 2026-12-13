import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";
import { parseSync } from "rolldown/utils";
import { afterAll, describe, expect, it } from "vitest";
import { BUILD_TARGETS, OLDEST_WEBKIT } from "../build-targets.mjs";

// macOS 10.15's web view can be WebKit from Safari 13 (#665). A newer syntax in the built script is a parse error there,
// the whole script fails, and the window stays black. This builds the app and reads what came out, so a new
// dependency or a changed build setting that lets such syntax back in fails here, not on someone's old iMac.

/** Syntax Safari 13 cannot parse, by the ESTree node that carries it. */
const UNPARSEABLE: Record<string, (n: Record<string, unknown>) => boolean> = {
  "logical assignment (||= &&= ??=)": (n) => n.type === "AssignmentExpression" && ["||=", "&&=", "??="].includes(n.operator as string),
  "nullish coalescing (??)": (n) => n.type === "LogicalExpression" && n.operator === "??",
  "optional chaining (?.)": (n) => n.type === "ChainExpression",
  "class field": (n) => n.type === "PropertyDefinition",
  "class static block": (n) => n.type === "StaticBlock",
  "private name check (#x in o)": (n) => n.type === "BinaryExpression" && (n.left as { type?: string })?.type === "PrivateIdentifier",
  "top-level await": (n) => n.type === "AwaitExpression" && n.topLevel === true,
  "regex lookbehind": (n) => n.type === "Literal" && !!(n.regex as { pattern?: string } | undefined)?.pattern?.includes("(?<") && /\(\?<[=!]/.test((n.regex as { pattern: string }).pattern),
};

function findSyntax(code: string, file: string): string[] {
  const { program, errors } = parseSync(file, code, { lang: "js", sourceType: "module" });
  if (errors.length) return [`${file}: does not parse (${errors[0].message})`];
  const found = new Set<string>();
  const walk = (node: unknown, insideFunction: boolean) => {
    if (Array.isArray(node)) return node.forEach((c) => walk(c, insideFunction));
    if (!node || typeof node !== "object") return;
    const n = node as Record<string, unknown>;
    const isFn = n.type === "FunctionDeclaration" || n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression";
    if (n.type === "AwaitExpression" && !insideFunction) n.topLevel = true;
    for (const [what, test] of Object.entries(UNPARSEABLE)) if (test(n)) found.add(what);
    for (const v of Object.values(n)) walk(v, insideFunction || isFn);
  };
  walk(program, false);
  return [...found].map((w) => `${file}: ${w}`);
}

const out = fs.mkdtempSync(path.join(os.tmpdir(), "sketchcraft-oldwebkit-"));
afterAll(() => fs.rmSync(out, { recursive: true, force: true }));

describe("the built app runs on Safari 13 (macOS 10.15)", () => {
  it("builds for the oldest WebKit", () => {
    expect(BUILD_TARGETS).toContain(OLDEST_WEBKIT);
    expect(OLDEST_WEBKIT).toBe("safari13");
  });

  it("has no syntax Safari 13 cannot parse in any built script", async () => {
    await build({ configFile: path.resolve(__dirname, "../vite.config.ts"), logLevel: "silent", build: { outDir: out, emptyOutDir: true, reportCompressedSize: false } });
    const scripts = fs.readdirSync(path.join(out, "assets")).filter((f) => f.endsWith(".js"));
    expect(scripts.length).toBeGreaterThan(2);
    const bad = scripts.flatMap((f) => findSyntax(fs.readFileSync(path.join(out, "assets", f), "utf8"), f));
    expect(bad).toEqual([]);
  }, 180_000);

  it("ships the boot notice that replaces a black window", () => {
    const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
    // a classic script before the module script, so it runs even when the module fails to parse
    expect(html.indexOf("/boot-guard.js")).toBeGreaterThan(-1);
    expect(html.indexOf("/boot-guard.js")).toBeLessThan(html.indexOf('type="module"'));
    expect(fs.existsSync(path.join(out, "boot-guard.js"))).toBe(true);
    expect(fs.existsSync(path.join(out, "boot-guard.css"))).toBe(true);
  });
});
