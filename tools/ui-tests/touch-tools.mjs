#!/usr/bin/env node
// node tools/ui-tests/run.mjs touch-tools  (scratch bridge). Visible one-shot Shift/Copy and axis locks on touch screens.
import assert from 'node:assert/strict';
import { launch, PAGE, pageExec, pageScene } from '../demos/lib.mjs';

if (!process.env.SKETCHCRAFT_DOC) throw new Error('Use a scratch model');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000) => {
  for (let t = 0; t < ms; t += 100) {
    if (await fn()) return true;
    await wait(100);
  }
  return false;
};
const b = await launch();
try {
  const ctx = await b.newContext({ locale: 'en-US', hasTouch: true, viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('sketchcraft.glide', 'off');
    localStorage.setItem('sketchcraft.help', 'off');
  });
  await p.goto(PAGE);
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  const X = (c) => pageExec(p, c);
  const scene = () => pageScene(p);
  const screenOf = (pt) =>
    p.evaluate(([x, y, z]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(x, y, z).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);
  const clickWorld = async (pt) => {
    const [x, y] = await screenOf(pt);
    await p.mouse.move(x, y);
    await wait(50);
    await p.mouse.click(x, y);
    await wait(260);
  };
  const centerOf = (outer) => [0, 1, 2].map((i) => Math.min(...outer.map((v) => v[i])) + (Math.max(...outer.map((v) => v[i])) - Math.min(...outer.map((v) => v[i]))) / 2);
  const showTop = async () => {
    await p.locator('.views button', { hasText: 'Top' }).first().click();
    await wait(400);
  };
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  };
  const pressed = (loc) => loc.getAttribute('aria-pressed');
  const shift = p.locator('.mod-shift');
  const copy = p.locator('.mod-copy');
  const red = p.locator('.axis-red');

  // A touch screen exposes the modifier toolbar.
  assert.equal(await p.locator('.touch-mods').isVisible(), true, 'touch screens show the modifier toolbar');

  // Shift is one-shot for the next selection click.
  assert.ok((await X({ cmd: 'new' })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[2, 0, 0], [3, 0, 0], [3, 1, 0], [2, 1, 0]] })).ok);
  await reload();
  await showTop();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(500);
  const [f1, f2] = (await scene()).faces.map((f) => centerOf(f.outer));
  await clickWorld(f1);
  await p.waitForFunction(() => window.__sketchcraftLive.current.sel.faces.length === 1);
  await shift.click();
  assert.equal(await pressed(shift), 'true');
  await clickWorld(f2);
  await p.waitForFunction(() => window.__sketchcraftLive.current.sel.faces.length === 2);
  await wait(150);
  assert.equal(await pressed(shift), 'false', 'Shift clears after the next selection');
  console.log('ok   one-shot Shift adds the next face to the selection');

  // Focus loss, tool change and Escape clear armed modifiers without breaking keyboard shortcuts.
  await copy.click();
  assert.equal(await pressed(copy), 'true');
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await wait(100);
  assert.equal(await pressed(copy), 'false', 'blur clears an armed modifier');
  await copy.click();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  assert.equal(await pressed(copy), 'false', 'changing tool clears an armed modifier and keyboard shortcuts still work');
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'line');
  await red.click();
  assert.equal(await pressed(red), 'true');
  await p.keyboard.press('Escape');
  await wait(100);
  assert.equal(await pressed(red), 'false', 'Escape clears the axis lock');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.lock), null);
  console.log('ok   modifiers reset on blur, tool change and Escape; keyboard shortcuts still work');

  // Axis lock constrains the next line and resets after the line commits.
  assert.ok((await X({ cmd: 'new' })).ok);
  await reload();
  await showTop();
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'line');
  await red.click();
  assert.equal(await pressed(red), 'true');
  await clickWorld([0, 0, 0]);
  const [tx, ty] = await screenOf([1, 1, 0]);
  await p.mouse.move(tx, ty, { steps: 5 });
  await wait(120);
  await p.mouse.click(tx, ty);
  assert.ok(await until(async () => (await scene()).edgeList.length === 1), 'a line was drawn');
  const line = (await scene()).edgeList[0];
  assert.ok(Math.abs(line.a[1] - line.b[1]) < 0.02 && Math.abs(line.a[0] - line.b[0]) > 0.5, 'red axis lock keeps the line along X');
  await wait(150);
  assert.equal(await pressed(red), 'false', 'the virtual lock clears after use');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.lock), null);
  console.log('ok   red axis lock constrains the line and clears after commit');

  // Copy arms Move so the next face click makes a copy.
  assert.ok((await X({ cmd: 'new' })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  await reload();
  await showTop();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(500);
  const center = centerOf((await scene()).faces[0].outer);
  await p.keyboard.press('m');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'move');
  await copy.click();
  assert.equal(await pressed(copy), 'true');
  await clickWorld(center);
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op?.t === 'move' && window.__sketchcraft.current.op?.copy), true, 'the armed Copy flags the move as a copy');
  const target = [center[0] + 1, center[1], center[2]];
  const [mx, my] = await screenOf(target);
  await p.mouse.move(mx, my, { steps: 5 });
  await wait(100);
  await p.mouse.click(mx, my);
  assert.ok(await until(async () => (await scene()).faces.length === 2), 'the copy is made');
  await wait(150);
  assert.equal(await pressed(copy), 'false', 'Copy clears after use');
  assert.deepEqual(errors, []);
  console.log('ok   Copy makes the next Move a duplicate and clears after use');
} finally {
  await b.close();
}
