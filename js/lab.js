// LAB: 로고 속 액체 / 만지는 칸과 움직이는 칸 / 골라 보기와 이름 찾기 / 실험 페이지의 큰 화면
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=2ea39e3e';

pressable();
{
  const $ = (s, e = document) => e.querySelector(s), all = (s, e = document) => [...e.querySelectorAll(s)];
  const less = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 861px) and (hover: hover)');
  const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };

  // 저절로 움직일지. 멈춤 버튼으로 고른 것이 먼저이고, 고르지 않았으면 기기의 움직임 줄이기와 데이터 절약을 따른다
  const kept = store('t3-still'); let still = kept ? kept === '1' : less || !!navigator.connection?.saveData, hush = () => {};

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
      if (still) return;
      speed = Math.max(-2.6, Math.min(2.6, speed + v));
      if (!going) { last = performance.now(); going = requestAnimationFrame(step); }
    };
    hush = () => { cancelAnimationFrame(going); going = tilt = speed = chop = 0; draw(); };
    let y = scrollY, x = null; const row = $('.say', tank);   // 로고가 있는 줄. 벽만 보이는 동안에는 그리지 않는다
    addEventListener('scroll', () => { const d = scrollY - y; y = scrollY; if (y < row.offsetTop + row.offsetHeight) push(d * .012); }, { passive: true });
    row.addEventListener('pointermove', (e) => { if (x !== null) push((e.clientX - x) * -.006); x = e.clientX; });
    row.addEventListener('pointerleave', () => { x = null; });
    // 로고를 톡 치면 친 쪽이 내려간다. 휴대폰에서도 된다
    $('.word', tank).addEventListener('pointerdown', (e) => { const r = e.currentTarget.getBoundingClientRect(); push(e.clientX < r.x + r.width / 2 ? 1.7 : -1.7); });
    draw(); push(.9);
  }

  // ── 칸 안에서 켜기. 원래 너비(data-w)로 열어 칸에 맞게 줄인다. 자리가 납작하면 알맹이의 높이(data-h)가 다 들어가게 더 줄인다
  const fit = (box) => {
    const f = $('iframe', box), w = +box.dataset.w; if (!f || !w) return;
    const room = box.closest('.piece.tall') ? Math.min(460, box.clientWidth) : box.clientWidth, k = Math.min(room / w, box.clientHeight / (+box.dataset.h || 1));
    f.style.width = room / k + 'px'; f.style.height = box.clientHeight / k + 'px'; f.style.transform = `scale(${k})`;
  };
  const size = new ResizeObserver((es) => es.forEach((e) => fit(e.target)));
  const open = (box, src) => {
    const f = Object.assign(document.createElement('iframe'), { src, title: `${box.dataset.name}, 직접 만져 보는 화면`, allow: 'autoplay; fullscreen; clipboard-write' });
    f.addEventListener('load', () => setTimeout(() => f.isConnected && box.classList.add('on'), 90));
    box.append(f); fit(box); size.observe(box);
    return f;
  };
  const shut = (box) => { size.unobserve(box); box.classList.remove('on'); $('iframe', box)?.remove(); $('.rest', box)?.remove(); };

  const grid = $('.grid');
  if (grid) {
    const bits = all('.bit', grid), live = bits.map((b) => $('[data-live]', b)).filter(Boolean), films = all('video', grid);
    const LIVE = 3, FILMS = 2, seen = new Map();
    let timer = 0, over = null;
    // 화면 한가운데에 가까운 것부터. 커서를 올린 칸이 먼저다
    const near = (list, max) => list.filter((e) => seen.get(e) > .55 && !e.closest('[hidden]')).map((e) => { const r = e.getBoundingClientRect(); return [e, e.closest('.bit') === over ? -1 : Math.hypot(r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2)]; }).sort((a, b) => a[1] - b[1]).slice(0, max).map(([e]) => e);
    const sleep = (box) => { const bit = box.closest('.bit'), big = bit.classList.contains('grown'); shut(box); delete box.dataset.hand; if (big) steady(() => { bit.classList.remove('grown'); fill(); }); };
    // 위쪽 칸의 크기가 바뀌어도 보고 있던 칸은 제자리에 있다
    const steady = (fn) => { const e = bits.find((b) => !b.hidden && b.getBoundingClientRect().bottom > 140), y = e?.getBoundingClientRect().top; fn(); const d = e ? e.getBoundingClientRect().top - y : 0; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); };
    const wake = (box, hand) => {
      if ($('iframe', box)) return;
      if (hand) box.dataset.hand = performance.now();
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
      const fresh = (b) => performance.now() - (b.dataset.hand || -9e9) < 1500, on = () => live.filter((b) => $('iframe', b));   // 방금 손으로 켠 칸은 자리를 옮기는 동안 화면 밖에 있을 수 있다
      for (const b of on()) if (b.closest('[hidden]') || (!seen.get(b) && !fresh(b))) sleep(b);
      if (live.some(fresh)) later(1600);
      if (still || !wide.matches) return;
      const want = near(live, LIVE);
      for (const b of want) { if (on().length >= LIVE) { const o = on().find((o) => !want.includes(o) && !o.dataset.hand); if (o && !$('iframe', b)) sleep(o); } if (on().length < LIVE) wake(b); }
    };
    const later = (ms = 220) => { clearTimeout(timer); timer = setTimeout(settle, ms); };   // 휙 지나가는 칸은 켜지 않는다
    const eye = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.intersectionRatio)); later(); }, { threshold: [0, .3, .6, .9] });
    [...live, ...films].forEach((e) => eye.observe(e));
    addEventListener('scroll', () => later(), { passive: true });
    bits.forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = b; later(120); } }));
    live.forEach((box) => { $('.wake', box).hidden = false; });
    live.forEach((box) => $('.wake', box).addEventListener('click', () => {
      if ($('.rest', box)) return;
      wake(box, true);
      if (wide.matches) { $('iframe', box).addEventListener('load', (e) => e.target.contentWindow?.focus()); return; }
      const bit = box.closest('.bit'), rest = Object.assign(document.createElement('button'), { type: 'button', className: 'rest', textContent: '그만하기' });
      rest.addEventListener('click', () => { sleep(box); $('.wake', box).focus({ preventScroll: true }); });
      box.append(rest); bit.classList.add('grown'); fill();
      bit.scrollIntoView({ block: 'center', behavior: less ? 'auto' : 'smooth' });
    }));

    // 칸 놓기: 앞에서부터 빈자리에 채우고(CSS 의 dense 와 같다), 그래도 남는 자리는 옆이나 위의 칸을 넓혀 메운다
    const fill = () => {
      bits.forEach((b) => { b.style.gridArea = ''; });   // 앞서 놓은 자리가 남아 있으면 줄 수를 잘못 센다 (창을 좁히거나 휴대폰을 돌렸을 때)
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length, map = [], put = [];
      const free = (r, c, w, h, self) => { for (let i = r; i < r + h; i++) for (let j = c; j < c + w; j++) if (j < 0 || j >= cols || i < 0 || (map[i]?.[j] && map[i][j] !== self)) return false; return true; };
      const take = (o) => { for (let i = o.r; i < o.r + o.h; i++) for (let j = o.c; j < o.c + o.w; j++) (map[i] ??= [])[j] = o; };
      for (const b of bits.filter((b) => !b.hidden)) {
        const is = (n) => b.classList.contains(n), [w, h] = is('grown') ? (cols > 2 ? [2, 2] : [cols, 1]) : is('wide') ? (cols > 2 ? [2, 2] : [cols, 1]) : is('tall') ? [1, 2] : [1, 1];
        for (let r = 0, set = false; !set; r++) for (let c = 0; c + w <= cols; c++) if (free(r, c, w, h)) { const o = { b, r, c, w, h, tall: is('tall') }; take(o); put.push(o); set = true; break; }
      }
      const rows = map.length, grow = (o, side) => {
        const n = { ...o };
        if (side === 'x') { if (free(o.r, o.c + o.w, 1, o.h)) n.w++; else if (free(o.r, o.c - 1, 1, o.h)) { n.c--; n.w++; } else return false; }
        else if (o.r + o.h < rows && free(o.r + o.h, o.c, o.w, 1)) n.h++; else if (free(o.r - 1, o.c, o.w, 1)) { n.r--; n.h++; } else return false;
        Object.assign(o, n); take(o); return true;
      };
      const hole = () => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!map[r][c]) return [r, c]; return null; };
      // 그림이 덜 잘리는 순서: 작은 칸을 옆으로, 아래로, 그다음 긴 칸
      for (let at, cut = 0; (at = hole());) {
        if ([['x', false], ['y', false], ['x', true], ['y', true]].some(([side, tall]) => put.slice().reverse().some((o) => o.tall === tall && !o.b.classList.contains('grown') && grow(o, side)))) continue;
        // 네 쪽이 다 막힌 빈자리: 옆의 두 줄짜리 칸을 그 줄에서 끊어 자리를 낸다 (모든 순서를 아홉 칸까지 시험했다)
        const [r, c] = at, o = [map[r][c - 1], map[r][c + 1]].find((o) => o?.h > 1 && !o.b.classList.contains('grown')); if (!o || cut++ > put.length) break;
        for (let i = o.r; i < o.r + o.h; i++) for (let j = o.c; j < o.c + o.w; j++) map[i][j] = undefined;
        o.h = Math.max(1, r - o.r); take(o);
      }
      for (const o of put) { o.b.style.gridArea = `${o.r + 1} / ${o.c + 1} / span ${o.h} / span ${o.w}`; o.b.classList.toggle('broad', o.w === cols && cols === 2); o.b.classList.toggle('high', o.h > 1); }
    };

    // 골라 보기와 찾기. 고른 것은 주소에 남아 뒤로 가기를 눌러도 그대로다
    const picks = all('[data-sort]'), word = $('.seek input'), none = $('.none'), tools = $('.tools'); if (tools) tools.hidden = false;
    const sift = (first) => {
      const kind = picks.find((b) => b.getAttribute('aria-pressed') === 'true')?.dataset.sort || '', t = (word?.value || '').trim().toLowerCase().replace(/\s+/g, '');
      let n = 0;
      for (const b of bits) {
        const hide = (kind && b.dataset.kind !== kind) || (t && !b.dataset.find.replace(/\s+/g, '').includes(t));
        b.classList.toggle('came', !first && !hide && b.hidden); b.hidden = !!hide; n += !hide;
      }
      if (none) none.hidden = !!n;
      if (!n && none) { none.textContent = `'${word.value.trim()}'에 맞는 실험이 없습니다.`; const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn white', innerHTML: '<span>모두 보기</span>' }); b.addEventListener('click', () => { word.value = ''; choose(''); word.focus(); }); none.append(b); }
      fill(); later(60);
      if (first) return;
      grid.classList.add('used');   // 처음 서는 움직임은 한 번뿐이다
      const u = new URL(location); for (const [k, v] of [['kind', kind], ['find', word?.value.trim()]]) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
      history.replaceState(history.state, '', u);
    };
    const choose = (kind, first) => { picks.forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === kind)); sift(first); };
    picks.forEach((b) => b.addEventListener('click', () => {
      choose(b.dataset.sort);
    }));
    word?.addEventListener('input', () => sift());
    const q = new URLSearchParams(location.search), was = q.get('kind') || '';
    if (word) word.value = q.get('find') || ''; choose(picks.some((b) => b.dataset.sort === was) ? was : '', true);
    addEventListener('resize', fill);

    const calm = $('.calm'), say = () => { calm.classList.toggle('off', still); calm.setAttribute('aria-label', still ? '움직임 켜기' : '움직임 멈추기'); }; calm.hidden = false;
    calm.addEventListener('click', () => { still = !still; store('t3-still', still ? '1' : '0'); say(); if (still) { hush(); live.forEach((b) => $('iframe', b) && sleep(b)); } settle(); });
    say();
  }

  // ── 실험 페이지의 큰 화면. 만지는 실험은 바로 켜지고, 앱과 게임은 눌러야 켜진다. 휴대폰에서는 화면 가득 여는 주소로 간다
  const bench = $('.bench');
  if (bench) {
    const go = $('.start', bench); go.hidden = false;
    const run = (hand) => {
      if ($('iframe', bench)) return;
      bench.classList.add('busy');
      const f = open(bench, bench.dataset.play);
      if (hand) f.addEventListener('load', () => f.contentWindow?.focus());
      if (bench.hasAttribute('data-auto')) return;
      const rest = Object.assign(document.createElement('button'), { type: 'button', className: 'rest', textContent: '그만하기' });
      rest.addEventListener('click', () => { shut(bench); bench.classList.remove('busy'); go.focus(); });
      bench.append(rest);
    };
    go.addEventListener('click', () => run(true));
    if (bench.hasAttribute('data-auto') && wide.matches && !still) run();
  }
}
