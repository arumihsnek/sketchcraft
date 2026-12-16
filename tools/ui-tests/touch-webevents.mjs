#!/usr/bin/env node
// node tools/ui-tests/run.mjs touch-webevents  (scratch bridge). Native-style TouchEvent-only touchscreen camera
// integration (WebKitGTK path), both-event Chromium dedup, coalesced frames, 1→2→1 re-anchoring, prevention,
// diagnostics lifecycle, missing radius fail-open and separate real-pen + TouchEvent camera workflow.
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
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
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
  const vx = box.x, vy = box.y, vw = box.width, vh = box.height;
  const cx = Math.round(vx + vw * 0.5), cy = Math.round(vy + vh * 0.5);
  const canvasHeight = () => p.evaluate(() => document.querySelector('.viewport canvas').clientHeight);
  const view = () => p.evaluate(() => {
    const { camera, controls } = window.__sketchcraftView.current;
    return { angle: controls.getAzimuthalAngle(), distance: camera.position.distanceTo(controls.target), zoom: camera.zoom, target: controls.target.toArray(), pos: camera.position.toArray() };
  });
  const scaleNow = async () => { const v = await view(); return v.distance / v.zoom; };
  const targetDist = (a, c) => Math.hypot(...a.target.map((v, i) => v - c.target[i]));
  const screenOf = (pt) =>
    p.evaluate(([x, y, z]) => {
      const T = window.__sketchcraftView.current;
      const v = T.camera.position.clone().set(x, y, z).project(T.camera);
      const r = T.renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
    }, pt);

  // Real DOM TouchEvent creation helper: no PointerEvent is fabricated; changedTouches carries the individual
  // contact update shape observed on WebKitGTK, while touches carries the coherent active contact snapshot.
  await p.evaluate(() => {
    window.__fireTouch = (type, touches, changed) => {
      const el = document.querySelector('.viewport canvas');
      const mk = (q) => {
        const init = { identifier: q.id, target: el, clientX: q.x, clientY: q.y, pageX: q.x, pageY: q.y, screenX: q.x, screenY: q.y };
        if (q.rx !== undefined) init.radiusX = q.rx;
        if (q.ry !== undefined) init.radiusY = q.ry;
        if (q.force !== undefined) init.force = q.force;
        return new Touch(init);
      };
      const ts = touches.map(mk);
      const cs = changed.map(mk);
      const ev = new TouchEvent(type, { bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: cs });
      const ok = el.dispatchEvent(ev);
      return { ok, defaultPrevented: ev.defaultPrevented, handled: ev.__sketchcraftHandled ?? null };
    };
  });
  const fireTouch = (type, touches, changed = touches) => p.evaluate(([type, touches, changed]) => window.__fireTouch(type, touches, changed), [type, touches, changed]);
  const clearDiag = () => p.evaluate(() => window.__inputDiagClear?.());
  const diag = async () => {
    const raw = await p.evaluate(() => window.__inputDiagExport?.() ?? "");
    const lines = raw.trim().split("\n").filter(Boolean);
    return { meta: JSON.parse(lines[0] || "{}"), lines };
  };

  const openDialog = async () => {
    await p.getByRole('menuitem', { name: 'View', exact: true }).click();
    await p.getByRole('menuitem', { name: 'Scroll wheel' }).hover();
    await p.getByRole('menuitem', { name: 'Customize…' }).click();
    const dlg = p.getByRole('dialog', { name: 'Mouse, trackpad & pen/touch' });
    await dlg.waitFor();
    return dlg;
  };
  {
    const dlg = await openDialog();
    for (const label of ['Pen edits, fingers move the view (can be at the same time)', 'Show input diagnostic overlay']) {
      const cb = dlg.getByLabel(label);
      if (!(await cb.isChecked())) await cb.check();
    }
    await dlg.getByRole('button', { name: 'Close' }).click();
  }
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => window.__sketchcraftLive?.current.scene && window.__sketchcraftView?.current);
    await p.evaluate(() => {
      window.__fireTouch = (type, touches, changed) => {
        const el = document.querySelector('.viewport canvas');
        const mk = (q) => {
          const init = { identifier: q.id, target: el, clientX: q.x, clientY: q.y, pageX: q.x, pageY: q.y, screenX: q.x, screenY: q.y };
          if (q.rx !== undefined) init.radiusX = q.rx;
          if (q.ry !== undefined) init.radiusY = q.ry;
          if (q.force !== undefined) init.force = q.force;
          return new Touch(init);
        };
        const ts = touches.map(mk);
        const cs = changed.map(mk);
        const ev = new TouchEvent(type, { bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: cs });
        const ok = el.dispatchEvent(ev);
        return { ok, defaultPrevented: ev.defaultPrevented, handled: ev.__sketchcraftHandled ?? null };
      };
    });
  };
  const fresh = async (iso = true) => {
    assert.ok((await X({ cmd: 'new' })).ok);
    await reload();
    if (iso) {
      await p.locator('.views button', { hasText: 'Iso' }).first().click();
      await wait(300);
    }
    await clearDiag();
  };

  // ---- 1. TouchEvent-only one-finger orbit, canvas prevention, diagnostics path/build/lifecycle.
  await fresh();
  {
    const h = await canvasHeight();
    const v0 = await view();
    const a = await fireTouch('touchstart', [{ id: 1, x: cx, y: cy }]);
    assert.equal(a.ok, false, 'touchstart default is prevented at the real canvas target');
    assert.equal(a.defaultPrevented, true);
    assert.equal(a.handled.path, 'touch-events');
    assert.equal(a.handled.handler, 'touch-camera');
    assert.equal(a.handled.preventedInHandler, true);
    await wait(150);
    assert.ok((await p.locator('[data-testid="diag-input"]').innerText()).includes('path=touch-events'), 'diagnostic overlay shows the chosen TouchEvent path');
    const m = await fireTouch('touchmove', [{ id: 1, x: cx + 80, y: cy }], [{ id: 1, x: cx + 80, y: cy }]);
    assert.equal(m.defaultPrevented, true);
    assert.equal(m.handled.mode, 'one');
    const e = await fireTouch('touchend', [], [{ id: 1, x: cx + 80, y: cy }]);
    assert.equal(e.defaultPrevented, true);
    await wait(50);
    const v1 = await view();
    const expected = (2 * Math.PI * 80) / h;
    assert.ok(Math.abs(Math.abs(norm(v1.angle - v0.angle)) - expected) < 0.03, 'TouchEvent-only one finger applies exactly one CSS-pixel orbit');
    assert.ok(Math.abs(v1.distance - v0.distance) < 1e-4, 'orbit does not change distance');
    assert.equal((await scene()).faces.length, 0, 'touch camera issues no geometry command');
    assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null);
    const { meta } = await diag();
    assert.equal(meta.build.version, '0.3.20');
    assert.equal(meta.build.build === '' || typeof meta.build.build === 'string', true);
    assert.equal(meta.input.path, 'touch-events');
    assert.equal(meta.input.effectivePrefs.penTouchBimanual, true);
    assert.equal(meta.input.effectivePrefs.penTouchOne, 'orbit');
    assert.equal(meta.input.effectivePrefs.penTouchTwo, 'panZoom');
    assert.equal(meta.counts.touchstart, 1);
    assert.equal(meta.counts.touchmove, 1);
    assert.equal(meta.counts.touchend, 1);
    assert.equal(meta.counts.pointerdown ?? 0, 0, 'synthetic TouchEvent-only path produces no fabricated pointer events');
    const start = meta.lifecycle.find((x) => x.kind === 'touchstart');
    const end = meta.lifecycle.find((x) => x.kind === 'touchend');
    assert.ok(start && end, 'lifecycle keeps touchstart/touchend');
    assert.equal(start.preventedInHandler, true);
    assert.equal(start.preventedAfter, true);
    assert.equal(start.path, 'touch-events');
    assert.equal(start.handled.handler, 'touch-camera');
    assert.equal(end.preventedAfter, true);
    assert.ok(meta.input.touchGesture.frames >= 1);
    assert.ok(meta.input.touchGesture.lastCameraDelta.dAz !== 0);
  }
  console.log('ok   TouchEvent-only one finger orbit, real prevention, diagnostics path/build/lifecycle');

  // ---- 2. Two-finger centroid pan + pinch ratio zoom simultaneously, no twist, coalesced frame, alternating changedTouches.
  await fresh();
  {
    const h = await canvasHeight();
    const v0 = await view();
    const s0 = await scaleNow();
    const y = cy;
    const start1 = { id: 1, x: cx - 100, y };
    const start2 = { id: 2, x: cx + 100, y };
    const end1 = { id: 1, x: cx - 110, y: y + 20 };
    const end2 = { id: 2, x: cx + 190, y: y + 20 };
    // Four individual-changedTouches touchmoves in one JS task, then two touchend events.
    const res = await p.evaluate(([s1, s2, e1, e2]) => {
      const out = [];
      out.push(window.__fireTouch('touchstart', [s1], [s1]));
      out.push(window.__fireTouch('touchstart', [s1, s2], [s2]));
      for (let i = 1; i <= 4; i++) {
        const u = i / 4;
        const p1 = { id: 1, x: s1.x + (e1.x - s1.x) * u, y: s1.y + (e1.y - s1.y) * u };
        const p2 = { id: 2, x: s2.x + (e2.x - s2.x) * u, y: s2.y + (e2.y - s2.y) * u };
        if (i % 2 === 1) out.push(window.__fireTouch('touchmove', [p1, s2], [p1]));
        else out.push(window.__fireTouch('touchmove', [p1, p2], [p2]));
      }
      out.push(window.__fireTouch('touchend', [e1], [e2]));
      out.push(window.__fireTouch('touchend', [], [e1]));
      return out;
    }, [start1, start2, end1, end2]);
    for (const r of res) assert.equal(r.defaultPrevented, true);
    await wait(60);
    const v1 = await view();
    const s1 = await scaleNow();
    assert.ok(Math.abs(norm(v1.angle - v0.angle)) < 1e-4, 'default pan+pinch has no twist');
    assert.ok(targetDist(v0, v1) > 0.05, 'two-finger centroid translation pans the camera');
    const expectedZoom = Math.hypot(200, 0) / Math.hypot(300, 0);
    assert.ok(Math.abs(s1 / s0 - expectedZoom) < 0.08, `pinch ratio zooms by CSS-pixel distance ratio (${(s1 / s0).toFixed(3)} vs ${expectedZoom.toFixed(3)})`);
    assert.equal((await scene()).faces.length, 0);
    const { meta } = await diag();
    assert.equal(meta.input.touchGesture.frames, 1, 'multiple alternating touchmoves coalesce into one camera frame');
    assert.equal(meta.input.touchGesture.moves, 4);
    assert.equal(meta.input.touchGesture.pending.panX, 0);
    assert.equal(meta.input.touchGesture.pending.zoom, 1);
    assert.ok(meta.input.touchGesture.lastCameraDelta.dTarget.some((n) => Math.abs(n) > 1e-4));
    assert.ok(Math.abs(meta.input.touchGesture.lastCameraDelta.dAz) < 1e-6);
    assert.notEqual(meta.input.touchGesture.lastCameraDelta.dDist, 0);
    assert.ok(h > 100);
  }
  console.log('ok   two-finger centroid pan + pinch zoom simultaneously, no twist, alternating changedTouches coalesced');

  // ---- 3. 1→2→1 transitions re-anchor with no camera jump; cancel resets without stuck movement.
  await fresh();
  {
    const h = await canvasHeight();
    const p1 = { id: 1, x: cx, y: cy };
    await fireTouch('touchstart', [p1]);
    await fireTouch('touchmove', [{ id: 1, x: cx + 40, y: cy }], [{ id: 1, x: cx + 40, y: cy }]);
    await wait(50);
    const v1 = await view();
    assert.ok(Math.abs(v1.angle - (await view()).angle) < 1e-9);
    // add second finger: re-anchor, no jump
    const p2 = { id: 2, x: cx + 140, y: cy };
    await fireTouch('touchstart', [{ id: 1, x: cx + 40, y: cy }, p2], [p2]);
    await wait(50);
    const v2 = await view();
    assert.ok(Math.abs(v2.angle - v1.angle) < 1e-6 && Math.abs(v2.distance - v1.distance) < 1e-6, 'adding a second finger causes no camera jump');
    // move both via individual changed contacts: pan/zoom without twist
    const m1 = { id: 1, x: cx + 30, y: cy };
    const m2 = { id: 2, x: cx + 150, y: cy };
    await fireTouch('touchmove', [m1, p2], [m1]);
    await fireTouch('touchmove', [m1, { id: 2, x: cx + 170, y: cy }], [{ id: 2, x: cx + 170, y: cy }]);
    await wait(50);
    const v3 = await view();
    assert.ok(targetDist(v2, v3) > 0.01 || Math.abs(v3.distance - v2.distance) > 1e-4);
    assert.ok(Math.abs(norm(v3.angle - v2.angle)) < 1e-5, 'panZoom transition has no twist');
    // remove second finger: remaining contact re-anchored at its current spot, no jump
    await fireTouch('touchend', [{ id: 1, x: cx + 30, y: cy }], [{ id: 2, x: cx + 170, y: cy }]);
    await wait(50);
    const v4 = await view();
    assert.ok(Math.abs(v4.angle - v3.angle) < 1e-6 && Math.abs(v4.distance - v3.distance) < 1e-6, 'lifting one finger causes no camera jump');
    // continue with remaining finger: orbit from the remaining contact, no jump to old anchor
    await fireTouch('touchmove', [{ id: 1, x: cx + 60, y: cy }], [{ id: 1, x: cx + 60, y: cy }]);
    await wait(50);
    const v5 = await view();
    assert.ok(Math.abs(norm(v5.angle - v4.angle)) > 0.01, 'remaining finger continues orbiting after 2→1');
    const expected = (2 * Math.PI * 30) / h;
    assert.ok(Math.abs(Math.abs(norm(v5.angle - v4.angle)) - expected) < 0.03);
    // cancel resets active state and does not schedule a stuck frame
    await fireTouch('touchmove', [{ id: 1, x: cx + 90, y: cy }], [{ id: 1, x: cx + 90, y: cy }]);
    const c = await fireTouch('touchcancel', [], [{ id: 1, x: cx + 90, y: cy }]);
    assert.equal(c.defaultPrevented, true);
    await wait(60);
    const v6 = await view();
    const { meta } = await diag();
    assert.equal(meta.input.touchGesture.mode, 'idle');
    assert.deepEqual(meta.input.touchGesture.activeIds, []);
    assert.deepEqual(meta.input.acceptedTouches, []);
    assert.equal(meta.input.touchGesture.cancels >= 1, true);
    assert.ok(Number.isFinite(v6.angle));
    // fresh contact works after cancel
    await fireTouch('touchstart', [{ id: 7, x: cx, y: cy }]);
    await fireTouch('touchmove', [{ id: 7, x: cx + 30, y: cy }], [{ id: 7, x: cx + 30, y: cy }]);
    await fireTouch('touchend', [], [{ id: 7, x: cx + 30, y: cy }]);
    await wait(50);
    const v7 = await view();
    assert.ok(Math.abs(norm(v7.angle - v6.angle)) > 0.005, 'fresh touch works after cancel');
    // release outside the canvas: the active window touch listener handles it and resets state
    await fireTouch('touchstart', [{ id: 9, x: cx, y: cy }]);
    await fireTouch('touchmove', [{ id: 9, x: cx + 20, y: cy }], [{ id: 9, x: cx + 20, y: cy }]);
    await p.evaluate(([cx, cy]) => {
      const body = document.body;
      const mk = (id, x, y) => new Touch({ identifier: id, target: body, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y });
      const ev = new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [mk(9, cx + 20, cy)] });
      body.dispatchEvent(ev);
    }, [cx, cy]);
    await wait(60);
    const afterOutside = (await diag()).meta.input;
    assert.equal(afterOutside.touchGesture.mode, 'idle');
    assert.deepEqual(afterOutside.touchGesture.activeIds, []);
    assert.equal(afterOutside.touchGesture.ends >= 1, true);
    // blur resets an active gesture without leaving pending/stuck camera motion
    await fireTouch('touchstart', [{ id: 10, x: cx, y: cy }]);
    await fireTouch('touchmove', [{ id: 10, x: cx + 25, y: cy }], [{ id: 10, x: cx + 25, y: cy }]);
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await wait(60);
    const afterBlur = (await diag()).meta.input;
    assert.equal(afterBlur.touchGesture.mode, 'idle');
    assert.deepEqual(afterBlur.touchGesture.activeIds, []);
    assert.equal(afterBlur.touchGesture.pending.panX, 0);
  }
  console.log('ok   1→2→1 stable identifiers re-anchor without jumps; cancel/outside release/blur reset without stuck motion');

  // ---- 4. Missing radius/force geometry fails open; pen context does not reject geometry-free touches.
  await fresh();
  {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', pointerType: 'pen', button: 'none', buttons: 0, x: cx - 100, y: cy - 80, tiltX: 25, tiltY: 20 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', pointerType: 'pen', button: 'none', buttons: 0, x: cx - 99, y: cy - 80, tiltX: 25, tiltY: 20 });
    await clearDiag();
    const v0 = await view();
    const q = { id: 11, x: cx, y: cy }; // no rx/ry/force
    const s = await fireTouch('touchstart', [q]);
    assert.equal(s.handled.activeIds.length, 1);
    await fireTouch('touchmove', [{ id: 11, x: cx + 50, y: cy }], [{ id: 11, x: cx + 50, y: cy }]);
    await fireTouch('touchend', [], [{ id: 11, x: cx + 50, y: cy }]);
    await wait(50);
    const v1 = await view();
    assert.ok(Math.abs(norm(v1.angle - v0.angle)) > 0.01, 'missing touch geometry fails open and still orbits');
    const { meta } = await diag();
    assert.equal(meta.input.touchGesture.rejected, 0, 'no palm rejection when radius/force geometry is absent');
  }
  console.log('ok   missing radius/force geometry fails open (no palm rejection without evidence)');

  // ---- 5. Both-event dedup with trusted CDP touch (TouchEvent + touch PointerEvents in Chromium).
  await fresh();
  {
    const h = await canvasHeight();
    const v0 = await view();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x: cx, y: cy, radiusX: 20, radiusY: 18, force: 0.5 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: cx + 70, y: cy, radiusX: 20, radiusY: 18, force: 0.5 }] });
    await wait(30);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(60);
    const v1 = await view();
    const expected = (2 * Math.PI * 70) / h;
    assert.ok(Math.abs(Math.abs(norm(v1.angle - v0.angle)) - expected) < 0.04, 'both-event engine produces one camera delta, not duplicated pointer+touch');
    assert.equal((await scene()).faces.length, 0);
    assert.equal(await p.evaluate(() => window.__sketchcraftView.current.controls._pointers.length), 0, 'touch pointers stay out of OrbitControls');
    const { meta } = await diag();
    assert.equal(meta.input.path, 'touch-events');
    assert.ok(meta.input.touchGesture.suppressedPointerTouch >= 1, 'duplicate touch PointerEvents were suppressed');
    assert.equal(meta.counts.touchstart >= 1, true);
    assert.ok(meta.input.touchGesture.frames >= 1);
  }
  // Compatibility mouse/wheel events marked as touch-generated are ignored (no accidental hover/click/camera).
  await clearDiag();
  const compatBefore = (await diag()).meta.input.touchGesture;
  {
    const v0 = await view();
    const res = await p.evaluate(() => {
      const el = document.querySelector('.viewport canvas');
      const r = el.getBoundingClientRect();
      const fire = (type, button, buttons) => {
        const e = new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', pointerId: 1, isPrimary: true, button, buttons, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
        Object.defineProperty(e, 'sourceCapabilities', { value: { firesTouchEvents: true } });
        el.dispatchEvent(e);
      };
      fire('pointerdown', 0, 1);
      fire('pointermove', -1, 1);
      fire('pointerup', 0, 0);
      const w = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -120, deltaMode: 0, ctrlKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
      Object.defineProperty(w, 'sourceCapabilities', { value: { firesTouchEvents: true } });
      const wheelNotPrevented = el.dispatchEvent(w);
      return { wheelNotPrevented };
    });
    assert.equal(res.wheelNotPrevented, false, 'compat wheel default is prevented');
    await wait(50);
    const v1 = await view();
    assert.ok(Math.abs(v1.angle - v0.angle) < 1e-6 && Math.abs(v1.distance - v0.distance) < 1e-6, 'compat mouse/wheel events do not move the camera');
    assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null, 'compat mouse click starts no tool operation');
    const { meta } = await diag();
    assert.ok(meta.input.touchGesture.suppressedCompatMouse >= compatBefore.suppressedCompatMouse + 3, 'compat mouse pointer events were suppressed');
    assert.equal(meta.counts.pointerdown >= 1, true);
    assert.equal(meta.input.touchGesture.frames, compatBefore.frames);
  }
  console.log('ok   both TouchEvent + PointerEvent dedup and touch-generated compat mouse/wheel suppression');

  // ---- 6. Ring buffer keeps concise start/end lifecycle even after thousands of touchmove events.
  await fresh();
  {
    const start = { id: 3, x: cx, y: cy };
    const res = await p.evaluate(([start]) => {
      const out = [];
      out.push(window.__fireTouch('touchstart', [start], [start]));
      for (let i = 0; i < 4050; i++) out.push(window.__fireTouch('touchmove', [start], [start]));
      out.push(window.__fireTouch('touchend', [], [start]));
      return { ok: out.every((x) => x.defaultPrevented), count: out.length };
    }, [start]);
    assert.equal(res.ok, true);
    await wait(60);
    const { meta, lines } = await diag();
    assert.equal(meta.counts.touchstart, 1);
    assert.equal(meta.counts.touchmove, 4050);
    assert.equal(meta.counts.touchend, 1);
    assert.equal(lines.length, 4001, 'ring buffer remains 4000 events plus meta');
    const st = meta.lifecycle.find((x) => x.kind === 'touchstart');
    const en = meta.lifecycle.find((x) => x.kind === 'touchend');
    assert.ok(st && en, 'start/end lifecycle entries survive ring-buffer truncation');
    assert.equal(st.path, 'touch-events');
    assert.equal(st.preventedInHandler, true);
    assert.equal(st.preventedAfter, true);
    assert.equal(en.preventedAfter, true);
  }
  console.log('ok   concise start/end lifecycle survives 4000-event ring-buffer truncation with prevention evidence');

  // ---- 7. Real pen tool + TouchEvent-only finger camera separately: anchor/reproject/commit, no touch tool/undo.
  await fresh();
  {
    await p.keyboard.press('r');
    await p.waitForFunction(() => window.__sketchcraftLive.current.tool === 'rect');
    const [p0x, p0y] = await screenOf([0, 0, 0]);
    const [p1x, p1y] = await screenOf([1, 1, 0]);
    const pen = (type, button, buttons, x, y) =>
      cdp.send('Input.dispatchMouseEvent', { type, pointerType: 'pen', button, buttons, x, y, clickCount: 1, force: buttons ? 0.5 : 0, tiltX: 25, tiltY: 20 });
    await pen('mouseMoved', 'none', 0, p0x, p0y);
    await pen('mouseMoved', 'none', 0, p0x + 1, p0y);
    await pen('mousePressed', 'left', 1, p0x, p0y);
    await pen('mouseMoved', 'none', 1, p1x, p1y);
    assert.ok(await until(() => p.evaluate(() => window.__sketchcraft.current.op?.t === 'rect')), 'real pen starts a rectangle');
    const opBefore = await p.evaluate(() => { const o = window.__sketchcraft.current.op; return { p0: Array.from(o.p0), a: o.a, b: o.b }; });
    // TouchEvent-only one-finger orbit while the real pen tip stays down.
    const t0 = { id: 21, x: cx + vw * 0.25, y: cy };
    await fireTouch('touchstart', [t0]);
    await fireTouch('touchmove', [{ id: 21, x: cx + vw * 0.25 + 60, y: cy }], [{ id: 21, x: cx + vw * 0.25 + 60, y: cy }]);
    await fireTouch('touchend', [], [{ id: 21, x: cx + vw * 0.25 + 60, y: cy }]);
    await wait(60);
    const opAfterOrbit = await p.evaluate(() => { const o = window.__sketchcraft.current.op; return { p0: Array.from(o?.p0 ?? []), a: o?.a ?? 0, b: o?.b ?? 0 }; });
    assert.deepEqual(opAfterOrbit.p0, opBefore.p0, 'pen world anchor survives TouchEvent finger orbit');
    assert.ok(Math.abs(opAfterOrbit.a - opBefore.a) + Math.abs(opAfterOrbit.b - opBefore.b) > 1e-4, 'pen preview reprojects after TouchEvent camera orbit');
    assert.equal((await scene()).faces.length, 0, 'TouchEvent gesture commits no geometry');
    // Pen continues after the camera moved, then confirms deliberately.
    const [q1x, q1y] = await screenOf([1, 1, 0]);
    await pen('mouseMoved', 'none', 1, q1x, q1y);
    await wait(60);
    const opAfter = await p.evaluate(() => { const o = window.__sketchcraft.current.op; return { p0: Array.from(o?.p0 ?? []), a: o?.a ?? 0, b: o?.b ?? 0 }; });
    assert.deepEqual(opAfter.p0, opBefore.p0, 'pen world anchor survives continued pen move');
    assert.ok(Math.abs(opAfter.a) > 0.1 && Math.abs(opAfter.b) > 0.1, 'continued pen move gives non-degenerate preview');
    await pen('mouseReleased', 'left', 0, q1x, q1y);
    assert.ok(await until(async () => (await scene()).faces.length === 1), 'deliberate real pen release commits once after TouchEvent navigation');
    assert.equal(await p.evaluate(() => window.__sketchcraft.current.op), null);
    await p.keyboard.press('Control+z');
    assert.ok(await until(async () => (await scene()).faces.length === 0), 'one Undo removes the pen rectangle');
  }
  console.log('ok   real pen tool + TouchEvent-only finger camera separate: anchor/reproject/commit/undo');
  assert.deepEqual(errors, []);
  console.log('ok   touch-webevents (all groups)');
} finally {
  await b.close();
}
