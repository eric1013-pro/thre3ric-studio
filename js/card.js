// 미공개 작품의 카드. 페이지를 만들 때(pages/parts.mjs)도, 화면에서 관리 화면이 연 것을 받아 그릴 때(src/home.js, src/roadmap.js)도 이 하나를 쓴다
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const SECRET = '이름은 비밀', NOBODY = '이름을 아직 모르는 작품';
export const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i" d="M12 21.4L2.6 12V6.4L6.4 2.6H9.6L12 5L14.4 2.6H17.6L21.4 6.4V12Z"/><path class="o" d="M12 21.4L2.6 12V6.4L6.4 2.6H9.6L12 5L14.4 2.6H17.6L21.4 6.4V12Z"/></svg>';
/** 찜. 로그인하지 않아도 이 기기에 남는다 (src/pick.js) */
export const heart = (id, name) => `<button class="pickit" type="button" data-pick="${esc(id)}" aria-pressed="false" aria-label="${esc(name)} 찜">${HEART}</button>`;
/** 몇 줄이 열렸는지: E 의 세 줄이 하나씩 찬다 */
export const steps = (n) => `<span class="steps" role="img" aria-label="세 줄 가운데 ${n}줄 공개">${[1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
/** 세 줄 공개: 로고의 세 줄이 그림을 가린다. opened: 연 줄을 연 순서대로. 아직 가린 자리는 그림 파일에서도 지워져 있다.
 *  up 이 false 면 그림이 도착할 때까지 연 줄도 닫아 둔다 (src/shot.js 가 연다) */
export const veil = (img, opened, up = true) => `<span class="veil">${img}${[0, 1, 2].map((n) => `<i style="--n:${n}"${opened.includes(n) ? `${up ? ' class="up"' : ''} data-at="${opened.indexOf(n)}"` : ''}></i>`).join('')}</span>`;
/** 관리 화면에서 올린 그림의 자리. 그림이 없는 작품은 세 줄이 닫힌 채로 둔다 */
export const shotVeil = (s) => veil(s.shot ? `<img data-shot="${s.shot}" alt="세 줄 가운데 ${s.step}줄이 걷힌 그림" hidden>` : '', s.shot ? s.opened : [], false);
const shot = (s) => (s.shot ? `<img data-shot="${s.shot}" alt="" hidden>` : veil('', []));
const tag = (s) => `data-soon="${esc(s.id)}" data-step="${s.step}" data-date="${s.date}"`;

/** 미공개 작품의 카드. 아직 갈 곳이 없으므로 두께가 없고, 하트만 눌린다. pic: 그림의 HTML, hid: 비공개 표시 */
export const soonCard = (s, pic = shotVeil(s), hid = '') => `<li class="card flat" ${tag(s)}><div class="f"><span class="pic wide43" data-pic="${esc(s.id)}">${pic}</span>
      <div class="tx"><div><h3>${esc(s.name || SECRET)}<b class="newtag" hidden>새로 열림</b>${hid}</h3><p>${esc(s.text)}</p></div>${heart(s.id, s.name || NOBODY)}</div><div class="when">${steps(s.step)}<span>${esc(s.kind)}</span></div></div></li>`;
/** 로드맵의 '만드는 중' 칸에 서는 큰 카드 */
export const lines = (now, next, last = '') => `<dl><div data-line="now"${now ? '' : ' hidden'}><dt>지금</dt><dd>${esc(now)}</dd></div>${last}<div data-line="next"${next ? '' : ' hidden'}><dt>다음</dt><dd>${esc(next)}</dd></div></dl>`;
export const soonWork = (s, pic = shotVeil(s), hid = '') => `<li class="card flat" ${tag(s)}><div class="f"><span class="pic">${pic}</span>
    <div class="about"><div class="top"><div><h3>${esc(s.name || SECRET)}<b class="newtag" hidden>새로 열림</b>${hid}</h3><p>${esc(s.kind)}</p></div>${heart(s.id, s.name || NOBODY)}</div>${lines(s.text, '')}${steps(s.step)}</div></div></li>`;
/** 완성된 작품. 홈페이지에 자기 페이지가 생기기 전까지 이 카드에서 바로 연다 */
export const isNew = (date) => Date.now() - new Date(date) < 21 * 864e5;
export const doneCard = (s) => `<li class="card" ${tag(s)}><div class="f"><span class="pic" data-pic="${esc(s.id)}" style="--c:#1F75FF">${shot(s)}</span>
      <div class="tx"><div><h3><a class="go" href="${esc(s.link)}">${esc(s.name)}</a><b class="newtag" data-date="${s.date}"${isNew(s.date) ? '' : ' hidden'}>새 작품</b></h3><p>${esc(s.kind)}</p></div>${heart(s.id, s.name)}</div></div></li>`;
export const doneRow = (s, arrow) => `<li class="card" ${tag(s)}><div class="f"><span class="pic" style="--c:#1F75FF">${shot(s)}</span><a class="go" href="${esc(s.link)}">${esc(s.name)}</a><span class="when">${esc(s.kind)}</span><i class="arrow">${arrow}</i></div></li>`;
