(function(){
/*!
 * THRE3RIC 부팅 스플래시 v2 (플랫) — 3박자: E → 3 → 임팩트
 * 이 파일은 tools/build.mjs 가 tools/splash.template.js 로부터 만든다. 고칠 때는 템플릿을 고친다.
 *
 * 사용:
 *   import { playThre3ricSplash } from './thre3ric-splash.js';
 *   await playThre3ricSplash();            // 끝나거나 건너뛰면 resolve
 *   startGame();
 */
const DATA = {"w":6030,"h":700,"letters":[{"ch":"T","role":"outer","x":0,"w":708,"pieces":[{"d":"M0 0L708 0L688.11 122L19.89 122Z","k":"o"},{"d":"M293 148L415 148L415 700L293 700Z","k":"o"}]},{"ch":"H","role":"outer","x":844,"w":708,"pieces":[{"d":"M844 0L966 0L966 700L844 700Z","k":"o"},{"d":"M1430 0L1552 0L1552 700L1430 700Z","k":"o"},{"d":"M992 289L1404 289L1404 411L992 411Z","k":"o"}]},{"ch":"R","role":"outer","x":1688,"w":708,"pieces":[{"d":"M1688 0L1810 0L1810 700L1688 700Z","k":"o"},{"d":"M1836 0L2344 0L2396 52L2396 322L2344 374L1836 374L1836 252L2245 252L2274 223L2274 151L2245 122L1836 122Z","k":"o"},{"d":"M2090 383L2396 700L2244.72 700L1950.92 383Z","k":"o"}]},{"ch":"E","role":"E","x":2532,"w":708,"pieces":[{"d":"M2532 52L2584 0L2654 0L2654 700L2584 700L2532 648Z","k":"s"},{"d":"M2680 0L3240 0L3220.11 122L2680 122Z","k":"b"},{"d":"M2680 289L3163 289L3180.24 350L3163 411L2680 411Z","k":"b"},{"d":"M2680 578L3220.11 578L3240 700L2680 700Z","k":"b"}]},{"ch":"3","role":"3","x":3376,"w":708,"pieces":[{"d":"M4084 648L4032 700L3962 700L3962 0L4032 0L4084 52Z","k":"s"},{"d":"M3936 122L3395.89 122L3376 0L3936 0Z","k":"b"},{"d":"M3936 411L3453 411L3435.76 350L3453 289L3936 289Z","k":"b"},{"d":"M3936 700L3376 700L3395.89 578L3936 578Z","k":"b"}]},{"ch":"R","role":"outer","x":4220,"w":708,"pieces":[{"d":"M4220 0L4342 0L4342 700L4220 700Z","k":"o"},{"d":"M4368 0L4876 0L4928 52L4928 322L4876 374L4368 374L4368 252L4777 252L4806 223L4806 151L4777 122L4368 122Z","k":"o"},{"d":"M4622 383L4928 700L4776.72 700L4482.92 383Z","k":"o"}]},{"ch":"I","role":"outer","x":5064,"w":122,"pieces":[{"d":"M5064 0L5186 0L5186 700L5064 700Z","k":"o"}]},{"ch":"C","role":"outer","x":5322,"w":708,"pieces":[{"d":"M5322 52L5374 0L5444 0L5444 700L5374 700L5322 648Z","k":"o"},{"d":"M5470 0L6030 0L6010.11 122L5470 122Z","k":"o"},{"d":"M5470 578L6010.11 578L6030 700L5470 700Z","k":"o"}]}]};
const VERSION = '2.4.0';

const THEMES = {
  dark: { bg: '#000000', ink: '#FFFFFF', accent: '#1F75FF', flash: '#FFFFFF', ghost: 0.16 },
  light: { bg: '#FFFFFF', ink: '#0B0A16', accent: '#1F75FF', flash: '#0B0A16', ghost: 0.12 },
};

/** 박자 시각(ms). 기존 인트로의 0.57 / 0.90 / 1.27초를 그대로 잇는다. */
const BEAT = { e: 570, three: 900, impact: 1270, out: 2250 };
const EXIT_MS = 700;

const EASE_OUT = 'cubic-bezier(.16,.84,.3,1)';
const EASE_IN = 'cubic-bezier(.6,0,.9,.35)';
const EASE_IN_OUT = 'cubic-bezier(.7,0,.3,1)';
const EASE_BACK = 'cubic-bezier(.3,1.5,.5,1)';
const SVGNS = 'http://www.w3.org/2000/svg';

function svgEl(name, attrs, parent) {
  const node = document.createElementNS(SVGNS, name);
  if (attrs) for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
}

function resolveTheme(opts) {
  const base = THEMES[opts.theme] || THEMES.dark;
  return {
    bg: opts.background || base.bg,
    ink: opts.ink || base.ink,
    accent: opts.accent || base.accent,
    flash: base.flash,
    ghost: base.ghost,
  };
}

/**
 * 정지 로고(워드마크) SVG 요소를 만든다. 타이틀·크레딧 화면용.
 * opts: { theme: 'dark'|'light', ink, accent, mono: boolean }
 */
function createThre3ricLogo(opts = {}) {
  const th = resolveTheme(opts);
  const svg = svgEl('svg', { viewBox: `0 0 ${DATA.w} ${DATA.h}`, role: 'img', 'aria-label': 'THRE3RIC' });
  for (const letter of DATA.letters) {
    const fill = letter.role === 'outer' || opts.mono ? th.ink : th.accent;
    svgEl('path', { d: letter.pieces.map((p) => p.d).join(''), fill }, svg);
  }
  return svg;
}

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/* ---------- 사운드 로고 (Web Audio 합성, 파일 없음) ---------- */
function scheduleSound(ctx, startedAt, volume) {
  const elapsed = performance.now() - startedAt;
  const at = (ms) => ctx.currentTime + Math.max(0, (ms - elapsed) / 1000);
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);

  const note = (ms, freq, dur, peak) => {
    const t = at(ms);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2, t);
    g2.gain.value = 0.35;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(g).connect(master);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  };

  // 1박 "빠" (E) — A2 / 2박 "라" (3) — D3 / 3박 "빰!" — A3 + E4, 아래에 A2
  note(BEAT.e, 110.0, 0.3, 0.2);
  note(BEAT.three, 146.83, 0.32, 0.24);
  note(BEAT.impact, 220.0, 1.2, 0.3);
  note(BEAT.impact, 329.63, 1.2, 0.14);
  note(BEAT.impact, 110.0, 0.9, 0.22);

  // 임팩트 저음 '쿵'
  const t = at(BEAT.impact);
  const thump = ctx.createOscillator();
  const tg = ctx.createGain();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(150, t);
  thump.frequency.exponentialRampToValueAtTime(48, t + 0.16);
  tg.gain.setValueAtTime(0.0001, t);
  tg.gain.linearRampToValueAtTime(0.5, t + 0.008);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  thump.connect(tg).connect(master);
  thump.start(t);
  thump.stop(t + 0.3);

  return () => {
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    } catch {
      /* 이미 닫힘 */
    }
  };
}

