#!/usr/bin/env node
// node tools/ui-tests/run.mjs touch-radial  (scratch bridge). Optional radial commands button, dismissal safety and existing right-click/barrel paths.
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
  const cdp = await ctx.newCDPSession(p);
  const box = await p.locator('.viewport canvas').boundingBox();
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const screenOf = (pt) =>
    p.evaluate(([wx, wy, wz]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(wx, wy, wz).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);
  const openRadial = async () => {
    await p.locator('.radial-open').click();
    await p.waitForSelector('.radial-scrim');
  };
  const pressed = await p.locator('.radial-open').count();
  assert.equal(pressed, 0, 'the Commands button is off by default');

  assert.ok((await X({ cmd: 'new' })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  await p.reload();
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);

  await p.getByRole('menuitem', { name: 'View', exact: true }).click();
  await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
  await p.getByRole('menuitem', { name: 'Customize…' }).click();
  const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
  const setting = dlg.getByLabel('Show the Commands button on touch screens');
  assert.equal(await setting.isChecked(), false);
  await setting.check();
  await dlg.getByLabel('Pen barrel / side button').selectOption('orbit');
  await dlg.getByRole('button', { name: 'Close' }).click();
  assert.equal(await p.locator('.radial-open').isVisible(), true, 'enabling the setting shows the Commands button');

  await openRadial();
  assert.equal(await p.locator('.radial-menu').getAttribute('role'), 'menu');
  assert.equal(await p.locator('.radial-menu').getByRole('menuitem').count(), 4);
  assert.equal(await p.evaluate(() => document.activeElement?.closest('.radial-menu') != null), true, 'focus enters the menu');
  assert.equal(await p.locator('.radial-open').getAttribute('aria-expanded'), 'true');
  await p.getByRole('menuitem', { name: 'Undo' }).click();
  assert.ok(await until(async () => (await scene()).faces.length === 0), 'Undo works from the radial menu');
  assert.equal(await p.locator('.radial-menu').count(), 0, 'choosing a command closes the menu');
  await wait(120);
  assert.equal(await p.evaluate(() => document.activeElement?.classList.contains('radial-open')), true, 'focus returns to the trigger');
  await openRadial();
  await p.getByRole('menuitem', { name: 'Redo' }).click();
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'Redo works from the radial menu');
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'line');
  await openRadial();
  await p.getByRole('menuitem', { name: 'Select' }).click();
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'select');
  assert.equal(await p.locator('.radial-menu').count(), 0);
  console.log('ok   optional radial menu runs Undo, Redo, Select and keeps focus/aria state');

  // A pending rectangle survives menu dismissal by Escape or a scrim click; the scrim is not a canvas tool click.
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const [sx, sy] = await screenOf([0.5, 0.5, 0]);
  await p.mouse.click(sx, sy);
  assert.ok(await until(() => p.evaluate(() => window.__sketchcraft.current.op?.t === 'rect')), 'rectangle starts');
  await openRadial();
  await p.keyboard.press('Escape');
  await p.waitForSelector('.radial-scrim', { state: 'detached' });
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op?.t), 'rect', 'Escape closes only the radial menu');
  await openRadial();
  await p.locator('.radial-scrim').click({ position: { x: 12, y: 12 } });
  await p.waitForSelector('.radial-scrim', { state: 'detached' });
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op?.t), 'rect', 'a scrim tap does not issue a tool click');
  assert.equal((await scene()).faces.length, 1, 'no extra face is committed by dismissing the menu');
  await p.keyboard.press('Escape');
  await wait(120);
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null, 'a later Escape still cancels the tool operation');
  console.log('ok   dismissing the radial menu never issues a tool click');

  // Existing right-click menu and an explicitly configured pen barrel orbit still work while the optional button is enabled.
  await p.mouse.click(x, y, { button: 'right' });
  await p.waitForSelector('.menu-scrim .menu');
  assert.equal(await p.locator('.menu-scrim .menu').count(), 1, 'right click still opens the context menu');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.menu-scrim .menu', { state: 'detached' });
  const angle = () => p.evaluate(() => window.__sketchcraftView.current.controls.getAzimuthalAngle());
  const before = await angle();
  const pen = (type, button, buttons, dx = 0, dy = 0) =>
    cdp.send('Input.dispatchMouseEvent', { type, pointerType: 'pen', button, buttons, x: x + dx, y: y + dy, clickCount: 1, force: buttons ? 0.5 : 0 });
  await pen('mousePressed', 'right', 2);
  await pen('mouseMoved', 'none', 2, 80);
  await pen('mouseReleased', 'right', 0, 80);
  await wait(150);
  assert.ok(Math.abs((await angle()) - before) > 0.05, 'configured pen barrel drag still orbits');
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0, 'pen barrel drag opens no menu');
  assert.deepEqual(errors, []);
  console.log('ok   right click and pen barrel navigation are unchanged');
} finally {
  await b.close();
}
