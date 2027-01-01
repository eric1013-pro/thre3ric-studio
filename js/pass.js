// 방문자 패스: E 심볼 모양 카드를 그려 그림으로 저장한다. 이름은 이 페이지 밖으로 나가지 않는다 (저장도 전송도 하지 않는다)
{
  const $ = (id) => document.getElementById(id), form = $('make'), cv = $('pass'), c = cv.getContext('2d');
  const S = 2.02, X = 54.6, Y = 42, RISE = 134.64 / 540;              // 심볼 좌표(540 x 834.64)를 카드로 옮기는 값
  const E = new Path2D('M0 134.64L540 0L540 210L183.6 298.86L183.6 338.86L506 258.48L378 488.39L183.6 536.86L183.6 576.86L540 488L540 700L0 834.64Z');
  const KO = `'Pretendard Variable', Pretendard, 'Malgun Gothic', sans-serif`, BLOCK = `'THRE3RIC Block', ${KO}`;
  const word = new Image();
  const today = new Date(), date = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
  const plain = (t) => /^[\x20-\x7e]+$/.test(t);
  const font = (t, size, weight = 850) => (plain(t) ? `400 ${size}px ${BLOCK}` : `${weight} ${size}px ${KO}`);
  /** 줄의 한가운데(y)에 맞춰 쓰고, 너비를 넘으면 글자를 줄인다 */
  const write = (t, x, y, size, room, weight) => {
    c.font = font(t, size, weight);
    const w = c.measureText(t).width;
    if (w > room) { size *= room / w; c.font = font(t, size, weight); }
    const m = c.measureText(plain(t) ? 'H' : '가');
    c.fillText(t, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    return size;
  };
  const read = () => { const f = new FormData(form); return { who: (f.get('who') || '').trim() || '방문자', love: f.get('love'), color: f.get('color') }; };

  // 휴대폰에서는 사진첩이나 대화방으로 바로 보낼 수 있다. 누르는 순간 바로 건네야 열리므로 그림을 미리 만들어 둔다.
  // 내려받기를 막는 앱(대화방 안의 브라우저 등)에서도 가져갈 수 있게, 같은 그림을 카드 위에 겹쳐 두어 길게 눌러 저장하게 한다
  const touch = matchMedia('(pointer: coarse)').matches, pic = $('pic');
  const canShare = touch && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  let turn = 0, made = null;
  const draw = async () => {
    const mine = ++turn, { who, love, color } = read();
    // 한글 글꼴은 쓰인 글자만 나눠 받으므로, 그릴 글자를 알려 주고 기다린다
    // 글꼴이 늦으면 2초 뒤에 먼저 그리고, 도착하면 다시 그린다
    let late = false; const fonts = Promise.all([document.fonts.load(font(who, 100), who), document.fonts.load(font(love, 60), love), document.fonts.load(`700 30px ${KO}`, `좋아하는 작품방문 기념 카드${date}`), word.decode().catch(() => {})]).catch(() => {});
    await Promise.race([fonts, new Promise((ok) => setTimeout(() => { late = true; ok(); }, 2000))]);
    if (mine !== turn) return; if (late) fonts.then(() => { if (mine === turn) draw(); });
    const ink = ['#1F75FF', '#D42F52'].includes(color) ? '#fff' : '#0B0A16';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#0B0A16'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(S, 0, 0, S, X, Y);
    c.fillStyle = color; c.fill(E);
    // 글은 심볼의 줄 셋을 따라 올라간다. 아래의 y 는 기울기를 뺀 높이
    c.transform(1, -RISE, 0, 1, 0, 0);
    c.fillStyle = ink; c.textBaseline = 'alphabetic';
    write(who, 34, 239, 128, 474);
    write('좋아하는 작품', 34, 424, 25, 300, 700);
    write(love, 34, 498, 66, 372);
    write('방문 기념 카드', 34, 700, 58, 474);
    write(date, 34, 771, 27, 474, 700);
    // 이름 로고는 눕히지 않고 오른쪽 아래 빈 자리에 반듯하게 놓는다
    c.setTransform(S, 0, 0, S, X, Y);
    if (word.naturalWidth) { const w = 196, h = w * word.naturalHeight / word.naturalWidth; c.drawImage(word, 540 - w, 848 - h, w, h); }
    cv.setAttribute('aria-label', `방문 기념 카드. 이름 ${who}, 좋아하는 작품 ${love}, ${date}`);
    if (touch) {
      made = null; pic.hidden = true;
      const f = await file();
      if (mine !== turn) return;
      made = f; URL.revokeObjectURL(pic.src); pic.src = URL.createObjectURL(f); pic.hidden = false;
    }
  };
  // 크기를 적지 않은 SVG 는 Firefox 가 그리지 않는다
  const name = document.querySelector('.top-bar .logo svg').cloneNode(true), [, , nw, nh] = name.getAttribute('viewBox').split(' ');
  name.setAttribute('width', nw); name.setAttribute('height', nh);
  word.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(name));

  const file = () => new Promise((ok) => cv.toBlob((b) => ok(new File([b], `THRE3RIC 기념 카드 ${read().who.replace(/[\\/:*?"<>|]/g, '').trim() || '방문자'}.png`, { type: 'image/png' })), 'image/png'));
  const tell = (t) => { $('told').textContent = t; };
  form.addEventListener('input', () => { tell(''); draw(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); await draw();
    const f = await file(), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    tell(touch ? '저장을 시작했습니다. 저장되지 않으면 카드를 길게 눌러 저장해 주세요.' : '카드 그림을 내려받았습니다.');
  });
  if (canShare) {
    $('share').hidden = false;
    $('share').addEventListener('click', async () => { if (!made) await draw(); try { await navigator.share({ files: [made] }); } catch { /* 그만둠 */ } });
  }
  draw();
}
