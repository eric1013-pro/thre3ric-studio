// 접는 과정을 움직이는 그림으로 저장하기. GIF는 직접 묶고, 브라우저가 영상을 눌러 담을 줄 알면(VideoEncoder) MP4도 만든다.
// 장마다 그려서 바로 눌러 담는다. 그림을 모두 모았다가 담으면 긴 도안에서 메모리가 모자란다
(root => {
  const ease = k => k * k * k * (k * (k * 6 - 15) + 10), u16 = v => [v & 255, v >> 8 & 255];

  // from에서 to까지의 장면. 단계마다 per장이고 마지막 장에서 잠깐 쉰다. ms는 그 장을 보여 줄 시간
  function plan(from, to, per, ms, { hold = 420, first = 500, last = 1600 } = {}) {
    const out = [{ t: from, ms: first }]; for (let s = from; s < to; s++) for (let k = 1; k <= per; k++) out.push({ t: k === per ? s + 1 : s + ease(k / per), ms: k < per ? ms : s + 1 === to ? last : hold }); return out;
  }

  // ── GIF
  // 색을 255가지로 줄인 표. 비슷한 색(5비트)끼리 세어 두고, 많이 쓰이고 넓게 퍼진 무리부터 둘로 가른다
  function palette(frames, n = 255) {
    const seen = new Map(); for (const d of frames) for (let i = 0, by = Math.max(1, Math.floor(d.length / 4 / 60000)) * 4; i < d.length; i += by) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3, c = seen.get(k); if (c) { c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; c[3]++; } else seen.set(k, [d[i], d[i + 1], d[i + 2], 1]); }
    const box = list => { let axis = 0, wide = -1; for (let c = 0; c < 3; c++) { let lo = 256, hi = -1; for (const p of list) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } if (hi - lo > wide) { wide = hi - lo; axis = c; } } return { list, axis, wide, many: list.reduce((s, p) => s + p[3], 0) }; };
    const all = [box([...seen.values()].map(([r, g, b, n]) => [r / n, g / n, b / n, n]))];
    while (all.length < n) {
      let at = -1, top = 0; all.forEach((b, i) => { const v = b.list.length > 1 ? b.wide * Math.sqrt(b.many) : 0; if (v > top) { top = v; at = i; } }); if (at < 0) break;
      const { list, axis, many } = all[at]; list.sort((p, q) => p[axis] - q[axis]); let sum = 0, k = 0; while (k < list.length - 1 && sum < many / 2) sum += list[k++][3]; all.splice(at, 1, box(list.slice(0, k)), box(list.slice(k)));
    }
    return all.map(({ list, many }) => [0, 1, 2].map(c => Math.round(list.reduce((s, p) => s + p[c] * p[3], 0) / many)));
  }

  // 색 번호의 줄을 눌러 담는다(LZW). 255바이트씩 끊어 적는다
  const dict = () => dict.table ??= new Int32Array(4096 * 256);
  function squeeze(px) {
    const CLEAR = 256, END = 257, table = dict().fill(-1), out = [8]; let next = 258, size = 9, acc = 0, bits = 0, block = [];
    const byte = b => { block.push(b); if (block.length === 255) { out.push(255); for (const v of block) out.push(v); block = []; } }, put = c => { acc |= c << bits; bits += size; while (bits >= 8) { byte(acc & 255); acc >>>= 8; bits -= 8; } };
    put(CLEAR); let p = px[0];
    for (let i = 1; i < px.length; i++) { const c = px[i], k = p * 256 + c, q = table[k]; if (q >= 0) { p = q; continue; } put(p); if (next < 4096) { table[k] = next++; if (next - 1 === 1 << size && size < 12) size++; } else { put(CLEAR); table.fill(-1); next = 258; size = 9; } p = c; }
    put(p); put(END); if (bits) byte(acc & 255); if (block.length) { out.push(block.length); for (const v of block) out.push(v); } out.push(0); return Uint8Array.from(out);
  }

  // 한 장씩 받아서 바로 담는 GIF. 앞 장과 달라진 네모만, 그 안에서도 달라진 점만 적는다
  function gif(w, h, colors) {
    const CLEAR = 255, near = new Int16Array(32768).fill(-1), parts = [], table = []; let was = null; for (let i = 0; i < 256; i++) table.push(...(colors[i] ?? [0, 0, 0]));
    parts.push(Uint8Array.from([...'GIF89a'].map(c => c.charCodeAt()).concat(u16(w), u16(h), 0xf7, 0, 0, table, 0x21, 0xff, 11, [...'NETSCAPE2.0'].map(c => c.charCodeAt()), 3, 1, 0, 0, 0)));
    const pick = (r, g, b) => { const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; if (near[k] >= 0) return near[k]; let low = Infinity, at = 0; colors.forEach((c, i) => { const v = (c[0] - r) ** 2 * .6 + (c[1] - g) ** 2 + (c[2] - b) ** 2 * .4; if (v < low) { low = v; at = i; } }); return near[k] = at; };
    return {
      add(d, delay) {
        const px = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let i = 0, j = 0; i < px.length; i++, j += 4) { px[i] = pick(d[j], d[j + 1], d[j + 2]); if (!was || px[i] !== was[i]) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } }
        if (x1 < 0) x0 = y0 = x1 = y1 = 0; const a = x1 - x0 + 1, b = y1 - y0 + 1, sub = new Uint8Array(a * b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const i = (y + y0) * w + x + x0; sub[y * a + x] = was && px[i] === was[i] ? CLEAR : px[i]; }
        parts.push(Uint8Array.from([0x21, 0xf9, 4, 4 | (was ? 1 : 0), ...u16(delay), CLEAR, 0, 0x2c, ...u16(x0), ...u16(y0), ...u16(a), ...u16(b), 0]), squeeze(sub)); was = px;
      },
      end: () => [...parts, Uint8Array.of(0x3b)]
    };
  }

  // ── MP4: H.264로 담은 장들을 한 줄로 묶는다. chunks: [{ data, ms, key }], 시간의 단위는 1/1000초
  function mp4(chunks, avcC, W, H) {
    const str = s => [...s].map(c => c.charCodeAt()), n32 = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], n16 = v => [v >> 8 & 255, v & 255], zero = n => Array(n).fill(0), box = (t, ...b) => { const d = b.flat(); return [...n32(d.length + 8), ...str(t), ...d]; }, full = (t, v, f, ...b) => box(t, [v, f >> 16 & 255, f >> 8 & 255, f & 255], ...b);
    const MAT = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(n32), n = chunks.length, long = chunks.reduce((s, c) => s + c.ms, 0), total = chunks.reduce((s, c) => s + c.data.length, 0), keys = chunks.flatMap((c, i) => c.key ? [i + 1] : []), runs = [];
    for (const { ms } of chunks) runs.at(-1)?.[1] === ms ? runs.at(-1)[0]++ : runs.push([1, ms]);
    const ftyp = box('ftyp', str('isom'), n32(512), str('isomiso2avc1mp41')), moov = at => {
      const avc1 = box('avc1', zero(6), n16(1), zero(16), n16(W), n16(H), n32(0x480000), n32(0x480000), n32(0), n16(1), zero(32), n16(24), n16(0xffff), box('avcC', [...avcC]));
      const stbl = box('stbl', full('stsd', 0, 0, n32(1), avc1), full('stts', 0, 0, n32(runs.length), runs.flatMap(([k, ms]) => [...n32(k), ...n32(ms)])), full('stss', 0, 0, n32(keys.length), keys.flatMap(n32)), full('stsc', 0, 0, n32(1), n32(1), n32(n), n32(1)), full('stsz', 0, 0, n32(0), n32(n), chunks.flatMap(c => n32(c.data.length))), full('stco', 0, 0, n32(1), n32(at)));
      const minf = box('minf', full('vmhd', 0, 1, zero(8)), box('dinf', full('dref', 0, 0, n32(1), full('url ', 0, 1))), stbl), mdia = box('mdia', full('mdhd', 0, 0, n32(0), n32(0), n32(1000), n32(long), n16(0x55c4), n16(0)), full('hdlr', 0, 0, n32(0), str('vide'), zero(12), str('origami'), [0]), minf);
      const trak = box('trak', full('tkhd', 0, 3, n32(0), n32(0), n32(1), n32(0), n32(long), zero(8), n16(0), n16(0), n16(0), n16(0), MAT, n32(W * 65536), n32(H * 65536)), mdia);
      return box('moov', full('mvhd', 0, 0, n32(0), n32(0), n32(1000), n32(long), n32(0x10000), n16(0x100), n16(0), zero(8), MAT, zero(24), n32(2)), trak);
    };
    return [Uint8Array.from([...ftyp, ...moov(ftyp.length + moov(0).length + 8)]), Uint8Array.from([...n32(total + 8), ...str('mdat')]), ...chunks.map(c => c.data)];
  }

  const movie = (root.Ori ??= {}).movie = { plan, palette, gif, mp4, ease };
  if (!root.Ori.app) return;

  // ── 화면
  const { solid: D, store, replay, paper: P, ui, app } = root.Ori, { $, el, button, toast } = ui, { S } = app, BG = '#cfe5ee';
  let stage, none = false, job = 0, film = null, made = null, video = null, set = { all: true, at: 0, size: 320, kind: 'gif' };

  ui.addIcon('movie', 'M4 6h16v12H4zM8 6v12M16 6v12M4 10h4M4 14h4M16 10h4M16 14h4');
  const choice = (label, name, list) => el('div', { className: 'mv-set', role: 'group', 'aria-label': label }, el('b', { textContent: label }), ...list.map(([v, text]) => el('button', { type: 'button', textContent: text, data: { set: name, v }, onclick() { set[name] = v; mark(); look(); } })));
  const pad = P.sheet(640, 640), screen = pad.getContext('2d'), slide = el('input', { type: 'range', id: 'mv-at', min: 1, step: 1, 'aria-label': '저장할 단계', oninput() { set.at = slide.value - 1; mark(); look(); } }), told = el('p', { id: 'mv-step' }), one = el('div', { id: 'mv-one' }, slide, told);
  const kindRow = choice('파일', 'kind', [['gif', 'GIF 그림'], ['mp4', 'MP4 영상']]), pickers = el('div', { id: 'mv-sets' }, choice('무엇을', 'all', [[true, '전체'], [false, '한 단계']]), one, choice('크기', 'size', [[320, '작게'], [480, '크게']]), kindRow);
  const bar = el('progress', { id: 'mv-bar', max: 1, value: 0, 'aria-label': '만드는 중' }), say = el('p', { id: 'mv-say', role: 'status' }), out = el('div', { id: 'mv-out' }), foot = el('div', { className: 'row' });
  pad.setAttribute('role', 'img'); pad.id = 'mv-pad'; const dlg = el('dialog', { id: 'moviebox', className: 'big', tabIndex: -1, 'aria-labelledby': 'mv-name' }, el('h2', { id: 'mv-name' }, '움직이는 그림으로 저장'), el('div', { id: 'mv-cols' }, el('div', { id: 'mv-pic' }, pad, out), el('div', {}, pickers, bar, say)), foot); document.body.append(dlg);

  const mark = () => { for (const b of dlg.querySelectorAll('[data-set]')) b.setAttribute('aria-pressed', String(set[b.dataset.set]) === b.dataset.v); one.hidden = set.all; slide.value = set.at + 1; slide.setAttribute('aria-valuetext', `${set.at + 1}단계`); told.textContent = film ? `${set.at + 1}단계. ${film.texts[set.at]}` : ''; };
  const closeRow = (...more) => foot.replaceChildren(el('button', { type: 'button', className: 'tab', data: { close: '' } }, '닫기'), ...more);
  const range = () => set.all ? [0, film.end] : [set.at, set.at + 1];

  // 한 순간을 그린 정사각 그림. 3D를 못 쓰는 기기에서는 도면 그림을 한 장씩 넘긴다
  function drawAt(t, size) {
    const c = P.sheet(size, size), x = c.getContext('2d'), n = film.ops.length, k = Math.min(n - 1, Math.floor(t + 1e-6)), over = t >= n - 1e-6; x.fillStyle = BG; x.fillRect(0, 0, size, size);
    x.drawImage(stage ? stage.frame(t, { w: size, h: size, floor: true, zoom: 1.04 }) : replay.pic(film.states[over ? n : k], film.paper, size / 2, size / 2, over ? null : film.ops[k], over ? film.o.decor : null), 0, 0, size, size);
    x.font = `400 ${Math.round(size * .056)}px Jua,sans-serif`; x.lineJoin = 'round'; x.lineWidth = size * .014; x.strokeStyle = BG; x.fillStyle = '#1b2a2a'; const text = over ? film.name : `${k + 1} / ${n}`; x.strokeText(text, size * .04, size * .955); x.fillText(text, size * .04, size * .955); return c;
  }
  function look() { const [a, b] = range(); const c = drawAt(set.all ? b : a + .5, 640); screen.drawImage(c, 0, 0); pad.setAttribute('aria-label', set.all ? `${film.name} 완성 모습` : `${set.at + 1}단계를 접는 모습`); }

  async function canVideo(size) { try { return !!root.VideoEncoder && !!root.VideoFrame && (await VideoEncoder.isConfigSupported(config(size))).supported; } catch { return false; } }
  const config = size => ({ codec: 'avc1.42001f', width: size, height: size, bitrate: size > 400 ? 1.8e6 : 1e6, framerate: 25, avc: { format: 'avc' } });

  async function open() {
    if (!stage && !none) { try { stage = root.Ori.stage(document.createElement('canvas')); } catch { stage = null; } none = !stage; }
    const o = S.steps ? root.Ori.film.reel(S.pat, S.steps, S.paper) : { film: D.film(S.start, S.ops), paper: S.paper, decor: [], open: [] }, ops = o.film.ops, n = ops.length; if (!n) return toast('아직 접은 곳이 없어요. 한 번이라도 접은 뒤에 저장해 보세요.');
    film = { o, ops, states: o.film.states, paper: o.paper, name: S.pat?.name ?? '내 종이', texts: S.steps ? S.steps.map(s => s.text) : ops.map(store.describe), end: stage && (o.pose || o.open.length || o.decor.length) ? n + 1 : n };
    if (stage) { stage.load(o, 0); stage.view(true); } const at = app.at(); set = { ...set, at: Math.max(0, Math.min(n - 1, S.steps ? at : n - 1)) }; slide.max = n; kindRow.hidden = video === false || !root.VideoEncoder; ready(); if (!dlg.open) dlg.showModal(); dlg.focus();
    video ??= await canVideo(480); if (!video) { kindRow.hidden = true; if (set.kind === 'mp4') set.kind = 'gif'; mark(); }
  }
  function ready() { drop(); out.replaceChildren(); pad.hidden = pickers.hidden = false; bar.hidden = true; say.textContent = ''; mark(); look(); closeRow(button('만들기', make, { className: 'tab red' })); }
  function drop() { if (made) URL.revokeObjectURL(made.url); made = null; }

  // 화면이 숨 쉴 틈을 주며 한 장씩 만든다
  const rest = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
  async function make() {
    const my = ++job, { size, kind } = set, [a, b] = range(), gone = () => my !== job, start = performance.now(); pickers.hidden = true; bar.hidden = false; bar.value = 0; say.textContent = '한 장씩 그려서 담고 있어요…'; foot.replaceChildren(button('취소', () => { job++; ready(); foot.querySelector('.red').focus(); }, { className: 'tab' })); foot.firstChild.focus();
    try {
      // 3D가 안 되면 단계마다 한 장
      const shots = !stage ? plan(a, b, 1, 900, { hold: 900, first: 900 }) : kind === 'mp4' ? plan(a, b, 18, 40) : plan(a, b, b - a > 24 ? 6 : 9, b - a > 24 ? 90 : 70), take = async (f, i) => { const c = drawAt(f.t, size); if (i % 3 === 0 || i === shots.length - 1) screen.drawImage(c, 0, 0, 640, 640); bar.value = (i + 1) / shots.length; await rest(); return c; };
      const blob = kind === 'mp4' ? await toMp4(shots, size, take, gone) : await toGif(shots, size, take, gone); if (gone() || !blob) return; finish(blob, kind, shots.reduce((s, f) => s + f.ms, 0), size);
    } catch (e) { if (gone()) return; console.warn(e); job++; ready(); if (kind === 'mp4') { set.kind = 'gif'; mark(); } say.textContent = kind === 'mp4' ? '영상으로 담지 못했어요. GIF로 다시 만들어 보세요.' : '그림을 만들지 못했어요. 작게 하거나 한 단계만 골라 보세요.'; }
  }
  const dots = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  async function toGif(shots, size, take, gone) {
    // 색은 처음, 끝과 사이의 몇 장에서 고른다
    const some = [...new Set([0, .12, .25, .4, .55, .7, .85, 1].map(k => Math.round(k * (shots.length - 1))))], seen = []; for (const i of some) { seen.push(dots(drawAt(shots[i].t, 200))); await rest(); if (gone()) return null; }
    const g = gif(size, size, palette(seen)); for (let i = 0; i < shots.length; i++) { const c = await take(shots[i], i); if (gone()) return null; g.add(dots(c), Math.round(shots[i].ms / 10)); } return new Blob(g.end(), { type: 'image/gif' });
  }
  async function toMp4(shots, size, take, gone) {
    const chunks = []; let head = null, wrong = null; const enc = new VideoEncoder({ output(c, info) { const data = new Uint8Array(c.byteLength); c.copyTo(data); chunks.push({ data, key: c.type === 'key' }); head ??= info?.decoderConfig?.description ? new Uint8Array(info.decoderConfig.description.buffer ?? info.decoderConfig.description).slice() : null; }, error(e) { wrong = e; } });
    try {
      enc.configure(config(size)); let time = 0;
      for (let i = 0; i < shots.length; i++) { const c = await take(shots[i], i); if (gone()) return null; if (wrong) throw wrong; const f = new VideoFrame(c, { timestamp: time * 1000, duration: shots[i].ms * 1000 }); time += shots[i].ms; enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); while (enc.encodeQueueSize > 6 && !wrong) await new Promise(ok => setTimeout(ok, 4)); }
      await enc.flush(); if (wrong) throw wrong; if (!head || chunks.length !== shots.length) throw new Error('영상이 덜 담겼다'); chunks.forEach((c, i) => c.ms = shots[i].ms); return new Blob(mp4(chunks, head, size, size), { type: 'video/mp4' });
    } finally { if (enc.state !== 'closed') enc.close(); }
  }
  function finish(blob, kind, ms, size) {
    drop(); made = { blob, url: URL.createObjectURL(blob) }; const calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches, can = ui.canSave(), still = `${film.name} 접는 ${set.all ? '순서' : `${set.at + 1}단계`}`; let node;
    const play = () => { pad.hidden = true; node = kind === 'mp4' ? el('video', { src: made.url, loop: true, muted: true, playsInline: true, controls: true, autoplay: !calm, 'aria-label': still }) : el('img', { src: made.url, alt: `${still} 움직이는 그림` }); node.width = node.height = size; out.replaceChildren(node); };
    // 움직임 줄이기를 켰으면 GIF는 누른 뒤에 움직인다
    if (calm && kind === 'gif') out.replaceChildren(button('움직여 보기', play, { className: 'tab' })); else play();
    bar.hidden = true; const mb = blob.size / 1048576; say.textContent = `다 만들었어요. ${Math.round(ms / 1000)}초, ${mb < .1 ? `${Math.ceil(blob.size / 1024)}KB` : `${mb.toFixed(1)}MB`}예요.${can ? '' : ` 이 화면에서는 파일로 저장할 수 없어요. ${kind === 'mp4' ? '영상' : '그림'}을 길게 누르거나 오른쪽 단추로 눌러 저장하세요.`}`;
    const again = button('다시 고르기', ready, { className: 'tab' }), file = `${film.name}${set.all ? '' : ` ${set.at + 1}단계`} 접는 법.${kind}`; closeRow(again, ...can ? [button('저장', async () => { if (await ui.save(blob, file)) { app.tell('movie'); toast(`'${file}' 파일로 저장했어요.`); } }, { className: 'tab red' })] : []); (can ? foot.lastChild : again).focus();
  }
  dlg.addEventListener('close', () => { job++; drop(); out.replaceChildren(); film = null; });

  ui.menu.add({ id: 'm-movie', icon: 'movie', label: '움직이는 그림으로 저장', when: () => !S.quiz && (S.steps ? S.steps.length : S.ops.length) > 0, onclick: open });
  Object.assign(movie, { open });
})(globalThis);
