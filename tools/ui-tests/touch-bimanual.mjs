#!/usr/bin/env node
// node tools/ui-tests/run.mjs touch-bimanual  (scratch bridge). Opt-in pen editing while fingers move the camera.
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
const near = (a, b, tol = 1e-6) => JSON.stringify(a.map((n, i) => Math.abs(n - b[i]) <= tol));
const same = (a, b, tol = 1e-6) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= tol);
const b = await launch();
try {
  const ctx = await b.newContext({ locale: 'en-US', hasTouch: true, viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('sketchcraft.glide', 'off');
    localStorage.setItem('sketchcraft.help', 'off');
    window.penEvents = [];
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'pen') window.penEvents.push(e.pointerId);
    }, true);
  });
  await p.goto(PAGE);
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  const X = (c) => pageExec(p, c);
  const scene = () => pageScene(p);
  const cdp = await ctx.newCDPSession(p);
  const box = await p.locator('.viewport canvas').boundingBox();
  const vx = box.x, vy = box.y, vw = box.width, vh = box.height;
  const screenOf = (pt) =>
    p.evaluate(([x, y, z]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(x, y, z).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);
  const view = () => p.evaluate(() => {
    const { camera, controls } = window.__sketchcraftView.current;
    return { angle: controls.getAzimuthalAngle(), distance: camera.position.distanceTo(controls.target), zoom: camera.zoom, pos: camera.position.toArray() };
  });
  const opInfo = () => p.evaluate(() => {
    const op = window.__sketchcraft.current.op;
    return op ? { t: op.t, p0: Array.from(op.p0 ?? []), cur: op.cur ? Array.from(op.cur) : null, a: op.a ?? 0, b: op.b ?? 0 } : null;
  });
  const pointersInControls = () => p.evaluate(() => Array.from(window.__sketchcraftView.current.controls._pointers ?? []));
  const pen = (type, button, buttons, x, y, tiltX = 25, tiltY = 20) =>
    cdp.send('Input.dispatchMouseEvent', { type, pointerType: 'pen', button, buttons, x, y, clickCount: 1, force: buttons ? 0.5 : 0, tiltX, tiltY });
  const touch = (type, pts) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ id: q.id ?? i, x: q.x, y: q.y, radiusX: q.rx ?? 20, radiusY: q.ry ?? 18, force: q.force ?? 0.5 })) });
  const tap = async (x, y) => (await touch('touchStart', [{ x, y }]), await touch('touchEnd', []));
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  };
  const top = async () => {
    await p.locator('.views button', { hasText: 'Top' }).first().click();
    await wait(350);
  };
  const fresh = async () => {
    assert.ok((await X({ cmd: 'new' })).ok);
    await reload();
    await top();
  };
  const enableBimanual = async () => {
    await p.getByRole('menuitem', { name: 'View', exact: true }).click();
    await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
    await p.getByRole('menuitem', { name: 'Customize…' }).click();
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    const cb = dlg.getByLabel('Pen edits, fingers move the view (can be at the same time)');
    assert.equal(await cb.isChecked(), false, 'bimanual mode is opt-in');
    await cb.check();
    await dlg.getByRole('button', { name: 'Close' }).click();
  };

  await enableBimanual();

  // ---- 1. Pen tip stays down while one finger orbits and two fingers pan/pinch; anchor fixed, preview reprojects.
  await fresh();
  await p.locator('.views button', { hasText: 'Iso' }).first().click();
  await wait(350);
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const [p0x, p0y] = await screenOf([0, 0, 0]);
  const [p1x, p1y] = await screenOf([1, 1, 0]);
  await pen('mouseMoved', 'none', 0, p0x, p0y);
  await pen('mouseMoved', 'none', 0, p0x + 1, p0y);
  await pen('mousePressed', 'left', 1, p0x, p0y);
  assert.ok(await until(async () => (await opInfo())?.t === 'rect'), 'pen tip starts a rectangle');
  await pen('mouseMoved', 'none', 1, p1x, p1y);
  assert.ok(await until(async () => { const o = await opInfo(); return o && (Math.abs(o.a) > 1e-4 || Math.abs(o.b) > 1e-4); }), 'pen move updates preview');
  const anchor = (await opInfo()).p0;
  const beforeTouch = await view();
  const dimsBefore = await opInfo();
  const penId = await p.evaluate(() => window.penEvents.at(-1));
  const cx = Math.round(vx + vw * 0.72), cy = Math.round(vy + vh * 0.7);
  await touch('touchStart', [{ x: cx, y: cy }]);
  await wait(80);
  assert.ok(same((await view()).pos, beforeTouch.pos, 1e-4), 'touch down without movement causes no camera jump');
  assert.equal((await pointersInControls()).includes(penId), false, 'pen pointer is not inside OrbitControls while touch camera owns');
  await touch('touchMove', [{ x: cx + 70, y: cy }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeTouch.angle) > 0.02), 'one finger orbits while pen tip remains down');
  const dimsAfterOrbit = await opInfo();
  assert.ok(Math.abs(dimsAfterOrbit.a - dimsBefore.a) + Math.abs(dimsAfterOrbit.b - dimsBefore.b) > 1e-4, 'preview reprojects from the fixed anchor after orbit');
  assert.ok(same(dimsAfterOrbit.p0, anchor, 1e-9), 'world anchor stays invariant during finger orbit');
  assert.equal((await scene()).faces.length, 0, 'finger camera motion issues no geometry command');
  await touch('touchEnd', []);
  const afterTouch = await view();
  assert.ok(same(afterTouch.pos, (await view()).pos, 1e-9), 'camera does not jump on finger release');
  // Two fingers: pan/pinch while pen tip is still down and the anchor is still fixed.
  const beforePinch = await view();
  await touch('touchStart', [{ x: cx - 50, y: cy }]);
  await touch('touchStart', [{ x: cx - 50, y: cy }, { x: cx + 50, y: cy }]);
  await touch('touchMove', [{ x: cx - 100, y: cy }, { x: cx + 100, y: cy }]);
  assert.ok(await until(async () => { const v = await view(); return v.distance / v.zoom < (beforePinch.distance / beforePinch.zoom) * 0.9; }), 'two fingers pinch while pen tip remains down');
  await touch('touchEnd', []);
  assert.ok(same((await opInfo()).p0, anchor, 1e-9), 'anchor survives two-finger navigation');
  assert.equal((await scene()).faces.length, 0);
  // Release the pen after a real drag: one commit, one Undo.
  await pen('mouseReleased', 'left', 0, p1x, p1y);
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'pen release confirms the preview once');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 0), 'one Undo removes the committed geometry');
  console.log('ok   pen tip down + concurrent fingers orbit/pinch, anchor invariant, preview reprojects, one undo');

  // ---- 2. Finger-first while anchor pending, stationary pen release, touch cancel, reprojection and pen confirm.
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const [a0x, a0y] = await screenOf([0, 0, 0]);
  await pen('mouseMoved', 'none', 0, a0x, a0y);
  await pen('mousePressed', 'left', 1, a0x, a0y);
  await pen('mouseReleased', 'left', 0, a0x, a0y);
  assert.ok(await until(async () => (await opInfo())?.t === 'rect'), 'stationary pen tap leaves the rectangle anchored');
  const pending = (await opInfo()).p0;
  const v2 = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 80, y: cy }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - v2.angle) > 0.02), 'finger-first navigation starts from a pending anchor');
  assert.ok(same((await opInfo()).p0, pending, 1e-9), 'pending anchor does not move when fingers start first');
  assert.equal((await scene()).faces.length, 0, 'finger navigation never commits the pending shape');
  await touch('touchEnd', []);
  // Touch cancellation must leave the pending anchor alone too.
  const vCancel = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 50, y: cy }]);
  await touch('touchCancel', []);
  await wait(100);
  assert.ok(same((await opInfo()).p0, pending, 1e-9), 'touch cancel keeps the anchor');
  assert.equal((await scene()).faces.length, 0);
  assert.ok(Math.abs((await view()).angle - vCancel.angle) > 0.01, 'touch cancel does not snap the camera back');
  const [b0x, b0y] = await screenOf([2, 2, 0]);
  await pen('mouseMoved', 'none', 0, b0x, b0y);
  await wait(120);
  const beforeConfirm = await opInfo();
  await pen('mousePressed', 'left', 1, b0x, b0y);
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'a later pen click confirms the anchored rectangle');
  assert.equal((await scene()).faces.length, 1, 'confirmation commits exactly one face');
  assert.ok(Math.abs(beforeConfirm.a) > 1e-4 || Math.abs(beforeConfirm.b) > 1e-4, 'hovering after camera motion reprojects the preview');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 0), 'Undo after finger-first confirmation is one step');
  console.log('ok   finger-first anchor invariant, touch release/cancel no commit, preview reprojects and pen confirms');

  // ---- 2b. Finger stays down while pen draws; ownership stays separate and commit is explicit.
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const beforeHold = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 60, y: cy }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeHold.angle) > 0.015), 'finger camera starts before pen arrives');
  const holdPenId = await p.evaluate(() => window.penEvents.at(-1));
  const [h0x, h0y] = await screenOf([0, 0, 0]);
  const [h1x, h1y] = await screenOf([1, 1, 0]);
  await pen('mouseMoved', 'none', 0, h0x, h0y);
  await pen('mousePressed', 'left', 1, h0x, h0y);
  await pen('mouseMoved', 'none', 1, h1x, h1y);
  await wait(120);
  assert.equal((await pointersInControls()).includes(holdPenId), false, 'pen stays out of OrbitControls when a finger was already down');
  await pen('mouseReleased', 'left', 0, h1x, h1y);
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'pen still draws while the finger stays down');
  const angleBeforeMore = (await view()).angle;
  await touch('touchMove', [{ x: cx + 20, y: cy }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - angleBeforeMore) > 0.01), 'continuous finger keeps navigating after pen commit');
  await touch('touchEnd', []);
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 0), 'Undo works after finger-first concurrent drawing');
  console.log('ok   finger already down + pen drawing stays separate and commits/undoes explicitly');

  // ---- 2c. Line anchor while pen tip stays down + finger orbit: preview reprojects, anchor fixed, release commits once.
  await fresh();
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'line');
  const [n0x, n0y] = await screenOf([0, 0, 0]);
  const [n1x, n1y] = await screenOf([1, 1, 0]);
  await pen('mouseMoved', 'none', 0, n0x, n0y);
  await pen('mousePressed', 'left', 1, n0x, n0y);
  await pen('mouseMoved', 'none', 1, n1x, n1y);
  assert.ok(await until(async () => (await opInfo())?.t === 'line'), 'pen tip starts a line');
  const lineStart = await opInfo();
  const beforeLineNav = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 70, y: cy }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeLineNav.angle) > 0.02), 'finger orbits during a pen line');
  const lineAfter = await opInfo();
  assert.ok(same(lineAfter.p0, lineStart.p0, 1e-9), 'line anchor stays invariant in world space');
  assert.ok(Math.abs(lineAfter.cur[0] - lineStart.cur[0]) + Math.abs(lineAfter.cur[1] - lineStart.cur[1]) + Math.abs(lineAfter.cur[2] - lineStart.cur[2]) > 1e-4, 'line preview reprojects after finger orbit');
  assert.equal((await scene()).edgeList.length, 0, 'finger camera motion does not commit the line');
  await touch('touchEnd', []);
  await pen('mouseReleased', 'left', 0, n1x, n1y);
  assert.ok(await until(async () => (await scene()).edgeList.length === 1), 'pen release commits the line');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).edgeList.length === 0), 'one Undo removes the line');
  console.log('ok   line anchor invariant and preview reprojection while pen tip stays down');

  // ---- 3. Explicit camera/barrel conflict during tip stroke cancels preview safely (no commit/menu); touch camera conflict does not mix pointers.
  await p.getByRole('menuitem', { name: 'View', exact: true }).click();
  await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
  await p.getByRole('menuitem', { name: 'Customize…' }).click();
  {
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    await dlg.getByLabel('Pen barrel / side button').selectOption('orbit');
    await dlg.getByRole('button', { name: 'Close' }).click();
  }
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const [c0x, c0y] = await screenOf([0, 0, 0]);
  const [c1x, c1y] = await screenOf([1, 1, 0]);
  await pen('mouseMoved', 'none', 0, c0x, c0y);
  await pen('mousePressed', 'left', 1, c0x, c0y);
  await pen('mouseMoved', 'none', 1, c1x, c1y);
  await wait(100);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', pointerType: 'pen', button: 'right', buttons: 3, x: c1x, y: c1y, clickCount: 1, force: 0.5 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', pointerType: 'pen', button: 'right', buttons: 0, x: c1x, y: c1y, clickCount: 1, force: 0 });
  await wait(150);
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0, 'barrel during a tip stroke opens no menu');
  assert.equal((await scene()).faces.length, 0, 'barrel during a tip stroke commits no geometry');
  assert.equal(await opInfo(), null, 'explicit camera barrel during a tip stroke cancels the unfinished preview without commit');
  await pen('mouseReleased', 'left', 0, c1x, c1y);
  // A fresh pen stroke still works afterwards.
  await pen('mousePressed', 'left', 1, c0x, c0y);
  await pen('mouseMoved', 'none', 1, c1x, c1y);
  await pen('mouseReleased', 'left', 0, c1x, c1y);
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'a fresh pen stroke works after barrel cancellation');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 0));
  // Touch camera active: pen barrel press is blocked (no menu/no OC mixing), camera still moves; afterwards barrel drag and right click work.
  const beforeBarrelBlock = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 40, y: cy }]);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', pointerType: 'pen', button: 'right', buttons: 2, x: c0x, y: c0y, clickCount: 1, force: 0.5 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', pointerType: 'pen', button: 'none', buttons: 2, x: c0x + 60, y: c0y, clickCount: 1, force: 0.5 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', pointerType: 'pen', button: 'right', buttons: 0, x: c0x + 60, y: c0y, clickCount: 1, force: 0 });
  await wait(150);
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0, 'blocked barrel does not open a menu');
  const stillTouch = (await view()).angle;
  assert.ok(Math.abs(stillTouch - beforeBarrelBlock.angle) > 0.005, 'active touch camera keeps controlling the view during blocked barrel');
  await touch('touchEnd', []);
  const beforePenBarrel = await view();
  await pen('mousePressed', 'right', 2, c1x, c1y);
  await pen('mouseMoved', 'none', 2, c1x + 80, c1y);
  await pen('mouseReleased', 'right', 0, c1x + 80, c1y);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforePenBarrel.angle) > 0.05), 'pen barrel still orbits when no conflicting contact is active');
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0);
  await p.mouse.click(c1x, c1y, { button: 'right' });
  await p.waitForSelector('.menu-scrim .menu');
  assert.equal(await p.locator('.menu-scrim .menu').count(), 1, 'right click still opens the menu in bimanual mode');
  await p.keyboard.press('Escape');
  await wait(120);
  console.log('ok   barrel conflicts cancel without commit/menu, touch camera stays owned, right click and configured barrel navigation intact');

  // ---- 3b. Pen pointer cancellation and lost capture discard a fresh preview without commit.
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const [l0x, l0y] = await screenOf([0, 0, 0]);
  const [l1x, l1y] = await screenOf([1, 1, 0]);
  await pen('mouseMoved', 'none', 0, l0x, l0y);
  await pen('mousePressed', 'left', 1, l0x, l0y);
  await pen('mouseMoved', 'none', 1, l1x, l1y);
  await wait(100);
  const cancelId = await p.evaluate(() => window.penEvents.at(-1));
  const capture = await p.locator('.viewport canvas').evaluate((el, id) => {
    el.setPointerCapture(id);
    const had = el.hasPointerCapture(id);
    el.releasePointerCapture(id);
    return { had, has: el.hasPointerCapture(id) };
  }, cancelId);
  assert.ok(capture.had && !capture.has, 'releasePointerCapture drops real Chromium capture');
  // Headless Chromium did not deliver lostpointercapture for this pen release; exercise the event path explicitly.
  await p.locator('.viewport canvas').evaluate((el, id) => el.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: id, pointerType: 'pen' })), cancelId);
  await wait(150);
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0, 'capture loss opens no menu');
  assert.equal((await opInfo()), null, 'early capture loss discards the fresh preview without commit');
  assert.equal((await scene()).faces.length, 0);
  await pen('mouseReleased', 'left', 0, l1x, l1y);
  // A direct synthetic pointercancel also cancels, leaving the next stroke usable.
  await pen('mousePressed', 'left', 1, l0x, l0y);
  await pen('mouseMoved', 'none', 1, l1x, l1y);
  await wait(80);
  await p.locator('.viewport canvas').evaluate((el) => el.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'pen', pointerId: window.penEvents.at(-1), clientX: 1, clientY: 1 })));
  await wait(100);
  assert.equal((await opInfo()), null, 'synthetic pointercancel discards the fresh preview');
  assert.equal((await scene()).faces.length, 0);
  await pen('mouseReleased', 'left', 0, l1x, l1y);
  console.log('ok   pen capture loss event and pointercancel discard fresh previews without commit');

  // ---- 4. Palm rejection in bimanual mode with real CDP tilt/radius; deliberate fingers and palm-outside-zone accepted.
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const px = Math.round(vx + vw * 0.35), py = Math.round(vy + vh * 0.42);
  // Pen hover history with stable tilt (two samples).
  await pen('mouseMoved', 'none', 0, px, py, 25, 20);
  await pen('mouseMoved', 'none', 0, px + 1, py, 25, 20);
  const bigW = Math.round(Math.min(vw, vh) * 0.16), bigH = Math.round(bigW / 1.7);
  const palmX = Math.round(px + vw * 0.14), palmY = Math.round(py + vh * 0.14);
  const beforePalm = await view();
  await touch('touchStart', [{ x: palmX, y: palmY, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  await wait(100);
  assert.ok(same((await view()).pos, beforePalm.pos, 1e-5), 'rejected palm causes no camera jump');
  assert.equal((await pointersInControls()).length, 0, 'rejected palm is not passed to OrbitControls');
  await touch('touchMove', [{ x: palmX + 90, y: palmY + 20, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  await wait(100);
  assert.ok(same((await view()).pos, beforePalm.pos, 1e-4), 'rejected palm movement does not move the camera');
  await touch('touchEnd', []);
  await wait(80);
  assert.equal((await opInfo()), null, 'rejected palm issues no tool click');
  assert.equal((await scene()).faces.length, 0);
  // Deliberate finger inside the predicted zone: normal small contact -> accepted and orbits.
  const beforeFinger = await view();
  await touch('touchStart', [{ x: palmX, y: palmY, rx: 14, ry: 12, force: 0.4 }]);
  await touch('touchMove', [{ x: palmX + 60, y: palmY, rx: 14, ry: 12, force: 0.4 }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeFinger.angle) > 0.01), 'a deliberate finger inside the zone is accepted');
  await touch('touchEnd', []);
  // Palm outside the predicted zone: accepted (fail open) and orbits.
  const outsideX = Math.round(px - vw * 0.12), outsideY = Math.round(py - vh * 0.12);
  const beforeOutside = await view();
  await touch('touchStart', [{ x: outsideX, y: outsideY, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  await touch('touchMove', [{ x: outsideX - 60, y: outsideY, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeOutside.angle) > 0.01), 'a broad contact outside the support zone is accepted');
  await touch('touchEnd', []);
  // Palm before pen: accepted contact stays accepted when pen hover arrives and is not reclassified.
  await fresh();
  const beforeBeforePen = await view();
  await touch('touchStart', [{ x: palmX, y: palmY, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  await pen('mouseMoved', 'none', 0, px, py, 25, 20);
  await pen('mouseMoved', 'none', 0, px + 1, py, 25, 20);
  await touch('touchMove', [{ x: palmX + 80, y: palmY, rx: bigW / 2, ry: bigH / 2, force: 0.8 }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - beforeBeforePen.angle) > 0.01), 'an accepted palm-before-pen contact is preserved');
  await touch('touchEnd', []);
  // Two accepted fingers plus a rejected palm while pen context exists.
  await fresh();
  await pen('mouseMoved', 'none', 0, px, py, 25, 20);
  await pen('mouseMoved', 'none', 0, px + 1, py, 25, 20);
  await touch('touchStart', [{ x: cx - 60, y: cy, rx: 14, ry: 12, force: 0.4 }]);
  await touch('touchStart', [{ x: cx - 60, y: cy, rx: 14, ry: 12, force: 0.4 }, { x: cx + 60, y: cy, rx: 14, ry: 12, force: 0.4 }]);
  const beforeThree = await view();
  await touch('touchStart', [
    { x: cx - 60, y: cy, rx: 14, ry: 12, force: 0.4 },
    { x: cx + 60, y: cy, rx: 14, ry: 12, force: 0.4 },
    { x: palmX, y: palmY, rx: bigW / 2, ry: bigH / 2, force: 0.8 },
  ]);
  await touch('touchMove', [
    { x: cx - 100, y: cy, rx: 14, ry: 12, force: 0.4 },
    { x: cx + 100, y: cy, rx: 14, ry: 12, force: 0.4 },
    { x: palmX + 50, y: palmY, rx: bigW / 2, ry: bigH / 2, force: 0.8 },
  ]);
  assert.ok(await until(async () => { const v = await view(); return v.distance / v.zoom < (beforeThree.distance / beforeThree.zoom) * 0.95; }), 'two accepted fingers still pinch while third palm is rejected');
  await touch('touchCancel', []);
  assert.deepEqual(errors, []);
  console.log('ok   palm rejection is selective, fail-open outside/without context, immutable per contact, and preserves fingers');
} finally {
  await b.close();
}
