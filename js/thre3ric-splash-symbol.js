(function(){
/*!
 * THRE3RIC 부팅 스플래시 v2 — E3 심볼판 (칸 물결)
 * 글자 없이 블록 E 하나만. E 안의 칸들이 왼쪽 아래부터 물결처럼 켜지며 박자마다 한 단계씩 밝아진다:
 *   0.57초 남색 → 0.90초 파랑 → 1.27초 E3 파랑. 다 켜지면 매끈한 블록 E. 그리드 · 칸 사이 틈 · 빛 · 그라데이션 없음.
 * 이 파일은 tools/build.mjs 가 tools/splash-symbol.template.js 로부터 만든다. 고칠 때는 템플릿을 고친다.
 *
 * 사용 (워드마크판 thre3ric-splash.js 와 함수 이름 · 옵션이 같다 — 불러오는 파일만 바꾸면 된다):
 *   import { playThre3ricSplash } from './thre3ric-splash-symbol.js';
 *   await playThre3ricSplash();            // 끝나거나 건너뛰면 resolve
 *   startGame();
 */
const E3 = {"W":540,"H":700,"t":40,"xs":183.6,"y1":210,"y2":448,"xd":378,"dh":34,"skew":14,"lift":134.64}; // 블록 E 치수 (기울이기 전): W H t xs y1 y2 xd dh, skew(도), lift(기울여서 올라간 높이)
const VERSION = '2.5.0';

const THEMES = {
  dark: { bg: '#000000', ink: '#FFFFFF', accent: '#1F75FF' },
  light: { bg: '#FFFFFF', ink: '#0B0A16', accent: '#1F75FF' },
};

/** 박자 시각(ms). 워드마크판과 같은 0.57 / 0.90 / 1.27초 */
const BEAT = { b1: 570, b2: 900, b3: 1270, out: 2250 };
const EXIT_MS = 520;

const EASE_EXPO = 'cubic-bezier(.16,1,.3,1)';
const EASE_IN = 'cubic-bezier(.55,0,.85,.3)';
const EASE_SOFT = 'cubic-bezier(.25,.1,.25,1)';
const SVGNS = 'http://www.w3.org/2000/svg';
let uid = 0;

/* ---------- 블록 E 의 모양 (좌표는 기울이기 전) ---------- */
const { W, H, t, xs, y1, y2, xd, dh } = E3;
const VIEW_H = H + E3.lift;
const CX = W / 2;
const CY = VIEW_H / 2;
const SYMBOL_SHARE = 0.26; // 화면 높이에서 심볼이 차지하는 몫
const r2 = (n) => Math.round(n * 100) / 100;
const pathOf = (list) => 'M' + list.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
const skewAttr = `translate(0 ${E3.lift}) skewY(${-E3.skew})`;
const E_PATH = pathOf([
  [0, 0], [W, 0], [W, y1], [xs, y1], [xs, y1 + t], [W - dh, y1 + t], [xd, y2],
  [xs, y2], [xs, y2 + t], [W, y2 + t], [W, H], [0, H],
]);

/** 파랑 톤온톤 — 남색 → 중간 파랑 → E3 파랑(accent). 모두 단색, 섞지 않는다 */
const TONES = { deep: '#0B2F80', mid: '#1652D8' };
const NOTE = { A3: 220, E4: 329.63, A4: 440, D5: 587.33 };

/* ---------- 칸 물결 ----------
 * E 를 54 단위 칸으로 나눠, 칸마다 왼쪽 아래 대각선부터 조금씩 늦게 켠다. 박자마다 한 겹씩 더 밝은 파랑이 덮는다.
 * 칸은 3 단위씩 겹쳐 이음매가 안 보이고, 반투명 단계 없이 한 번에 켠다.
 * 칸마다 opacity 를 움직이면 브라우저가 칸을 따로따로 합성해 칸 경계에 옅은 세로줄이 생긴다 → visibility 로 켠다. */
const CELL = 54;
const CELL_OVERLAP = 3;
const CELL_STEP = { b1: 13, b2: 11, b3: 7 }; // 대각선 한 줄마다 늦어지는 시간(ms)
const COLS = Math.ceil(W / CELL);
const ROWS = Math.ceil(H / CELL);
const SPAN = COLS - 1 + ROWS - 1; // 대각선 개수 - 1
/** 3박 물결이 끝까지 가서 E 가 다 켜진 시각 */
const LIT = BEAT.b3 + SPAN * CELL_STEP.b3 + 1;

function buildWave(c) {
  const clipId = c.ids('clip');
  const cp = c.el('clipPath', { id: clipId }, c.defs);
  c.el('path', { d: E_PATH }, cp);
  const size = CELL + CELL_OVERLAP;
  const layer = (fill, at, step) => {
    const g = c.el('g', { 'clip-path': `url(#${clipId})` }, c.stage);
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const cell = c.el('rect', { x: i * CELL - CELL_OVERLAP / 2, y: j * CELL - CELL_OVERLAP / 2, width: size, height: size, fill }, g);
        const on = at + (i + (ROWS - 1 - j)) * step;
        c.track(cell, 'visibility', [[on - 1, 'hidden'], [on, 'visible']]);
      }
    }
    return g;
  };
  const layers = [
    layer(TONES.deep, BEAT.b1, CELL_STEP.b1),
    layer(TONES.mid, BEAT.b2, CELL_STEP.b2),
    layer(c.th.accent, BEAT.b3, CELL_STEP.b3),
  ];
  // 다 켜지면 칸들을 걷고 매끈한 E 하나만 남긴다 + 아주 작은 숨
  for (const g of layers) c.track(g, 'opacity', [[LIT, 1], [LIT + 1, 0]]);
  const solid = c.el('path', { d: E_PATH, fill: c.th.accent }, c.stage);
  c.track(solid, 'opacity', [[LIT, 0], [LIT + 1, 1]]);
  c.track(c.cam, 'transform', [[LIT, 'scale(1)', EASE_EXPO], [LIT + 80, 'scale(1.015)', EASE_SOFT], [LIT + 520, 'scale(1)']]);
}

