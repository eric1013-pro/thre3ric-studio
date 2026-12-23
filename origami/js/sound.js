// 종이 소리. 녹음 없이 잡음을 걸러 만든다. 첫 손동작 뒤에만 소리가 난다.
(root => {
  const { store } = root.Ori;
  let ctx = null, noise = null, out = null, on = store.get('sound') !== false;

  function ready() {
    if (!on) return false;
    try {
      if (!ctx) {
        ctx = new (root.AudioContext ?? root.webkitAudioContext)();
        out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0); let r = 7;
        for (let i = 0; i < d.length; i++) d[i] = (r = r * 16807 % 2147483647) / 1073741823.5 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx.state !== 'closed';
    } catch { on = false; return false; }
  }
  // 스치는 소리: 여러 알갱이가 겹친 바스락
  function rustle(at, long, loud, low, high) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(low, t); f.frequency.exponentialRampToValueAtTime(high, t + long);
    g.gain.setValueAtTime(0, t);
    const n = Math.max(3, Math.round(long * 42));
    for (let i = 1; i <= n; i++) g.gain.linearRampToValueAtTime(loud * (.35 + Math.random() * .65) * Math.sin(Math.PI * i / (n + 1)), t + long * i / (n + 1));
    g.gain.linearRampToValueAtTime(0, t + long);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + long + .02);
  }
  // 손톱으로 눌러 접는 소리
  function snap(at, loud = .3) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 2400; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + .07);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + .09);
  }
  // 나무 실로폰 같은 음
  function note(at, hz, loud = .12, long = .9) {
    const t = ctx.currentTime + at;
    for (const [k, v] of [[1, 1], [3.98, .18]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz * k;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * v, t + .005); g.gain.exponentialRampToValueAtTime(.0005, t + long / k);
      o.connect(g).connect(out); o.start(t); o.stop(t + long);
    }
  }
  const play = f => () => { if (ready()) f(); };

  root.Ori.sound = {
    fold: play(() => { rustle(0, .16, .16, 1500, 4200); snap(.1, .22); }), crease: play(() => { snap(0, .2); rustle(.08, .3, .1, 3600, 1400); }),
    flip: play(() => rustle(0, .34, .2, 900, 3200)), pick: play(() => rustle(0, .1, .08, 2600, 4600)), undo: play(() => rustle(0, .2, .1, 3800, 1300)),
    done: play(() => [523.25, 659.26, 783.99, 1046.5].forEach((f, i) => note(i * .09, f))), star: play(() => [784, 987.8, 1174.7].forEach((f, i) => note(i * .12, f, .1))),
    // 인트로: 접히는 순간(초)마다 소리 하나. 아직 손댄 적이 없어 소리를 못 내면 조용히 지나간다
    async intro(folds, chord) {
      if (!ready()) return null;
      if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(ok => setTimeout(ok, 90))]);
      if (ctx.state !== 'running') return null;
      out.gain.setTargetAtTime(.5, ctx.currentTime, .01);
      for (const [t, big] of folds) { rustle(Math.max(0, t - .12), big ? .5 : .22, big ? .2 : .15, 900, 4200); snap(t + (big ? .2 : .06), .24); }
      [220, 329.63, 440, 659.26].forEach((f, i) => note(chord + i * .05, f, .1, 1.6));
      return () => out.gain.setTargetAtTime(0, ctx.currentTime, .04);
    },
    get on() { return on; }, set(v) { on = v; store.set('sound', v); if (v) { if (ready()) { out.gain.setTargetAtTime(.5, ctx.currentTime, .01); snap(0, .25); } } }
  };
})(globalThis);
