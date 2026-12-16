#!/usr/bin/env node
// node tools/ui-tests/run.mjs pen-input  (scratch bridge). CDP drives Chromium's real pointer capture and Three.
import assert from 'node:assert/strict';
import { launch, PAGE, pageExec, pageScene } from '../demos/lib.mjs';

if (!process.env.SKETCHCRAFT_DOC) throw new Error('Use a scratch model');
const b = await launch();
try {
  const ctx = await b.newContext({ locale: 'en-US', hasTouch: true, viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('sketchcraft.glide', 'off');
    localStorage.setItem('sketchcraft.help', 'off');
    window.presses = [];
    window.addEventListener('pointerdown', (e) => {
      if (!e.isTrusted || !e.target.matches('.viewport canvas')) return;
      window.presses.push(e.pointerType);
      if (e.pointerType === 'pen') window.penId = e.pointerId;
    }, true);
  });
  await p.goto(PAGE);
  assert.ok((await pageExec(p, { cmd: 'new' })).ok);
  await p.reload();
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  const canvas = p.locator('.viewport canvas');
  const box = await canvas.boundingBox();
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const menu = p.locator('.menu-scrim .menu');
  const cdp = await ctx.newCDPSession(p);
  const pen = (type, button, buttons, dx = 0, dy = 0) => cdp.send('Input.dispatchMouseEvent', {
    type, pointerType: 'pen', button, buttons, x: x + dx, y: y + dy, clickCount: 1, force: buttons ? 0.5 : 0,
  });
  const touch = (type, ...xs) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((dx, id) => ({ id, x: x + dx, y })) });
  const view = () => p.evaluate(() => {
    const { camera, controls } = window.__sketchcraftView.current;
    return { angle: controls.getAzimuthalAngle(), target: controls.target.toArray(), distance: camera.position.distanceTo(controls.target) };
  });
  const shift = (a, c) => Math.hypot(...a.target.map((v, i) => v - c.target[i]));
  const pans = (a, c) => Math.abs(a.angle - c.angle) < 1e-6 && shift(a, c) > 0.1;
  const unchanged = (a, c) => Math.abs(a.angle - c.angle) + Math.abs(a.distance - c.distance) + shift(a, c) < 1e-6;
  const drag = async () => {
    await pen('mousePressed', 'right', 2);
    await pen('mouseMoved', 'none', 2, 80);
    await pen('mouseReleased', 'right', 0, 80);
    assert.equal(await menu.count(), 0, 'a drag is not a right click');
  };
  const setting = async (value) => {
    await p.getByRole('menuitem', { name: 'View', exact: true }).click();
    await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
    await p.getByRole('menuitem', { name: 'Customize…' }).click();
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    await dlg.getByLabel('Pen barrel / side button').selectOption(value);
    await dlg.getByRole('button', { name: 'Close' }).click();
  };

  await setting('orbit');
  const start = await view();
  await drag();
  const orbited = await view();
  assert.ok(Math.abs(start.angle - orbited.angle) > 0.05, 'pen orbits when barrel action orbit is selected');
  await p.mouse.move(x, y);
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(x + 80, y);
  await p.mouse.up({ button: 'right' });
  assert.ok(pans(orbited, await view()), 'mouse still pans');
  await setting('pan');
  const before = await view();
  await drag();
  assert.ok(pans(before, await view()), 'pen pans when barrel action pan is selected');
  const clickAt = await view();
  await pen('mousePressed', 'right', 2);
  await pen('mouseMoved', 'none', 2, 3);
  await pen('mouseReleased', 'right', 0, 3);
  await menu.waitFor();
  assert.ok(unchanged(clickAt, await view()), 'tip jitter on a right click does not pan');
  await p.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await setting('none');
  const still = await view();
  await drag();
  assert.ok(unchanged(still, await view()), 'Nothing leaves the camera still');
  await pen('mousePressed', 'right', 2);
  await pen('mouseReleased', 'right', 0);
  assert.equal(await menu.count(), 0, 'Nothing disables barrel action');
  await setting('menu');
  await pen('mousePressed', 'right', 2);
  await pen('mouseReleased', 'right', 0);
  await menu.waitFor();
  assert.equal(await menu.count(), 1, 'Menu action opens the context menu once');
  await p.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await setting('orbit');
  await p.reload();
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  console.log('ok   explicit pen orbit/pan/menu/none, mouse pan, right click');

  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const idle = () => p.evaluate(() => !window.__sketchcraft.current.op && !window.__sketchcraft.current.press && !window.__sketchcraft.current.rightDown);
  const a = await view();
  await pen('mousePressed', 'right', 2);
  await touch('touchStart', -80);
  await touch('touchEnd');
  // Three listens for releases on document, even for contacts that started outside the view.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 2, y: 2 }] });
  await touch('touchEnd');
  await pen('mouseMoved', 'none', 2, 80);
  await pen('mouseReleased', 'right', 0, 80);
  assert.deepEqual(errors, [], 'a finger during a pen drag must not enter OrbitControls');
  assert.ok(await idle(), 'the finger did not start a rectangle');
  assert.ok(Math.abs((await view()).angle - a.angle) > 0.05, 'explicit barrel orbit drag still orbits and touch does not add a stray tool');

  await touch('touchStart', -60);
  await touch('touchStart', -60, 60);
  await pen('mousePressed', 'left', 1);
  await pen('mouseReleased', 'left', 0);
  await touch('touchMove', -105, 105);
  await touch('touchEnd');
  assert.ok((await view()).distance < a.distance * 0.9, 'the pinch still zooms');
  assert.ok(await idle(), 'no stray pen operation during a pinch');
  assert.deepEqual(errors, []);
  console.log('ok   pen then touch, pinch then pen');

  // Pressing a second button during contact sends pointermove, not another pointerdown.
  await pen('mousePressed', 'right', 2);
  await pen('mousePressed', 'left', 3);
  await pen('mouseReleased', 'right', 1);
  await pen('mouseMoved', 'none', 1, 80);
  await pen('mouseReleased', 'left', 0);
  assert.ok(await idle(), 'barrel first stays navigation, even after releasing the button');
  assert.equal(await menu.count(), 0, 'returning to the start does not turn a drag into a click');
  await pen('mousePressed', 'left', 1);
  await pen('mousePressed', 'right', 3);
  await pen('mouseReleased', 'left', 2);
  await pen('mouseReleased', 'right', 0);
  assert.ok(await idle(), 'a chord leaves no unfinished drag');
  assert.equal(await menu.count(), 0, 'no menu under the tip');

  // CDP cannot cancel a pen: inject just the cancel, and separately make Chromium lose capture.
  for (const cancel of [true, false]) {
    await pen('mousePressed', 'right', 2);
    await pen('mouseMoved', 'none', 2, 2);
    await canvas.evaluate((el, cancel) => {
      const pointerId = window.penId;
      if (!el.hasPointerCapture(pointerId)) throw new Error('pen was not captured');
      if (cancel) el.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'pen', pointerId }));
      else el.releasePointerCapture(pointerId);
    }, cancel);
    await pen('mouseMoved', 'none', 2, 3);
    await pen('mouseReleased', 'right', 0, 3);
    assert.ok(await idle());
    assert.equal(await menu.count(), 0, 'an interrupted press is not a click');
  }
  console.log('ok   chord, cancellation and lost capture');

  // Two separate contacts, no intervening mouseMoved. The second point must not reuse the first.
  for (const dx of [-75, 75]) {
    await pen('mousePressed', 'left', 1, dx, 55);
    await pen('mouseReleased', 'left', 0, dx, 55);
  }
  await p.waitForFunction(() => window.__sketchcraftLive.current.scene.faces.length === 1);
  assert.equal((await pageScene(p)).faces.length, 1);
  const presses = await p.evaluate(() => window.presses);
  assert.ok(presses.includes('pen') && presses.includes('touch'));
  assert.deepEqual(errors, []);
  console.log('ok   two pen taps without hover make one face');

  // Default touch still draws. Opt-in finger navigation leaves a placed corner alone while the camera moves.
  await pageExec(p, { cmd: 'new' });
  await p.reload();
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const anchor = async () => p.evaluate(() => Array.from(window.__sketchcraft.current.op?.p0 ?? []));
  const setTouchNav = async (on) => {
    await p.getByRole('menuitem', { name: 'View', exact: true }).click();
    await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
    await p.getByRole('menuitem', { name: 'Customize…' }).click();
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    const cb = dlg.getByLabel('Fingers navigate the view only (tap to draw when off)');
    if ((await cb.isChecked()) !== on) await cb.click();
    await dlg.getByRole('button', { name: 'Close' }).click();
  };
  await touch('touchStart', -100);
  await touch('touchEnd');
  await p.waitForFunction(() => window.__sketchcraft.current.op?.t === 'rect');
  const corner = await anchor();
  assert.equal(corner.length, 3, 'default one-finger touch places the first corner');
  assert.equal((await pageScene(p)).faces.length, 0);
  const beforeNav = await view();
  await setTouchNav(true);
  await touch('touchStart', -40);
  await touch('touchMove', 50);
  await touch('touchEnd');
  assert.ok(Math.abs((await view()).angle - beforeNav.angle) > 0.02, 'navigation-only one finger orbits');
  assert.deepEqual(await anchor(), corner, 'one-finger navigation keeps the rectangle anchor');
  assert.equal((await pageScene(p)).faces.length, 0);
  const beforePinch = await view();
  await touch('touchStart', -60);
  await touch('touchStart', -60, 60);
  await touch('touchMove', -110, 110);
  await touch('touchEnd');
  assert.ok((await view()).distance < beforePinch.distance * 0.9, 'a pinch still zooms');
  assert.deepEqual(await anchor(), corner, 'a pinch never commits or clears the anchor');
  assert.equal((await pageScene(p)).faces.length, 0);
  await setTouchNav(false);
  await touch('touchStart', 100);
  await touch('touchEnd');
  await p.waitForFunction(() => window.__sketchcraftLive.current.scene.faces.length === 1);
  assert.equal((await pageScene(p)).faces.length, 1, 'the preserved first corner finishes the rectangle after navigation');
  console.log('ok   navigation-only fingers preserve the first rectangle corner');
} finally {
  await b.close();
}
