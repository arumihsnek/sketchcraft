#!/usr/bin/env node
// node tools/ui-tests/run.mjs touch-value  (scratch bridge). Touch the Value box, type with a platform IME and use Enter/Cancel.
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
  assert.ok((await pageExec(p, { cmd: 'new' })).ok);
  await p.reload();
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  const cdp = await ctx.newCDPSession(p);
  const input = p.locator('.measure input');
  const enter = p.locator('.measure-enter');
  const cancel = p.locator('.measure-cancel');
  const openBox = async (text) => {
    await input.tap();
    assert.equal(await input.evaluate((el) => document.activeElement === el), true, 'tapping the Value box focuses it');
    await cdp.send('Input.insertText', { text });
    assert.equal(await input.inputValue(), text);
  };
  const screenOf = (pt) =>
    p.evaluate(([x, y, z]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(x, y, z).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);
  const clickWorld = async ([x, y, z]) => {
    const [sx, sy] = await screenOf([x, y, z]);
    await p.mouse.click(sx, sy);
    await wait(180);
  };

  await p.locator('.views button', { hasText: 'Top' }).first().click();
  await wait(400);
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  await p.locator('.viewport canvas').tap({ position: { x: 640, y: 400 } });
  await p.waitForFunction(() => window.__sketchcraft.current.op?.t === 'rect');
  assert.equal(await input.getAttribute('inputmode'), 'text', 'uses the platform text keyboard, not a custom keypad');
  assert.equal(await input.getAttribute('enterkeyhint'), 'done');
  assert.equal(await enter.isVisible(), true, 'Enter is visible on a touch screen');
  assert.equal(await cancel.isVisible(), true, 'Cancel is visible on a touch screen');
  await openBox('2.5m,1.5m');
  await enter.tap();
  await p.waitForFunction(() => window.__sketchcraftLive.current.scene.faces.length === 1);
  let s = await pageScene(p);
  const xs = s.faces[0].outer.map((v) => v[0]);
  const ys = s.faces[0].outer.map((v) => v[1]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 2.5) < 0.01, 'units and decimals parse to a 2.5 m width');
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 1.5) < 0.01, 'the rectangle pair parses to a 1.5 m depth');
  assert.equal(await input.inputValue(), '', 'Enter clears the Value box');
  console.log('ok   touch Value box accepts units, decimals and rectangle pairs');

  await p.locator('.viewport canvas').tap({ position: { x: 640, y: 400 } });
  await p.waitForFunction(() => window.__sketchcraft.current.op?.t === 'rect');
  await openBox('9m,9m');
  await cancel.tap();
  await wait(180);
  assert.equal(await input.inputValue(), '', 'Cancel clears the typed text');
  assert.equal(await input.evaluate((el) => document.activeElement === el), false, 'Cancel releases focus');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null, 'Cancel drops the pending rectangle');
  assert.equal((await pageScene(p)).faces.length, 1, 'Cancel makes no second face');

  // A Move copy made with the mouse, then the copy count typed from the touch Value box.
  const face = (await pageScene(p)).faces[0].outer;
  const center = [0, 1, 2].map((i) => Math.min(...face.map((v) => v[i])) + (Math.max(...face.map((v) => v[i])) - Math.min(...face.map((v) => v[i]))) / 2);
  await p.keyboard.press('m');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'move');
  await p.keyboard.down('Alt');
  await clickWorld(center);
  await wait(150);
  assert.ok(await p.evaluate(() => window.__sketchcraft.current.op?.t === 'move' && window.__sketchcraft.current.op?.copy), 'Alt-click picks the face up as a copy');
  const target = [center[0] + 1, center[1], center[2]];
  await p.mouse.move(...(await screenOf(target)), { steps: 4 });
  await wait(100);
  await p.keyboard.up('Alt');
  await clickWorld(target);
  await p.waitForFunction(() => window.__sketchcraftLive.current.scene.faces.length === 2);
  await openBox('x3');
  await enter.tap();
  await p.waitForFunction(() => window.__sketchcraftLive.current.scene.faces.length === 4);
  assert.equal((await pageScene(p)).faces.length, 4, 'x3 parses through the same Value box pipeline and makes a row of 4');
  assert.deepEqual(errors, []);
  console.log('ok   copy counts reuse the same Value box parser and virtual keyboard');
  await input.tap();
  await cdp.send('Input.insertText', { text: 'x2' });
  await p.keyboard.press('Escape');
  await wait(180);
  assert.equal(await input.inputValue(), '', 'Escape still clears the box');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null, 'Escape cancels without applying');
} finally {
  await b.close();
}
