// 전시장: 접은 작품을 종이 풍경에 놓고 한 장의 그림으로 저장한다

// ── 적어 두기. 화면을 모르며 Node에서 시험한다
// 탭 둘에서 함께 쓸 수 있으므로, 적기 전에 다시 읽어 그 사이에 저쪽에서 바뀐 것을 받아들인다.
// 옛 앱은 모르는 접기가 든 전시물을 목록에서 지우므로 그런 것은 hall2에 놓인 차례(z)와 함께 둔다
(root => {
  const { store } = root.Ori, VIEWS = { sea: '바다', meadow: '들판', night: '밤하늘', spring: '꽃 언덕', snow: '눈밭', table: '책상' };
  // 새 작품이 차례로 놓이는 자리. 서로 겹치지 않게 벌려 둔다
  const SLOTS = [[.5, .7], [.2, .66], [.8, .66], [.35, .46], [.65, .46], [.5, .24], [.18, .3], [.82, .3], [.35, .86], [.65, .86]];
  const n = v => Number.isFinite(v), good = i => i && typeof i.u === 'string' && [i.x, i.y, i.s, i.r].every(n) && (i.pat && typeof i.pat === 'string' || store.goodWork(i.work));
  const listed = k => { const l = store.table(k).items; return Array.isArray(l) ? l.filter(i => i && typeof i === 'object') : []; }, newer = i => !i.pat && !store.old(i.work);
  // items는 그릴 수 있는 것, spare는 이 앱이 아직 모르는 것. 모르는 것은 보이지 않아도 적을 때 함께 되돌려 놓는다
  function read() {
    const a = listed('hall'), b = listed('hall2'), view = store.table('hall').view, seen = new Set(), once = i => !seen.has(i.u) && seen.add(i.u);
    const late = b.filter(good).filter(once).sort((p, q) => (p.z ?? 0) - (q.z ?? 0)), items = a.filter(good).filter(once);
    for (const { z, ...i } of late) items.splice(Math.min(n(z) ? z : items.length, items.length), 0, i);
    return { view: Object.hasOwn(VIEWS, view) ? view : 'sea', items, spare: a.filter(i => !good(i)), spare2: b.filter(i => !good(i)) };
  }
  const note = d => ({ view: d.view, was: new Map(d.items.map(i => [i.u, JSON.stringify(i)])) });
  function open() { const { view, items } = read(), d = { view, items }; d.base = note(d); return d; }
  // 저쪽에서 바뀐 것을 d에 받아들인다. 이쪽에서 만진 것은 이쪽이 이긴다. 받아들인 것이 있으면 true
  // base는 마지막으로 읽거나 적은 자료다. 받아들인 것을 base에도 적어 두어야, 그것을 이쪽에서 만진 것으로 잘못 알고 되살리지 않는다
  function sync(d, now = read()) {
    const { view, was } = d.base, row = l => l.map(i => i.u).filter(u => was.has(u)), kin = l => { const s = new Set(l.map(i => i.u)); return [...was.keys()].filter(u => s.has(u)).join(); };
    const moved = l => row(l).join() !== kin(l), follow = !moved(d.items) && moved(now.items);       // 차례를 저쪽만 바꾸었으면 그 차례를 따른다
    const theirs = new Map(now.items.map(i => [i.u, i])), text = i => JSON.stringify(i), before = text(d.items) + d.view;
    const mine = d.items.filter(i => theirs.has(i.u) || !was.has(i.u) || was.get(i.u) !== text(i));
    for (const i of mine) { const t = theirs.get(i.u); if (t && was.get(i.u) === text(i) && text(t) !== text(i)) { for (const k of Object.keys(i)) delete i[k]; Object.assign(i, t); } }
    const have = new Set(mine.map(i => i.u)); d.items.splice(0, d.items.length, ...mine, ...now.items.filter(i => !have.has(i.u) && !was.has(i.u)));
    if (follow) { const at = new Map(now.items.map((i, k) => [i.u, k])); d.items.sort((a, b) => (at.get(a.u) ?? 1e9) - (at.get(b.u) ?? 1e9)); }
    if (d.view === view) d.view = now.view; d.base = note(now); return before !== text(d.items) + d.view;
  }
  function keep(d) {
    const now = read(); sync(d, now); const late = d.items.flatMap((i, z) => newer(i) ? [{ ...i, z }] : []).concat(now.spare2);
    if ((late.length || store.get('hall2')) && !store.set('hall2', { items: late })) return false;
    if (!store.set('hall', { view: d.view, items: [...d.items.filter(i => !newer(i)), ...now.spare] })) return false;
    d.base = note(d); return true;
  }
  // 놓을 전시물 하나. 책상의 종이는 되돌리고 더 접을 때 제자리에서 바뀌므로 그 순간의 것을 베낀다. work는 저장된 내 작품이고, 얼굴과 스티커도 함께 간다
  function exhibit({ pat, work, start = pat?.start, ops = pat?.steps?.map(s => s.op), paper, yaw, pitch }, n) {
    if (!pat && !ops?.length) return null; const w = work ?? { name: pat?.name ?? '내 종이', start, ops, paper };
    const what = pat && !pat.mine ? { pat: pat.id } : { work: structuredClone({ name: w.name, start: w.start, ops: w.ops, paper: w.paper, ...(w.stick && { stick: w.stick }), ...(w.look && { look: w.look }) }) }, [x, y] = SLOTS[n % SLOTS.length];
    return { u: 'p' + Date.now().toString(36) + n, ...what, paper, ...(yaw != null && { yaw: Math.round(yaw), pitch: Math.round(pitch) }), x, y, s: 1, r: 0, m: false };
  }
  root.Ori.hang = { VIEWS, open, sync, keep, exhibit, count: () => read().items.length };
})(globalThis);

