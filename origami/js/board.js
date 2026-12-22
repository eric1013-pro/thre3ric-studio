// 작업대: 종이를 그리고, 손으로 끄는 동작을 접기로 바꾼다.
// host가 알려주는 것: state, shown, paper, tool, step, openOps, busy, twin(함께 접을 맞은편), goal(맞출 모양), box(늘 보일 범위)
// 받아가는 것: drop, commit, touch, zoomed
(root => {
  const { geom: G, fold: F, snap, guide, marks: M, paper: P } = root.Ori;
  const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
  const ease = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2;

  root.Ori.board = (canvas, host) => {
    const ctx = canvas.getContext('2d');
    const cam = { x: 0, y: 0, s: 0 };
    let W = 1, H = 1, dpr = 1, raf = 0, drag = null, motion = null, tease = false, bits = [];
    let pinch = null, pan = null;
    const look = { k: 1, x: 0, y: 0 }, hands = new Map();      // 손으로 키운 배율과 옮긴 거리
    const tweens = new Set();

    // ── 화면과 종이 좌표
    const fromMiddle = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - W / 2, e.clientY - r.top - H / 2]; };
    const toPaper = e => { const [x, y] = fromMiddle(e); return [x / cam.s + cam.x, y / cam.s + cam.y]; };
    function fit() {
      const b = { ...(host.box?.() ?? P.extent(host.shown())) };
      // 따라 접을 때는 화살표가 닿는 곳까지 화면에 들어오게 한다
      for (const op of host.openOps()) if (op.line) {
        const [x, y] = guide.target(op);
        b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      }
      const w = b.x1 - b.x0, h = b.y1 - b.y0;
      const base = Math.min(W, H) * .84 / Math.SQRT2;
      return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, s: Math.max(40, Math.min(W * .8 / w, H * .8 / h, base * 1.75)), w, h };
    }
    function aim() { const f = fit(); return { x: f.x + look.x, y: f.y + look.y, s: f.s * look.k }; }
    // 화면의 한 점 아래에 있던 종이 자리를 그대로 둔 채 키우고 줄인다
    function zoom(k, spot, p) {
      const f = fit(), was = look.k, hold = (v, m) => Math.max(-m, Math.min(m, v));
      look.k = Math.max(1, Math.min(6, k));
      const s = f.s * look.k, free = look.k > 1.01;
      look.x = free ? hold(p[0] - spot[0] / s - f.x, f.w / 2) : 0; look.y = free ? hold(p[1] - spot[1] / s - f.y, f.h / 2) : 0;
      if (free) Object.assign(cam, aim());
      if ((was > 1.01) !== free) host.zoomed?.(free);
      wake();
    }
    function unzoom() { zoom(1, [0, 0], [0, 0]); }
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(root.devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (drag) cancel();
      Object.assign(cam, aim()); paint(performance.now()); wake();
    }

    // ── 움직임
    function tween(ms, step) {
      if (calm.matches || document.hidden) { step(1); wake(); return Promise.resolve(); }
      return new Promise(done => { tweens.add({ t0: performance.now(), ms, step, done }); wake(); });
    }
    function wake() { if (!root.document.documentElement.classList.contains('veil')) raf ||= requestAnimationFrame(tick); }
    root.addEventListener?.('unveil', wake);
    function tick(now) {
      raf = 0;
      for (const t of [...tweens]) {
        const k = Math.max(0, Math.min(1, (now - t.t0) / t.ms));
        t.step(ease(k));
        if (k === 1) { tweens.delete(t); t.done(); }
      }
      let moving = tweens.size > 0;
      if (!drag && !motion) {
        const a = aim(), k = calm.matches ? 1 : .16;
        for (const c of ['x', 'y', 's']) {
          const d = a[c] - cam[c];
          if (Math.abs(d) * (c === 's' ? 1 : cam.s) > .3) { cam[c] += d * k; moving = true; } else cam[c] = a[c];
        }
      }
      bits = bits.filter(b => now - b.t0 < b.life);
      paint(now);
      if (moving || bits.length || (!calm.matches && !drag && (tease || host.step()))) wake();
    }

    // ── 그리기
    function paint(now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const s = cam.s * dpr, px = 1 / cam.s;
      ctx.setTransform(s, 0, 0, s, canvas.width / 2 - cam.x * s, canvas.height / 2 - cam.y * s);
      let { state, decor } = host.shown();
      const opt = { px, dpr }, paper = host.paper();
      const live = drag ?? motion;
      if (live?.preview) state = live.preview;
      else if (tease && !live) state = teaser(now) ?? state;
      ctx.save();
      if (motion?.turn) { const m = G.rotation(motion.turn, motion.c); ctx.transform(...m); }
      if (motion?.flip != null) {
        const k = Math.cos(motion.flip * Math.PI);
        ctx.transform(Math.abs(k) < .02 ? .02 : Math.abs(k), 0, 0, 1, motion.c[0] * (1 - Math.max(.02, Math.abs(k))), 0);
        if (k < 0) state = motion.after;
      }
      P.decorate(ctx, decor, paper, true);
      P.draw(ctx, state, paper, opt);
      P.decorate(ctx, decor, paper, false);
      ctx.restore();
      if (live?.op && live.dir !== 'front') ghost(live.op, px);
      if (live?.line) M.crease(ctx, live.line, host.state(), live.dir, px, .55);
      const goal = host.goal?.(); if (goal) aimFor(goal, px);
      if (drag?.near) dots(px);
      const step = host.step();
      if (step && !motion && !drag?.preview) hint(step, px, now);
      if (bits.length) confetti(now);
    }

    function teaser(now) {
      const st = host.state(), b = F.bbox(st), v = st[0].poly.reduce((a, p) => p[1] - p[0] > a[1] - a[0] ? p : a);
      const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], k = .27 + (calm.matches ? 0 : Math.sin(now / 620) * .035);
      const next = F.applyOp(st, { t: 'fold', line: G.bisector(v, G.lerp(v, c, k)), grab: v, n: 1, dir: 'front' });
      return next === st ? null : next;
    }

    // 도전에서 맞춰야 할 모양의 테두리
    function aimFor(path, px) {
      ctx.save(); ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(16,40,46,.55)'; ctx.lineWidth = 6 * px; ctx.stroke(path);
      ctx.strokeStyle = '#fffdf2'; ctx.lineWidth = 3 * px; ctx.setLineDash([9 * px, 6 * px]); ctx.stroke(path); ctx.restore();
    }

    // 뒤나 겹 사이로 들어가는 조각을 비춰 준다
    function ghost(op, px) {
      ctx.save(); ctx.beginPath();
      for (const poly of F.landing(host.state(), op)) { poly.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); }
      ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill();
      ctx.setLineDash([5 * px, 4 * px]); ctx.lineWidth = 1.3 * px; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke(); ctx.restore();
    }

    function dots(px) {
      for (const p of drag.near) {
        const on = drag.snapped === p;
        ctx.beginPath(); ctx.arc(p.p[0], p.p[1], (on ? 8 : 3.6) * px, 0, 7);
        ctx.fillStyle = on ? 'rgba(207,47,26,.9)' : 'rgba(30,30,40,.42)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6 * px; ctx.stroke();
      }
    }

    function hint(op, px, now) {
      if (!op.line) return;
      const st = host.state();
      M.crease(ctx, op.line, st, op.dir, px, .9, M.moving(st, op));
      M.arrow(ctx, op, [cam.x, cam.y], px, calm.matches ? .4 : (now / 1300) % 1);
    }

    function confetti(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const b of bits) {
        const t = (now - b.t0) / 1000;
        if (t < 0) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, (b.life / 1000 - t) * 2);
        ctx.translate(b.x + Math.sin(t * 3 + b.p) * 22, b.y + t * b.v); ctx.rotate(b.p + t * b.w); ctx.scale(1, Math.cos(t * 5 + b.p));
        ctx.fillStyle = b.c; ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2); ctx.restore();
      }
    }

    // ── 잡기
    function findGrab(p) {
      const st = host.state(), r = px => px / cam.s;
      let best = null;
      for (const op of host.openOps()) if (op.line) {
        const d = G.dist(p, op.grab);
        if (d < r(46) && d < (best?.d ?? Infinity)) best = { p: op.grab, d };
      }
      if (best) return best.p;
      const hidden = (q, i) => st.some((f, j) => j > i && G.contains(f.poly, q, -1e-3));
      st.forEach((f, i) => f.poly.forEach(v => {
        const d = G.dist(p, v);
        if (d < r(30) && d < (best?.d ?? Infinity) && !hidden(v, i)) best = { p: v, d };
      }));
      if (best) return best.p;
      st.forEach((f, i) => f.poly.forEach((q, k) => {
        const a = f.poly.at(k - 1), l = G.dist(a, q);
        if (l < 1e-6) return;
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (q[0] - a[0]) + (p[1] - a[1]) * (q[1] - a[1])) / (l * l)));
        const e = G.lerp(a, q, t), d = G.dist(p, e);
        if (d < r(20) && d < (best?.d ?? Infinity) && !hidden(e, i)) best = { p: e, d };
      }));
      return best?.p ?? (st.some(f => G.contains(f.poly, p)) ? p : null);
    }

    function bend(d, at, line) {
      const st = host.state();
      d.preview = d.line = d.op = null;
      if (G.dist(d.grab, at) * cam.s < 7) return;
      const op = { t: 'fold', line: line ?? G.bisector(d.grab, at), grab: d.grab, n: d.n, dir: d.dir };
      const next = F.applyOp(st, op);
      const twin = next !== st && d.t === 'fold' ? host.twin?.(op) : null;
      if (next !== st) { d.preview = twin ? F.applyOp(next, twin) : next; d.line = op.line; d.op = { ...op, t: d.t }; }
    }

    // 두 손가락 사이의 거리와 가운데
    const spread = () => { const [a, b] = [...hands.values()]; return { gap: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), at: G.mid(a, b) }; };
    const startPinch = () => { pinch = null; if (hands.size === 2 && !motion) { const s = spread(); pinch = { k: look.k, gap: s.gap, p: under(s.at) }; } };
    const under = q => [q[0] / cam.s + cam.x, q[1] / cam.s + cam.y];
    canvas.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      hands.set(e.pointerId, fromMiddle(e));
      if (hands.size > 1) {
        // 첫 손가락이 종이를 잡았더라도 접지 않고 바로 확대로 넘어간다
        if (drag) { tease = drag.wasTease; drag = null; canvas.classList.remove('held'); wake(); }
        pan = null;
        startPinch();
        return;
      }
      if (motion) return;
      const p = toPaper(e), grab = host.busy() ? null : findGrab(p);
      if (!grab) { if (look.k > 1.01) pan = p; try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } return; }
      const wasTease = tease;
      tease = false;
      const tool = host.tool(), ops = host.openOps().filter(o => o.line);
      // 학의 목과 꼬리처럼 잡는 점이 붙어 있으면 모두 후보로 두고, 끄는 방향을 보고 고른다
      const alts = ops.filter(o => G.dist(o.grab, p) < 46 / cam.s);
      const marks = ops.length
        ? alts.map(o => ({ p: guide.target(o), line: o.line, w: 0, grab: o.grab }))
        : snap.targets(host.state(), grab);
      drag = { id: e.pointerId, grab, off: G.sub(grab, p), at: grab, marks, guided: ops.length > 0, wasTease, ...tool };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
      canvas.classList.add('held'); host.touch(); e.preventDefault(); wake();
    });

    canvas.addEventListener('pointermove', e => {
      if (hands.has(e.pointerId)) hands.set(e.pointerId, fromMiddle(e));
      if (pinch && hands.size === 2) { const s = spread(); zoom(pinch.k * s.gap / pinch.gap, s.at, pinch.p); return; }
      if (pan) { zoom(look.k, fromMiddle(e), pan); return; }
      if (!drag) { canvas.style.cursor = !motion && !host.busy() && findGrab(toPaper(e)) ? 'grab' : ''; return; }
      if (e.pointerId !== drag.id) return;
      const p = toPaper(e), at = [p[0] + drag.off[0], p[1] + drag.off[1]], r = px => px / cam.s;
      const reach = drag.guided ? 42 : 15;
      if (drag.guided && drag.marks.length) drag.grab = drag.marks.reduce((a, m) => G.dist(m.p, at) < G.dist(a.p, at) ? m : a).grab;
      let best = null, bestD = Infinity;
      drag.near = drag.marks.filter(m => G.dist(m.p, at) < r(drag.guided ? 400 : 60));
      for (const m of drag.near) {
        const d = G.dist(m.p, at) + r(m.w * 4);
        if (d < r(reach) && d < bestD) { best = m; bestD = d; }
      }
      if (drag.near.length > 14) drag.near = drag.near.filter(m => m === best || m.w < 2);
      drag.snapped = best;
      drag.at = best ? best.p : at;
      bend(drag, drag.at, best?.line);
      wake();
    });

    async function settle(d, from, to, ms) {
      motion = { grab: d.grab, n: d.n, dir: d.dir, t: d.t };
      await tween(ms, k => { if (motion) bend(motion, G.lerp(from, to, k)); });
    }
    async function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, op = d.op;
      drag = null; canvas.classList.remove('held');
      if (!op) { tease = d.wasTease; wake(); return; }
      const final = host.drop(op);
      if (!final) { await settle(d, d.at, d.grab, 260); motion = null; wake(); return; }
      const to = guide.target(final), base = host.state();
      await settle({ ...d, ...final }, G.dist(final.grab, d.grab) < 1e-6 ? d.at : to, to, 110);
      if (final.t === 'crease') await settle({ ...d, ...final }, to, final.grab, 420);
      motion = null; if (host.state() === base) host.commit(final, op); wake();
    }
    function cancel() {
      if (!drag) return;
      const d = drag;
      drag = null; canvas.classList.remove('held');
      settle(d, d.at, d.grab, 200).then(() => { motion = null; wake(); });
    }
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => { if (!hands.delete(e.pointerId)) return; startPinch(); if (!hands.size) pan = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (!drag && !motion) zoom(look.k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), fromMiddle(e), toPaper(e)); }, { passive: false });
    canvas.addEventListener('dblclick', e => { if (host.busy() || !findGrab(toPaper(e))) unzoom(); });
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('lostpointercapture', e => { if (drag?.id === e.pointerId) cancel(); });
    root.addEventListener('blur', () => { cancel(); hands.clear(); pinch = pan = null; });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); });

    // ── 밖에서 부르는 동작
    async function play(op) {
      if (motion || drag) return false;
      tease = false;
      const st = host.state();
      if (op.t === 'flip') {
        motion = { flip: 0, c: F.center(st), after: null };
        motion.after = F.applyOp(st, op);      // 폭을 줄였다 늘리면서 절반에서 뒷모습으로 바꾼다
        await tween(420, k => { if (motion) motion.flip = k; });
      } else if (op.t === 'turn') {
        motion = { turn: 0, c: F.center(st) };
        await tween(300, k => { if (motion) motion.turn = op.deg * k; });
      } else {
        const to = guide.target(op);
        host.touch(op); await settle(op, op.grab, to, 950);
        if (op.t === 'crease') await settle(op, to, op.grab, 600);
      }
      motion = null; if (host.state() === st) host.commit(op, op); wake();
      return true;
    }
    function celebrate() {
      if (calm.matches) return;
      const t = performance.now();
      bits = Array.from({ length: 46 }, () => ({
        x: Math.random() * W, y: -20 - Math.random() * 60, v: 150 + Math.random() * 190, w: Math.random() * 6 - 3, p: Math.random() * 6,
        r: 5 + Math.random() * 6, c: ['#e0452c', '#f3b230', '#2c5ba6', '#ee8ca2', '#fffaf0'][Math.floor(Math.random() * 5)],
        t0: t + Math.random() * 500, life: 3000
      }));
      wake();
    }
    new ResizeObserver(resize).observe(canvas);
    return { refresh: wake, resize, play, celebrate, unzoom, tease: on => { tease = on; wake(); }, moving: () => !!(motion || drag), toScreen: p => {
      const r = canvas.getBoundingClientRect();
      return [r.left + W / 2 + (p[0] - cam.x) * cam.s, r.top + H / 2 + (p[1] - cam.y) * cam.s];
    } };
  };
})(globalThis);
