// 맨 위의 THRE3RIC ID 버튼. 로그인 파일은 크므로 누를 때 받는다. 이 브라우저에서 로그인한 적이 있으면 페이지가 다 뜬 뒤에 받아 내 캐릭터와 이름을 보인다.
// 파일을 받지 못하면 버튼은 내 ID 페이지로 가는 보통 링크로 남는다
{
  const link = document.querySelector('.idlink'), spot = link.parentElement; let loading, chip;
  const load = () => loading ??= import(`${link.href}v1/t3id.js`).then(async (t3) => {
    await t3.init({ work: 'studio', note: ['하나로 모두 이어져요', '게임과 앱에서 같은 이름과 캐릭터를 써요.'] });
    const show = (me) => { link.hidden = !!me; if (me && !chip) chip = t3.button(spot); else if (!me && chip) { chip(); chip = null; } };
    show(t3.me); t3.onChange(show); return t3;
  }).catch((e) => { loading = null; throw e; });
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); link.setAttribute('aria-busy', 'true');
    load().then((t3) => t3.open(), () => { location.href = link.href; }).finally(() => link.removeAttribute('aria-busy'));
  });
  link.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });
  let known = false; try { known = ['quack', 'dko', 'weather', 'canvas', 'studio'].some((w) => localStorage.getItem(`t3id:${w}:me`)); } catch { /* 저장이 막힌 브라우저 */ }
  if (known) { const go = () => setTimeout(() => load().catch(() => {}), 300); if (document.readyState === 'complete') go(); else addEventListener('load', go); }
}
