// 작업대: 종이를 그리고, 손이나 키보드로 끄는 동작을 접기로 바꾼다.
// host가 알려주는 것: state, shown, paper, tool, busy, guided(따라 접는 중인가), openOps(지금 맞는 접기들), hints(그 가운데 화살표로 보여 줄 것),
//   foot(책상 아래를 가린 칸의 높이), lights(고른 접기로 잡을 수 있는 점들. 없으면 null), reach(화살표 끝이 끌어당기는 거리. 0이면 종이의 점과 선에 달라붙는다), twin(함께 접을 맞은편), goal(맞출 모양), box(늘 보일 범위), mini(작은 전체 그림을 그릴 캔버스)
// 받아가는 것: drop(접은 것이 맞는가), commit(접기, { raw, auto }), miss(잘못 끈 자취), refused(자유 접기에서 접히지 않은 접기), nowhere(잡을 수 없는 곳을 누름), tapped, panned, touch, zoomed, say(화면 낭독기에 할 말)
(root => {
  const { geom: G, fold: F, snap, guide, marks: M, paper: P, solid } = root.Ori;
  const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
  const ease = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2;
  const GRIP = guide.GRIP, plain = guide.plain;

  root.Ori.board = (canvas, host) => {
    const ctx = canvas.getContext('2d');
    const cam = { x: 0, y: 0, s: 0 };
    let W = 1, H = 1, dpr = 1, raf = 0, drag = null, motion = null, echo = null, tease = false, bits = [], place = null;
    let pinch = null, pan = null, stray = null, pulse = 0, cursor = null;
    const look = { k: 1, x: 0, y: 0 }, hands = new Map();      // 손으로 키운 배율과 옮긴 거리
    const tweens = new Set();

    // ── 화면과 종이 좌표
    const fromMiddle = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - W / 2, e.clientY - r.top - H / 2]; };
    const toPaper = e => under(fromMiddle(e));
    const under = q => [q[0] / cam.s + cam.x, q[1] / cam.s + cam.y];
    const shows = () => host.hints().filter(o => o.line);
    // 모양 전체. 따라 접을 때는 화살표가 닿는 곳까지 들어온다
    const whole = () => host.box?.() ?? guide.room(P.extent(host.shown()), shows());
    function fit() {
      const b = whole(), w = b.x1 - b.x0, h = b.y1 - b.y0, foot = host.foot?.() ?? 0, x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; let s = guide.fit(W, H, b);
      if (!foot) return { x, y, s, w, h };
      // 책상 아래에 고르는 칸(foot 픽셀)이 떠 있으면 종이를 그만큼 위로 올리고, 그래도 모자라면 조금 줄인다
      const room = H - foot, gap = 24; s = Math.min(s, Math.max(40, (room - gap * 2) / h));
      return { x, y: y + (H / 2 - Math.min(H / 2, room - gap - h * s / 2)) / s, s, w, h };
    }
    // 손으로 키웠으면 그대로, 아니면 이 단계에 알맞은 크기로 스스로 다가간다. flat은 이 단계만 원래 크기로 보기로 한 것
    let seen = null, flat = false, told = false, close = null;
    function near() {
      const op = shows()[0], key = [W, H].join();
      if (flat || !op) return null;
      if (close?.op !== op || close.state !== seen || close.key !== key) close = { op, state: seen, key, v: guide.closeup(host.state(), [op], { W, H, whole: whole() }) };
      return close.v.k > 1 ? close.v : null;
    }
    function aim() {
      follow();
      const f = fit(); if (look.k > 1.01) return { x: f.x + look.x, y: f.y + look.y, s: f.s * look.k };
      return near() ?? f;
    }
    // 다음 단계로 넘어가면 새로 다가간다. 손으로 키워 둔 자리에서 다음 점이나 화살표 끝이 안 보이면 손으로 키운 것을 푼다
    function follow() {
      if (seen === host.state()) return;
      seen = host.state(); flat = told = false;
      const op = shows()[0]; if (look.k <= 1.01 || !op) return;
      const f = fit(), s = f.s * look.k, out = p => Math.abs((p[0] - f.x - look.x) * s) > W / 2 - 34 || Math.abs((p[1] - f.y - look.y) * s) > H / 2 - 34;
      if (out(op.grab) || out(guide.target(op))) Object.assign(look, { k: 1, x: 0, y: 0 });
    }
    const scale = () => cam.s / fit().s;
    // 화면의 한 점 아래에 있던 종이 자리를 그대로 둔 채 키우고 줄인다
    function zoom(k, spot, p) {
      const f = fit(), hold = (v, m) => Math.max(-m, Math.min(m, v));
      look.k = Math.max(1, Math.min(6, k));
      const s = f.s * look.k, free = look.k > 1.01;
      look.x = free ? hold(p[0] - spot[0] / s - f.x, f.w / 2) : 0; look.y = free ? hold(p[1] - spot[1] / s - f.y, f.h / 2) : 0;
      if (free) Object.assign(cam, aim()); else flat = true;
      wake();
    }
    function unzoom(all = false) { Object.assign(look, { k: 1, x: 0, y: 0 }); flat = all; bits = []; wake(); }
    // 쪽지가 커지거나 줄어 책상이 밀려도 종이는 있던 자리에서 천천히 옮겨 간다
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(root.devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (drag) cancel();
      const was = place; place = { x: r.left + W / 2, y: r.top + H / 2, w: W };
      if (was?.w === W && cam.s && !calm.matches) { cam.x += (place.x - was.x) / cam.s; cam.y += (place.y - was.y) / cam.s; } else Object.assign(cam, aim());
      if (!covered()) paint(performance.now(), false); wake();
    }

    // ── 움직임
    // 3D, 전시장, 대화 상자에 가려진 동안은 그리지 않는다. 다시 보이면 이어서 그린다
    const covered = () => canvas.hidden || document.body.classList.contains('hall') || !!document.querySelector('dialog[open]');
    function tween(ms, step) {
      if (calm.matches || document.hidden || covered()) { step(1); wake(); return Promise.resolve(); }
      return new Promise(done => { tweens.add({ t0: performance.now(), ms, step, done }); wake(); });
    }
    function wake() { if (!root.document.documentElement.classList.contains('veil') && (tweens.size || !covered())) raf ||= requestAnimationFrame(tick); }
    root.addEventListener?.('unveil', wake);
    document.addEventListener('close', wake, true);
    new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-view'] });
    function tick(now) {
      raf = 0;
      for (const t of [...tweens]) {
        const k = Math.max(0, Math.min(1, (now - t.t0) / t.ms));
        t.step(ease(k));
        if (k === 1) { tweens.delete(t); t.done(); }
      }
      if (covered()) { if (tweens.size) wake(); return; }
      let moving = tweens.size > 0, still = true;
      if (!drag && !motion) {
        const a = aim(), k = calm.matches ? 1 : .16;
        for (const c of ['x', 'y', 's']) {
          const d = a[c] - cam[c];
          if (Math.abs(d) * (c === 's' ? 1 : cam.s) > .3) { cam[c] += d * k; moving = true; still = calm.matches; } else cam[c] = a[c];
        }
        // 작은 전체 그림은 손으로 키웠거나, 다가가느라 종이의 일부가 화면 밖으로 나갔을 때만 필요하다
        const f = fit(), b = P.extent(host.shown()), big = look.k > 1.01 || (a.s > f.s * 1.02 && (b.x0 < a.x - W / 2 / a.s || b.x1 > a.x + W / 2 / a.s || b.y0 < a.y - H / 2 / a.s || b.y1 > a.y + H / 2 / a.s));
        if (big !== tick.big) host.zoomed?.(tick.big = big);
      }
      bits = bits.filter(b => now - b.t0 < b.life);
      if (now > pulse) pulse = 0;
      paint(now, still);
      if (moving || bits.length || pulse || (!calm.matches && !drag && (tease || shows().length || host.lights?.()?.length))) wake();
    }

    // ── 그리기. 가만히 있는 종이는 한 번 그려 둔 그림(kept)을 다시 쓰고, 그 위에 움직이는 표시만 얹는다
    const kept = { c: null, state: null, key: '' };
    document.fonts?.addEventListener?.('loadingdone', () => { kept.state = null; wake(); });
    function sheet(state, decor, paper, opt, still) {
      const key = still ? [cam.x, cam.y, cam.s, paper, P.version, canvas.width, canvas.height].join() : '';
      if (still && kept.state === state && kept.key === key) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(kept.c, 0, 0); ctx.restore(); return; }
      P.decorate(ctx, decor, paper, true);
      P.draw(ctx, state, paper, opt);
      P.decorate(ctx, decor, paper, false);
      if (!still) return;
      const c = kept.c ??= document.createElement('canvas');
      if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; }
      const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(canvas, 0, 0); kept.state = state; kept.key = key;
    }
    function paint(now, still) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const s = cam.s * dpr, px = 1 / cam.s;
      ctx.setTransform(s, 0, 0, s, canvas.width / 2 - cam.x * s, canvas.height / 2 - cam.y * s);
      let { state, decor } = host.shown();
      const live = drag ?? motion, teasing = tease && !live && !host.lights?.();
      if (live?.preview) state = live.preview;
      else if (teasing) state = teaser(now) ?? state;
      else if (echo?.preview) state = echo.preview;
      ctx.save();
      if (motion?.turn) { const m = G.rotation(motion.turn, motion.c); ctx.transform(...m); }
      if (motion?.flip != null) {
        const k = Math.cos(motion.flip * Math.PI);
        ctx.transform(Math.abs(k) < .02 ? .02 : Math.abs(k), 0, 0, 1, motion.c[0] * (1 - Math.max(.02, Math.abs(k))), 0);
        if (k < 0) state = motion.after;
      }
      sheet(state, decor, host.paper(), { px, dpr }, still && !teasing && !live?.preview && !motion && !echo);
      ctx.restore();
      const goal = host.goal?.(); if (goal) aimFor(goal, px);
      const f = fit(), centre = [f.x, f.y], base = host.state(), list = shows();
      if (drag?.guided && list.length) course(px, centre);
      else {
        if (live?.slide) M.dashed(ctx, rimOf(base, live.slide), px); else if (live?.op && M.sign(live).under) M.dashed(ctx, M.rim(F.landing(base, live.op)), px);
        if (!motion && !drag?.preview && !echo && list[0]) hint(list[0], px, now, centre);
      }
      if (!live && !echo) glow(px, now);
      if (live?.line && !live.slide) for (const l of M.lines({ ...live.op, line: live.line, dir: live.dir }, base)) M.crease(ctx, l.line, base, l.kind, px, .55, l.set, l.over);
      if (drag?.near && !drag.guided) dots(px);
      if (cursor && !drag?.preview) spot(cursor.p, px);
      if (tick.big) little();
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

    function dots(px) {
      for (const p of drag.near) {
        const on = drag.snapped === p;
        // 새 접기는 갈 곳이 몇 안 되니 또렷이 보인다. 책상 밖이면 그쪽 가장자리에 둔다
        if (p.op && !plain(p.op) && !host.guided()) { const w = (W / 2 - 20) * px, h = (H / 2 - 20) * px, at = [Math.max(cam.x - w, Math.min(cam.x + w, p.p[0])), Math.max(cam.y - h, Math.min(cam.y + h, p.p[1]))]; M.ring(ctx, at, p.op, px, { on, small: !on && drag.lead !== p && drag.near.length > 1 }); continue; }
        ctx.beginPath(); ctx.arc(p.p[0], p.p[1], (on ? 8 : 3.6) * px, 0, 7);
        ctx.fillStyle = on ? 'rgba(207,47,26,.9)' : 'rgba(30,30,40,.42)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6 * px; ctx.stroke();
      }
    }

    // 고른 접기로 잡을 수 있는 점들
    function glow(px, now) {
      const list = host.lights?.(); if (!list?.length) return;
      const c = M.sign(host.tool()).c, k = calm.matches ? .5 : .5 + .5 * Math.sin(now / 330);
      for (const p of list) {
        ctx.beginPath(); ctx.arc(...p, (13 + 4 * k) * px, 0, 7); ctx.fillStyle = 'rgba(255,240,170,.75)'; ctx.fill();
        ctx.beginPath(); ctx.arc(...p, 7.5 * px, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5 * px; ctx.stroke();
      }
    }

    // 접기 전의 안내: 움직일 겹, 접는 선, 화살표. 여러 선이 함께 접히는 접기는 놓일 자리와 누르는 화살표도 처음부터 보인다
    function hint(op, px, now, centre) {
      const st = host.state(), beat = calm.matches ? .4 : (now / 1300) % 1;
      M.tint(ctx, op, st, px, calm.matches ? null : (now / 2600) % 1);
      if (!plain(op)) M.dashed(ctx, rimOf(st, op), px);
      for (const l of M.lines(op, st)) M.crease(ctx, l.line, st, l.kind, px, .9, l.set, l.over);
      M.push(ctx, st, op, px, 5 + (calm.matches ? 0 : 3 * Math.sin(now / 260)));
      M.arrow(ctx, op, centre, px, beat);
      if (pulse) {
        const k = calm.matches ? .5 : 1 - ((pulse - now) / 650) % 1;
        ctx.beginPath(); ctx.arc(...op.grab, (14 + 34 * k) * px, 0, 7); ctx.strokeStyle = `rgba(207,47,26,${1 - k * .8})`; ctx.lineWidth = 6 * px; ctx.stroke();
      }
    }
    // 놓일 자리의 테두리. 조각이 많으면 오래 걸리므로 한 번 구한 것을 다시 쓴다
    const rims = { st: null, op: null, list: [] };
    function rimOf(st, op) { if (rims.st !== st || rims.op !== op) Object.assign(rims, { st, op, list: M.rim(F.landing(st, op)) }); return rims.list; }
    // 끄는 동안에도 어디로 가는지 남겨 둔다: 옅은 화살표, 놓일 자리, 닿을 곳의 동그라미
    function course(px, centre) {
      const st = host.state(), to = drag.aim?.op ?? shows()[0];
      M.dashed(ctx, rimOf(st, to), px);
      ctx.save(); ctx.globalAlpha = .35; if (!drag.preview) for (const l of M.lines(to, st)) M.crease(ctx, l.line, st, l.kind, px, .9, l.set, l.over); M.arrow(ctx, to, centre, px); ctx.restore();
      for (const m of drag.marks) if (m.op !== to) { ctx.save(); ctx.globalAlpha = .55; M.ring(ctx, m.p, m.op, px, { small: true }); ctx.restore(); }
      M.ring(ctx, guide.target(to), to, px, { on: !!drag.snapped });
    }
    // 키보드로 고른 자리
    function spot(p, px) {
      ctx.beginPath(); ctx.arc(...p, 15 * px, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7 * px; ctx.stroke();
      ctx.strokeStyle = '#1b2a2a'; ctx.lineWidth = 3.5 * px; ctx.stroke();
    }

    // 다가가 있을 때 구석에 두는 작은 전체 그림. 네모는 지금 보이는 곳이다
    const small = { c: null, state: null, paper: '', at: '' };
    function little() {
      const c = host.mini?.(); if (!c) return;
      const { state, decor } = host.shown(), id = host.paper(), b = whole(), N = c.width, k = N * .8 / Math.max(b.x1 - b.x0, b.y1 - b.y0), mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      const at = [cam.x, cam.y, cam.s, W, H, k].map(v => v.toFixed(3)).join();
      if (small.state === state && small.paper === id && small.version === P.version && small.at === at) return;
      const set = x => { x.setTransform(k, 0, 0, k, N / 2 - mid[0] * k, N / 2 - mid[1] * k); return x; };
      if (small.state !== state || small.paper !== id || small.k !== k || small.version !== P.version) {
        small.c ??= document.createElement('canvas'); small.c.width = small.c.height = N; const x = set(small.c.getContext('2d'));
        P.decorate(x, decor, id, true); P.draw(x, state, id, { px: 1.6 / k, dpr: .5, rim: .4 }); P.decorate(x, decor, id, false);
      }
      Object.assign(small, { state, paper: id, at, k, version: P.version });
      const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); x.drawImage(small.c, 0, 0); set(x);
      const w = W / cam.s, h = H / cam.s, cut = (v, m) => Math.max(mid[m] - N / 2 / k + 3 / k, Math.min(mid[m] + N / 2 / k - 3 / k, v));
      const [x0, x1, y0, y1] = [cut(cam.x - w / 2, 0), cut(cam.x + w / 2, 0), cut(cam.y - h / 2, 1), cut(cam.y + h / 2, 1)];
      x.strokeStyle = '#fff'; x.lineWidth = 7 / k; x.strokeRect(x0, y0, x1 - x0, y1 - y0); x.strokeStyle = '#cf2f1a'; x.lineWidth = 3.5 / k; x.strokeRect(x0, y0, x1 - x0, y1 - y0);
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
    const hidden = (q, i) => host.state().some((f, j) => j > i && G.contains(f.poly, q, -1e-3));
    function findGrab(p) {
      const st = host.state(), r = px => px / cam.s;
      let best = null;
      for (const op of host.openOps()) if (op.line) {
        const d = G.dist(p, op.grab);
        if (d < r(GRIP) && d < (best?.d ?? Infinity)) best = { p: op.grab, d };
      }
      if (best) return best.p;
      const lit = host.lights?.();
      if (lit) return lit.reduce((a, q) => { const d = G.dist(p, q); return d < r(GRIP) && d < (a?.d ?? Infinity) ? { p: q, d } : a; }, null)?.p ?? null;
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
      // 여러 선이 함께 접히는 접기는 손가락 자리에서 할 수 있는 접기를 찾아 접힌 모습을 보여 준다
      if (!plain(d)) {
        const op = line ? { t: d.t, line, grab: d.grab, n: d.n, dir: d.dir } : snap.follow(st, d.grab, at, d), next = op ? F.applyOp(st, op) : st, twin = next !== st ? host.twin?.(op) : null;
        if (next !== st) { d.preview = twin ? F.applyOp(next, twin) : next; d.line = op.line; d.op = op; }
        return;
      }
      const op = { t: 'fold', line: line ?? G.bisector(d.grab, at), grab: d.grab, n: d.n, dir: d.dir };
      const next = F.applyOp(st, op);
      const twin = next !== st && d.t === 'fold' ? host.twin?.(op) : null;
      if (next !== st) { d.preview = twin ? F.applyOp(next, twin) : next; d.line = op.line; d.op = { ...op, t: d.t }; }
    }

    // 여러 선이 함께 접히는 단계: 화살표를 따라 당긴 만큼 주머니가 벌어지는 모습을 그린다
    const pulled = { st: null, op: null, at: null };
    function glide(d, op, k) {
      const st = host.state(); if (pulled.st !== st || pulled.op !== op) Object.assign(pulled, { st, op, at: guide.track(st, op) });
      d.k = k; d.slide = op; d.line = null; d.preview = k > 0 ? solid.glance(st, op, pulled.at(k)) : null;
    }
    async function slide(op, from, to, ms) { motion = { t: op.t, dir: op.dir, n: op.n, grab: op.grab, op }; await tween(ms, k => { if (motion) glide(motion, op, from + (to - from) * k); }); }

    // p에서 손을 대어 grab을 잡는다. 놓을 때 자취를 견줄 수 있게 처음 자리를 적어 둔다
    function hold(id, p, grab) {
      const wasTease = tease, r = GRIP / cam.s, ops = host.openOps().filter(o => o.line);
      tease = false;
      // 학의 목과 꼬리처럼 잡는 점이 붙어 있으면 모두 후보로 두고, 끄는 방향을 보고 고른다
      const list = ops.filter(o => G.dist(o.grab, p) < r).map(o => { const to = guide.target(o); return { p: to, line: o.line, w: 0, grab: o.grab, op: o, r: host.reach(G.dist(o.grab, to) * cam.s) }; });
      const guided = ops.length > 0 && host.reach(100) > 0, tool = host.tool(), late = !plain(tool) && !list.some(m => m.op.t === tool.t && guided), marks = guided ? list : late ? [] : snap.targets(host.state(), grab);
      drag = { id, from: p, grab, off: G.sub(grab, p), at: grab, raw: grab, marks, guided, dotted: list.length > 0, wasTease, ...tool }; echo = null;
      // 여러 선이 함께 접히는 접기는 갈 수 있는 자리를 찾는 데 시간이 걸린다. 잡은 모습을 먼저 보여 주고 한 번만 찾는다
      if (late) { const d = drag; d.find = () => { d.find = null; const found = snap.reach(host.state(), grab, tool); if (!guided) d.marks = found; }; if (id === 'key') d.find(); else requestAnimationFrame(() => setTimeout(() => { if (drag === d && d.find) { d.find(); haul(d.raw); } })); }
      canvas.classList.add('held'); host.touch(); wake();
    }
    function haul(at) {
      const r = px => px / cam.s;
      drag.raw = at; if (drag.find) return;
      if (drag.guided && drag.marks.length) { drag.aim = drag.marks.reduce((a, m) => G.dist(m.p, at) < G.dist(a.p, at) ? m : a); drag.grab = drag.aim.grab; }
      const op = drag.aim?.op;
      if (op && !plain(op) && op.t === drag.t) {
        const { k, ok } = guide.pull(op, at, 1 / cam.s);
        drag.at = at; drag.near = drag.marks; drag.snapped = ok ? drag.aim : null; glide(drag, op, k); drag.op = ok ? op : null; wake(); return;
      }
      drag.slide = null;
      let best = null, bestD = Infinity;
      drag.near = drag.guided || !plain(drag) ? drag.marks : drag.marks.filter(m => G.dist(m.p, at) < r(60));
      for (const m of drag.near) {
        const d = G.dist(m.p, at) + r(m.w * 4);
        // 새 접기의 갈 곳은 서로 멀찍하므로 따라 접을 때처럼 멀리서도 끌어당긴다
        if (d < r(m.r ?? (m.op && !m.w && !plain(m.op) && !host.guided() ? guide.reach(G.dist(m.p, drag.grab) * cam.s) : 15)) && d < bestD) { best = m; bestD = d; }
      }
      if (drag.near.length > 14) drag.near = drag.near.filter(m => m === best || m.w < 2);
      drag.snapped = best;
      drag.at = best ? best.p : at;
      bend(drag, drag.at, best?.line);
      // 새 접기는 끝까지 가야 접히는 것이 많다. 아직 접히지 않으면 향하는 자리로 들리는 모습을 보여 주고, 웬만큼 가면 그 접기로 본다
      const lead = !plain(drag) && !best && G.dist(drag.grab, at) * cam.s > 7 ? guide.lead(drag.marks, at, 1 / cam.s, drag.lead) : null, go = guide.settle({ t: drag.t, guided: host.guided(), lead, op: drag.op });
      drag.lead = go?.m ?? null; drag.why = go?.why ?? null;
      if (go) { drag.at = at; glide(drag, go.m.op, go.k); drag.op = go.op; drag.snapped = go.ok ? go.m : null; }
      wake();
    }

    // 두 손가락 사이의 거리와 가운데
    const spread = () => { const [a, b] = [...hands.values()]; return { gap: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), at: G.mid(a, b) }; };
    const startPinch = () => { pinch = null; if (hands.size === 2 && !motion) { const s = spread(); pinch = { k: scale(), gap: s.gap, p: under(s.at) }; } };
    const grasp = e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } };
    canvas.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      hands.set(e.pointerId, fromMiddle(e)); cursor = null;
      if (hands.size > 1) {
        // 첫 손가락이 종이를 잡았더라도 접지 않고 바로 확대로 넘어간다
        if (drag) { tease = drag.wasTease; drag = null; canvas.classList.remove('held'); wake(); }
        pan = stray = null;
        startPinch();
        return;
      }
      if (drag?.id === 'key') cancel();
      if (motion) return;
      const p = toPaper(e), hints = host.hints(), dotted = hints.some(o => o.line && G.dist(p, o.grab) < GRIP / cam.s), wide = scale() > 1.05;
      // 다가가 있을 때 빨간 점이 아닌 곳을 끌면 접지 않고 종이를 옮긴다
      const grab = host.busy() || (wide && hints.length && !dotted) ? null : findGrab(p);
      grasp(e);
      if (!grab && !wide && !host.busy() && !host.guided() && host.state().some(f => G.contains(f.poly, p))) host.nowhere?.();
      if (!grab) { if (wide) pan = p; if (host.guided()) stray = { id: e.pointerId, p, at: fromMiddle(e), wide }; return; }
      hold(e.pointerId, p, grab); e.preventDefault();
    });

    canvas.addEventListener('pointermove', e => {
      if (hands.has(e.pointerId)) hands.set(e.pointerId, fromMiddle(e));
      if (pinch && hands.size === 2) { const s = spread(); zoom(pinch.k * s.gap / pinch.gap, s.at, pinch.p); return; }
      if (pan) { if (!stray || G.dist(stray.at, fromMiddle(e)) > 6) zoom(scale(), fromMiddle(e), pan); return; }
      if (!drag) { canvas.style.cursor = !motion && !host.busy() && findGrab(toPaper(e)) ? 'grab' : ''; return; }
      if (e.pointerId !== drag.id) return;
      const p = toPaper(e);
      haul([p[0] + drag.off[0], p[1] + drag.off[1]]);
    });

    async function settle(d, from, to, ms) {
      motion = { grab: d.grab, n: d.n, dir: d.dir, t: d.t };
      await tween(ms, k => { if (motion) bend(motion, G.lerp(from, to, k)); });
    }
    async function letGo(d) {
      if (d.find) { d.find(); haul(d.raw); }
      const op = d.op, px = 1 / cam.s, far = G.dist(d.raw, d.off ? [d.from[0] + d.off[0], d.from[1] + d.off[1]] : d.grab) > 12 * px, final = op && host.drop(op);
      drag = null; canvas.classList.remove('held');
      if (!final) {
        // 접히지 않은 까닭은 언제나 말한다. 살짝 댔다 뗀 것과 제자리로 도로 놓은 것은 빼고
        if (host.guided()) { if (far) host.miss({ from: d.from, to: [d.raw[0] - d.off[0], d.raw[1] - d.off[1]], px, op }); else if (d.dotted && host.hints().length) host.tapped?.(); }
        else if (far && !op) host.refused?.({ t: d.t, line: G.bisector(d.grab, d.raw), grab: d.grab, n: d.n, dir: d.dir }, d.why ?? (!plain(d) && d.marks.length ? 'away' : null));
        if (d.slide) { if (d.k > 0) await slide(d.slide, d.k, 0, 260); motion = null; } else if (op) { await settle(d, d.at, d.grab, 260); motion = null; } else tease = d.wasTease;
        wake(); return false;
      }
      const to = guide.target(final), base = host.state();
      if (d.slide) await slide(final, d.k, 1, 60 + 260 * (1 - d.k)); else if (!plain(final)) { motion = { ...final, op: final, line: final.line, preview: d.preview }; await tween(60, () => {}); } else await settle({ ...d, ...final }, G.dist(final.grab, d.grab) < 1e-6 ? d.at : to, to, 110);
      if (final.t === 'crease') await settle({ ...d, ...final }, to, final.grab, 420);
      motion = null; if (host.state() === base) host.commit(final, { raw: d.raw }); wake();
      return true;
    }
    function release(e) {
      if (stray?.id === e.pointerId) {
        const s = stray, at = fromMiddle(e), px = 1 / cam.s; stray = null;
        if (G.dist(s.at, at) > 12) { if (!s.wide) host.miss({ from: s.p, to: [s.p[0] + (at[0] - s.at[0]) * px, s.p[1] + (at[1] - s.at[1]) * px], px, op: null }); else if (!told && host.hints().length) { told = true; host.panned?.(); } }
      }
      if (drag && e.pointerId === drag.id) letGo(drag);
    }
    function cancel() {
      if (!drag) return;
      const d = drag;
      drag = null; canvas.classList.remove('held');
      (d.slide ? slide(d.slide, d.k, 0, 200) : settle(d, d.at, d.grab, 200)).then(() => { motion = null; wake(); });
    }
    // 크롬은 빠르게 끌고 뗀 손을 화면 밀기로 보고, 바로 다음에 누른 단추를 그 밀기를 멈추는 데 써 버린다. 끄는 동안 막아 두면 그러지 않는다
    canvas.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('pointerup', release);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => { if (!hands.delete(e.pointerId)) return; startPinch(); if (!hands.size) pan = stray = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (!drag && !motion) zoom(scale() * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), fromMiddle(e), toPaper(e)); }, { passive: false });
    canvas.addEventListener('dblclick', e => { if (host.busy() || !findGrab(toPaper(e))) unzoom(!flat); });
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('lostpointercapture', e => { if (drag?.id === e.pointerId) cancel(); });
    root.addEventListener('blur', () => { cancel(); hands.clear(); pinch = pan = stray = null; });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); });

    // ── 키보드: 방향키로 잡을 자리를 고르고, 엔터로 잡고, 방향키로 닿을 곳을 고르고, 엔터로 접는다
    function corners() {
      const list = shows().map(o => o.grab), lit = host.lights?.(), out = [], add = p => { if (!out.some(q => G.dist(p, q) < 1e-4)) out.push(p); };
      if (list.length) list.forEach(add); else if (lit) lit.forEach(add); else host.state().forEach((f, i) => f.poly.forEach(v => { if (!hidden(v, i)) add(v); }));
      return out;
    }
    function point(list, i) { cursor = { list, i, p: list[i] }; host.say(`${shows().length ? '빨간 점' : host.lights?.() ? '밝은 점' : '모서리'} ${i + 1} / ${list.length}. 엔터를 누르면 잡아요.`); wake(); }
    // 닿을 곳을 차례로 짚는다. 접히지 않는 곳은 건너뛴다
    function reachFor(i, key) {
      const pts = drag.marks.map(m => m.p);
      for (let k = 0, j = i; k < pts.length; k++) {
        if (k || key) { const next = guide.walk(pts, j, key ?? 'ArrowRight'); if (next === j || (k && next === i)) break; j = next; }
        haul(drag.marks[j].p);
        if (drag.op) { drag.i = j; cursor = { ...cursor, p: drag.at }; host.say(`닿을 곳 ${j + 1} / ${pts.length}. 엔터를 누르면 접고, Esc를 누르면 놓아요.`); return true; }
      }
      return false;
    }
    canvas.addEventListener('keydown', e => {
      const arrow = e.key.startsWith('Arrow'), enter = e.key === 'Enter' || e.key === ' ';
      if (e.key === 'Escape' && drag?.id === 'key') { cursor = { ...cursor, p: drag.start }; host.say('놓았어요.'); return; }
      if ((!arrow && !enter) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (motion || host.busy() || (drag && drag.id !== 'key')) return;
      const line = host.hints().length && !shows().length;
      if (line) return host.miss({ from: [0, 0], to: [0, 0], px: 1, op: null });      // 뒤집거나 돌릴 차례
      if (drag) { if (arrow) reachFor(drag.i, e.key); else { const d = drag; cursor = null; letGo(d).then(ok => { if (!ok || host.busy() || (host.hints().length && !shows().length)) return; const l = corners(); if (l.length) point(l, 0); }); } return; }
      const list = corners(); if (!list.length) return void host.nowhere?.();
      const i = cursor ? list.findIndex(p => G.dist(p, cursor.p) < 1e-4) : -1;
      if (i < 0) return point(list, 0);
      if (arrow) return point(list, guide.walk(list, i, e.key));
      const p = list[i]; hold('key', p, p); drag.start = p;
      const first = drag.guided ? 0 : drag.marks.reduce((a, m, j) => G.dist(m.p, p) < G.dist(drag.marks[a].p, p) ? j : a, 0);
      if (!drag.marks.length || !reachFor(first)) { drag = null; canvas.classList.remove('held'); host.say('여기는 접을 수 없어요.'); wake(); }
    });
    canvas.addEventListener('blur', () => { if (drag?.id === 'key') cancel(); if (cursor) { cursor = null; wake(); } });

    // ── 밖에서 부르는 동작
    async function play(op, auto = false) {
      if (motion || drag) return false;
      tease = false; echo = null;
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
        host.touch(op); await (plain(op) ? settle(op, op.grab, to, 950) : slide(op, 0, 1, 1200));
        if (op.t === 'crease') await settle(op, to, op.grab, 600);
      }
      motion = null; if (host.state() === st) host.commit(op, { auto }); wake();
      return true;
    }
    // 되돌리거나 다시 접은 모습을 짧게 보여 준다. 기다리지 않아도 다음 것을 할 수 있다
    function recount(st, op, back) {
      echo = null; if (calm.matches || covered()) return;
      const e = echo = { preview: solid.glance(st, op, back ? .999 : .001) };
      tween(op.line ? 260 : 200, k => { if (echo === e) e.preview = solid.glance(st, op, back ? 1 - k : k); }).then(() => { if (echo === e) { echo = null; wake(); } });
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
    return { refresh: wake, resize, play, recount, celebrate, unzoom, tease: on => { tease = on; wake(); }, moving: () => !!(motion || drag), nudge() { pulse = performance.now() + 1300; wake(); }, 
      // 종이의 점이 놓인 화면 자리. settled면 다가가는 움직임이 끝났을 때의 자리다
      toScreen(p, settled = false) { const r = canvas.getBoundingClientRect(), c = settled ? aim() : cam; return [r.left + W / 2 + (p[0] - c.x) * c.s, r.top + H / 2 + (p[1] - c.y) * c.s]; } };
  };
})(globalThis);
