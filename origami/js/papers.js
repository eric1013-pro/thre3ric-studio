// 색종이 묶음: 색, 양면 색, 무늬. 무늬는 바탕이 투명한 이어 붙이기 그림(tile)이거나 종이 한 장 전체 그림(full)이다.
(root => {
  const sheet = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const TAU = Math.PI * 2;

  // 이름, 앞면, 뒷면, 그 밖: tile 무늬, ink 무늬 색, size 무늬 크기, face 얼굴을 그릴 색, two 양면 색종이
  const solid = {
    dahong: ['다홍', '#e0452c', '#fbf4e8'], gam: ['감빛', '#ee7b30', '#fff3e4'], chija: ['치자', '#f3b230', '#fdf7e6'], gaenari: ['개나리', '#f7d63e', '#fffbe6'],
    yeondu: ['연두', '#a5c944', '#f7fae8'], sol: ['솔빛', '#2f7d4f', '#eef6ee'], bichwi: ['비취', '#3fae96', '#ebf7f3'], haneul: ['하늘', '#6db8e0', '#eff8fd'],
    jjok: ['쪽빛', '#2c5ba6', '#eaf0f8'], bora: ['보라', '#7a5bb0', '#f3eefb'], jaju: ['자주', '#8e2f62', '#f7e8ee'], bunhong: ['분홍', '#ee8ca2', '#fdf0ef'],
    bam: ['밤빛', '#8a5535', '#f8efe4'], morae: ['모래', '#d9b88a', '#fbf5ea'], jae: ['잿빛', '#8b969e', '#f1f3f3'], meok: ['먹색', '#45424c', '#e9e6e0', { face: '#fbe9b7' }],
    nun: ['흰눈', '#fdfcf7', '#e8edf0'], hong: ['양면 빨강', '#dc3f35', '#dc3f35']
  };
  const twin = {
    ttalgi: ['딸기', '#e23a45', '#4f9a4a'], subak: ['수박', '#ef4f56', '#2f8a4d'], danggeun: ['당근', '#f0812e', '#5aa552'], dotori: ['도토리', '#b77b42', '#6d4327'],
    waffle: ['와플', '#d99a4e', '#fbd3dc', { tile: 'grid', ink: 'rgba(130,75,25,.4)', size: .11 }], namu: ['나무', '#2f8455', '#8a5a38'], muldang: ['무당', '#e0382f', '#2d2a33'],
    santa: ['산타', '#cf2e35', '#fffaf2'], gimbap: ['김밥', '#2f3b38', '#fffdf6'], penguin: ['펭귄', '#2f3a4a', '#fffdf8', { face: '#2a2024' }], byeol: ['별밤', '#28376f', '#f6d565']
  };
  const print = {
    mulgyeol: ['물결무늬', '#2f6fb3', '#f4f7fa', { tile: 'wave', ink: 'rgba(255,255,255,.62)' }], kkot: ['꽃무늬', '#d8405f', '#fff3ea', { tile: 'flower', ink: '#fff1ea' }],
    beotkkot: ['벚꽃', '#f6b7c5', '#fff7f7', { tile: 'sakura', ink: '#fffafa', size: .2 }], saekdong: ['색동', '#e0452c', '#fffaf0', { tile: 'saekdong', size: .3 }],
    mayeop: ['삼잎무늬', '#2f7d6b', '#f0f7f3', { tile: 'asanoha', ink: 'rgba(255,255,255,.7)', size: .17 }], mulbang: ['물방울', '#f0716a', '#fff7f2', { tile: 'dots', ink: '#fff6ee', size: .12 }],
    jul: ['줄무늬', '#3b8fc4', '#f3f9fc', { tile: 'stripe', ink: 'rgba(255,255,255,.75)', size: .1 }], check: ['체크', '#e76a6a', '#fff8f4', { tile: 'check', ink: 'rgba(255,255,255,.42)', size: .13 }],
    byeolmunui: ['별무늬', '#31407e', '#f4f2fb', { tile: 'star', ink: '#f7d766', size: .2 }], hateu: ['하트무늬', '#f39bb0', '#fff5f6', { tile: 'heart', ink: '#fff4f4', size: .15 }],
    ip: ['잎사귀', '#5b9a5e', '#f3f8ee', { tile: 'leaf', ink: '#dcedc4', size: .2 }], gureum: ['구름', '#7cc0de', '#f3fafd', { tile: 'cloud', ink: '#fdfefe', size: .26 }],
    jigjag: ['지그재그', '#f0a63a', '#fff8e8', { tile: 'zigzag', ink: 'rgba(255,255,255,.72)', size: .12 }], jogak: ['조각', '#f6efe2', '#e7d9c3', { tile: 'terrazzo', size: .34 }],
    sinmun: ['신문지', '#efeadd', '#e6dfcd', { tile: 'news', ink: 'rgba(50,46,42,.62)', size: .5, both: true }], keurapeuteu: ['누런 종이', '#c79a63', '#b98c57', { full: 'kraft', both: true }],
    mujigae: ['무지개', '#f08a5d', '#fffaf4', { full: 'rainbow' }], eunha: ['은하수', '#2b2a5c', '#e9e6f4', { full: 'galaxy', face: '#fbe9b7' }],
    geum: ['금박', '#d9a93b', '#fbf3dc', { full: 'gold' }], daeriseok: ['마블', '#dfe6ea', '#f7f7f4', { full: 'marble' }]
  };
  const colors = Object.create(null);                      // 받은 코드의 종이 이름을 그대로 찾아도 안전하다
  for (const [group, set] of Object.entries({ solid, print, twin })) for (const [id, [name, front, back, more]] of Object.entries(set)) colors[id] = { name, front, back, group, ...more };

  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const petals = (x, cx, cy, r, n, fat, dent = 0) => {
    for (let k = 0; k < n; k++) {
      const a = k * TAU / n - TAU / 4;
      x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath();
      x.moveTo(0, 0); x.bezierCurveTo(r * .3, -r * fat, r * .95, -r * fat, r, -r * dent * .5);
      if (dent) x.lineTo(r * (1 - dent), 0);
      x.lineTo(r, r * dent * .5); x.bezierCurveTo(r * .95, r * fat, r * .3, r * fat, 0, 0); x.fill(); x.restore();
    }
  };
  // 이어 붙였을 때 끊기지 않도록 가장자리를 넘는 그림은 맞은편에도 그린다
  const wrap = (N, x, y, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(x + dx, y + dy); };
  const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - TAU / 4, q = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); };
  const heart = (x, cx, cy, r) => { x.beginPath(); x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.6, cy - r * .2, cx - r * .7, cy - r * 1.3, cx, cy - r * .4); x.bezierCurveTo(cx + r * .7, cy - r * 1.3, cx + r * 1.6, cy - r * .2, cx, cy + r); x.fill(); };

  const TILE = {
    wave(x, N, ink, base) {
      const u = N / 96; x.lineWidth = 3 * u; x.strokeStyle = ink;
      for (const [cx, cy] of [[0, 48], [96, 48], [48, 72], [0, 96], [96, 96], [48, 120], [48, 24], [0, 0], [96, 0]].sort((a, b) => a[1] - b[1]))
        for (const r of [46, 32, 18]) { x.beginPath(); x.arc(cx * u, cy * u, r * u, Math.PI, 0); x.fillStyle = base; x.fill(); x.stroke(); }
    },
    flower(x, N, ink) {
      const u = N / 96, one = (cx, cy, r, c) => {
        x.fillStyle = c;
        for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - TAU / 4; x.beginPath(); x.arc((cx + Math.cos(a) * r * .62) * u, (cy + Math.sin(a) * r * .62) * u, r * .5 * u, 0, 7); x.fill(); }
        x.fillStyle = '#f3b230'; x.beginPath(); x.arc(cx * u, cy * u, r * .3 * u, 0, 7); x.fill();
      };
      one(26, 28, 17, ink); one(72, 74, 17, ink); one(74, 24, 9, '#f7b6bd'); one(24, 76, 9, '#f7b6bd');
    },
    sakura(x, N, ink) {
      for (const [cx, cy, r, a] of [[.28, .3, .2, .2], [.76, .74, .2, .9], [.76, .2, .11, .5], [.22, .8, .12, 1.4]]) wrap(N, cx * N, cy * N, (px, py) => {
        x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = ink; petals(x, 0, 0, r * N, 5, .42, .16);
        x.strokeStyle = x.fillStyle = '#e8718f'; x.lineWidth = N / 90;
        for (let k = 0; k < 5; k++) { const b = k * TAU / 5 - TAU / 4, l = r * N * .42; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(b) * l, Math.sin(b) * l); x.stroke(); x.beginPath(); x.arc(Math.cos(b) * l, Math.sin(b) * l, N / 60, 0, 7); x.fill(); }
        x.restore();
      });
    },
    saekdong(x, N) { ['#d8352f', '#f6c945', '#fdfaf2', '#2f8f5b', '#2f62b0', '#f08fae', '#7c4fa0', '#fdfaf2'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * N / 8, 0, N / 8 + 1, N); }); },
    asanoha(x, N, ink) {
      x.strokeStyle = ink; x.lineWidth = N / 46; x.lineJoin = 'round';
      const h = N / 2;
      for (const [cx, cy] of [[0, 0], [N, 0], [0, N], [N, N], [h, h]]) for (let k = 0; k < 8; k++) { const a = k * TAU / 8; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * h * (k % 2 ? .7072 : 1), cy + Math.sin(a) * h * (k % 2 ? .7072 : 1)); x.stroke(); }
      for (const [cx, cy] of [[h, 0], [0, h], [N, h], [h, N]]) { x.beginPath(); x.moveTo(cx, cy - h / 2); x.lineTo(cx + h / 2, cy); x.lineTo(cx, cy + h / 2); x.lineTo(cx - h / 2, cy); x.closePath(); x.stroke(); }
    },
    dots(x, N, ink) { x.fillStyle = ink; for (const [a, b] of [[.25, .25], [.75, .75]]) { x.beginPath(); x.arc(a * N, b * N, N * .13, 0, 7); x.fill(); } },
    stripe(x, N, ink) { x.fillStyle = ink; x.fillRect(0, 0, N * .36, N); },
    check(x, N, ink) { x.fillStyle = ink; x.fillRect(0, 0, N / 2, N); x.fillRect(0, 0, N, N / 2); },
    grid(x, N, ink) { x.fillStyle = ink; x.fillRect(0, 0, N * .14, N); x.fillRect(0, 0, N, N * .14); },
    star(x, N, ink) { x.fillStyle = ink; star(x, .27 * N, .28 * N, .17 * N); star(x, .75 * N, .73 * N, .12 * N); x.globalAlpha = .75; star(x, .78 * N, .2 * N, .06 * N); star(x, .22 * N, .78 * N, .07 * N); },
    heart(x, N, ink) { x.fillStyle = ink; heart(x, .26 * N, .28 * N, .13 * N); heart(x, .75 * N, .76 * N, .13 * N); },
    leaf(x, N, ink) {
      for (const [cx, cy, a] of [[.27, .28, .6], [.76, .72, -.5], [.78, .2, 2.3], [.22, .78, 3.9]]) wrap(N, cx * N, cy * N, (px, py) => {
        const r = N * .16; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = ink; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * .85, r, 0); x.quadraticCurveTo(0, r * .85, -r, 0); x.fill();
        x.strokeStyle = 'rgba(40,90,45,.55)'; x.lineWidth = N / 80; x.beginPath(); x.moveTo(-r * 1.25, 0); x.lineTo(r * .7, 0); x.stroke(); x.restore();
      });
    },
    cloud(x, N, ink) {
      x.fillStyle = ink;
      for (const [cx, cy, r] of [[.3, .3, .1], [.76, .76, .1], [.8, .2, .055], [.2, .8, .06]]) wrap(N, cx * N, cy * N, (px, py) => { const q = r * N; x.beginPath(); x.arc(px - q * 1.1, py + q * .25, q * .75, 0, 7); x.arc(px, py - q * .25, q, 0, 7); x.arc(px + q * 1.15, py + q * .2, q * .8, 0, 7); x.fill(); });
    },
    zigzag(x, N, ink) { x.strokeStyle = ink; x.lineWidth = N * .16; for (const y of [.25, .75, -.25, 1.25]) { x.beginPath(); for (let i = -1; i <= 5; i++) x.lineTo(i * N / 4, y * N + (i % 2 ? N * .13 : -N * .13)); x.stroke(); } },
    terrazzo(x, N) {
      seed = 77;
      for (let i = 0; i < 46; i++) {
        const c = ['#e0705a', '#5a9f97', '#f0b64c', '#4a6b9c', '#c9a589', '#e9a7b1'][i % 6], r = N * (.018 + rnd() * .034), a = rnd() * 6, k = 4 + (i % 3);
        const at = Array.from({ length: k }, () => .7 + rnd() * .5);
        wrap(N, rnd() * N, rnd() * N, (px, py) => { x.fillStyle = c; x.beginPath(); at.forEach((q, j) => x.lineTo(px + Math.cos(a + j * TAU / k) * r * q, py + Math.sin(a + j * TAU / k) * r * q)); x.closePath(); x.fill(); });
      }
    },
    news(x, N, ink) {
      seed = 31; x.fillStyle = ink;
      for (const cx of [0, .34, .67]) {
        x.fillRect((cx + .02) * N, .02 * N, .28 * N, .045 * N);
        for (let y = .1; y < .98; y += .022) if (!(cx === .34 && y > .4 && y < .66)) for (let l = 0; l < .28;) { const w = .012 + rnd() * .03; x.globalAlpha = .8; if (l + w < .29) x.fillRect((cx + .02 + l) * N, y * N, w * N, N * .009); l += w + .007; }
        if (cx === .34) { x.globalAlpha = .4; x.fillRect(.36 * N, .41 * N, .28 * N, .23 * N); }
      }
    }
  };

  const FULL = {
    rainbow(x, N) { const g = x.createLinearGradient(0, 0, N, N); ['#ef5b5b', '#f79a4b', '#f8d85a', '#7cc37a', '#4fa9d8', '#5c6fc4', '#a466b8'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, N, N); },
    galaxy(x, N) {
      seed = 9; x.fillStyle = '#1f2150'; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 26; i++) { const t = rnd(), px = t * N, py = (1 - t) * N + (rnd() - .5) * N * .5, r = N * (.1 + rnd() * .2), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, ['rgba(196,92,170,.3)', 'rgba(78,120,214,.32)', 'rgba(110,70,190,.35)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); }
      for (let i = 0; i < 330; i++) { x.fillStyle = `rgba(255,250,225,${.3 + rnd() * .7})`; x.beginPath(); x.arc(rnd() * N, rnd() * N, N * (rnd() ** 4 * .0055 + .0009), 0, 7); x.fill(); }
      x.fillStyle = '#fff6cf'; for (let i = 0; i < 9; i++) star(x, rnd() * N, rnd() * N, N * (.006 + rnd() * .008));
    },
    gold(x, N) {
      seed = 5; const g = x.createLinearGradient(0, 0, N, N); [['#c08a22', 0], ['#f7dd86', .22], ['#cf9a2e', .42], ['#fbe9a6', .58], ['#c8902a', .78], ['#f3d272', 1]].forEach(([c, t]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? 'rgba(255,248,210,.13)' : 'rgba(120,75,5,.08)'; const px = rnd() * N, py = rnd() * N, r = N * (.01 + rnd() * .04); x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(px + Math.cos(k * 1.3) * r * (.6 + rnd()), py + Math.sin(k * 1.3) * r * (.6 + rnd())); x.fill(); }
    },
    kraft(x, N) { seed = 21; for (let i = 0; i < 1900; i++) { const a = rnd() * 6.3, l = N * (.004 + rnd() * .02), px = rnd() * N, py = rnd() * N; x.strokeStyle = i % 3 ? 'rgba(92,55,20,.2)' : 'rgba(255,238,205,.26)'; x.lineWidth = N / 1100 * (1 + rnd()); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } },
    marble(x, N) {
      seed = 14;
      for (let i = 0; i < 34; i++) {
        x.strokeStyle = ['rgba(84,125,150,.3)', 'rgba(206,150,130,.28)', 'rgba(255,255,255,.75)', 'rgba(60,85,110,.2)'][i % 4]; x.lineWidth = N * (.002 + rnd() * .013); x.beginPath();
        let px = -N * .1, py = rnd() * N * 1.4 - N * .2; x.moveTo(px, py);
        while (px < N * 1.1) { const nx = px + N * .12, ny = py + (rnd() - .55) * N * .16; x.quadraticCurveTo(px + N * .05, py + (rnd() - .5) * N * .12, nx, ny); px = nx; py = ny; }
        x.stroke();
      }
    }
  };

  const cache = new Map();
  const get = id => colors[id] ?? colors.dahong;
  // 그 면의 바탕색과 무늬. image가 있으면 size 크기로 이어 붙이고, whole이면 종이 한 장에 맞춘다
  function side(id, front) {
    const c = get(id), base = front ? c.front : c.back;
    if (!front && c.photoBack) return { base, image: c.photoBack, whole: true };      // 앞에서 비쳐 본 자리로 그린 뒷면
    if (!front && !c.both) return { base };
    if (c.photo) return { base, image: c.photo, whole: true };
    if (!c.tile && !c.full) return { base };
    const key = [c.tile ?? c.full, c.ink, base].join();
    if (!cache.has(key)) {
      const N = c.tile ? 256 : 1024, s = sheet(N), x = s.getContext('2d');
      (c.tile ? TILE[c.tile] : FULL[c.full])(x, N, c.ink ?? '#fff', base);
      cache.set(key, s);
    }
    return { base, image: cache.get(key), whole: !c.tile, size: c.size ?? .16 };
  }

  // 직접 만든 색종이. 사진은 그림 주소(data:)로 저장해 두고 읽어 들인다
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const goodCustom = d => !!d && typeof d === 'object' && typeof d.id === 'string' && /^my[a-z0-9]+$/.test(d.id) && hex(d.front) && hex(d.back) &&
    (d.tile == null || Object.hasOwn(TILE, d.tile)) && (d.ink == null || hex(d.ink)) && ['photo', 'photoBack'].every(k => d[k] == null || (typeof d[k] === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(d[k])));
  async function picture(src) {
    const im = new Image(); im.src = src; await im.decode();
    const s = sheet(1024), x = s.getContext('2d'), k = Math.max(1024 / im.width, 1024 / im.height);
    x.drawImage(im, (1024 - im.width * k) / 2, (1024 - im.height * k) / 2, im.width * k, im.height * k); return s;
  }
  async function add(d) {
    const c = { name: String(d.name ?? '내 색종이').slice(0, 20), front: d.front, back: d.back, group: 'mine', ...(d.tile && { tile: d.tile, ink: d.ink ?? '#ffffff', size: .16 }) };
    for (const k of ['photo', 'photoBack']) if (d[k]) c[k] = await picture(d[k]);
    colors[d.id] = c;
  }

  root.Ori.papers = { colors, get, side, tiles: { dots: '물방울', stripe: '줄무늬', check: '체크', grid: '격자', star: '별', heart: '하트', flower: '꽃', sakura: '벚꽃', leaf: '잎사귀', cloud: '구름', wave: '물결', zigzag: '지그재그', asanoha: '삼잎' }, goodCustom, add, remove: id => { if (colors[id]?.group === 'mine') delete colors[id]; } };
})(globalThis);