function waveSound(k) {
  const { b1, b2, b3 } = BEAT;
  k.pad(b1 - 80, b3, 0.05);
  k.swish(b1, 320, 0.04, 1400, 5600);
  k.bell(b1, NOTE.A4, 0.08, 0.95);
  k.swish(b2, 300, 0.04, 1700, 6600);
  k.bell(b2, NOTE.D5, 0.08, 0.95);
  k.swish(b3, 220, 0.05, 2200, 8000);
  k.chord(b3, 0.1);
  k.thump(b3 + 150, 0.38);
}

/* ---------- 공통 ---------- */
function svgEl(name, attrs, parent) {
  const node = document.createElementNS(SVGNS, name);
  if (attrs) for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
}

function resolveTheme(opts) {
  const base = THEMES[opts.theme] || THEMES.dark;
  return { bg: opts.background || base.bg, ink: opts.ink || base.ink, accent: opts.accent || base.accent };
}

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** 정지 E3 심볼 SVG 요소. 타이틀 · 로딩 화면용. opts: { theme, accent, ink, mono } */
function createThre3ricSymbol(opts = {}) {
  const th = resolveTheme(opts);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${r2(VIEW_H)}`, role: 'img', 'aria-label': 'THRE3RIC' });
  const g = svgEl('g', { transform: skewAttr }, svg);
  svgEl('path', { d: E_PATH, fill: opts.mono ? th.ink : th.accent }, g);
  return svg;
}

/* ---------- 소리 (Web Audio 합성, 파일 없음) ---------- */
function soundKit(ac, out, startedAt) {
  const elapsed = performance.now() - startedAt;
  const at = (ms) => ac.currentTime + Math.max(0, (ms - elapsed) / 1000);
  const env = (g, t0, peak, attack, decay) => {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  };
  let buf = null;
  const noise = () => {
    if (!buf) {
      buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.2), ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    return buf;
  };
  const osc = (type, freq, t0, t1, dest) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(dest);
    o.start(t0);
    o.stop(t1);
    return o;
  };
  const kit = {
    /** 바닥에 깔리는 낮은 A 울림 */
    pad(fromMs, toMs, level = 0.06) {
      const t0 = at(fromMs);
      const t1 = Math.max(at(toMs), t0 + 0.6);
      const g = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(level, t0 + 0.5);
      g.gain.setValueAtTime(level, t1);
      g.gain.exponentialRampToValueAtTime(0.0001, t1 + 1.6);
      lp.connect(g).connect(out);
      for (const [f, a] of [[55, 1], [110, 0.45], [164.81, 0.12]]) {
        const og = ac.createGain();
        og.gain.value = a;
        og.connect(lp);
        osc('sine', f, t0, t1 + 1.7, og);
      }
    },
    /** 잡음을 대역으로 훑는 '스슥' (startMs 부터 durMs 동안) */
    swish(startMs, durMs, peak = 0.06, f0 = 2400, f1 = 8000) {
      const t0 = at(startMs);
      const dur = Math.min(1.1, Math.max(0.05, durMs / 1000));
      const src = ac.createBufferSource();
      src.buffer = noise();
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(f0, t0);
      bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(bp).connect(g).connect(out);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    },
    /** 맑은 종소리 — 사인파 + 약한 배음 */
    bell(ms, freq, peak = 0.09, decay = 0.9) {
      const t0 = at(ms);
      for (const [mul, amp] of [[1, 1], [2, 0.18], [3.01, 0.07]]) {
        const g = ac.createGain();
        env(g, t0, peak * amp, 0.004, decay / mul);
        g.connect(out);
        osc('sine', freq * mul, t0, t0 + decay + 0.05, g);
      }
    },
    /** 낮은 '툭' */
    thump(ms, peak = 0.4, f0 = 130, f1 = 46, decay = 0.26) {
      const t0 = at(ms);
      const g = ac.createGain();
      env(g, t0, peak, 0.006, decay);
      g.connect(out);
      const o = osc('sine', f0, t0, t0 + decay + 0.06, g);
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(f1, t0 + decay * 0.7);
    },
    /** 3박의 A3 · E4 · A4 화음 */
    chord(ms, peak = 0.09) {
      kit.bell(ms, NOTE.A3, peak * 1.2, 2.2);
      kit.bell(ms, NOTE.E4, peak * 0.8, 2.0);
      kit.bell(ms, NOTE.A4, peak * 0.7, 1.8);
    },
  };
  return kit;
}

async function startSound(opts, startedAt) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const owned = !opts.audioContext;
  let ac;
  try {
    ac = opts.audioContext || new AC();
    if (ac.state !== 'running') {
      // 사용자 입력 전에는 브라우저가 소리를 막는다. 잠깐만 기다려 보고 안 되면 무음으로 진행.
      await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 80))]);
    }
    if (ac.state !== 'running') {
      if (owned) ac.close();
      return null;
    }
    const master = ac.createGain();
    master.gain.value = opts.volume ?? 0.6;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    master.connect(comp).connect(ac.destination);
    waveSound(soundKit(ac, master, startedAt));
    return {
      stop() {
        try {
          master.gain.cancelScheduledValues(ac.currentTime);
          master.gain.setValueAtTime(master.gain.value, ac.currentTime);
          master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.08);
        } catch {
          /* 이미 닫힘 */
        }
        if (owned) setTimeout(() => ac.close().catch(() => {}), 200);
      },
      finish() {
        if (owned) setTimeout(() => ac.close().catch(() => {}), 2400);
      },
    };
  } catch {
    return null;
  }
}

/**
 * E3 심볼 부팅 스플래시를 재생한다.
 * opts: parent(기본 document.body = 전체 화면) · theme('dark' | 'light') · background / ink / accent ·
 *       sound(기본 true) · volume · audioContext · skippable(기본 true) · holdMs(끝 화면을 더 보여 줄 시간) ·
 *       reducedMotion(기본: 기기 설정을 따름) · freezeAt(검수용: 그 시각에서 멈춘 화면)
 * 반환: Promise<{ skipped: boolean }>
 */
function playThre3ricSplash(opts = {}) {
  const th = resolveTheme(opts);
  const parent = opts.parent || document.body;
  const fullscreen = parent === document.body;
  const reduced = opts.reducedMotion === true || (opts.reducedMotion !== false && prefersReducedMotion());
  const outAt = (reduced ? 1100 : BEAT.out) + Math.max(0, opts.holdMs || 0);
  const TOTAL = outAt + (reduced ? 400 : EXIT_MS);
  const startedAt = performance.now();
  const id = `t3s-${++uid}`;

  const overlay = document.createElement('div');
  overlay.setAttribute('data-thre3ric-splash', `${VERSION}-symbol`);
  overlay.setAttribute('role', 'img');
  overlay.setAttribute('aria-label', 'THRE3RIC');
  overlay.style.cssText =
    `position:${fullscreen ? 'fixed' : 'absolute'};inset:0;z-index:2147483000;display:flex;` +
    `align-items:center;justify-content:center;overflow:hidden;background:${th.bg};` +
    `cursor:${opts.skippable === false ? 'default' : 'pointer'};user-select:none;-webkit-user-select:none;` +
    `touch-action:none;contain:strict;`;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${r2(VIEW_H)}`, 'aria-hidden': 'true' }, overlay);
  svg.style.cssText = `height:${SYMBOL_SHARE * 100}%;width:auto;overflow:visible;display:block;`;
  const defs = svgEl('defs', null, svg);
  const root = svgEl('g', null, svg); // 퇴장
  root.style.transformOrigin = `${CX}px ${r2(CY)}px`;
  const cam = svgEl('g', null, root); // 다 켜졌을 때의 작은 숨
  cam.style.transformOrigin = `${CX}px ${r2(CY)}px`;
  const stage = svgEl('g', { transform: skewAttr }, cam); // 이 안은 기울이기 전 좌표

  const anims = [];
  /** 한 요소의 한 속성을 전체 타임라인 위의 키프레임으로 건다. frames: [ms, 값, 다음 구간 이징?] */
  const track = (node, prop, frames) => {
    const kf = frames.map(([ms, value, easing]) => {
      const f = { offset: Math.min(1, Math.max(0, ms / TOTAL)), [prop]: value };
      if (easing) f.easing = easing;
      return f;
    });
    if (kf[0].offset > 0) kf.unshift({ offset: 0, [prop]: frames[0][1] });
    if (kf[kf.length - 1].offset < 1) kf.push({ offset: 1, [prop]: frames[frames.length - 1][1] });
    const a = node.animate(kf, { duration: TOTAL, fill: 'both', easing: 'linear' });
    anims.push(a);
    return a;
  };
  const c = { th, defs, cam, stage, track, el: svgEl, ids: (s) => `${id}-${s}` };

  if (reduced) {
    // 움직임 줄이기: 완성된 E 를 페이드로만 보여 준다
    svgEl('path', { d: E_PATH, fill: th.accent }, stage);
    track(root, 'opacity', [[0, 0], [300, 1], [outAt, 1], [TOTAL, 0]]);
  } else {
    buildWave(c);
    const end = TOTAL - 140;
    track(root, 'opacity', [[outAt, 1, EASE_IN], [end, 0]]);
    track(root, 'transform', [[outAt, 'scale(1)', EASE_IN], [end, 'scale(0.965)']]);
  }
  track(overlay, 'opacity', [[TOTAL - 160, 1, 'ease'], [TOTAL, 0]]);

  parent.appendChild(overlay);

  // 검수용: 특정 시각에서 멈춘 화면
  if (typeof opts.freezeAt === 'number') {
    for (const a of anims) {
      a.pause();
      a.currentTime = Math.min(opts.freezeAt, TOTAL - 1);
    }
    return Promise.resolve({ skipped: false, frozen: true, overlay });
  }

  return new Promise((resolve) => {
    let done = false;
    let sound = null;
    let soundCancelled = false;
    if (opts.sound !== false && !reduced) {
      startSound(opts, startedAt).then((s) => {
        if (soundCancelled) s?.stop();
        else sound = s;
      });
    }

    const finish = (skipped) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      overlay.removeEventListener('pointerdown', onSkip);
      for (const a of anims) a.cancel();
      overlay.remove();
      if (skipped) {
        soundCancelled = true;
        sound?.stop();
      } else {
        sound?.finish();
      }
      resolve({ skipped });
    };
    const onSkip = () => {
      if (done) return;
      soundCancelled = true;
      sound?.stop();
      const a = overlay.animate([{ opacity: getComputedStyle(overlay).opacity }, { opacity: 0 }], {
        duration: 160,
        fill: 'forwards',
        easing: 'ease-out',
      });
      a.finished.then(() => finish(true), () => finish(true));
      setTimeout(() => finish(true), 260);
    };
    const onKey = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      onSkip();
    };
    if (opts.skippable !== false) {
      overlay.addEventListener('pointerdown', onSkip);
      window.addEventListener('keydown', onKey, true);
    }
    // 탭이 가려져 애니메이션 이벤트가 늦어도 반드시 끝나도록 타이머로 마무리
    const timer = setTimeout(() => finish(false), TOTAL + 30);
  });
}

/** 워드마크판과 한 페이지에서 같이 불러올 때 헷갈리지 않게 쓰는 다른 이름 */
const playThre3ricSymbolSplash = playThre3ricSplash;
const THRE3RIC_SPLASH_VERSION = VERSION;
const THRE3RIC_SPLASH_BEATS = BEAT;

window.THRE3RIC = Object.assign(window.THRE3RIC || {}, { playSymbolSplash: playThre3ricSplash, createSymbol: createThre3ricSymbol, symbolBeats: BEAT });
})();