// ── 화면
(root => {
  if (!root.document) return;
  const { store, paper: P, ui, app, hang } = root.Ori, { $, el, button, icon, on, toast } = ui, { VIEWS } = hang;
  const c = $('scenery'), x = c.getContext('2d'), sprites = new Map();
  let D = null, W = 1, H = 1, dpr = 1, backdrop = null, chosen = null, open = false;

  // 다른 탭에서 놓거나 뺀 것까지 담는다
  function load() { if (!D) D = hang.open(); else hang.sync(D); if (chosen && !D.items.includes(chosen)) choose(null); }
  function keep() {
    clearTimeout(c.t); c.t = 0; const view = D.view, n = D.items.length, ok = hang.keep(D); if (chosen && !D.items.includes(chosen)) choose(null);
    if (open && D.view !== view) turn(); else if (D.items.length !== n) paint();
    if (!ok) toast('이 브라우저에 저장하지 못해, 창을 닫으면 이 배치가 사라져요.'); return ok;
  }
  const model = i => i.pat ? root.Ori.patterns.find(p => p.id === i.pat) : store.toPattern({ id: i.u, ...i.work });

  // ── 풍경. 오려 붙인 종이처럼 겹마다 그림자를 둔다
  function layer(g, color, pts, soft = true) {
    g.save(); g.shadowColor = 'rgba(8,30,40,.28)'; g.shadowBlur = H * .016; g.shadowOffsetY = -H * .004; g.fillStyle = color; g.beginPath(); g.moveTo(-9, H + 9); g.lineTo(-9, pts[0][1] * H);
    pts.forEach(([a, b], i) => { const [p, q] = pts[i + 1] ?? [a, b]; soft ? g.quadraticCurveTo(a * W, b * H, (a + p) / 2 * W, (b + q) / 2 * H) : g.lineTo(a * W, b * H); }); g.lineTo(W + 9, pts.at(-1)[1] * H); g.lineTo(W + 9, H + 9); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.stroke(); g.restore();
  }
  const disc = (g, a, b, r, color) => { g.save(); g.shadowColor = 'rgba(8,30,40,.22)'; g.shadowBlur = H * .015; g.shadowOffsetY = H * .005; g.fillStyle = color; g.beginPath(); g.arc(a * W, b * H, r * Math.min(W, H), 0, 7); g.fill(); g.restore(); };
  const cloud = (g, a, b, k, color = '#fffdf7') => { g.save(); g.shadowColor = 'rgba(8,30,40,.18)'; g.shadowBlur = H * .012; g.shadowOffsetY = H * .005; g.fillStyle = color; const u = Math.min(W, H) * k; g.beginPath(); g.arc(a * W - u, b * H, u * .55, 0, 7); g.arc(a * W, b * H - u * .35, u * .8, 0, 7); g.arc(a * W + u, b * H, u * .6, 0, 7); g.rect(a * W - u, b * H, u * 2, u * .55); g.fill(); g.restore(); };
  const sky = (g, a, b) => { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, W, H); };
  let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const flower = (g, px, py, r, color, mid) => { g.fillStyle = color; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(px + Math.cos(k * 1.257) * r, py + Math.sin(k * 1.257) * r, r * .72, 0, 7); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(px, py, r * .5, 0, 7); g.fill(); };
  const PAINT = {
    sea(g) {
      sky(g, '#bfe6e6', '#eaf5e6'); disc(g, .8, .2, .09, '#f0703f'); cloud(g, .22, .2, .05); cloud(g, .55, .12, .035);
      layer(g, '#8fcabd', [[0, .5], [.15, .4], [.32, .52], [.5, .43], [.72, .55], [.9, .44], [1.1, .5]]);
      [['#4fa6b5', .58], ['#38909f', .7], ['#2a7788', .83]].forEach(([k, y], i) => { const n = Math.max(5, Math.round(W / H * 6)); layer(g, k, Array.from({ length: n * 2 + 1 }, (_, j) => [j / (n * 2) * 1.1 - .05 - i * .015, y + (j % 2 ? -.02 : .014)])); });
    },
    meadow(g) {
      sky(g, '#cfeaf2', '#f7f6df'); disc(g, .2, .2, .08, '#f7c23c'); cloud(g, .62, .18, .05); cloud(g, .86, .3, .035);
      layer(g, '#b6dca0', [[0, .5], [.2, .42], [.45, .54], [.7, .4], [1, .52]]); layer(g, '#8ec77d', [[0, .66], [.25, .57], [.5, .66], [.8, .56], [1.05, .64]]); layer(g, '#63a85e', [[0, .8], [.3, .74], [.6, .82], [1.05, .74]]);
      seed = 12; for (let i = 0; i < 26; i++) flower(g, rnd() * W, (.84 + rnd() * .14) * H, H * .008, ['#fffdf5', '#f7d84a', '#f08fae'][i % 3], '#e8903a');
    },
    night(g) {
      sky(g, '#1b2452', '#44508c'); disc(g, .78, .22, .1, '#f8ebb4'); seed = 5; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,248,214,${.35 + rnd() * .65})`; g.beginPath(); g.arc(rnd() * W, rnd() * H * .6, (.6 + rnd() * 1.7) * H / 700, 0, 7); g.fill(); }
      cloud(g, .3, .3, .045, '#6470ab'); layer(g, '#3a4583', [[0, .6], [.2, .46], [.4, .62], [.62, .48], [.85, .63], [1.05, .52]]); layer(g, '#2b3568', [[0, .76], [.25, .66], [.5, .77], [.78, .66], [1.05, .76]]); layer(g, '#1e264e', [[0, .88], [.35, .82], [.7, .9], [1.05, .82]]);
    },
    spring(g) {
      sky(g, '#fbe3e6', '#fff6ea'); disc(g, .82, .2, .08, '#fff'); cloud(g, .2, .18, .045);
      layer(g, '#f6bccb', [[0, .5], [.18, .4], [.4, .53], [.63, .41], [.85, .52], [1.05, .44]]); layer(g, '#ee9db4', [[0, .66], [.25, .56], [.5, .67], [.78, .56], [1.05, .66]]); layer(g, '#8cc08a', [[0, .81], [.3, .75], [.6, .83], [1.05, .75]]);
      seed = 21; for (let i = 0; i < 34; i++) { g.save(); g.translate(rnd() * W, rnd() * H * .95); g.rotate(rnd() * 6); g.fillStyle = i % 3 ? '#fff4f6' : '#f49ab2'; g.beginPath(); g.ellipse(0, 0, H * .011, H * .006, 0, 0, 7); g.fill(); g.restore(); }
    },
    snow(g) {
      sky(g, '#b9d3e6', '#e9f1f5'); disc(g, .24, .2, .075, '#fff6d8'); layer(g, '#9dbdd4', [[0, .52], [.16, .36], [.3, .5], [.48, .3], [.66, .5], [.82, .38], [1.05, .54]], false); layer(g, '#d3e3ed', [[0, .68], [.28, .58], [.55, .68], [.8, .59], [1.05, .67]]); layer(g, '#f8fbfc', [[0, .81], [.32, .75], [.65, .82], [1.05, .76]]);
      for (const [a, b, k] of [[.1, .74, .09], [.17, .77, .06], [.88, .73, .1], [.8, .76, .06]]) for (let j = 0; j < 3; j++) { const u = H * k; g.save(); g.shadowColor = 'rgba(8,30,40,.25)'; g.shadowBlur = 6; g.fillStyle = ['#2f7467', '#38877a', '#439a8b'][j]; g.beginPath(); g.moveTo(a * W, b * H - u * (.75 + j * .5)); g.lineTo(a * W - u * (.62 - j * .14), b * H - u * j * .5); g.lineTo(a * W + u * (.62 - j * .14), b * H - u * j * .5); g.fill(); g.restore(); }
      seed = 33; g.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, (1 + rnd() * 2.4) * H / 700, 0, 7); g.fill(); }
    },
    table(g) {
      g.fillStyle = '#f3ead6'; g.fillRect(0, 0, W, H * .42); seed = 4; const y0 = H * .42, n = 6;
      for (let i = 0; i < n; i++) { const y = y0 + (H - y0) * (i / n) ** 1.25, z = y0 + (H - y0) * ((i + 1) / n) ** 1.25; g.fillStyle = ['#c08a58', '#b88050', '#c69262'][i % 3]; g.fillRect(0, y, W, z - y + 1); g.strokeStyle = 'rgba(80,45,15,.18)'; for (let k = 0; k < 7; k++) { const q = y + rnd() * (z - y); g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(W * .3, q + 4, W * .6, q - 5, W, q + 2); g.stroke(); } g.fillStyle = 'rgba(60,30,5,.35)'; g.fillRect(0, z - 1, W, 2); }
      const u = Math.min(W, H); g.save(); g.shadowColor = 'rgba(40,20,0,.3)'; g.shadowBlur = 14; g.fillStyle = '#8a5a34'; g.fillRect(W * .5 - u * .23, H * .05, u * .46, H * .29); g.restore(); g.fillStyle = '#bfe3ea'; g.fillRect(W * .5 - u * .21, H * .065, u * .42, H * .26); g.fillStyle = '#fffdf7'; g.beginPath(); g.arc(W * .5 + u * .1, H * .14, u * .035, 0, 7); g.fill(); g.fillStyle = '#8a5a34'; g.fillRect(W * .5 - 3, H * .065, 6, H * .26); g.fillRect(W * .5 - u * .21, H * .19, u * .42, 6);
    }
  };
  function scenery() {
    backdrop = P.sheet(c.width, c.height); const g = backdrop.getContext('2d'); g.scale(dpr, dpr); PAINT[D.view](g);
    g.fillStyle = g.createPattern(P.texture(), 'repeat'); g.fillRect(0, 0, W, H);
  }

  // ── 작품 그림. 빈 가장자리는 잘라 낸다
  function sprite(i) {
    const key = [i.u, i.paper, i.yaw, i.pitch].join();
    if (sprites.get(i.u)?.key === key) return sprites.get(i.u);
    const p = model(i); if (!p) return null;
    const s = root.Ori.film.shoot(p, P.colors[i.paper] ? i.paper : 'dahong', i), g = s.getContext('2d'), d = g.getImageData(0, 0, s.width, s.height).data; let x0 = s.width, x1 = 0, y0 = s.height, y1 = 0;
    for (let y = 0; y < s.height; y += 2) for (let q = 0; q < s.width; q += 2) if (d[(y * s.width + q) * 4 + 3] > 20) { x0 = Math.min(x0, q); x1 = Math.max(x1, q + 2); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 2); }
    const w = Math.max(2, x1 - x0), h = Math.max(2, y1 - y0), o = P.sheet(w, h); o.getContext('2d').drawImage(s, -x0, -y0); const r = { key, c: o, w, h }; sprites.set(i.u, r); return r;
  }
  // 화면 위의 크기와 자리. 자리는 화면에 대한 비율이라 돌려도 화면 밖으로 나가지 않는다
  function place(i) { let s = null; try { s = sprite(i); } catch { /* 그릴 수 없는 작품 하나가 전시장을 막지 않게 한다 */ } if (!s) return null; const k = Math.min(W, H, Math.max(W, H) * .62) * .32 * i.s / Math.max(s.w, s.h); return { s, k, x: i.x * W, y: i.y * H, w: s.w * k, h: s.h * k }; }
  function paint(g = x, plain = false) {
    if (!open || !backdrop) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(backdrop, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const i of D.items) {
      const p = place(i); if (!p) continue;
      g.save(); g.translate(p.x, p.y); g.rotate(i.r); g.scale(i.m ? -1 : 1, 1); g.shadowColor = 'rgba(6,26,36,.36)'; g.shadowBlur = 16 * dpr * i.s; g.shadowOffsetX = 5 * dpr * i.s; g.shadowOffsetY = 12 * dpr * i.s; g.drawImage(p.s.c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore();
      if (i === chosen && !plain) { g.save(); g.translate(p.x, p.y); g.rotate(i.r); const m = 10; g.strokeStyle = 'rgba(16,40,46,.5)'; g.lineWidth = 4; g.strokeRect(-p.w / 2 - m, -p.h / 2 - m, p.w + m * 2, p.h + m * 2); g.strokeStyle = '#fffdf2'; g.lineWidth = 2; g.setLineDash([8, 6]); g.strokeRect(-p.w / 2 - m, -p.h / 2 - m, p.w + m * 2, p.h + m * 2); g.restore(); }
    }
  }
  function resize() { const r = c.getBoundingClientRect(); if (!open || !r.width || !r.height) return; dpr = Math.min(root.devicePixelRatio || 1, 2); W = r.width; H = r.height; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); scenery(); paint(); }
  new ResizeObserver(resize).observe($('wall'));

  // ── 고르기와 옮기기
  function hit(px, py) { for (const i of [...D.items].reverse()) { const p = place(i); if (!p) continue; const a = -i.r, u = (px - p.x) * Math.cos(a) - (py - p.y) * Math.sin(a), v = (px - p.x) * Math.sin(a) + (py - p.y) * Math.cos(a), m = 8; if (Math.abs(u) < Math.max(22, p.w / 2 + m) && Math.abs(v) < Math.max(22, p.h / 2 + m)) return i; } return null; }
  const spot = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, hands = new Map(); let grip = null, pinch = null;
  const two = () => { const [a, b] = [...hands.values()]; return { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const size = v => Math.max(.3, Math.min(3, v)), clamp = v => Math.max(0, Math.min(1, v));
  // 빠르게 끌고 손을 떼면 브라우저가 화면을 미는 줄 알고 다음 누르기 하나를 삼킨다
  c.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  c.addEventListener('pointerdown', e => {
    if (e.button > 0) return; const p = spot(e); hands.set(e.pointerId, p); try { c.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
    if (hands.size === 2 && chosen) { pinch = { ...two(), s: chosen.s, r: chosen.r }; grip = null; return; }
    if (hands.size > 1) return;
    const i = hit(...p); choose(i); if (i) grip = { i, dx: i.x * W - p[0], dy: i.y * H - p[1] };
  });
  c.addEventListener('pointermove', e => {
    const p = spot(e); if (!hands.has(e.pointerId)) { c.style.cursor = hit(...p) ? 'grab' : ''; return; } hands.set(e.pointerId, p);
    if (pinch && hands.size === 2) { const t = two(); chosen.s = size(pinch.s * t.d / pinch.d); chosen.r = pinch.r + t.a - pinch.a; paint(); } else if (grip) { grip.i.x = clamp((p[0] + grip.dx) / W); grip.i.y = clamp((p[1] + grip.dy) / H); paint(); }
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, e => { if (!hands.delete(e.pointerId)) return; if (grip || pinch) keep(); pinch = null; if (!hands.size) grip = null; });
  c.addEventListener('wheel', e => { if (!chosen) return; e.preventDefault(); chosen.s = size(chosen.s * Math.exp(-e.deltaY * .001)); paint(); clearTimeout(c.t); c.t = setTimeout(keep, 300); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if ((e.key === 'Enter' || e.key === ' ') && D.items.length) { e.preventDefault(); return choose(D.items[(D.items.indexOf(chosen) + 1) % D.items.length]); } if (!chosen) return; if (k) { e.preventDefault(); chosen.x = clamp(chosen.x + k[0] * .015); chosen.y = clamp(chosen.y + k[1] * .015); change(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(); } });

  const change = () => { paint(); keep(); };
  function drop() { const at = D.items.indexOf(chosen), i = chosen; if (at < 0) return; D.items.splice(at, 1); choose(null); change(); toast('작품을 뺐어요.', '되돌리기', () => { D.items.splice(at, 0, i); choose(i); change(); }); }
  function shift(to) { const at = D.items.indexOf(chosen); D.items.splice(at, 1); D.items.splice(Math.max(0, Math.min(D.items.length, at + to)), 0, chosen); change(); }
  const ACTS = [['크게', 'plus', () => { chosen.s = size(chosen.s * 1.15); change(); }], ['작게', 'minus', () => { chosen.s = size(chosen.s / 1.15); change(); }], ['빼기', 'bin', drop],
    ['왼쪽으로', 'left', () => { chosen.r -= Math.PI / 12; change(); }], ['오른쪽으로', 'turn', () => { chosen.r += Math.PI / 12; change(); }],
    ['거울', 'mirror', () => { chosen.m = !chosen.m; change(); }], ['앞으로', 'up', () => shift(1)], ['뒤로', 'down', () => shift(-1)], ['종이 색', 'grid', () => { const ids = Object.keys(P.colors).filter(id => P.colors[id].group !== 'mine'); chosen.paper = ids[(ids.indexOf(chosen.paper) + 1) % ids.length]; change(); }]];
  $('piece').append(...ACTS.map(([name, i, f]) => el('button', { type: 'button', onclick: () => chosen && f() }, icon(i), name)));
  function choose(i) {
    chosen = i ?? null; for (const b of $('piece').children) b.disabled = !chosen;
    $('hallsay').textContent = chosen ? model(chosen)?.name ?? '' : D.items.length ? '작품을 끌어 옮기고, 두 손가락이나 휠로 크기를 바꾸세요.' : "'작품 놓기'를 눌러 첫 작품을 놓아 보세요."; paint();
  }

  // ── 여닫기와 놓기
  // 전시장이 열린 동안 뒤쪽 화면은 키보드로도 갈 수 없게 한다
  let from = null;
  const behind = v => { for (const e of document.querySelectorAll('header, main, aside, #menu')) e.inert = v; };
  function enter() { load(); if (!open) from = document.activeElement; behind(true); ui.show('hallsave', ui.canSave()); open = true; $('toast').hidden = true; document.body.classList.add('hall'); $('hallbox').hidden = false; resize(); turn(); choose(null); $('hallshut').focus({ preventScroll: true }); }
  function leave() { if (c.t) keep(); open = false; document.body.classList.remove('hall'); $('hallbox').hidden = true; behind(false); (from?.isConnected && from !== document.body && from.getClientRects().length ? from : $('more')).focus({ preventScroll: true }); app.board.refresh(); }
  function put({ pat, start, ops, paper, yaw, pitch }) {
    load();
    const work = pat?.mine ? store.list().find(q => q.id === pat.id) : null, i = hang.exhibit({ pat, work, paper, yaw, pitch, ...(!pat && { start, ops }) }, D.items.length);
    if (!i) return toast('접은 다음에 놓을 수 있어요.');
    if (D.items.length >= 40) return toast('전시장에는 40개까지 놓을 수 있어요. 안 쓰는 작품을 먼저 빼 주세요.');
    D.items.push(i); const kept = keep(); app.tell('hung', D.items.length);
    if (open) { choose(i); } else if (kept) toast('전시장에 놓았어요.', '보러 가기', () => { enter(); choose(D.items.find(q => q.u === i.u)); });
  }
  // 풍경을 바꾼다
  function turn() { for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.k === D.view); scenery(); paint(); }
  root.addEventListener('storage', e => { if (open && /\.hall2?$/.test(e.key ?? '.hall') && !hands.size) { load(); turn(); } });
  $('views').append(...Object.entries(VIEWS).map(([k, name]) => button(name, () => { D.view = k; turn(); keep(); }, { data: { k } })));
  on('hall', enter); on('m-hall', enter); on('hallshut', leave);
  on('hang', () => {
    const list = [...app.works(), ...root.Ori.patterns.filter(p => p.kind !== 'base')], done = store.table('done'); list.sort((a, b) => (b.mine ? 2 : done[b.id] ? 1 : 0) - (a.mine ? 2 : done[a.id] ? 1 : 0));
    $('picks').replaceChildren(...list.map(p => el('button', { type: 'button', className: 'card', data: { kind: p.kind ?? 'mine' }, onclick() { $('pickbox').close(); put({ pat: p, paper: p.paper }); } }, ui.lazy(() => P.thumb(p, 120, 104)), el('strong', { textContent: p.name })))); $('pickbox').showModal();
  });
  on('hallsave', async () => { const o = P.sheet(c.width, c.height), g = o.getContext('2d'); paint(g, true); if (await ui.save(await new Promise(ok => o.toBlob(ok, 'image/png')), '종이접기 전시장.png')) app.tell('shot'); });
  root.addEventListener('pagehide', () => { if (c.t) keep(); });      // 휠로 크기를 바꾼 직후 닫아도 남는다
  root.addEventListener('keydown', e => { if (open && e.key === 'Escape' && !document.querySelector('dialog[open]')) leave(); });
  root.Ori.hall = { put, enter, leave, get data() { if (!D) load(); return D; } };
})(globalThis);
