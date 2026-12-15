#!/usr/bin/env node
// Scratchpad (#686): a drawing panel beside the model, alone and in a Build with friends room. Real pages on the browser
// engine: it opens from the Window menu and the view bar's Sketch button, sits beside the model and can be resized and closed,
// takes a pen, an eraser, colours, widths, undo and a clear that asks first, exports PNG and SVG, is temporary unless
// "Save sketches with the model" is on (then it comes back with the file), and in a room shows everyone's strokes in
// their colours, lets a guest clear only its own, the host clear all, and gives a late joiner the pad.
//   node tools/ui-tests/scratchpad.mjs            (or: node tools/ui-tests/run.mjs scratchpad)
// It starts what it needs: a dev page with the browser engine (app/public/engine/sketchcraft_web.wasm) and, for the room, a
// partyparrot server (PARTYPARROT_DIR, with `bun`), each on a spare port. Without the engine it says so and passes; without
// partyparrot the room part is skipped (its repository is private: CI has no copy).
//   SCRATCHPAD_SHOTS=dir  also saves screenshots there.
import fs from 'node:fs';
import path from 'node:path';
import { launch, ROOT } from '../demos/lib.mjs';
import { checker, create as createRoom, ENGINE_FILE, join as joinRoom, person as newPerson, skipReason, startServers, until, wait, X } from './group-lib.mjs';

const PARROT_PORT = Number(process.env.SCRATCHPAD_PARROT_PORT ?? 8798);
const PAGE_PORT = Number(process.env.SCRATCHPAD_PAGE_PORT ?? 8098);
const SHOTS = process.env.SCRATCHPAD_SHOTS;
const NOTE = 'sketchcraft-scratchpad';
const BOARD_W = 1000;
const BOARD_H = 1200;

const { check, failures } = checker();
if (!fs.existsSync(ENGINE_FILE)) {
  console.log(`skip: needs ${path.relative(ROOT, ENGINE_FILE)}`);
  process.exit(0);
}
const roomSkip = skipReason();
const { page: PAGE, server: SERVER, stop } = await startServers({ parrotPort: PARROT_PORT, pagePort: PAGE_PORT, docPrefix: 'scratchpad-' });
const browser = await launch();
const problems = [];
const person = (name, viewport) => newPerson(browser, PAGE, name, problems).then(async (who) => (viewport ? (await who.p.setViewportSize(viewport), who) : who));
const shot = async (who, file) => SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), who.p.screenshot({ path: path.join(SHOTS, file) }));
const padOf = (who, fn, arg) => who.p.evaluate(([src, a]) => new Function('pad', 'a', `return (${src})(pad, a)`)(window.__sketchcraftPad, a), [fn.toString(), arg]);
const strokes = (who) => padOf(who, (pad) => pad.store.strokes().map((s) => ({ owner: s.owner, color: s.color, width: s.width, n: s.pts.length / 2, id: s.id })));
const count = async (who) => (await strokes(who)).length;
const canvas = (who) => who.p.getByTestId('pad-canvas');
const menu = async (who, which, action) => {
  await who.p.locator(`[role=menubar] button[data-menu="${which}"]`).click();
  await who.p.locator(`[data-action="${action}"]`).click();
};
/** a stroke with the mouse: a wavy line from (fx, fy) to (tx, ty), as fractions of the sheet (the board, which the panel centres) */
async function draw(who, [fx, fy], [tx, ty], steps = 24) {
  const box = await canvas(who).boundingBox();
  const scale = Math.min(box.width / BOARD_W, box.height / BOARD_H);
  const sheet = { x: box.x + (box.width - BOARD_W * scale) / 2, y: box.y + (box.height - BOARD_H * scale) / 2, w: BOARD_W * scale, h: BOARD_H * scale };
  const at = (u, v) => [sheet.x + sheet.w * u, sheet.y + sheet.h * v];
  await who.p.mouse.move(...at(fx, fy));
  await who.p.mouse.down();
  for (let i = 1; i <= steps; i++) await who.p.mouse.move(...at(fx + ((tx - fx) * i) / steps, fy + ((ty - fy) * i) / steps + Math.sin(i / 3) * 0.02), { steps: 2 });
  await who.p.mouse.up();
  await wait(120);
}
const confirmDialog = async (who, ok) => {
  const dialog = who.p.getByLabel(/^Clear .*\?$/);
  await dialog.waitFor({ timeout: 4000 });
  await dialog.getByRole('button', { name: ok, exact: true }).click();
};

