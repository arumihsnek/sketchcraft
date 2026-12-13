// The picture line (src/picturequeue.ts): a few at a time, each once, and a card scrolled away before its turn is dropped.
import { describe, expect, it } from "vitest";
import { createPictureQueue, MAX_PICTURES_IN_FLIGHT, pictureData } from "../src/picturequeue";

/** A fetch the test finishes by hand. */
function manual() {
  const calls: { key: string; done: (src: string | null) => void }[] = [];
  const fetchFor = (key: string) => () => new Promise<string | null>((done) => calls.push({ key, done }));
  return { calls, fetchFor };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("the picture line", () => {
  it("asks for at most the limit at once and the next when one is done", async () => {
    const q = createPictureQueue();
    const { calls, fetchFor } = manual();
    const keys = Array.from({ length: MAX_PICTURES_IN_FLIGHT + 3 }, (_, i) => `k${i}`);
    const asked = keys.map((k) => q.request(k, fetchFor(k)));
    await tick();
    expect(calls.map((c) => c.key)).toEqual(keys.slice(0, MAX_PICTURES_IN_FLIGHT));
    calls[0].done("data:a");
    await tick();
    expect(calls).toHaveLength(MAX_PICTURES_IN_FLIGHT + 1);
    expect(calls[MAX_PICTURES_IN_FLIGHT].key).toBe(keys[MAX_PICTURES_IN_FLIGHT]);
    expect(await asked[0].picture).toBe("data:a");
  });

  it("fetches a picture once however many ask, and again never", async () => {
    const q = createPictureQueue();
    let fetched = 0;
    const fetch = () => (fetched++, Promise.resolve("data:x"));
    const [a, b] = [q.request("same", fetch), q.request("same", fetch)];
    expect(await a.picture).toBe("data:x");
    expect(await b.picture).toBe("data:x");
    expect(await q.request("same", fetch).picture).toBe("data:x");
    expect(fetched).toBe(1);
  });

  it("drops a request cancelled before its turn, but not one somebody else still wants", async () => {
    const q = createPictureQueue(1);
    const { calls, fetchFor } = manual();
    q.request("first", fetchFor("first"));
    const gone = q.request("gone", fetchFor("gone"));
    const shared = q.request("shared", fetchFor("shared"));
    const other = q.request("shared", fetchFor("shared"));
    gone.cancel();
    gone.cancel();
    shared.cancel();
    await tick();
    calls[0].done(null);
    await tick();
    expect(calls.map((c) => c.key)).toEqual(["first", "shared"]);
    calls[1].done("data:s");
    expect(await other.picture).toBe("data:s");
    // a cancelled one asked for again later is fetched then
    const again = q.request("gone", fetchFor("gone"));
    await tick();
    expect(calls.map((c) => c.key)).toEqual(["first", "shared", "gone"]);
    calls[2].done("data:g");
    expect(await again.picture).toBe("data:g");
  });

  it("keeps going when a fetch fails", async () => {
    const q = createPictureQueue(1);
    const bad = q.request("bad", () => Promise.reject(new Error("no")));
    const good = q.request("good", () => Promise.resolve("data:g"));
    expect(await bad.picture).toBeNull();
    expect(await good.picture).toBe("data:g");
  });
});

describe("what counts as a picture", () => {
  it("is an image data: URL from a good reply", () => {
    expect(pictureData({ ok: true, data: "data:image/png;base64,AAA" })).toBe("data:image/png;base64,AAA");
    for (const r of [{ ok: false, data: "data:image/png;base64,AAA" }, { ok: true, data: "https://x/y.png" }, { ok: true, data: "data:text/html;base64,AAA" }, { ok: true }]) {
      expect(pictureData(r)).toBeNull();
    }
  });
});
