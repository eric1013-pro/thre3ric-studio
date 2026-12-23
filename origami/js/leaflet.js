// 접는 법 한 장: 모든 단계를 A4 종이에 그려 저장하거나 인쇄한다
(root => {
  const { fold: F, guide, marks: M, paper: P, store, ui, app } = root.Ori, { $, el, show, on, toast } = ui, { S } = app;
  const W = 1240, H = 1754, PAD = 70, HEAD = 230;
  const FONT = '"Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic",sans-serif', TITLE = `Jua,${FONT}`;

  function wrap(x, text, wide) {
    const out = ['']; for (const word of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + word : word; if (x.measureText(t).width > wide && out.at(-1)) out.push(word); else out[out.length - 1] = t; }
    return out;
  }
  // 한 단계: 접기 전 모습 위에 접는 선과 화살표
  function step(x, state, op, paper, w, h) {
    const b = F.bbox(state); if (op.line) { const [tx, ty] = guide.target(op); b.x0 = Math.min(b.x0, tx); b.x1 = Math.max(b.x1, tx); b.y0 = Math.min(b.y0, ty); b.y1 = Math.max(b.y1, ty); }
    const k = Math.min(w * .84 / (b.x1 - b.x0), h * .84 / (b.y1 - b.y0), Math.min(w, h) * 1.25), c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], px = 1.15 / k;
    x.save(); x.translate(w / 2, h / 2); x.scale(k, k); x.translate(-c[0], -c[1]); P.draw(x, state, paper, { px, dpr: .7, rim: .6 });
    // 작은 그림에 선이 여럿이면 굵은 선끼리 엉키므로 가늘게 그린다
    if (op.line) { const list = M.lines(op, state), thin = list.length > 1 ? px * .62 : px; for (const l of list) M.crease(x, l.line, state, l.kind, thin, .9, l.set, l.over); M.push(x, state, op, thin); M.arrow(x, op, c, list.length > 1 ? px * .75 : px); }
    x.restore();
    if (!op.line) {
      x.save(); x.translate(w * .86, h * .16); x.strokeStyle = '#22272b'; x.fillStyle = '#22272b'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath();
      if (op.t === 'flip') { x.moveTo(-24, 0); x.bezierCurveTo(-8, -26, 6, 22, 22, 0); x.stroke(); x.beginPath(); x.moveTo(26, -8); x.lineTo(23, 7); x.lineTo(10, -1); x.fill(); } else { x.arc(0, 0, 18, .4, 5.2); x.stroke(); x.beginPath(); x.moveTo(14, -22); x.lineTo(14, -4); x.lineTo(0, -14); x.fill(); }
      x.restore();
    }
  }

  function draw(p, paper) {
    const n = p.steps.length + 1, [cols, rows] = n <= 9 ? [3, 3] : n <= 12 ? [3, 4] : n <= 20 ? [4, 5] : [4, 6], per = cols * rows, w = (W - PAD * 2) / cols, h = (H - HEAD - PAD) / rows, pages = [];
    let state = F.start(p.start);
    for (let i = 0; i < n; i++) {
      if (i % per === 0) {
        const c = P.sheet(W, H), x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = .5; x.fillStyle = x.createPattern(P.texture(), 'repeat'); x.fillRect(0, 0, W, H); x.restore();
        x.fillStyle = '#1b2a2a'; x.textBaseline = 'alphabetic'; x.font = `76px ${TITLE}`; x.fillText(p.name, PAD, 128);
        x.font = `27px ${FONT}`; x.fillStyle = '#46595a'; x.fillText(`${p.mine ? '내 도안' : p.level} · ${p.steps.length}단계${n > per ? ` · ${pages.length + 1}쪽` : ''}`, PAD, 176);
        const t = P.thumb({ ...p, paper }, 180, 150); x.drawImage(t, W - PAD - 216, 36, 216, 180); x.fillStyle = '#e0452c'; x.fillRect(PAD, 204, W - PAD * 2, 4); pages.push({ c, x });
      }
      const { x } = pages.at(-1), q = i % per, px = PAD + (q % cols) * w, py = HEAD + Math.floor(q / cols) * h, ph = h - (cols === 4 ? 92 : 104), last = i === n - 1;
      x.save(); x.translate(px, py);
      if (last) { const t = P.thumb({ ...p, paper }, (w - 24) / 2 * 1.2, ph / 2 * 1.2); x.drawImage(t, 12, 0, w - 24, ph); } else { x.save(); x.translate(12, 4); step(x, state, p.steps[i].op, paper, w - 24, ph - 8); x.restore(); state = F.applyOp(state, p.steps[i].op); }
      x.fillStyle = last ? '#e0452c' : '#1b2a2a'; x.beginPath(); x.moveTo(8, ph + 4); x.lineTo(42, ph + 4); x.lineTo(50, ph + 12); x.lineTo(50, ph + 38); x.lineTo(8, ph + 38); x.fill();
      x.fillStyle = '#fff'; x.font = `24px ${TITLE}`; x.textAlign = 'center'; x.fillText(last ? '끝' : i + 1, 29, ph + 29); x.textAlign = 'left';
      x.fillStyle = '#1b2a2a'; x.font = `${cols === 4 ? 19 : 22}px ${FONT}`; const lh = cols === 4 ? 24 : 28;
      wrap(x, last ? '완성!' : p.steps[i].text, w - 76).slice(0, 4).forEach((l, k) => x.fillText(l, 60, ph + 24 + k * lh)); x.restore();
    }
    return pages.map(p => p.c);
  }

  let pages = [], title = '';
  const mine = () => ({ name: '내 종이', mine: true, start: S.start, steps: S.ops.map(op => ({ op, text: store.describe(op) })), decor: [], paper: S.paper });
  async function open(p = S.steps ? { ...S.pat, steps: S.steps } : mine(), paper = S.paper) {
    if (!p.steps.length) return toast('접은 다음에 만들 수 있어요. 종이를 먼저 접어 보세요.');
    title = p.name; $('leafname').textContent = `${p.name} 접는 법`; $('leaves').replaceChildren(); show('leafpng', ui.canSave()); show('leafprint', !ui.embedded); $('leafbox').showModal();
    await document.fonts?.load(`40px Jua`, p.name).catch(() => {}); await new Promise(requestAnimationFrame);
    pages = draw(p, paper); for (const c of pages) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${p.name} 접는 법, ${p.steps.length}단계`); } $('leaves').replaceChildren(...pages); app.tell('leaf');
  }
  on('leaf', () => open());
  on('leafpng', async () => { for (const [i, c] of pages.entries()) if (!await ui.save(await new Promise(ok => c.toBlob(ok, 'image/png')), `${title} 접는 법${pages.length > 1 ? ` ${i + 1}` : ''}.png`)) return; });
  on('leafprint', () => ui.print(...pages.map(c => el('img', { src: c.toDataURL('image/png'), alt: '' }))));
  root.Ori.leaflet = { open, draw };
})(globalThis);