async function startSound(opts, startedAt) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const owned = !opts.audioContext;
  let ctx;
  try {
    ctx = opts.audioContext || new AC();
    if (ctx.state !== 'running') {
      // 사용자 입력 전에는 브라우저가 소리를 막는다. 잠깐만 기다려 보고 안 되면 무음으로 진행.
      await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 80))]);
    }
    if (ctx.state !== 'running') {
      if (owned) ctx.close();
      return null;
    }
    const fade = scheduleSound(ctx, startedAt, opts.volume ?? 0.6);
    return {
      stop() {
        fade();
        if (owned) setTimeout(() => ctx.close().catch(() => {}), 200);
      },
      finish() {
        if (owned) setTimeout(() => ctx.close().catch(() => {}), 1500);
      },
    };
  } catch {
    return null;
  }
}

/**
 * 부팅 스플래시를 재생한다.
 * opts:
 *   parent        붙일 곳 (기본 document.body — 전체 화면). 다른 요소를 주면 그 안을 채운다.
 *   theme         'dark'(기본) | 'light'
 *   background / ink / accent   색 덮어쓰기
 *   sound         true(기본) — 브라우저가 허용할 때만 소리가 난다 / false
 *   volume        0~1 (기본 0.6)
 *   audioContext  게임이 쓰는 AudioContext 를 넘기면 그것을 쓴다
 *   skippable     true(기본) — 클릭·터치·아무 키로 건너뛰기
 *   holdMs        임팩트 뒤 로고를 더 보여 줄 시간 (기본 0)
 *   reducedMotion 'auto'(기본) | true | false
 *   freezeAt      (검수용) 이 시각(ms)에서 멈춘 화면을 보여 준다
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

  const overlay = document.createElement('div');
  overlay.setAttribute('data-thre3ric-splash', VERSION);
  overlay.setAttribute('role', 'img');
  overlay.setAttribute('aria-label', 'THRE3RIC');
  overlay.style.cssText =
    `position:${fullscreen ? 'fixed' : 'absolute'};inset:0;z-index:2147483000;display:flex;` +
    `align-items:center;justify-content:center;overflow:hidden;background:${th.bg};` +
    `cursor:${opts.skippable === false ? 'default' : 'pointer'};user-select:none;-webkit-user-select:none;` +
    `touch-action:none;contain:strict;`;

  const svg = svgEl('svg', { viewBox: `0 0 ${DATA.w} ${DATA.h}`, 'aria-hidden': 'true' }, overlay);
  svg.style.cssText = 'width:min(72%,860px);height:auto;overflow:visible;display:block;';
  const cx = DATA.w / 2;
  const cy = DATA.h / 2;

  const wm = svgEl('g', null, svg);
  wm.style.transformOrigin = `${cx}px ${cy}px`;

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

  const n = DATA.letters.length;
  DATA.letters.forEach((letter, i) => {
    const g = svgEl('g', null, wm);
    const left = letter.x + letter.w / 2 < cx;

    if (letter.role === 'outer') {
      svgEl('path', { d: letter.pieces.map((p) => p.d).join(''), fill: th.ink }, g);
      if (reduced) return;
      // 바깥 글자부터 안쪽으로 차례로 들어온다 → 시선이 가운데 E3 자리로 모인다
      const d = (left ? i : n - 1 - i) * 70;
      const from = left ? -110 : 110;
      const push = left ? -22 : 22;
      track(g, 'opacity', [[d, 0], [d + 300, 1]]);
      track(g, 'transform', [
        [d, `translateX(${from}px)`, EASE_OUT],
        [d + 420, 'translateX(0px)'],
        [BEAT.impact + 20, 'translateX(0px)', EASE_OUT],
        [BEAT.impact + 100, `translateX(${push}px)`, EASE_IN_OUT],
        [BEAT.impact + 440, 'translateX(0px)'],
      ]);
      return;
    }

    // E 와 3: 흐린 자리 표시(ghost) 위에 박자에 맞춰 파란 조각이 조립된다
    const isE = letter.role === 'E';
    const beat = isE ? BEAT.e : BEAT.three;
    const ghost = svgEl('path', { d: letter.pieces.map((p) => p.d).join(''), fill: th.ink, opacity: th.ghost }, g);
    const pieces = letter.pieces.map((p) => {
      const path = svgEl('path', { d: p.d, fill: th.accent }, g);
      path.style.transformBox = 'fill-box';
      path.style.transformOrigin = p.k === 's' ? 'center' : isE ? 'left center' : 'right center';
      return { path, k: p.k };
    });
    if (reduced) {
      ghost.setAttribute('opacity', '0');
      return;
    }

    track(ghost, 'opacity', [
      [160, 0],
      [480, th.ghost],
      [beat, th.ghost],
      [beat + 140, 0],
    ]);
    let bar = 0;
    for (const { path, k } of pieces) {
      if (k === 's') {
        track(path, 'transform', [
          [beat, 'scale(1, 0)', EASE_OUT],
          [beat + 120, 'scale(1, 1)'],
        ]);
      } else {
        const t0 = beat + 40 + bar * 35;
        bar += 1;
        track(path, 'transform', [
          [t0, 'scale(0, 1)', EASE_OUT],
          [t0 + 170, 'scale(1, 1)'],
        ]);
      }
      // 임팩트: 한 프레임 번쩍(단색 → 흰색 → 단색). 광택·글로우 없이 색만 바뀐다.
      track(path, 'fill', [
        [BEAT.impact - 20, th.accent],
        [BEAT.impact, th.flash],
        [BEAT.impact + 60, th.flash, EASE_OUT],
        [BEAT.impact + 380, th.accent],
      ]);
    }
    // 임팩트: E 와 3 이 살짝 벌어졌다가 서로 '탁' 부딪힌다
    const dir = isE ? 1 : -1;
    track(g, 'transform', [
      [BEAT.impact - 140, 'translateX(0px)', EASE_IN_OUT],
      [BEAT.impact - 60, `translateX(${-14 * dir}px)`, EASE_IN],
      [BEAT.impact, `translateX(${40 * dir}px)`, EASE_BACK],
      [BEAT.impact + 300, 'translateX(0px)'],
    ]);
  });

  if (reduced) {
    track(wm, 'opacity', [[0, 0], [300, 1]]);
  } else {
    // 임팩트 때 로고 전체가 한 번 '쿵' 하고, 끝날 때 가로 한 줄로 접힌다
    track(wm, 'transform', [
      [BEAT.impact, 'scale(1, 1)', EASE_OUT],
      [BEAT.impact + 70, 'scale(1.04, 1.04)', EASE_IN_OUT],
      [BEAT.impact + 380, 'scale(1, 1)'],
      [outAt, 'scale(1, 1)', EASE_IN],
      [outAt + 250, 'scale(1.16, 0.012)'],
    ]);
    track(wm, 'opacity', [[outAt + 240, 1], [outAt + 250, 0]]);

    const lineW = DATA.w * 1.16;
    const lineH = 14;
    const line = svgEl('rect', { x: cx - lineW / 2, y: cy - lineH / 2, width: lineW, height: lineH, fill: th.ink }, svg);
    line.style.transformOrigin = `${cx}px ${cy}px`;
    track(line, 'opacity', [[outAt + 240, 0], [outAt + 250, 1]]);
    track(line, 'transform', [
      [outAt + 250, 'scale(1, 1)', EASE_IN_OUT],
      [outAt + 520, 'scale(0, 1)'],
    ]);
  }
  track(overlay, 'opacity', [[TOTAL - 210, 1, 'ease'], [TOTAL, 0]]);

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

const THRE3RIC_SPLASH_VERSION = VERSION;
const THRE3RIC_SPLASH_BEATS = BEAT;

window.THRE3RIC = Object.assign(window.THRE3RIC || {}, { playSplash: playThre3ricSplash, createLogo: createThre3ricLogo, version: VERSION, beats: BEAT });
})();
