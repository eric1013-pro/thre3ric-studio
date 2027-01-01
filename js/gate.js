// 입장: 스튜디오 인트로의 세 줄이 화면 가운데의 E 로 모이고, 파란 바탕이 같은 기울기로 지나가며 E 가 창문이 된다. 그 창문으로 첫 작품에 들어간다.
// 창을 연 동안 한 번만 나온다. 누르거나 아무 키를 치면 건너뛴다. 움직임 줄이기나 '움직임 멈추기', 다른 페이지에서 넘어왔을 때, 자리를 정해 왔을 때(#)는 나오지 않는다
(function () {
  var c = document.documentElement.classList, seen = false, still = false, gate = document.querySelector('.gate');
  try { seen = !!sessionStorage.getItem('t3-home-intro'); sessionStorage.setItem('t3-home-intro', '1'); still = localStorage.getItem('thre3ric-still') === '1'; } catch (e) {}
  if (seen || still || c.contains('came') || location.hash || document.hidden || !window.THRE3RIC || matchMedia('(prefers-reduced-motion: reduce)').matches) { gate.remove(); return; }
  var E = [[0, 134.64], [540, 0], [540, 210], [183.6, 298.86], [183.6, 338.86], [506, 258.48], [378, 488.39], [183.6, 536.86], [183.6, 576.86], [540, 488], [540, 700], [0, 834.64]], FX = 92, FY = 470, TILT = Math.tan(14 * Math.PI / 180), BLUE = '#1F75FF', GROUND = '#09090B';
  var mark = gate.querySelector('svg'), cv = gate.querySelector('canvas'), g = cv.getContext('2d'), over = false, raf = 0, told = false;
  c.add('t3-wait'); scrollTo(0, 0);
  var tell = function () { if (!told) { told = true; c.add('t3-in'); dispatchEvent(new Event('t3:open')); } };
  var end = function () { if (over) return; over = true; cancelAnimationFrame(raf); removeEventListener('keydown', skip, true); c.remove('t3-wait', 't3-go'); gate.remove(); tell(); };
  // 건너뛰려고 누른 키가 뒤의 페이지에서 또 일하지 않게 여기서 멈춘다
  var skip = function (e) { if (e.key === 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); end(); };
  setTimeout(end, 7000); // 무슨 일이 있어도 페이지는 보이게 한다
  var ease = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }, out = function (p) { return 1 - Math.pow(1 - p, 3); };
  var BAND = 620, ZOOM = 430, LAST = 1500;
  var go = function () {
    if (over) return; c.add('t3-go');
    var W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2), r = mark.getBoundingClientRect(), s0 = r.width / 540, s1 = Math.max(W / 168, H / 300) * 1.04, fx = r.left + FX * s0, fy = r.top + FY * s0, t0 = performance.now();
    cv.width = W * k; cv.height = H * k; mark.style.visibility = 'hidden';
    var letter = function (s, cx, cy) { E.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](cx + (p[0] - FX) * s, cy + (p[1] - FY) * s); }); g.closePath(); }, all = function () { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); };
    var rise = W * TILT, h = (H + rise) / 3;
    var step = function (now) {
      if (over) return; var t = now - t0, z = Math.max(0, Math.min(1, (t - ZOOM) / (LAST - ZOOM))), e = ease(z), s = s0 * Math.pow(s1 / s0, e), q = Math.min(1, e * 1.4), cx = fx + (W / 2 - fx) * q, cy = fy + (H / 2 - fy) * q;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      if (t < BAND + 140) {                                            // 세 줄이 지나간 자리는 밖이 파랑, 안이 창문이 된다
        g.fillStyle = GROUND; g.fillRect(0, 0, W, H); g.fillStyle = BLUE; g.beginPath(); letter(s, cx, cy); g.fill();
        g.save(); g.beginPath();
        for (var i = 0; i < 3; i++) { var p = out(Math.max(0, Math.min(1, (t - i * 70) / BAND))), x0 = W * (1 - p), y = function (x) { return i * h - x * TILT; }; if (p) { g.moveTo(x0, y(x0) - .6); g.lineTo(W, y(W) - .6); g.lineTo(W, y(W) + h + .6); g.lineTo(x0, y(x0) + h + .6); g.closePath(); } }
        g.clip(); g.clearRect(0, 0, W, H); g.beginPath(); all(); letter(s, cx, cy); g.fill('evenodd'); g.restore();
      } else { g.fillStyle = BLUE; g.beginPath(); all(); letter(s, cx, cy); g.fill('evenodd'); }
      if (t > LAST - 260) tell();
      if (t < LAST) raf = requestAnimationFrame(step); else end();
    };
    raf = requestAnimationFrame(step);
  };
  THRE3RIC.playBarsSplash({ sound: false, reducedMotion: false, background: GROUND, landOn: function () { return mark; }, onLand: function (skipped) { if (skipped) return end(); gate.addEventListener('pointerdown', end); addEventListener('keydown', skip, true); setTimeout(go, 430); } }).catch(end);
})();
