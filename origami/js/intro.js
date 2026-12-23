// THRE3RIC 인트로, 종이접기판. 파란 색종이 한 장이 병풍처럼 접혔다가 세 박자로 펼쳐져 E3 기호가 되고,
// 글자가 팝업 카드처럼 일어선 뒤 화면 전체가 종이처럼 접혀 넘어가며 작업대가 나타난다.
(root => {
  const doc = root.document, KEY = 'thre3ric_intro:origami';
  // 시간표(1/1000초). beats는 세 갈래가 펼쳐지기 시작하는 순간이다
  const T = { land: 430, fold: 520, packed: 900, beats: [1010, 1330, 1700], swing: 400, word: 2060, still: 2700, out: 3450, end: 4150 };
  const INK = { light: { page: '#fbf6ea', back: '#efe6d2', ink: '#1c1b26', inkrim: 'rgba(255,253,246,.95)', core: '#eef4ff' }, dark: { page: '#17292f', back: '#263f46', ink: '#f6f1e2', inkrim: 'rgba(255,255,255,.55)', core: '#dfe9fb' } };
  const BLUE = [31, 117, 255], WHITE = [246, 248, 252];

  // 기호: 세로 기둥과 세 갈래. 좌표는 540 x 834.64 도면 기준이고, 두 세로선에서 접힌다
  const A = 183.6, M = 361.8, Z = 540, HI = 834.64, slope = x => 134.64 * (1 - x / 540);
  const SPINE = [[0, slope(0)], [A, slope(A)], [A, slope(A) + 700], [0, HI]], WHOLE = [[A, slope(A)], [Z, 0], [Z, 700], [A, slope(A) + 700]];
  const ARMS = [[[A, slope(A)], [Z, 0], [Z, 210], [A, 298.86]], [[A, 338.86], [506, 258.48], [378, 488.39], [A, 536.86]], [[A, 576.86], [Z, 488], [Z, 700], [A, slope(A) + 700]]];
  const LETTERS = [
    [0, 'M0 0L708 0L693 92L15 92ZM308 116L400 116L400 700L308 700Z'], [844, 'M844 0L936 0L936 700L844 700ZM1460 0L1552 0L1552 700L1460 700ZM960 304L1436 304L1436 396L960 396Z'],
    [1688, 'M1688 0L1780 0L1780 700L1688 700ZM1797 0L2344 0L2396 52L2396 313L2344 365L1797 365L1797 273L2275 273L2304 244L2304 121L2275 92L1797 92ZM2090 373L2396 700L2282 700L1985 373Z'],
    [2532, 'M2532 52L2584 0L2624 0L2624 700L2584 700L2532 648ZM2648 0L3240 0L3225 92L2648 92ZM2648 308L3163 308L3176 350L3163 392L2648 392ZM2648 608L3225 608L3240 700L2648 700Z', 1],
    [3376, 'M4084 648L4032 700L3992 700L3992 0L4032 0L4084 52ZM3968 92L3391 92L3376 0L3968 0ZM3968 392L3453 392L3440 350L3453 308L3968 308ZM3968 700L3376 700L3391 608L3968 608Z', 1],
    [4220, 'M4220 0L4312 0L4312 700L4220 700ZM4329 0L4876 0L4928 52L4928 313L4876 365L4329 365L4329 273L4807 273L4836 244L4836 121L4807 92L4329 92ZM4622 373L4928 700L4814 700L4517 373Z'],
    [5064, 'M5064 0L5156 0L5156 700L5064 700Z'], [5292, 'M5292 52L5344 0L5384 0L5384 700L5344 700L5292 648ZM5401 0L6000 0L5988 92L5401 92ZM5401 608L5988 608L6000 700L5401 700Z']];

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const inOut = k => k * k * k * (k * (k * 6 - 15) + 10), out = k => 1 - (1 - k) ** 3, back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  const shade = (c, v) => `rgb(${c.map(q => Math.round(clamp(q * v, 0, 255))).join()})`;
  // x = c에서 자른 왼쪽(s=1)이나 오른쪽(s=-1)
  function cut(poly, c, s) {
    const o = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = (c - p[0]) * s, b = (c - q[0]) * s; if (a >= 0) o.push(p); if (a * b < 0) o.push([c, p[1] + (q[1] - p[1]) * a / (a - b)]); });
    return o;
  }

  // 한지: 울퉁불퉁한 바탕과 긴 닥섬유에 왼쪽 위에서 빛을 비춘 결. 이어 붙여도 이음매가 없다
  let grain;
  function hanji() {
    if (grain) return grain;
    const N = 512, c = grain = doc.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), high = new Float32Array(N * N); c.width = c.height = N; let r = 19;
    const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (const [cells, amp] of [[5, 1.1], [11, .6], [90, .1], [256, .2]]) {
      const g = Float32Array.from({ length: cells * cells }, rnd), step = cells / N;
      for (let y = 0; y < N; y++) { const v = y * step, j = v | 0, b = v - j, j1 = (j + 1) % cells; for (let i = 0; i < N; i++) { const u = i * step, k = u | 0, a = u - k, k1 = (k + 1) % cells; high[y * N + i] += amp * ((g[j * cells + k] * (1 - a) + g[j * cells + k1] * a) * (1 - b) + (g[j1 * cells + k] * (1 - a) + g[j1 * cells + k1] * a) * b); } }
    }
    // 섬유는 굵고 드문 것과 가늘고 촘촘한 것 두 가지
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
    for (let i = 0; i < 620; i++) {
      const big = i < 70, px = rnd() * N, py = rnd() * N, a = rnd() * 6.3, l = big ? 70 + rnd() * 170 : 14 + rnd() * 60, b = (rnd() - .5) * l * .7; x.strokeStyle = `rgba(255,255,255,${big ? .3 + rnd() * .55 : .08 + rnd() * .26})`; x.lineWidth = big ? .8 + rnd() * 1.1 : .5 + rnd() * .5;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { x.beginPath(); x.moveTo(px + dx, py + dy); x.bezierCurveTo(px + dx + Math.cos(a) * l * .3 - Math.sin(a) * b, py + dy + Math.sin(a) * l * .3 + Math.cos(a) * b, px + dx + Math.cos(a) * l * .7 + Math.sin(a) * b * .6, py + dy + Math.sin(a) * l * .7 - Math.cos(a) * b * .6, px + dx + Math.cos(a) * l, py + dy + Math.sin(a) * l); x.stroke(); }
    }
    const im = x.getImageData(0, 0, N, N), d = im.data, hair = new Float32Array(N * N); for (let i = 0; i < hair.length; i++) hair[i] = d[i * 4] / 255;
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) {
      const at = y * N + i, up = ((y + N - 1) % N) * N + (i + N - 1) % N, l = high[at] - high[up], e = hair[at] - hair[up], v = l * .55 + e * .3 + hair[at] * .24 + (high[at] - 1) * .07;
      const o = at * 4; d[o] = d[o + 1] = v > 0 ? 255 : 40; d[o + 2] = v > 0 ? 252 : 44; d[o + 3] = Math.min(120, Math.abs(v) * 215);
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  // 손으로 자른 변의 들쭉날쭉함. 자리마다 늘 같은 값이라 움직여도 떨리지 않는다
  const rough = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

  function scene(canvas, look) {
    let x = canvas.getContext('2d'); const paper = x.createPattern(hanji(), 'repeat'), words = LETTERS.map(([at, d, blue]) => ({ at, path: new Path2D(d), blue }));
    let sheet = null, W = 1, H = 1, dpr = 1, k = 1, cx = 0, cy = 0, wk = 1, wy = 0;
    function size() {
      dpr = Math.min(root.devicePixelRatio || 1, 2); W = root.innerWidth; H = root.innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); sheet = null;
      const wide = Math.min(W * .64, H * .86, 620), low = wide * 700 / 6000;
      k = Math.min(H * .40 / HI, W * .48 / Z, 420 / HI); wk = wide / 6000;
      const tall = HI * k + Math.max(26, H * .055) + low; cx = W / 2; cy = (H - tall) / 2 + HI * k / 2 - H * .01; wy = (H + tall) / 2 - H * .01;
    }
    // 공간의 점을 화면으로. z가 높을수록 크고 조금 위로 보인다
    const spot = (px, py, z, o) => { const c = Math.cos(o.turn), s = Math.sin(o.turn), u = px - Z / 2, v = py - HI / 2, q = 2100 / (2100 - z - o.lift); return [cx + (u * c - v * s) * q * k, cy + (u * s + v * c - z * .2) * q * k + o.lift * -.22 * k]; };
    const trace = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); };
    // 조각 하나: 그림자, 자른 변의 흰 속살, 색, 결, 접힌 자리의 빛. put은 도면의 점을 화면으로 옮긴다
    function piece(src, put, z, color, light, tone) {
      const dst = [], cuts = [];
      src.forEach((p, i) => {
        const q = src[(i + 1) % src.length], fold = Math.abs(p[0] - q[0]) < .01 && src !== SPINE && (Math.abs(p[0] - A) < .01 || Math.abs(p[0] - M) < .01), n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 13)), a = put(...p), b = put(...q), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], run = [];
        for (let j = 0; j <= n; j++) { const t = j / n, w = fold || !j || j === n ? 0 : rough(mix(p[0], q[0], t), mix(p[1], q[1], t)) * 1.7 * k, s = [mix(a[0], b[0], t) + u[0] * w, mix(a[1], b[1], t) + u[1] * w]; run.push(s); if (j < n) dst.push(s); }
        if (!fold) cuts.push(run);
      });
      x.save(); trace(dst.map(([a, b]) => [a - 4000, b]));
      x.shadowColor = `rgba(20,22,50,${mix(.42, .18, clamp(z / 260))})`; x.shadowBlur = (6 + z * .17) * k * 2 * dpr; x.shadowOffsetX = (4000 + (5 + z * .17) * k) * dpr; x.shadowOffsetY = (9 + z * .36) * k * dpr; x.fillStyle = '#000'; x.fill(); x.restore();
      // 종이의 두께와 속살
      x.save(); x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (const run of cuts) run.forEach((p, i) => i ? x.lineTo(p[0], p[1] + 1.6 * k) : x.moveTo(p[0], p[1] + 1.6 * k)); x.strokeStyle = shade([182, 200, 236], light); x.lineWidth = 7.5 * k; x.stroke();
      x.beginPath(); for (const run of cuts) run.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.strokeStyle = look.core; x.lineWidth = 6.4 * k; x.stroke(); x.restore();
      x.save(); trace(dst); x.fillStyle = shade(color, light); x.fill(); x.clip();
      const xs = src.map(p => p[0]), ys = src.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), o = put(x0, y0), e = put(x1, y0), v = put(x0, y1);
      const l = put(x0, (y0 + y1) / 2), rr = put(x1, (y0 + y1) / 2), g = x.createLinearGradient(...l, ...(Math.hypot(l[0] - rr[0], l[1] - rr[1]) < 1 ? [l[0] + 1, l[1]] : rr)), c = t => t > 0 ? `rgba(255,255,255,${t})` : `rgba(4,18,70,${-t})`;
      g.addColorStop(0, c(tone[0])); g.addColorStop(.07, c(tone[0] * .55)); g.addColorStop(.34, c(tone[0] * .08)); g.addColorStop(.66, c(tone[1] * .08)); g.addColorStop(.93, c(tone[1] * .55)); g.addColorStop(1, c(tone[1])); x.fillStyle = g; x.fill();
      // 결은 종이에 붙어 함께 움직인다
      x.transform((e[0] - o[0]) / (x1 - x0), (e[1] - o[1]) / (x1 - x0), (v[0] - o[0]) / (y1 - y0), (v[1] - o[1]) / (y1 - y0), o[0], o[1]); x.scale(1.55, 1.55); x.translate(-x0 / 1.55, -y0 / 1.55); x.fillStyle = paper; x.fillRect(x0 / 1.55 - 9, y0 / 1.55 - 9, (x1 - x0) / 1.55 + 18, (y1 - y0) / 1.55 + 18); x.restore();
    }
    // 눌러 접은 자국: 어두운 골과 바로 옆의 밝은 등
    const crease = (a, b, deep) => { x.save(); x.lineCap = 'round'; for (const [d, w, c] of [[0, 3.4, `rgba(4,22,84,${deep})`], [2.8, 2, `rgba(255,255,255,${deep * 1.25})`]]) { x.beginPath(); x.moveTo(a[0] + d * k, a[1]); x.lineTo(b[0] + d * k, b[1]); x.strokeStyle = c; x.lineWidth = w * k; x.stroke(); } x.restore(); };

    // 갈래 하나를 q만큼 편 모습. 안쪽 칸은 책장처럼 넘어가고 바깥 칸은 그 끝에 매달려 미끄러진다
    function arm(poly, q, o) {
      const w = M - A, th = Math.PI * (1 - q), c = Math.cos(th), s = Math.sin(th), dip = -Math.sin(Math.PI * q) * .55;
      const hx = A + w * c, hz = w * s, flatness = Math.abs(c);
      piece(cut(poly, M, 1), (a, b) => spot(A + (a - A) * c, b, (a - A) * s + 2, o), hz * .5, c < 0 ? WHITE : BLUE, .72 + .24 * flatness - (c < 0 ? .02 : 0), c < 0 ? [-.1, .1] : [-.26, .2]);
      piece(cut(poly, M, -1), (a, b) => spot(hx + (a - M) * Math.cos(dip), b, hz + (a - M) * Math.sin(dip) + 4, o), hz, BLUE, 1.05 + .14 * Math.sin(Math.PI * q), [.24, -.12]);
      if (q > .98) { const at = (px, side) => { const line = cut(poly, px, side).filter(p => Math.abs(p[0] - px) < .01).sort((a, b) => a[1] - b[1]); return [spot(px, line[0][1], 0, o), spot(px, line.at(-1)[1], 0, o)]; }; crease(...at(M, 1), .3); crease(spot(A, poly[0][1], 0, o), spot(A, poly.at(-1)[1], 0, o), .34); }
    }
    // 틈을 오려 낸 종이 조각이 흩날린다
    const bits = Array.from({ length: 16 }, (_, i) => ({ x: 120 + (i * 53) % 130, y: 180 + (i * 131) % 520, vx: ((i * 37) % 100 - 40) * 5.4, vy: -160 - (i * 71) % 260, r: 9 + (i * 13) % 15, w: (i % 2 ? 1 : -1) * (3 + i % 5), at: T.beats[i % 3] + 60 }));
    function scraps(t) {
      for (const b of bits) {
        const s = (t - b.at) / 1000; if (s < 0 || s > 1.5) continue;
        const px = cx + (b.x - Z / 2 + b.vx * s) * k, py = cy + (b.y - HI / 2 + b.vy * s + 620 * s * s) * k, f = Math.cos(s * b.w * 2);
        x.save(); x.globalAlpha = clamp((1.5 - s) * 2.4); x.translate(px, py); x.rotate(s * b.w); x.scale(1, f); x.fillStyle = f > 0 ? shade(BLUE, 1.05) : '#eef3fb'; x.beginPath(); x.moveTo(-b.r * k * 1.6, b.r * k * .5); x.lineTo(b.r * k * 1.6, -b.r * k); x.lineTo(b.r * k * .7, b.r * k); x.closePath(); x.fill(); x.fillStyle = paper; x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.stroke(); x.restore();
      }
    }

    function symbol(t) {
      const fall = out(part(t, 0, T.land)), o = { lift: 620 * (1 - fall), turn: -.34 * (1 - fall) }, a = part(t, 0, 160);
      x.save(); x.globalAlpha = a;
      const thud = T.beats.reduce((s, b) => s + Math.exp(-Math.max(0, t - b - T.swing) / 90) * (t > b + T.swing ? 1 : 0), 0); o.lift += thud * 7;
      piece(SPINE, (a, b) => spot(a, b, 0, o), o.lift * .7, BLUE, 1, [.14, -.2]);
      if (t < T.packed) { const q = 1 - inOut(part(t, T.fold, T.packed)); arm(WHOLE, q, o); } else { const q = T.beats.map(b => { const v = part(t, b, b + T.swing); return v < 1 ? inOut(v ** .8) : 1; }); [0, 1, 2].filter(i => q[i] === 1).concat([0, 1, 2].filter(i => q[i] < 1)).forEach(i => arm(ARMS[i], q[i], o)); }
      x.restore(); scraps(t);
    }
    function word(t) {
      words.forEach((w, i) => {
        const v = part(t, T.word + i * 48, T.word + i * 48 + 360); if (!v) return;
        const up = back(v), left = cx + (w.at - 3000) * wk, tilt = rough(w.at, 3) * .022, thick = Math.max(.9, 9 * wk);
        x.save(); x.translate(left, wy); x.transform(1, 0, (1 - up) * -.5, up, 0, 0); x.scale(wk, wk); x.translate(0, rough(w.at, 7) * 9); x.rotate(tilt); x.translate(-w.at, -700); x.lineJoin = 'round';
        x.globalAlpha = clamp(v * 3); x.shadowColor = `rgba(20,20,40,${.42 * clamp(up)})`; x.shadowBlur = 6 * dpr; x.shadowOffsetX = 2 * dpr; x.shadowOffsetY = 4 * dpr;
        x.strokeStyle = w.blue ? look.core : look.inkrim; x.lineWidth = thick * 2 / wk; x.stroke(w.path); x.shadowColor = 'transparent';
        x.fillStyle = w.blue ? shade(BLUE, .8 + .2 * clamp(up)) : look.ink; x.fill(w.path); x.save(); x.clip(w.path); x.scale(.72 / wk, .72 / wk); x.fillStyle = paper; x.fillRect(w.at * wk / .72 - 9, -9, 760 * wk / .72 + 18, 720 * wk / .72 + 18); x.restore(); x.restore();
      });
    }
    // 바탕은 움직이지 않으므로 한 번만 그려 둔다
    function page() {
      if (!sheet) { const keep = x; sheet = doc.createElement('canvas'); sheet.width = canvas.width; sheet.height = canvas.height; x = sheet.getContext('2d', { alpha: false }); x.setTransform(dpr, 0, 0, dpr, 0, 0); backing(); x = keep; }
      x.drawImage(sheet, 0, 0, W, H);
    }
    function backing() {
      x.fillStyle = look.page; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = look === INK.dark ? .34 : .62; x.fillStyle = paper; x.fillRect(0, 0, W, H); x.restore();
      const g = x.createRadialGradient(cx - W * .12, cy - H * .16, 0, cx, cy, Math.hypot(W, H) * .62); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,25,0,.17)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // 네 겹으로 접어 두었던 자국
      const mark = (a, b, c, d, u) => { const s = u ? x.createLinearGradient(0, b - 26, 0, b + 26) : x.createLinearGradient(a - 26, 0, a + 26, 0); s.addColorStop(0, 'rgba(60,40,10,0)'); s.addColorStop(.48, 'rgba(60,40,10,.10)'); s.addColorStop(.5, 'rgba(60,40,10,.20)'); s.addColorStop(.53, 'rgba(255,255,255,.34)'); s.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = s; x.fillRect(a - (u ? 0 : 26), b - (u ? 26 : 0), c, d); };
      x.save(); x.globalAlpha = look === INK.dark ? .35 : .8; mark(W * .24, 0, 52, H); mark(W * .76, 0, 52, H); mark(0, H * .86, W, 52, true); x.restore();
    }

    // 화면 한 장을 오른쪽 아래에서 왼쪽 위로 접어 넘긴다
    function draw(t) {
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      const go = part(t, T.out, T.end), n = [-Math.cos(.62), -Math.sin(.62)], span = -(W * n[0] + H * n[1]), d = inOut(go) * (span + 30), side = p => (p[0] - W) * n[0] + (p[1] - H) * n[1] - d;
      const rect = [[0, 0], [W, 0], [W, H], [0, H]], half = s => { const o = []; rect.forEach((p, i) => { const q = rect[(i + 1) % 4], a = side(p) * s, b = side(q) * s; if (a >= 0) o.push(p); if (a * b < 0) o.push([mix(p[0], q[0], a / (a - b)), mix(p[1], q[1], a / (a - b))]); }); return o; };
      const keep = go ? half(1) : rect;
      if (keep.length > 2) { x.save(); trace(keep); x.clip(); page(); symbol(t); word(t); x.restore(); }
      if (!go) return;
      const flap = half(-1).map(p => { const v = side(p); return [p[0] - 2 * v * n[0], p[1] - 2 * v * n[1]]; }); if (flap.length < 3) return;
      x.save(); trace(flap); x.shadowColor = 'rgba(6,20,40,.42)'; x.shadowBlur = 22 * dpr; x.shadowOffsetX = 9 * dpr; x.shadowOffsetY = 12 * dpr; x.fillStyle = look.back; x.fill(); x.shadowColor = 'transparent';
      const e = [W + n[0] * d, H + n[1] * d], g = x.createLinearGradient(...e, e[0] + n[0] * 260, e[1] + n[1] * 260); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.12, 'rgba(255,255,255,.12)'); g.addColorStop(.5, 'rgba(40,25,0,.09)'); g.addColorStop(1, 'rgba(40,25,0,0)');
      x.fillStyle = g; x.fill(); x.save(); x.clip(); x.globalAlpha = .62; x.fillStyle = paper; x.fillRect(0, 0, W, H); x.restore(); trace(flap); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5; x.stroke(); x.restore();
    }
    size();
    return { draw, size };
  }

  const dark = () => { const t = doc.documentElement.dataset.theme; return t ? t === 'dark' : !!root.matchMedia?.('(prefers-color-scheme: dark)').matches; };
  let playing = null;
  // 앞이 가려진 동안 뒤쪽 화면은 그리지 않는다. 글자까지 다 서서 멈춘 때에 미리 걷어 둔다
  const unveil = () => { if (doc.documentElement.classList.contains('veil')) { doc.documentElement.classList.remove('veil'); root.dispatchEvent(new Event('unveil')); } };
  function play({ sound = true } = {}) {
    if (playing) return playing;
    const box = doc.getElementById('intro'), calm = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const canvas = doc.createElement('canvas'), end = () => { doc.documentElement.classList.remove('intro'); box.replaceChildren(); box.style.cssText = ''; };
    box.replaceChildren(canvas); doc.documentElement.classList.add('intro', ...(calm ? [] : ['veil']));
    return playing = new Promise(done => {
      let s, t0 = 0, raf = 0, hush = null, from = 0, over = false;
      const finish = () => { if (over) return; over = true; unveil(); root.cancelAnimationFrame(raf); clearTimeout(guard); root.removeEventListener('resize', fit); root.removeEventListener('keydown', key, true); end(); playing = null; done(); };
      const fit = () => s?.size();
      // 누르면 바로 접혀 넘어간다
      const skip = () => { hush?.(); if (calm) return finish(); const t = performance.now() - t0 + from; if (t < T.out) { unveil(); from += T.out - t; } };
      const key = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); skip(); };
      const guard = setTimeout(finish, 12000);
      try { s = scene(canvas, INK[dark() ? 'dark' : 'light']); } catch (e) { console.warn('인트로를 건너뜁니다.', e); return finish(); }
      box.style.background = 'none';
      root.addEventListener('resize', fit); root.addEventListener('keydown', key, true); box.onpointerdown = e => { e.preventDefault(); skip(); };
      if (sound && !calm) root.Ori.sound?.intro([[T.fold / 1000 + .2, 0], ...T.beats.map(b => [(b + T.swing * .5) / 1000, 0]), [T.out / 1000 + .2, 1]], (T.word + 120) / 1000).then(h => { hush = h; if (over) h?.(); });
      const tick = now => {
        if (over) return;
        if (!t0) t0 = now;
        const t = now - t0 + from;
        if (!canvas.width || !canvas.height) { raf = root.requestAnimationFrame(tick); if (t >= T.end) finish(); return; }
        try {
          if (calm) { s.draw(T.still); canvas.style.opacity = Math.min(1, t / 250, (1500 - t) / 300); if (t > 1500) return finish(); } else { if (t > T.still + 150) unveil(); s.draw(t); if (t >= T.end) return finish(); }
        } catch (e) { console.warn('인트로를 건너뜁니다.', e); return finish(); }
        raf = root.requestAnimationFrame(tick);
      };
      raf = root.requestAnimationFrame(tick);
    });
  }
  // 한 번 켤 때 한 번만 보여 준다. 주소에 ?intro=0이나 1을 붙이면 끄거나 다시 볼 수 있다
  function wanted() {
    const q = new URLSearchParams(root.location.search).get('intro');
    if (q === '0' || root.navigator.webdriver) return false;
    let seen = false; try { seen = root.sessionStorage.getItem(KEY) === '1'; root.sessionStorage.setItem(KEY, '1'); } catch { /* 저장이 막힌 곳에서는 열 때마다 보인다 */ }
    return q === '1' || !seen;
  }

  (root.Ori ??= {}).intro = { play, wanted, T, still(canvas, t, night) { const s = scene(canvas, INK[night ? 'dark' : 'light']); s.draw(t); return s; } };
})(globalThis);