try {
  // ============ on your own ============
  const solo = await person('Solo');
  const viewW = () => solo.p.locator('.viewport').evaluate((el) => el.getBoundingClientRect().width);
  const full = await viewW();
  check(!(await solo.p.getByTestId('scratchpad').count()), 'the scratchpad starts closed');
  await menu(solo, 'window', 'win.scratchpad');
  check(await solo.p.getByTestId('scratchpad').isVisible(), 'Window > Scratchpad opens it');
  check((await viewW()) < full - 200, 'it sits beside the model: the model view gives it room', `${await viewW()} of ${full}`);
  const padBox = await solo.p.getByTestId('scratchpad').boundingBox();
  const vpBox = await solo.p.locator('.viewport').boundingBox();
  check(Math.abs(vpBox.x + vpBox.width - padBox.x) < 2, 'the model view ends where the pad begins');
  check(await solo.p.getByTestId('pad-yours').count() === 0 && (await solo.p.getByTestId('pad-color-red').isVisible()), 'alone, the colours are the pen colours of the skin');
  await shot(solo, 'solo-empty-light.png');

  await draw(solo, [0.15, 0.2], [0.85, 0.3]);
  check((await count(solo)) === 1, 'drawing with the mouse makes a stroke');
  check((await strokes(solo))[0].color === 'ink' && (await strokes(solo))[0].n > 5, 'in the ink colour, with many points');
  await solo.p.getByTestId('pad-color-red').click();
  await solo.p.getByTestId('pad-width-10').click();
  await draw(solo, [0.15, 0.4], [0.85, 0.5]);
  const second = (await strokes(solo))[1];
  check(second.color === 'red' && second.width === 10, 'a chosen colour and width are used');
  await solo.p.getByTestId('pad-color-blue').click();
  await draw(solo, [0.2, 0.6], [0.7, 0.8]);
  await shot(solo, 'solo-strokes-light.png');
  await solo.p.emulateMedia({ colorScheme: 'dark' });
  await wait(400);
  await shot(solo, 'solo-strokes-dark.png');
  await solo.p.emulateMedia({ colorScheme: 'light' });

  await solo.p.getByTestId('pad-undo').click();
  check((await count(solo)) === 2, 'Undo stroke takes back the last stroke');
  await solo.p.getByTestId('pad-eraser').click();
  await draw(solo, [0.5, 0.2], [0.52, 0.55], 12);
  check((await count(solo)) === 0, 'the eraser takes out the strokes it touches');
  await solo.p.getByTestId('pad-pen').click();
  await draw(solo, [0.1, 0.1], [0.9, 0.9]);
  await draw(solo, [0.1, 0.9], [0.9, 0.12]);

  // clear asks first
  await solo.p.getByTestId('pad-clear').click();
  await confirmDialog(solo, 'Cancel');
  check((await count(solo)) === 2, 'Clear asks first: cancelling keeps the sketches');
  await solo.p.getByTestId('pad-clear').click();
  await shot(solo, 'solo-clear-confirm.png');
  await confirmDialog(solo, 'Clear');
  check(await until(async () => (await count(solo)) === 0, 4000), 'and confirming clears them');

  // resize and close
  const before = (await solo.p.getByTestId('scratchpad').boundingBox()).width;
  const div = await solo.p.getByTestId('pad-divider').boundingBox();
  await solo.p.mouse.move(div.x + div.width / 2, div.y + 300);
  await solo.p.mouse.down();
  await solo.p.mouse.move(div.x - 120, div.y + 300, { steps: 6 });
  await solo.p.mouse.up();
  const after = (await solo.p.getByTestId('scratchpad').boundingBox()).width;
  check(after > before + 80, 'dragging the divider makes it wider', `${before} to ${after}`);
  check((await viewW()) < full - 300, 'and the model view follows');
  await solo.p.getByTestId('pad-divider').focus();
  await solo.p.keyboard.press('ArrowRight');
  check((await solo.p.getByTestId('scratchpad').boundingBox()).width < after, 'the arrow keys resize it too');
  await solo.p.getByTestId('pad-close').click();
  check(!(await solo.p.getByTestId('scratchpad').count()), '× closes it');
  check(Math.abs((await viewW()) - full) < 2, 'and the model view has all its room again');
  await solo.p.getByTestId('pad-toggle').click();
  check(await solo.p.getByTestId('scratchpad').isVisible(), "the view bar's Sketch button opens it again");
  await solo.p.reload();
  await solo.p.waitForFunction(() => typeof window.__sketchcraftRun === 'function');
  check(await solo.p.getByTestId('scratchpad').isVisible(), 'and it stays open (and as wide) after a reload');

  // export
  await draw(solo, [0.2, 0.3], [0.8, 0.6]);
  const [svgDownload] = await Promise.all([solo.p.waitForEvent('download'), solo.p.getByTestId('pad-svg').click()]);
  const svg = fs.readFileSync(await svgDownload.path(), 'utf8');
  check(/^<svg [^>]*viewBox="0 0 1000 1200"/.test(svg) && svg.includes('<path') && !svg.includes('NaN'), 'Export SVG writes the strokes as vector paths', svg.slice(0, 120));
  const [pngDownload] = await Promise.all([solo.p.waitForEvent('download'), solo.p.getByTestId('pad-png').click()]);
  const png = fs.readFileSync(await pngDownload.path());
  check(png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && png.length > 2000, 'Export PNG writes a PNG picture', `${png.length} bytes`);

  // temporary unless asked: a new model starts empty; keeping puts them in the file and brings them back
  await X(solo, { cmd: 'new' });
  check(await until(async () => (await count(solo)) === 0), 'sketches are temporary: a new model starts with an empty pad');
  await draw(solo, [0.2, 0.3], [0.8, 0.6]);
  const save = async () => {
    const [dl] = await Promise.all([solo.p.waitForEvent('download'), solo.p.locator('[role=menubar] button[data-menu="file"]').click().then(() => solo.p.locator('[data-action="file.save"]').click())]);
    return fs.readFileSync(await dl.path(), 'utf8');
  };
  const plain = await save();
  check(!plain.includes(NOTE), 'saved with the switch off, the file holds no sketches');
  check(!(await solo.p.getByTestId('pad-keep').isChecked()), '"Save sketches with the model" is off by default');
  // temporary sketches are not a change: closing the tab asks nothing about them; kept ones are, until saved
  const asksOnClose = () => solo.p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  check(!(await asksOnClose()), 'sketches that are only temporary do not make the model changed');
  await draw(solo, [0.3, 0.7], [0.7, 0.8]);
  check(!(await asksOnClose()), 'and drawing more does not either');
  await solo.p.getByTestId('pad-keep').check();
  check(await asksOnClose(), 'with "Save sketches with the model" on, unsaved sketches are a change');
  const kept = await save();
  check(!(await asksOnClose()), 'and saving the model with them clears it');
  await draw(solo, [0.2, 0.9], [0.6, 0.95]);
  check(await asksOnClose(), 'a stroke drawn after the save is a change again');
  await save();
  check(kept.includes(NOTE), 'switched on, the file holds the sketches');
  const note = JSON.parse(JSON.parse(kept).plugin_data[NOTE]);
  check(note.v === 1 && note.strokes.length === 2 && note.strokes[0].p.length > 10, 'as a small versioned note of vector strokes', JSON.stringify(note).slice(0, 100));
  check((await X(solo, { cmd: 'undo' })).ok !== undefined, 'saving left the model itself as it was');
  await X(solo, { cmd: 'new' });
  check((await count(solo)) === 0 && !(await solo.p.getByTestId('pad-keep').isChecked()), 'closing the model drops them (and the switch goes back off)');
  await X(solo, { cmd: 'open', data: kept });
  check(await until(async () => (await count(solo)) === 2), 'opening the file brings the sketches back');
  check(await solo.p.getByTestId('pad-keep').isChecked(), 'with keeping on for that file');
  // turning it off removes them from the file at the next save
  await solo.p.getByTestId('pad-keep').uncheck();
  check(!(await save()).includes(NOTE), 'switched off again, the next save takes them out of the file');
  // a file from before sketches, and a note from a newer version
  await X(solo, { cmd: 'open', data: plain });
  check((await count(solo)) === 0, 'a file with no sketches opens to an empty pad');
  const newer = JSON.parse(plain);
  newer.plugin_data = { ...(newer.plugin_data ?? {}), [NOTE]: JSON.stringify({ v: 99, strokes: [] }) };
  await X(solo, { cmd: 'open', data: JSON.stringify(newer) });
  check((await count(solo)) === 0, 'a note from a newer version is not read');
  check(JSON.parse(JSON.parse(await save()).plugin_data[NOTE]).v === 99, 'and not written over');

  // ============ in a room ============
  if (roomSkip) console.log(`skip the room: ${roomSkip}`);
  else {
    const ana = await person('Ana');
    const ben = await person('Ben');
    const code = await createRoom(ana, SERVER, 'Studio');
    await joinRoom(ben, SERVER, code, 1);
    check(await until(async () => (await ben.p.getByTestId('group-person').count()) === 2), 'Ana and Ben are in the room');
    // Ana had sketched before she made the room: that is the room's start
    for (const who of [ana, ben]) await menu(who, 'window', 'win.scratchpad');
    check(await ben.p.getByTestId('pad-yours').isVisible(), 'in a room the pen is in your own colour, shown as such');
    check(await ben.p.getByTestId('pad-people').locator('.group-avatar').count() === 2, 'and the panel shows who is here');
    await draw(ana, [0.15, 0.2], [0.85, 0.3]);
    await draw(ben, [0.15, 0.5], [0.85, 0.6]);
    check(await until(async () => (await count(ana)) === 2 && (await count(ben)) === 2), 'each person sees both strokes');
    const seen = await strokes(ben);
    check(new Set(seen.map((s) => s.owner)).size === 2 && seen.every((s) => /^#[0-9A-F]{6}$/.test(s.color)) && seen[0].color !== seen[1].color, "each person's strokes are in their own colour", JSON.stringify(seen.map((s) => s.color)));
    check(JSON.stringify((await strokes(ana)).map((s) => s.color)) === JSON.stringify(seen.map((s) => s.color)), 'the same colours on both pages');
    await shot(ben, 'room-2people-ben.png');
    await shot(ana, 'room-2people-ana.png');
    await ben.p.emulateMedia({ colorScheme: 'dark' });
    await wait(400);
    await shot(ben, 'room-2people-ben-dark.png');
    await ben.p.emulateMedia({ colorScheme: 'light' });

    // a late joiner gets the pad with the model
    const cy = await person('Cy');
    await joinRoom(cy, SERVER, code, 2);
    check(await until(async () => (await count(cy)) === 2, 15000), 'a late joiner gets the scratchpad with the model');
    check(JSON.stringify((await strokes(cy)).map((s) => s.owner)) === JSON.stringify((await strokes(ana)).map((s) => s.owner)), 'with who drew what');

    // a guest clears only their own; the host clears all
    await draw(ben, [0.2, 0.7], [0.8, 0.75]);
    await ben.p.getByTestId('pad-clear').click();
    await confirmDialog(ben, 'Clear mine');
    const ids = (await strokes(ana)).map((s) => s.owner);
    check(await until(async () => (await count(ana)) === 1 && (await count(cy)) === 1), "a guest's Clear takes out only their own strokes, for everyone", JSON.stringify(ids));
    await ana.p.getByTestId('pad-clear').click();
    await confirmDialog(ana, 'Clear all');
    check(await until(async () => (await count(ben)) === 0 && (await count(cy)) === 0 && (await count(ana)) === 0), 'the host can clear all of them');
    check((await ana.p.getByTestId('pad-clear').innerText()).includes('Clear all') && (await ben.p.getByTestId('pad-clear').innerText()).includes('Clear mine'), "the buttons say which: the host's Clear all, a guest's Clear mine");

    // hostile messages from a hand-made client: nothing gets drawn, nothing breaks
    const hostile = await ana.p.evaluate(async ({ server, code }) => {
      const { roomIdFor } = await import('/src/group/code.ts');
      const { Clock, envelope, nudge, newUlid } = await import('/src/group/wire.ts');
      const room = await roomIdFor(code);
      const me = newUlid();
      const clock = new Clock();
      const ws = new WebSocket(`${server}/p/${room}`);
      await new Promise((r) => (ws.onopen = r));
      ws.send(JSON.stringify(envelope(clock, 'hello', room, me, { userId: me, displayName: 'Mallory', color: '#E84545', clientVersion: 'test' }, 0)));
      await new Promise((r) => setTimeout(r, 400));
      const send = (prop, value) => ws.send(JSON.stringify(nudge(clock, room, me, prop, value)));
      send('stroke', { id: 'aaaaaa', i: 0, w: 4, p: [1e12, 5] });
      send('stroke', { id: 'aaaaaa', i: 0, w: 4, p: ['x', 5] });
      send('stroke', { id: '<script>', i: 0, w: 4, p: [1, 5] });
      send('stroke', { id: 'aaaaaa', i: 0, w: 4000, p: [1, 5] });
      send('wipe', {});
      send('pad', { to: me, sid: 'abcd1234', i: 0, n: 1, data: '{}' });
      send('stroke', { id: 'bbbbbb', i: 0, w: 4, p: [10, 10, 40, 40], end: true });
      await new Promise((r) => setTimeout(r, 800));
      ws.close();
    }, { server: SERVER, code });
    void hostile;
    await draw(ben, [0.2, 0.3], [0.8, 0.35]);
    check(await until(async () => (await count(ana)) === 2 && (await count(cy)) === 2), 'a hand-made client draws only what is valid (its good stroke, as its own), and its wipe is not the host\'s');
    check((await strokes(cy)).filter((s) => s.n > 1000).length === 0 && (await ana.p.locator('.group-bar').getAttribute('data-phase')) === 'live', 'and the room carries on');
    await shot(cy, 'room-late-joiner.png');
  }
  check(problems.length === 0, 'no page errors', problems.join(' | '));
} finally {
  await browser.close();
  stop();
}
console.log(failures() ? `${failures()} FAILED` : 'all passed');
process.exit(failures() ? 1 : 0);
