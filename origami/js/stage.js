// 3D 무대: 접는 과정을 필름처럼 돌려 보고, 손으로 돌려 가며 본다. 그리는 일은 gl.js가 맡는다.
(root => {
  const { geom: G, fold: F, solid: D, paper: P } = root.Ori;
  const RAD = Math.PI / 180, FOV = 26 * RAD;
  const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
  const ease = k => k * k * k * (k * (k * 6 - 15) + 10);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 접힌 모서리의 그늘(빨강)과 밝은 선(초록)을 펼친 종이 위에 그린다
  function creaseMap(state, c) {
    const N = c.width, x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
    x.setTransform(N, 0, 0, N, N / 2, N / 2); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    const folds = [], flats = [];
    for (const { i, j, e } of D.seams(state)) (state[i].up === state[j].up ? flats : folds).push(e);
    const lines = (set, w, style) => { x.beginPath(); for (const [p, q] of set) { x.moveTo(...p); x.lineTo(...q); } x.lineWidth = w; x.strokeStyle = style; x.stroke(); };
    for (const [w, a] of [[.05, 14], [.036, 18], [.024, 26], [.014, 36]]) lines(folds, w, `rgb(${a},0,0)`);
    lines(folds, .0045, 'rgb(0,190,0)'); lines(flats, .006, 'rgb(105,0,0)'); lines(flats.map(e => e.map(p => [p[0] + .003, p[1] + .003])), .003, 'rgb(0,110,0)');
    const s = .4985; lines([[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]], .006, 'rgb(96,0,0)');
  }

  // 완성작에 그린 눈과 코를, 실제로 보이는 겹의 펼친 자리에 옮겨 그린다
  function inkMap(state, decor, paper, c) {
    const N = c.height, x = c.getContext('2d'), t = P.sheet(N), y = t.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N * 2, N);
    const top = decor.filter(d => !d.under);
    if (!top.length) return;
    const b = { x0: 9, y0: 9, x1: -9, y1: -9 };
    for (const d of top) for (const [px, py] of d.pts) { const r = (d.r ?? 0) + .02; b.x0 = Math.min(b.x0, px - r); b.y0 = Math.min(b.y0, py - r); b.x1 = Math.max(b.x1, px + r); b.y1 = Math.max(b.y1, py + r); }
    const area = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], path = poly => { y.beginPath(); poly.forEach((p, i) => i ? y.lineTo(...p) : y.moveTo(...p)); y.closePath(); };
    state.forEach((f, i) => {
      if (!G.near(f.poly, area) || G.overlap(f.poly, area) < 1e-7) return;
      const m = f.m, k = m[0] * m[3] - m[1] * m[2], inv = [m[3] / k, -m[1] / k, -m[2] / k, m[0] / k, (m[2] * m[5] - m[3] * m[4]) / k, (m[1] * m[4] - m[0] * m[5]) / k];
      y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, N, N);
      y.setTransform(N, 0, 0, N, N / 2, N / 2); y.transform(...inv);
      y.save(); path(f.poly); y.clip(); P.decorate(y, top, paper, false); y.restore();
      y.globalCompositeOperation = 'destination-out';
      for (let j = i + 1; j < state.length; j++) if (G.near(state[j].poly, area)) { path(state[j].poly); y.fill(); }
      x.drawImage(t, f.up ? 0 : N, 0);
    });
  }

  root.Ori.stage = (canvas, host = {}) => {
    let gl = null;
    try { gl = root.Ori.gl(canvas); } catch (e) { console.warn('3D를 쓸 수 없습니다.', e); }
    if (!gl) return null;
    const crease = P.sheet(1024), ink = P.sheet(2048, 1024), under = P.sheet(512);
    const cam = { yaw: 0, pitch: 60, zoom: 1 }, aim = { yaw: 0, pitch: 60, zoom: 1 }, fit = { x: 0, y: 0, z: 0, r: 1 };
    let model = null, time = 0, spread = 1, spin = false, run = null, rate = 1, cycle = null, fits = [], raf = 0, on = false, shown = null, last = 0, fresh = true, W = 1, H = 1, bare = false;

    // o: film, paper, open, pose, decor
    function load(o, t = 0) {
      const f = o.film, n = f.ops.length, deep = Math.max(...f.states.map(s => Math.max(...D.levels(s))));
      const open = [...(o.open ?? []).filter(j => j.i < n)];
      model = { ...o, n, open: [...open, ...D.springs(f, open)], decor: o.decor ?? [], gap: Math.min(D.GAP, .06 / Math.max(1, deep)) };
      gl.image('skin', P.skin(o.paper)); ink.getContext('2d').clearRect(0, 0, 2048, 1024);
      if (model.decor.length) inkMap(f.states[n], model.decor, o.paper, ink);
      gl.image('ink', ink);
      const low = model.decor.filter(d => d.under);
      model.low = null;
      if (low.length) {
        const pts = low.flatMap(d => d.pts.flatMap(p => { const r = d.r ?? 0; return [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]]; })), b = { x0: Math.min(...pts.map(p => p[0])) - .02, x1: Math.max(...pts.map(p => p[0])) + .02, y0: Math.min(...pts.map(p => p[1])) - .02, y1: Math.max(...pts.map(p => p[1])) + .02 };
        const x = under.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 512, 512);
        x.setTransform(512 / (b.x1 - b.x0), 0, 0, 512 / (b.y1 - b.y0), -b.x0 * 512 / (b.x1 - b.x0), -b.y0 * 512 / (b.y1 - b.y0)); P.decorate(x, low, o.paper, true);
        gl.image('under', under); model.low = b;
      }
      shown = null; run = null; fresh = true; fits = []; seek(t); view(true);
    }
    const end = () => model ? model.n + (model.n ? 1 : 0) : 0;

    // 마지막 한 칸은 완성작을 세우고 벌리는 동작이다
    function frame() {
      const n = model.n, done = clamp(time - n, 0, 1), t = clamp(time, 0, n), m = D.moment(model.film, t, { gap: model.gap * spread, open: model.open, amount: ease(done) });
      if (shown !== m.state) { shown = m.state; creaseMap(m.state, crease); gl.image('crease', crease); }
      const g = D.mesh(m), pose = model.pose ?? {}, a = ease(done), [rx, ry, rz] = ['rx', 'ry', 'rz'].map(k => (pose[k] ?? 0) * RAD * a);
      const turn = ([x, y, z]) => {
        y = -y;
        [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
        [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
        return [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz), z];
      };
      const lo = [9, 9, 9], hi = [-9, -9, -9], pos = g.pos, normal = g.normal;
      for (let i = 0; i < pos.length; i += 3) {
        const p = turn([pos[i], pos[i + 1], pos[i + 2]]), q = turn([normal[i], normal[i + 1], normal[i + 2]]);
        for (let d = 0; d < 3; d++) { pos[i + d] = p[d]; normal[i + d] = q[d]; lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); }
      }
      let quad = null;
      if (model.low) { const b = model.low; quad = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([x, y]) => turn([x, y, -.004])); for (const p of quad) if (done > 0) for (let d = 0; d < 2; d++) { lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); } if (done > 0) lo[2] = Math.min(lo[2], ...quad.map(p => p[2])); }
      const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] - (pose.up ?? 0) * a - .003];
      for (let i = 0; i < pos.length; i++) pos[i] -= c[i % 3];
      if (quad) quad = new Float32Array(quad.flatMap(p => p.map((v, d) => v - c[d])));
      const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
      return { mesh: g, quad, done, size, mid: size[2] / 2 + (pose.up ?? 0) * a };
    }

    const wanted = f => ({ x: 0, y: 0, z: f.mid, r: Math.max(.22, Math.hypot(...f.size) / 2) });
    function paint(now) {
      if (!model) return;
      const f = frame(), want = wanted(f), k = fresh ? 1 : 1 - Math.exp(-(now - last) / 170);
      for (const c of Object.keys(fit)) fit[c] += (want[c] - fit[c]) * k;
      for (const c of Object.keys(cam)) cam[c] += (aim[c] - cam[c]) * (fresh ? 1 : 1 - Math.exp(-(now - last) / 90));
      fresh = false; last = now; render(f, cam, fit, W / H, bare);
    }
    function render(f, cam, fit, ratio, bare) {
      const yaw = cam.yaw * RAD, pitch = cam.pitch * RAD, wide = Math.min(1, ratio), d = fit.r * 1.04 / Math.sin(FOV / 2) / wide / cam.zoom, at = [fit.x, fit.y, fit.z];
      const eye = [at[0] + Math.sin(yaw) * Math.cos(pitch) * d, at[1] - Math.cos(yaw) * Math.cos(pitch) * d, at[2] + Math.sin(pitch) * d];
      const stood = Math.abs(model.pose?.rx ?? 0) > 45 ? ease(f.done) : 0, sun = gl.unit([-.5, .55 - 1.15 * stood, 1.05]);
      const css = root.getComputedStyle(document.body), rgb = (v, d) => { const m = /^#(..)(..)(..)$/.exec(css.getPropertyValue(v).trim()); return m ? m.slice(1).map(h => parseInt(h, 16) / 255) : d; };
      gl.draw({ mesh: f.mesh, eye, at, fov: FOV, sun, reach: Math.max(.9, fit.r * 1.5 + (model.pose?.up ?? 0)), up: !!model.film.start?.up, ink: clamp((time - model.n) * 3, 0, 1) || (time >= model.n && !model.n ? 1 : 0),
        floor: bare ? null : { mat: Math.max(.55, Math.ceil(fit.r * 11.5) / 10 + .05), tint: rgb('--mat', [.16, .41, .37]), trim: rgb('--trim', [.80, .93, .87]) }, under: f.quad && f.done > 0 ? { pos: f.quad, alpha: f.done } : null });
    }

    function tick(now) {
      raf = 0;
      if (!on) return;
      const dt = Math.min(60, now - (tick.at ?? now)); tick.at = now;
      if (run) {
        // 한 동작을 접고 잠깐 쉰 뒤 다음 동작으로 간다
        run.t += dt * rate / run.ms;
        const k = clamp(run.t, 0, 1);
        set(run.from + ease(k) * (run.to - run.from));
        if (cycle && run.to >= run.stop) { if (run.t >= 1.45) { set(cycle.from); run = hop(cycle.from, cycle.to); } }      // 되풀이: 끝난 모습을 잠깐 보여 주고 처음으로
        else if (run.t >= 1.28 || (run.t >= 1 && run.to >= run.stop)) run = run.to >= run.stop ? null : hop(run.to, run.stop);
        if (!run) host.stopped?.();
      }
      if (spin) aim.yaw += dt * .02;
      paint(now);
      const still = Object.keys(cam).every(c => Math.abs(cam[c] - aim[c]) < .02) && !settling(now);
      if (run || spin || !still) wake(); else tick.at = undefined;
    }
    let calmAt = 0;
    const settling = now => now < calmAt;
    function wake(ms = 0) { if (ms) calmAt = performance.now() + ms; if (on && !raf) raf = requestAnimationFrame(tick); }
    const hop = (from, stop) => ({ from, to: Math.min(stop, Math.floor(from + 1e-6) + 1), stop, t: 0, ms: from >= model.n ? 1300 : ['flip', 'turn'].includes(model.film.ops[Math.floor(from + 1e-6)]?.t) ? 850 : 1150 });
    // 다 접으면 보기 좋은 각도로 스스로 돌아간다. 직접 돌려 본 뒤에는 그 각도를 지킨다
    let held = false, finale = false;
    function set(t) { time = clamp(t, 0, end()); const last = !!model?.n && time > model.n - .01; if (last !== finale) { finale = last; if (!held) view(); } host.time?.(time, model.n); }
    function seek(t) { run = cycle = null; set(t); wake(900); }
    function play(stop = end()) { cycle = null; if (!model || !model.n) return; if (time >= stop - 1e-6) set(stop === end() ? 0 : Math.max(0, stop - 1)); run = hop(time, stop); wake(); }
    function pause() { run = cycle = null; wake(900); }
    // from에서 to까지를 멈출 때까지 되풀이한다. 움직임 줄이기에서는 접히는 중간 모습만 보여 준다
    function loop(from, to = from + 1) {
      if (!model) return false; to = Math.min(end(), to); if (to - from < 1e-6) return false;
      if (calm.matches) { seek((from + to) / 2); return false; }
      cycle = { from, to }; set(from); run = hop(from, to); wake(); return true;
    }
    function view(now) {
      held = false;
      const flat = model?.pose?.rx;
      Object.assign(aim, { yaw: 0, pitch: 58, zoom: 1 });
      if (time > (model?.n ?? 0) - .01 && model?.view) Object.assign(aim, model.view); else if (flat && time > model.n - .01) aim.pitch = 16;
      if (now) Object.assign(cam, aim);
      wake(600);
    }

    function resize() {
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      const dpr = Math.min(root.devicePixelRatio || 1, 2); W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (on) { paint(performance.now()); wake(300); }
    }
    new ResizeObserver(resize).observe(canvas);
    gl.onrestore = () => { shown = null; wake(300); };

    // 한 손가락은 돌리기, 두 손가락은 크게 작게
    const hands = new Map(); let pinch = 0;
    const gapOf = () => { const [a, b] = [...hands.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener('pointerdown', e => { hands.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } if (hands.size === 2) pinch = gapOf(); canvas.classList.add('held'); });
    canvas.addEventListener('pointermove', e => {
      const h = hands.get(e.pointerId); if (!h) return;
      const dx = e.clientX - h.x, dy = e.clientY - h.y; h.x = e.clientX; h.y = e.clientY;
      held = true;
      if (hands.size === 1) { aim.yaw -= dx * .4; aim.pitch = clamp(aim.pitch + dy * .35, -88, 88); } else if (hands.size === 2) { const g = gapOf(); aim.zoom = clamp(aim.zoom * g / pinch, .5, 5); pinch = g; }
      wake();
    });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => { hands.delete(e.pointerId); if (hands.size === 2) pinch = gapOf(); if (!hands.size) canvas.classList.remove('held'); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); aim.zoom = clamp(aim.zoom * Math.exp(-e.deltaY * .0012), .5, 5); wake(); }, { passive: false });
    // 크롬은 빠르게 끌고 뗀 손을 화면 밀기로 보고, 바로 다음에 누른 단추를 그 밀기를 멈추는 데 써 버린다. 끄는 동안 막아 두면 그러지 않는다
    canvas.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('dblclick', () => view());
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: ['yaw', 12], ArrowRight: ['yaw', -12], ArrowUp: ['pitch', 9], ArrowDown: ['pitch', -9] }[e.key]; if (!k) return; e.preventDefault(); held = true; aim[k[0]] += k[1]; aim.pitch = clamp(aim.pitch, -88, 88); wake(); });

    // 바닥 없이 작품만 찍은 그림. 전시장에 놓을 때 쓴다
    function snap(o, w, h, at) {
      bare = true; W = canvas.width = w; H = canvas.height = h; load(o, o.film.ops.length + 1);
      if (at) { Object.assign(aim, at); Object.assign(cam, aim); }
      paint(performance.now()); const c = P.sheet(w, h); c.getContext('2d').drawImage(canvas, 0, 0); return c;
    }
    // 그 순간을 그린 새 캔버스. 화면에 보이던 시간, 각도, 크기는 그대로 돌려놓는다. 모델의 크기가 바뀌어도 화면이 튀지 않게 단계 사이를 부드럽게 잇는다
    function still(t, { w = 480, h = w, bg = null, floor = false, yaw = aim.yaw, pitch = aim.pitch, zoom = 1 } = {}) {
      if (!model) return null;
      const was = { time, w: canvas.width, h: canvas.height }, at = v => { time = clamp(v, 0, end()); return frame(); }, room = i => fits[i] ??= wanted(at(i)), lo = Math.floor(clamp(t, 0, end())), hi = Math.min(end(), lo + 1), k = ease(clamp(t - lo, 0, 1)), a = room(lo), b = room(hi);
      canvas.width = w; canvas.height = h; render(at(t), { yaw, pitch, zoom }, Object.fromEntries(Object.keys(a).map(c => [c, a[c] + (b[c] - a[c]) * k])), w / h, !floor);
      const c = P.sheet(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.drawImage(canvas, 0, 0);
      time = was.time; canvas.width = was.w; canvas.height = was.h; if (on) { paint(performance.now()); wake(300); }
      return c;
    }
    function shot() { paint(performance.now()); return new Promise(ok => canvas.toBlob(ok, 'image/png')); }
    return {
      load, seek, play, pause, loop, view, shot, snap, frame: still, wake, end, cam: aim, get rate() { return rate; }, set rate(v) { rate = v > 0 ? v : 1; }, get looping() { return !!cycle; }, calm: () => calm.matches,
      show(v) { on = v; if (v) { fresh = true; resize(); wake(300); } else { run = cycle = null; if (raf) cancelAnimationFrame(raf); raf = 0; } },
      spread(v) { spread = v; wake(600); }, spin(v) { spin = v && !calm.matches; wake(); return spin; }, paper(id) { if (!model) return; model.paper = id; gl.image('skin', P.skin(id)); if (model.decor.length) { inkMap(model.film.states[model.n], model.decor, id, ink); gl.image('ink', ink); } wake(300); },
      get time() { return time; }, get playing() { return !!run; }, get spinning() { return spin; },
      glb: () => root.Ori.glb?.({ ...frame(), paper: model.paper, up: !!model.film.start?.up, crease, ink: time > model.n ? ink : null }), refresh() { wake(300); }
    };
  };
})(globalThis);
