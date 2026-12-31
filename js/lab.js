// LAB: 로고 속 액체 / 만지는 칸과 움직이는 칸 / 골라 보기와 이름 찾기 / 실험 페이지의 큰 화면
{
  const $ = (s, e = document) => e.querySelector(s), all = (s, e = document) => [...e.querySelectorAll(s)];
  const less = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 861px) and (hover: hover)');
  const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };

  // ── 로고 속 액체. 가만히 있을 때의 수면은 로고 그대로 비스듬하고, 화면을 넘기거나 커서가 지나가면 출렁이다 돌아온다
  const tank = $('.tank'), water = tank && $('.word g > path', tank);
  if (water) {
    const slope = .24934, middle = 430 - Math.min(+tank.dataset.count, 60) * 2.6;   // 실험이 늘수록 수위가 조금씩 오른다
    let tilt = 0, speed = 0, chop = 0, phase = 0, going = 0, last = 0;
    const draw = () => {
      let d = '';
      for (let x = -10; x <= 1930; x += 60.625) d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(middle - (slope + tilt) * (x - 960) + chop * Math.sin(x / 210 + phase) + chop * .45 * Math.sin(x / 96 - phase * 1.7)).toFixed(1)}`;
      water.setAttribute('d', d + 'L1930 710L-10 710Z');
    };
    const step = (t) => {
      const dt = Math.min((t - last) / 1000, .034); last = t;
      speed += (-46 * tilt - 2.5 * speed) * dt; tilt += speed * dt; phase += 7 * dt;
      chop += (Math.min(Math.abs(speed) * 26, 46) - chop) * Math.min(dt * 5, 1);
      if (Math.abs(tilt) + Math.abs(speed) + chop / 40 < .004) { tilt = speed = chop = 0; going = 0; draw(); return; }
      draw(); going = requestAnimationFrame(step);
    };
    const push = (v) => {
      if (less) return;
      speed = Math.max(-2.6, Math.min(2.6, speed + v));
      if (!going) { last = performance.now(); going = requestAnimationFrame(step); }
    };
    let y = scrollY, x = null;
    addEventListener('scroll', () => { const d = scrollY - y; y = scrollY; if (y < tank.offsetHeight + 200) push(d * .012); }, { passive: true });
    tank.addEventListener('pointermove', (e) => { if (x !== null) push((e.clientX - x) * -.006); x = e.clientX; });
    tank.addEventListener('pointerleave', () => { x = null; });
    draw(); push(.9);
  }

  // ── 칸 안에서 켜기. 원래 너비(data-w)로 열어 칸에 맞게 줄인다
  const fit = (box) => {
    const f = $('iframe', box), w = +box.dataset.w; if (!f || !w) return;
    const k = box.clientWidth / w;
    f.style.width = w + 'px'; f.style.height = box.clientHeight / k + 'px'; f.style.transform = `scale(${k})`;
  };
  const size = new ResizeObserver((es) => es.forEach((e) => fit(e.target)));
  const open = (box, src) => {
    const f = Object.assign(document.createElement('iframe'), { src, title: `${box.dataset.name}, 직접 만져 보는 화면`, allow: 'autoplay; fullscreen; clipboard-write' });
    f.addEventListener('load', () => setTimeout(() => box.classList.add('on'), 90));
    box.append(f); fit(box); size.observe(box);
    return f;
  };
  const shut = (box) => { size.unobserve(box); box.classList.remove('on'); $('iframe', box)?.remove(); $('.rest', box)?.remove(); };

  const grid = $('.grid');
  if (grid) {
    const bits = all('.bit', grid), live = bits.map((b) => $('[data-live]', b)).filter(Boolean), films = all('video', grid);
    const LIVE = 3, FILMS = 2, seen = new Map();
    let still = less || !!navigator.connection?.saveData || store('t3-still') === '1', timer = 0, over = null;
    // 화면 한가운데에 가까운 것부터. 커서를 올린 칸이 먼저다
    const near = (list, max) => list.filter((e) => seen.get(e) > .55 && !e.closest('[hidden]')).map((e) => { const r = e.getBoundingClientRect(); return [e, e.closest('.bit') === over ? -1 : Math.hypot(r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2)]; }).sort((a, b) => a[1] - b[1]).slice(0, max).map(([e]) => e);
    const sleep = (box) => { shut(box); delete box.dataset.hand; box.closest('.bit').classList.remove('grown'); };
    const wake = (box, hand) => {
      if ($('iframe', box)) return;
      if (hand) box.dataset.hand = '1';
      const on = live.filter((b) => b !== box && $('iframe', b));
      if (on.length >= LIVE) sleep(on.sort((a, b) => (seen.get(a) || 0) - (seen.get(b) || 0))[0]);
      open(box, box.dataset.live);
    };
    const settle = () => {
      const show = still ? [] : near(films, FILMS);
      for (const v of films) {
        if (!show.includes(v)) { v.pause(); if (still) v.classList.remove('on'); continue; }
        if (!v.src) { v.src = (!wide.matches && v.dataset.small) || v.dataset.src; v.addEventListener('playing', () => v.classList.add('on')); }
        v.play().catch(() => {});
      }
      for (const b of live) if ($('iframe', b) && (!seen.get(b) || b.closest('[hidden]'))) sleep(b);
      if (!still && wide.matches) for (const b of near(live, LIVE)) if (live.filter((o) => $('iframe', o)).length < LIVE) wake(b);
    };
    const later = (ms = 220) => { clearTimeout(timer); timer = setTimeout(settle, ms); };   // 휙 지나가는 칸은 켜지 않는다
    const eye = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.intersectionRatio)); later(); }, { threshold: [0, .3, .6, .9] });
    [...live, ...films].forEach((e) => eye.observe(e));
    addEventListener('scroll', () => later(), { passive: true });
    bits.forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = b; later(120); } }));
    live.forEach((box) => $('.wake', box).addEventListener('click', () => {
      wake(box, true);
      if (wide.matches) { $('iframe', box).addEventListener('load', (e) => e.target.contentWindow?.focus()); return; }
      const bit = box.closest('.bit'), rest = Object.assign(document.createElement('button'), { type: 'button', className: 'rest', textContent: '그만하기' });
      rest.addEventListener('click', () => { sleep(box); $('.wake', box).focus({ preventScroll: true }); fill(); });
      box.append(rest); bit.classList.add('grown'); fill();
      bit.scrollIntoView({ block: 'center', behavior: less ? 'auto' : 'smooth' });
    }));

    // 칸 놓기: 앞에서부터 빈자리에 채우고(CSS 의 dense 와 같다), 그래도 남는 자리는 옆이나 위의 칸을 넓혀 메운다
    const fill = () => {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length, map = [], put = [];
      const free = (r, c, w, h, self) => { for (let i = r; i < r + h; i++) for (let j = c; j < c + w; j++) if (j < 0 || j >= cols || i < 0 || (map[i]?.[j] && map[i][j] !== self)) return false; return true; };
      const take = (o) => { for (let i = o.r; i < o.r + o.h; i++) for (let j = o.c; j < o.c + o.w; j++) (map[i] ??= [])[j] = o; };
      for (const b of bits.filter((b) => !b.hidden)) {
        const is = (n) => b.classList.contains(n), [w, h] = is('grown') ? [cols, 1] : is('wide') ? (cols > 2 ? [2, 2] : [cols, 1]) : is('tall') ? [1, 2] : [1, 1];
        for (let r = 0, set = false; !set; r++) for (let c = 0; c + w <= cols; c++) if (free(r, c, w, h)) { const o = { b, r, c, w, h, tall: is('tall') }; take(o); put.push(o); set = true; break; }
      }
      const rows = map.length, grow = (o, side) => {
        const n = { ...o };
        if (side === 'x') { if (free(o.r, o.c + o.w, 1, o.h)) n.w++; else if (free(o.r, o.c - 1, 1, o.h)) { n.c--; n.w++; } else return false; }
        else { if (o.r + o.h >= rows || !free(o.r + o.h, o.c, o.w, 1)) return false; n.h++; }
        Object.assign(o, n); take(o); return true;
      };
      const hole = () => map.some((r) => { for (let c = 0; c < cols; c++) if (!r[c]) return true; return false; });
      // 그림이 덜 잘리는 순서: 작은 칸을 옆으로, 아래로, 그다음 긴 칸
      while (hole()) if (![['x', false], ['y', false], ['x', true], ['y', true]].some(([side, tall]) => put.slice().reverse().some((o) => o.tall === tall && !o.b.classList.contains('grown') && grow(o, side)))) break;
      for (const o of put) { o.b.style.gridArea = `${o.r + 1} / ${o.c + 1} / span ${o.h} / span ${o.w}`; o.b.classList.toggle('broad', o.w === cols && cols === 2); o.b.classList.toggle('high', o.h > 1); }
    };

    // 골라 보기와 찾기. 고른 것은 주소에 남아 뒤로 가기를 눌러도 그대로다
    const picks = all('[data-pick]'), word = $('.seek input'), none = $('.none');
    const sift = (first) => {
      const kind = picks.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.pick, t = word.value.trim().toLowerCase().replace(/\s+/g, '');
      let n = 0;
      for (const b of bits) {
        const hide = (kind && b.dataset.kind !== kind) || (t && !b.dataset.find.replace(/\s+/g, '').includes(t));
        b.classList.toggle('new', !first && !hide && b.hidden); b.hidden = !!hide; n += !hide;
      }
      none.hidden = !!n;
      if (!n) { none.textContent = `'${word.value.trim()}'에 맞는 실험이 없습니다.`; const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '모두 보기' }); b.addEventListener('click', () => { word.value = ''; choose(''); word.focus(); }); none.append(b); }
      fill(); later(60);
      if (first) return;
      const u = new URL(location); for (const [k, v] of [['kind', kind], ['find', word.value.trim()]]) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
      history.replaceState(history.state, '', u);
    };
    const choose = (kind, first) => { picks.forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === kind)); sift(first); };
    picks.forEach((b) => b.addEventListener('click', () => {
      choose(b.dataset.pick);
      const top = $('.wall').offsetTop - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')); if (scrollY > top) scrollTo({ top, behavior: 'instant' });
      b.scrollIntoView({ block: 'nearest', inline: 'center' });
    }));
    word.addEventListener('input', () => sift());
    const q = new URLSearchParams(location.search), was = q.get('kind') || '';
    word.value = q.get('find') || ''; choose(picks.some((b) => b.dataset.pick === was) ? was : '', true);
    addEventListener('resize', fill);

    const calm = $('.calm'), say = () => { calm.setAttribute('aria-pressed', still); };
    calm.addEventListener('click', () => { still = !still; store('t3-still', still ? '1' : '0'); say(); if (still) live.forEach((b) => $('iframe', b) && sleep(b)); settle(); });
    say();
  }

  // ── 실험 페이지의 큰 화면. 만지는 실험은 바로 켜지고, 앱과 게임은 눌러야 켜진다. 휴대폰에서는 화면 가득 여는 주소로 간다
  const bench = $('.bench');
  if (bench) {
    const go = $('.start.far', bench);
    const run = (hand) => {
      if ($('iframe', bench)) return;
      bench.classList.add('busy');
      const f = open(bench, bench.dataset.in);
      if (hand) f.addEventListener('load', () => f.contentWindow?.focus());
      if (bench.hasAttribute('data-auto')) return;
      const rest = Object.assign(document.createElement('button'), { type: 'button', className: 'rest', textContent: '그만하기' });
      rest.addEventListener('click', () => { shut(bench); bench.classList.remove('busy'); go.focus(); });
      bench.append(rest);
    };
    go.addEventListener('click', () => run(true));
    if (bench.hasAttribute('data-auto') && wide.matches && !less) run();
  }
}
