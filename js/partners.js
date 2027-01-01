// PARTNERS: 움직이는 화면 셋과 멈춤 / N 의 획 네 칸이 이어지기 / 적은 글로 메일 쓰기
import { $, all, calm as less, motion } from './kit.js?v=81c21573';

// ── 움직이는 화면 셋 ── 보이는 것만 움직인다. 영상은 src/kit.js 가 맡는다
{
  const jobs = $('.jobs'), eye = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('off', !e.isIntersecting)), { threshold: .2 });
  motion.on((off) => jobs.classList.toggle('still', off)); all('.see', jobs).forEach((box) => eye.observe(box));
}

// ── N 의 획 ── 보이면 네 칸이 차례로 이어진다. 칸을 누르면 그 칸까지 이어지고, 끝 칸에서 두 기둥이 만난다
{
  const enn = $('.enn'), legs = all('.leg', enn); let at = legs.length - 1, run = 0;
  const show = (n) => { at = n; legs.forEach((l, i) => l.classList.toggle('on', i <= n)); };
  const to = async (n, tapped) => {
    const me = ++run, rest = (ms) => new Promise((ok) => setTimeout(ok, less ? 0 : ms)); enn.classList.remove('met');
    if (less) return show(n);
    if (n === at) while (at >= 0) { show(at - 1); await rest(55); if (me !== run) return; }   // 이미 이어져 있으면 처음부터 다시 잇는다
    while (at > n) { show(at - 1); await rest(90); if (me !== run) return; }
    while (at < n) { const l = legs[at + 1]; show(at + 1); if (at !== tapped) { l.classList.remove('tap'); void l.offsetWidth; l.classList.add('tap'); } await rest(230); if (me !== run) return; }
    if (n === legs.length - 1) enn.classList.add('met');
  };
  legs.forEach((l, i) => { $('.stp', l).addEventListener('click', (e) => { legs.forEach((x) => $('.stp', x).removeAttribute('aria-current')); e.currentTarget.setAttribute('aria-current', 'step'); to(i, i); }); l.addEventListener('animationend', (e) => { if (e.animationName === 'tap') l.classList.remove('tap'); }); });
  if (!motion.off && enn.getBoundingClientRect().top > innerHeight * .8) { show(-1); new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); setTimeout(() => { if (!run) to(legs.length - 1); }, 250); } }, { rootMargin: '0px 0px -42% 0px' }).observe(enn); }
}

// ── 문의 ── 적은 글이 메일의 본문이 된다. 윈도우의 메일 앱은 긴 주소를 받지 못하므로, 길면 복사해 두고 빈 메일을 연다
{
  const form = $('.form'), fill = $('.fill', form), mail = $('.send a', form), copy = $('#copytext', form), tiny = $('.tiny', form), told = tiny.textContent, base = mail.href.split('&body=')[0], blank = mail.href, MAX = 1900;
  $('.need', form).hidden = true; fill.hidden = false; all('[data-copy]', form).forEach((b) => { b.hidden = false; });
  const chips = all('.chip', fill), asks = all('.q', fill).map((q) => [$('span', q).textContent, $('input, textarea', q)]);
  const text = () => { const kinds = chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent); return asks.map(([t, e], i) => `${t}: ${[...(i || !kinds.length ? [] : [`[${kinds.join(', ')}]`]), e.value.trim()].filter(Boolean).join(' ')}`).join('\n').replace(/\r?\n/g, '\r\n').replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (c) => (c[1] ? c : '')); };   // 반쪽만 남은 이모지는 주소로 바꿀 수 없다
  const note = (s) => { if (tiny.textContent !== s) tiny.textContent = s; };
  const write = () => { const t = text(), long = `${base}&body=${encodeURIComponent(t)}`; copy.dataset.copy = t.replace(/\r\n/g, '\n'); mail.href = long.length > MAX ? base : long; mail.dataset.long = long.length > MAX ? '1' : ''; note(mail.dataset.long ? '글이 길어서 메일 쓰기를 누르면 글을 복사해 두고 빈 메일을 엽니다. 거기에 붙여 넣어 주세요.' : told); };
  const stuck = () => { tiny.textContent = '이 브라우저가 복사를 막았습니다. 적은 글과 메일 주소를 길게 눌러 복사해 주세요.'; };
  form.addEventListener('copyfail', stuck);
  chips.forEach((c) => c.addEventListener('click', () => { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); write(); })); fill.addEventListener('input', write);
  mail.addEventListener('click', async (e) => {
    if (!mail.dataset.long) return; e.preventDefault();
    try { await t3copy(copy.dataset.copy); tiny.textContent = '글이 길어서 복사해 두었습니다. 열린 메일에 붙여 넣어 주세요.'; } catch { return stuck(); }
    location.href = base;
  });
  addEventListener('pageshow', () => { if (asks.some(([, e]) => e.value)) write(); else if (!chips.some((c) => c.getAttribute('aria-pressed') === 'true')) mail.href = blank; });
}
