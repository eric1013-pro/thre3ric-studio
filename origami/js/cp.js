// 펼쳐 보기: 접은 선을 처음 놓았던 방향 그대로의 종이 위에 그린다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const STYLE = {
    valley: { c: '#1f56b5', w: 2.6, dash: [11, 7] },
    mountain: { c: '#cf2f1a', w: 2.6, dash: [14, 6, 2, 6] },
    flat: { c: '#8c8a84', w: 1.3, dash: [] }
  };

  // 한 줄로 이어진 같은 종류의 선을 합친다
  function merge(list) {
    const out = [];
    for (const c of list) {
      let cur = { ...c }, again = true;
      while (again) {
        again = false;
        for (let i = 0; i < out.length; i++) {
          const o = out[i], l = [o.a, o.b];
          if (o.kind !== cur.kind || Math.abs(G.side(cur.a, l)) > 1e-4 || Math.abs(G.side(cur.b, l)) > 1e-4) continue;
          if (![cur.a, cur.b].some(p => G.dist(p, o.a) < 1e-4 || G.dist(p, o.b) < 1e-4)) continue;
          const pts = [o.a, o.b, cur.a, cur.b];
          let best = [o.a, o.b];
          for (const p of pts) for (const q of pts) if (G.dist(p, q) > G.dist(...best)) best = [p, q];
          cur = { a: best[0], b: best[1], kind: cur.kind }; out.splice(i, 1); again = true; break;
        }
      }
      out.push(cur);
    }
    return out;
  }

  // 엔진은 색면 기준으로 골과 산을 정한다. 흰 면을 위로 놓고 시작했으면 보이는 쪽 기준으로 바꾼다.
  function lines(state, start) {
    const swap = { valley: 'mountain', mountain: 'valley', flat: 'flat' };
    return merge(F.creases(state).map(c => start?.up ? c : { ...c, kind: swap[c.kind] }));
  }

  const BOX = 1000, SIDE = 640;
  function place(start) {
    const r = G.rotation(start?.deg ?? 0);
    return p => { const q = G.apply(r, p); return [BOX / 2 + q[0] * SIDE, BOX / 2 + q[1] * SIDE]; };
  }
  // 돌려 놓은 각도에 맞춰 종이가 꽉 차게 보이는 범위
  function frame(start) {
    const r = (start?.deg ?? 0) * Math.PI / 180, h = SIDE / 2 * (Math.abs(Math.cos(r)) + Math.abs(Math.sin(r))) + 14;
    return [BOX / 2 - h, h * 2];
  }
  const CORNERS = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];

  function svg(state, start) {
    const at = place(start), [o, n] = frame(start).map(Math.round), f = p => at(p).map(v => v.toFixed(1)).join(' ');
    const body = lines(state, start).map(l => {
      const s = STYLE[l.kind];
      return `<path d="M${f(l.a)}L${f(l.b)}" stroke="${s.c}" stroke-width="${s.w}" stroke-dasharray="${s.dash.join(' ')}"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o} ${o} ${n} ${n}" fill="none" stroke-linecap="round" role="img" aria-label="펼친 종이의 접은 선">` +
      `<path d="M${CORNERS.map(f).join('L')}Z" fill="#fffefa" stroke="#3a3632" stroke-width="2.4"/>${body}</svg>`;
  }

  function png(state, start) {
    const c = Object.assign(document.createElement('canvas'), { width: BOX * 2, height: BOX * 2 }), x = c.getContext('2d'), at = place(start);
    x.scale(2, 2); x.fillStyle = '#fff'; x.fillRect(0, 0, BOX, BOX);
    x.beginPath(); CORNERS.map(at).forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath();
    x.strokeStyle = '#3a3632'; x.lineWidth = 2.4; x.stroke(); x.lineCap = 'round';
    for (const l of lines(state, start)) {
      const s = STYLE[l.kind];
      x.strokeStyle = s.c; x.lineWidth = s.w; x.setLineDash(s.dash);
      x.beginPath(); x.moveTo(...at(l.a)); x.lineTo(...at(l.b)); x.stroke();
    }
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }

  root.Ori.cp = { lines, svg, png };
})(globalThis);
