import { describe, expect, it, vi } from "vitest";
import { handle, MAX_BODY_BYTES, MAX_DRAW_STROKES, type PeerApi } from "../../tools/group/control";

const PORT = 8797;
const api = (): PeerApi => ({
  state: vi.fn((n: number) => ({ asked: n })),
  model: vi.fn(async () => '{"format":1}'),
  say: vi.fn(() => true),
  cursor: vi.fn(() => true),
  cmd: vi.fn(async () => ({ ok: true, seq: 7 })),
  sketch: vi.fn(() => ({ board: { width: 1000, height: 1200 }, strokes: [] })),
  draw: vi.fn(async () => true),
  sketchUndo: vi.fn(() => true),
  sketchClear: vi.fn(() => true),
  leave: vi.fn(),
});
const call = (a: PeerApi, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  handle(a, new Request(`http://127.0.0.1:${PORT}${path}`, { method, headers: { host: `127.0.0.1:${PORT}`, ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), PORT);

describe("the AI peer's control API", () => {
  it("gives the state, with as many chat lines as asked (within bounds)", async () => {
    const a = api();
    expect(await (await call(a, "GET", "/state")).json()).toEqual({ asked: 20 });
    expect(await (await call(a, "GET", "/state?chat=3")).json()).toEqual({ asked: 3 });
    expect(await (await call(a, "GET", "/state?chat=9999")).json()).toEqual({ asked: 100 });
    expect(await (await call(a, "GET", "/state?chat=abc")).json()).toEqual({ asked: 20 });
  });

  it("gives the model text as text", async () => {
    const r = await call(api(), "GET", "/model");
    expect(r.headers.get("content-type")).toContain("text/plain");
    expect(await r.text()).toBe('{"format":1}');
  });

  it("says a line, moves the cursor, runs a command (answering with the host's reply) and leaves", async () => {
    const a = api();
    expect(await (await call(a, "POST", "/say", { text: "hi" })).json()).toEqual({ ok: true });
    expect(a.say).toHaveBeenCalledWith("hi");
    await call(a, "POST", "/cursor", { x: 1, y: 2, label: "here" });
    expect(a.cursor).toHaveBeenCalledWith([1, 2, 0], "here");
    expect(await (await call(a, "POST", "/cmd", { cmd: { cmd: "rect", from: [0, 0, 0], to: [1, 1, 0] } })).json()).toEqual({ ok: true, seq: 7 });
    expect(await (await call(a, "POST", "/leave", {})).json()).toEqual({ ok: true });
    expect(a.leave).toHaveBeenCalled();
  });

  it("refuses what is not well formed", async () => {
    const a = api();
    expect((await call(a, "POST", "/say", { text: 5 })).status).toBe(400);
    expect((await call(a, "POST", "/cursor", { x: "1", y: 2 })).status).toBe(400);
    expect((await call(a, "POST", "/cursor", { x: 1e12, y: 2 })).status).toBe(400);
    expect((await call(a, "POST", "/cmd", { cmd: "rect" })).status).toBe(400);
    expect((await call(a, "POST", "/cmd", { cmd: {} })).status).toBe(400);
    expect((await call(a, "POST", "/nothing", {})).status).toBe(404);
    expect((await call(a, "DELETE", "/state")).status).toBe(405);
    expect(a.cmd).not.toHaveBeenCalled();
  });

  it("needs JSON, and not too much of it", async () => {
    const a = api();
    const plain = await handle(a, new Request(`http://127.0.0.1:${PORT}/say`, { method: "POST", headers: { host: `127.0.0.1:${PORT}`, "content-type": "text/plain" }, body: "{}" }), PORT);
    expect(plain.status).toBe(415);
    expect((await call(a, "POST", "/say", { text: "x".repeat(MAX_BODY_BYTES) })).status).toBe(413);
  });

  it("says no to a web page: a request from another origin, or by another name for this computer", async () => {
    const a = api();
    expect((await call(a, "POST", "/say", { text: "hi" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await call(a, "GET", "/state", undefined, { host: "evil.example:8797" })).status).toBe(403);
    expect((await call(a, "GET", "/state", undefined, { host: "localhost:8797" })).status).toBe(200);
    expect(a.say).not.toHaveBeenCalled();
  });

  it("says a line that was not sent (too fast, or empty) with 429", async () => {
    const a = api();
    (a.say as ReturnType<typeof vi.fn>).mockReturnValue(false);
    expect((await call(a, "POST", "/say", { text: "hi" })).status).toBe(429);
  });

  it("draws on the scratchpad: well-formed strokes only, and not more than a call may", async () => {
    const a = api();
    const stroke = { points: [[10, 10], [200, 120]], width: 5 };
    expect(await (await call(a, "POST", "/scratchpad/draw", { strokes: [stroke] })).json()).toEqual({ ok: true, strokes: 1 });
    expect(a.draw).toHaveBeenCalledWith([{ points: [[10, 10], [200, 120]], width: 5 }]);
    // a width is optional
    await call(a, "POST", "/scratchpad/draw", { strokes: [{ points: [[1, 1]] }] });
    expect((a.draw as ReturnType<typeof vi.fn>).mock.calls[1][0][0].width).toBeGreaterThan(0);
    (a.draw as ReturnType<typeof vi.fn>).mockClear();
    const bad: unknown[] = [
      {},
      { strokes: [] },
      { strokes: "x" },
      { strokes: new Array(MAX_DRAW_STROKES + 1).fill(stroke) },
      { strokes: [{ points: [] }] },
      { strokes: [{ points: [[1, 2, 3]] }] },
      { strokes: [{ points: [["1", 2]] }] },
      { strokes: [{ points: [[1e12, 2]] }] },
      { strokes: [{ points: [[-1, 2]] }] },
      { strokes: [{ points: [[5000, 2]] }] },
      { strokes: [{ points: [[1, 2]], width: 400 }] },
      { strokes: [{ points: [[1, 2]], width: "5" }] },
      { strokes: [{ points: new Array(401).fill([1, 1]) }] },
      { strokes: [null] },
    ];
    for (const b of bad) expect((await call(a, "POST", "/scratchpad/draw", b)).status, JSON.stringify(b).slice(0, 60)).toBe(400);
    expect(a.draw).not.toHaveBeenCalled();
  });

  it("reads the scratchpad, takes back the peer's own last stroke, clears its own, and says when it is not in the room", async () => {
    const a = api();
    expect(await (await call(a, "GET", "/scratchpad")).json()).toEqual({ board: { width: 1000, height: 1200 }, strokes: [] });
    expect((await call(a, "POST", "/scratchpad/undo", {})).status).toBe(200);
    expect((await call(a, "POST", "/scratchpad/clear", {})).status).toBe(200);
    (a.sketchUndo as ReturnType<typeof vi.fn>).mockReturnValue(false);
    (a.sketchClear as ReturnType<typeof vi.fn>).mockReturnValue(false);
    (a.draw as ReturnType<typeof vi.fn>).mockResolvedValue(false);
    expect((await call(a, "POST", "/scratchpad/undo", {})).status).toBe(409);
    expect((await call(a, "POST", "/scratchpad/clear", {})).status).toBe(409);
    expect((await call(a, "POST", "/scratchpad/draw", { strokes: [{ points: [[1, 1]] }] })).status).toBe(409);
    expect((await call(a, "DELETE", "/scratchpad")).status).toBe(405);
  });
});
