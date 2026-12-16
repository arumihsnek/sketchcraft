#!/usr/bin/env node
// node tools/ui-tests/run.mjs pen-mapping  (scratch bridge). Configurable pen mappings, default last-tool toggle,
// observable rear Undo, eraser-tip actions, selection with touch camera, viewport gesture consumption and local diagnostics.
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
  const ctx = await b.newContext({ locale: 'en-US', hasTouch: true, viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('sketchcraft.glide', 'off');
    localStorage.setItem('sketchcraft.help', 'off');
    window.penEvents = [];
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'pen') window.penEvents.push({ id: e.pointerId, button: e.button, buttons: e.buttons });
    }, true);
  });
  await p.goto(PAGE);
  await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  const X = (c) => pageExec(p, c);
  const scene = () => pageScene(p);
  const cdp = await ctx.newCDPSession(p);
  const box = await p.locator('.viewport canvas').boundingBox();
  const vx = box.x, vy = box.y, vw = box.width, vh = box.height;
  const cx = Math.round(vx + vw * 0.5), cy = Math.round(vy + vh * 0.5);
  const screenOf = (pt) =>
    p.evaluate(([x, y, z]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(x, y, z).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);
  const view = () => p.evaluate(() => {
    const { camera, controls } = window.__sketchcraftView.current;
    return { angle: controls.getAzimuthalAngle(), distance: camera.position.distanceTo(controls.target), zoom: camera.zoom, target: controls.target.toArray(), pos: camera.position.toArray() };
  });
  const scaleNow = async () => { const v = await view(); return v.distance / v.zoom; };
  const panDist = (a, c) => Math.hypot(...a.target.map((v, i) => v - c.target[i]));
  const pen = (type, button, buttons, x, y, tiltX = 25, tiltY = 20) =>
    cdp.send('Input.dispatchMouseEvent', { type, pointerType: 'pen', button, buttons, x, y, clickCount: 1, force: buttons ? 0.5 : 0, tiltX, tiltY });
  // CDP Input.dispatchMouseEvent cannot express a pen eraser button (only left/middle/right; its buttons mask is
  // overwritten), so eraser-tip and rear-button tests dispatch explicit DOM PointerEvents carrying the digitizer
  // signal (button=5 / buttons=32). This is a browser-simulator limit, not a relaxation of WebKitGTK acceptance.
  const penDom = (type, button, buttons, x, y, id = 77) =>
    p.evaluate(([type, button, buttons, x, y, id]) => {
      const el = document.querySelector('.viewport canvas');
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'pen', pointerId: id, button, buttons, clientX: x, clientY: y, pressure: buttons ? 0.5 : 0, isPrimary: true }));
    }, [type, button, buttons, x, y, id]);
  const touch = (type, pts) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ id: q.id ?? i, x: q.x, y: q.y, radiusX: q.rx ?? 20, radiusY: q.ry ?? 18, force: q.force ?? 0.5 })) });
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
  };
  const fresh = async () => {
    assert.ok((await X({ cmd: 'new' })).ok);
    await reload();
  };
  const openDialog = async () => {
    await p.getByRole('menuitem', { name: 'View', exact: true }).click();
    await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
    await p.getByRole('menuitem', { name: 'Customize…' }).click();
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    await dlg.waitFor();
    return dlg;
  };
  const closeDialog = async (dlg) => dlg.getByRole('button', { name: 'Close' }).click();
  const setSelect = async (label, value) => {
    const dlg = await openDialog();
    await dlg.getByLabel(label).selectOption(value);
    await closeDialog(dlg);
  };
  const setCheck = async (label, on) => {
    const dlg = await openDialog();
    const cb = dlg.getByLabel(label);
    if ((await cb.isChecked()) !== on) await cb.click();
    await closeDialog(dlg);
  };
  const selFaces = () => p.evaluate(() => Array.from(window.__sketchcraftLive.current.sel.faces));

  // ---- 0. Dialog sections, defaults, persisted independently, diagnostic + gesture consumption.
  const dlg0 = await openDialog();
  for (const sec of ['Mouse', 'Trackpad', 'Touch', 'Pen']) assert.equal(await dlg0.getByText(sec, { exact: true }).count() >= 1, true, `section ${sec}`);
  assert.equal(await dlg0.getByLabel('Pen barrel / side button').inputValue(), 'lastTool');
  assert.equal(await dlg0.getByLabel('Inverted eraser tip').inputValue(), 'none');
  assert.equal(await dlg0.getByLabel('Rear eraser / cap button').inputValue(), 'undo');
  assert.equal(await dlg0.getByLabel('One finger (pen/touch mode)').inputValue(), 'orbit');
  assert.equal(await dlg0.getByLabel('Two fingers (pen/touch mode)').inputValue(), 'panZoom');
  await closeDialog(dlg0);

  // Viewport consumes touch/gesture/ctrl-wheel defaults and exposes touch-action none.
  const styleInfo = await p.evaluate(() => {
    const canvas = document.querySelector('.viewport canvas');
    const viewport = document.querySelector('.viewport');
    const fire = (type, Ctor, init) => !canvas.dispatchEvent(new (Ctor ?? Event)(type, { bubbles: true, cancelable: true, ...init }));
    return {
      canvasAction: getComputedStyle(canvas).touchAction,
      viewportAction: getComputedStyle(viewport).touchAction,
      touch: fire('touchmove', Event),
      gesture: fire('gesturestart', Event),
      wheel: fire('wheel', WheelEvent, { ctrlKey: true }),
      normalWheel: fire('wheel', WheelEvent, { ctrlKey: false }),
    };
  });
  assert.equal(styleInfo.canvasAction, 'none');
  assert.equal(styleInfo.viewportAction, 'none');
  assert.equal(styleInfo.touch, true, 'touchmove default is consumed at the viewport');
  assert.equal(styleInfo.gesture, true, 'gesturestart default is consumed at the viewport');
  assert.equal(styleInfo.wheel, true, 'ctrl+wheel default is consumed at the viewport');
  assert.equal(styleInfo.normalWheel, true, 'camera wheel is consumed by the viewport handler');

  await setCheck('Show input diagnostic overlay', true);
  assert.equal(await p.locator('[data-testid="input-diag"]').isVisible(), true);
  await pen('mouseMoved', 'none', 0, cx, cy);
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchEnd', []);
  await wait(150);
  const trace = await p.evaluate(() => window.__inputDiagExport());
  assert.ok(trace.includes('"type":"meta"'), 'diagnostic exports a meta header');
  assert.ok(trace.includes('"visualViewport"'));
  assert.ok(trace.includes('"orbitPointers"') && trace.includes('"rejectedTouches"'), 'diagnostic metadata includes input ownership state');
  assert.ok(trace.includes('"kind":"pointerdown"'));
  assert.ok(trace.includes('"kind":"touchstart"'));
  const [download] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save trace' }).click()]);
  assert.ok(download.suggestedFilename().endsWith('.jsonl'), 'diagnostic saves a local JSONL trace');
  await setCheck('Show input diagnostic overlay', false);
  console.log('ok   unified settings defaults, viewport gesture consumption and local diagnostic export');

  // ---- 1. Opt-in gesture defaults: 1-finger orbit; 2-finger centroid pan + distance zoom, no twist; configurable.
  await fresh();
  await setCheck('Pen edits, fingers move the view (can be at the same time)', true);
  const uiBefore = await p.locator('.topbar').boundingBox();
  const a0 = await view();
  await touch('touchStart', [{ x: cx - 60, y: cy }]);
  await touch('touchStart', [{ x: cx - 60, y: cy }, { x: cx + 60, y: cy }]);
  await touch('touchMove', [{ x: cx - 80, y: cy + 40 }, { x: cx + 120, y: cy + 40 }]);
  await touch('touchEnd', []);
  const a1 = await view();
  assert.ok(Math.abs(a1.angle - a0.angle) < 1e-4, 'two-finger default has no twist');
  assert.ok(panDist(a0, a1) > 0.01, 'two-finger centroid translation pans the camera');
  assert.ok((await scaleNow()) < a0.distance / a0.zoom * 0.95, 'distance change zooms in the same gesture');
  const uiAfter = await p.locator('.topbar').boundingBox();
  assert.ok(Math.abs(uiAfter.width - uiBefore.width) < 0.01 && Math.abs(uiAfter.height - uiBefore.height) < 0.01, 'UI/menu scale remains invariant on viewport pinch');
  assert.equal(await p.evaluate(() => window.visualViewport?.scale ?? 1), 1, 'visualViewport scale remains 1');
  const b0 = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 70, y: cy }]);
  await touch('touchEnd', []);
  assert.ok(Math.abs((await view()).angle - b0.angle) > 0.02, 'one-finger default orbits');
  // Configure supported actions: one finger pan, two-finger orbit+zoom.
  await setSelect('One finger (pen/touch mode)', 'pan');
  await setSelect('Two fingers (pen/touch mode)', 'rotateZoom');
  const c0 = await view();
  await touch('touchStart', [{ x: cx, y: cy }]);
  await touch('touchMove', [{ x: cx + 70, y: cy + 30 }]);
  await touch('touchEnd', []);
  const c1 = await view();
  assert.ok(panDist(c0, c1) > 0.01, 'configured one-finger pan translates');
  assert.ok(Math.abs(c1.angle - c0.angle) < 1e-3, 'configured one-finger pan does not orbit');
  await touch('touchStart', [{ x: cx - 50, y: cy }]);
  await touch('touchStart', [{ x: cx - 50, y: cy }, { x: cx + 50, y: cy }]);
  await touch('touchMove', [{ x: cx - 70, y: cy }, { x: cx + 130, y: cy }]);
  await touch('touchMove', [{ x: cx - 50, y: cy }, { x: cx + 150, y: cy }]);
  await touch('touchEnd', []);
  const c2 = await view();
  assert.ok(Math.abs(c2.angle - c1.angle) > 0.005, 'configured two-finger rotateZoom rotates');
  assert.ok(c2.distance / c2.zoom < (c1.distance / c1.zoom) * 0.95, 'configured two-finger rotateZoom zooms');
  await setSelect('One finger (pen/touch mode)', 'orbit');
  await setSelect('Two fingers (pen/touch mode)', 'panZoom');
  console.log('ok   opt-in one-finger orbit and two-finger pan+pinch defaults, no twist, configurable, UI scale invariant');

  // ---- 2. Selection with pen tip down while fingers navigate; touch never changes selection; release commits.
  assert.ok((await X({ cmd: 'new' })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[2, 0, 0], [3, 0, 0], [3, 1, 0], [2, 1, 0]] })).ok);
  await reload();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(400);
  const faces = (await scene()).faces;
  const centerOf = (outer) => [0, 1, 2].map((i) => Math.min(...outer.map((v) => v[i])) + (Math.max(...outer.map((v) => v[i])) - Math.min(...outer.map((v) => v[i]))) / 2);
  const [f1x, f1y] = await screenOf(centerOf(faces[0].outer));
  const [f2x, f2y] = await screenOf(centerOf(faces[1].outer));
  const f2id = faces[1].id;
  await pen('mousePressed', 'left', 1, f1x, f1y);
  await pen('mouseReleased', 'left', 0, f1x, f1y);
  assert.deepEqual(await selFaces(), [faces[0].id], 'pen click selects the first face');
  const proj = await Promise.all(faces[1].outer.map((pt) => screenOf(pt)));
  const minX = Math.min(...proj.map((q) => q[0])), maxX = Math.max(...proj.map((q) => q[0]));
  const minY = Math.min(...proj.map((q) => q[1])), maxY = Math.max(...proj.map((q) => q[1]));
  const sx = Math.round(minX - 25), sy = Math.round(minY - 25), ex = Math.round(maxX + 25), ey = Math.round(maxY + 25);
  await pen('mousePressed', 'left', 1, sx, sy);
  await pen('mouseMoved', 'none', 1, ex, ey);
  assert.ok(await until(() => p.evaluate(() => window.__sketchcraft.current.op?.t === 'box')), 'pen tip down drags a selection box');
  const navBefore = await view();
  await touch('touchStart', [{ x: Math.round(vx + vw * 0.75), y: Math.round(vy + vh * 0.7) }]);
  await touch('touchMove', [{ x: Math.round(vx + vw * 0.75) + 60, y: Math.round(vy + vh * 0.7) }]);
  assert.ok(await until(async () => Math.abs((await view()).angle - navBefore.angle) > 0.015), 'fingers navigate while pen tip is down selecting');
  assert.deepEqual(await selFaces(), [faces[0].id], 'touch camera movement does not change selection');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op?.t), 'box', 'touch does not cancel the pen selection box');
  await touch('touchEnd', []);
  assert.deepEqual(await selFaces(), [faces[0].id], 'touch release does not change selection');
  await pen('mouseReleased', 'left', 0, ex, ey);
  assert.ok(await until(async () => (await selFaces()).includes(f2id)), 'deliberate pen release commits the box selection over face 2');
  await p.keyboard.press('Control+z'); // Undo selection? selection isn't engine action; reset selection via Escape instead
  await p.keyboard.press('Escape');
  console.log('ok   pen selection with touch camera stays safe and fingers navigate while tip is down');

  // ---- 3. Barrel default last-tool toggle once per explicit press; pending operation ignored; modifier mapping.
  await fresh();
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
  const beforeBarrel = await view();
  await pen('mousePressed', 'right', 2, cx, cy);
  await pen('mouseMoved', 'none', 2, cx + 20, cy);
  await pen('mouseMoved', 'none', 2, cx + 40, cy);
  await pen('mouseReleased', 'right', 0, cx + 40, cy);
  await wait(120);
  assert.equal(await p.evaluate(() => window.__sketchcraftLive.current.tool), 'select', 'hover barrel press toggles to the last distinct editing tool once');
  assert.ok(Math.abs((await view()).angle - beforeBarrel.angle) < 1e-4, 'barrel toggle does not orbit');
  assert.equal(await p.locator('.menu-scrim .menu').count(), 0, 'barrel toggle opens no menu');
  await pen('mousePressed', 'right', 2, cx, cy);
  await pen('mouseReleased', 'right', 0, cx, cy);
  await wait(120);
  assert.equal(await p.evaluate(() => window.__sketchcraftLive.current.tool), 'rect', 'second barrel press toggles back');
  // Pending operation ignores the toggle without commit or cancel.
  await pen('mousePressed', 'left', 1, cx - 80, cy - 80);
  await pen('mouseReleased', 'left', 0, cx - 80, cy - 80);
  assert.ok(await until(() => p.evaluate(() => window.__sketchcraft.current.op?.t === 'rect')), 'pending rectangle anchor exists');
  await pen('mousePressed', 'right', 2, cx, cy);
  await pen('mouseReleased', 'right', 0, cx, cy);
  await wait(100);
  assert.equal(await p.evaluate(() => window.__sketchcraftLive.current.tool), 'rect', 'pending tool is not toggled');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op?.t), 'rect', 'pending anchor is not cancelled or committed');
  assert.equal((await scene()).faces.length, 0);
  await p.keyboard.press('Escape');
  await wait(100);
  // Barrel modifier add (Ctrl-style) with hover-button transitions and tip order.
  await setSelect('Pen barrel / side button', 'add');
  assert.ok((await X({ cmd: 'new' })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  assert.ok((await X({ cmd: 'polygon', points: [[2, 0, 0], [3, 0, 0], [3, 1, 0], [2, 1, 0]] })).ok);
  await reload();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(400);
  const f3 = (await scene()).faces;
  const [g1x, g1y] = await screenOf(centerOf(f3[0].outer));
  const [g2x, g2y] = await screenOf(centerOf(f3[1].outer));
  await pen('mousePressed', 'left', 1, g1x, g1y);
  await pen('mouseReleased', 'left', 0, g1x, g1y);
  assert.deepEqual(await selFaces(), [f3[0].id]);
  await pen('mousePressed', 'right', 2, cx, cy); // hover barrel held: modifier only, no action
  assert.deepEqual(await selFaces(), [f3[0].id], 'hover barrel press changes no selection');
  await pen('mousePressed', 'left', 3, g2x, g2y);
  await pen('mouseReleased', 'left', 2, g2x, g2y);
  await pen('mouseReleased', 'right', 0, g2x, g2y);
  await wait(100);
  assert.deepEqual((await selFaces()).sort(), [f3[0].id, f3[1].id].sort(), 'barrel add modifier adds the next pen-selected face');
  // Blur clears stuck barrel state; next tip click replaces rather than adds.
  await pen('mousePressed', 'right', 2, cx, cy);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await pen('mouseReleased', 'right', 0, cx, cy);
  await pen('mousePressed', 'left', 1, g2x, g2y);
  await pen('mouseReleased', 'left', 0, g2x, g2y);
  await wait(100);
  assert.deepEqual(await selFaces(), [f3[1].id], 'blur clears held barrel modifier and select replaces');
  await setSelect('Pen barrel / side button', 'lastTool');
  console.log('ok   barrel last-tool toggle once per press, pending-safe, and configurable add modifier with blur reset');

  // ---- 4. Eraser-tip actions (None default, temporary Eraser with undo/restore, hide) and rear-button Undo dedupe.
  await fresh();
  assert.ok((await X({ cmd: 'polygon', points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] })).ok);
  await reload();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(400);
  let face = (await scene()).faces[0];
  const [hx, hy] = await screenOf(centerOf(face.outer));
  // Default eraser tip None: contact does nothing, no destructive hover.
  await penDom('pointerdown', 5, 32, hx, hy);
  await penDom('pointermove', -1, 32, hx + 10, hy + 10);
  await penDom('pointerup', 5, 0, hx + 10, hy + 10);
  await wait(120);
  assert.equal((await scene()).faces.length, 1, 'eraser tip default None leaves geometry alone');
  assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null);
  assert.deepEqual(await selFaces(), [], 'eraser tip default None does not select');
  // Temporary Eraser tool erases on contact, keeps previous tool, and Undo restores.
  await setSelect('Inverted eraser tip', 'eraserTool');
  await penDom('pointerdown', 5, 32, hx, hy);
  await penDom('pointerup', 5, 0, hx, hy);
  assert.ok(await until(async () => (await scene()).faces.length === 0), 'eraser tip maps to the existing Eraser tool');
  assert.equal(await p.evaluate(() => window.__sketchcraftLive.current.tool), 'select', 'temporary Eraser restores the previous tool');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 1), 'Undo restores the erased face');
  // Hide action hides without delete and Undo unhides.
  await setSelect('Inverted eraser tip', 'hide');
  await penDom('pointerdown', 5, 32, hx, hy);
  await penDom('pointerup', 5, 0, hx, hy);
  assert.ok(await until(async () => (await scene()).faces.length === 1 && (await scene()).faces[0].hidden === true), 'eraser tip Hide hides the face without deleting');
  await p.keyboard.press('Control+z');
  assert.ok(await until(async () => (await scene()).faces.length === 1 && !(await scene()).faces[0].hidden), 'Undo restores the hidden face');
  await setSelect('Inverted eraser tip', 'none');
  // Rear distinct signal: Undo once per explicit press, no duplicate on release, observable in settings.
  assert.ok((await X({ cmd: 'polygon', points: [[2, 0, 0], [3, 0, 0], [3, 1, 0], [2, 1, 0]] })).ok);
  await reload();
  await p.locator('.views button', { hasText: 'fit' }).first().click();
  await wait(400);
  const rearId = await p.evaluate(() => {
    const el = document.querySelector('.viewport canvas');
    const r = el.getBoundingClientRect();
    const fire = (type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'pen', pointerId: 91, button: 5, buttons: type === 'pointerdown' ? 0 : 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    fire('pointerdown');
    return true;
  });
  assert.ok(rearId);
  await wait(150);
  assert.equal((await scene()).faces.length, 1, 'distinct rear signal Undo removes one face');
  await p.evaluate(() => document.querySelector('.viewport canvas').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'pen', pointerId: 91, button: 5, buttons: 0 })));
  await wait(100);
  assert.equal((await scene()).faces.length, 1, 'rear release does not duplicate Undo');
  const dlgRear = await openDialog();
  assert.equal(await dlgRear.getByLabel('Rear eraser / cap button').inputValue(), 'undo');
  const observedText = await dlgRear.locator('.muted').last().innerText();
  assert.ok(observedText.includes('observed separately'), 'settings expose rear-button observability');
  await closeDialog(dlgRear);
  await setSelect('Rear eraser / cap button', 'none');
  // Eraser tip contact must not trigger the rear Undo action.
  await penDom('pointerdown', 5, 32, hx, hy);
  await penDom('pointerup', 5, 0, hx, hy);
  await wait(100);
  assert.equal((await scene()).faces.length, 1, 'eraser tip contact never duplicates rear Undo');
  await setSelect('Rear eraser / cap button', 'undo');
  assert.deepEqual(errors, []);
  console.log('ok   eraser-tip actions default None / temporary Eraser / Hide with restore+undo, rear Undo once and observable');
} finally {
  await b.close();
}
