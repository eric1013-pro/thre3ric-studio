// 메일 주소나 글 복사. 글자가 바뀌어도 버튼의 크기는 그대로 둔다
// 앱 안의 브라우저처럼 새 방법이 막힌 곳에서는 옛 방법으로 한 번 더 한다
const t3copy = async (s) => {
  try { await navigator.clipboard.writeText(s); } catch (e) {
    const was = document.activeElement, box = document.body.appendChild(Object.assign(document.createElement('textarea'), { value: s, readOnly: true })); box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    box.select(); box.setSelectionRange(0, s.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 아래에서 실패로 알린다 */ } box.remove(); was?.focus?.({ preventScroll: true }); if (!ok) throw e;
  }
};
document.querySelectorAll('[data-copy]').forEach((b) => {
  const t = b.querySelector('span') || b, text = t.textContent, DONE = '복사했습니다';
  b.setAttribute('aria-live', 'polite'); t.textContent = DONE; const w = b.offsetWidth; t.textContent = text; b.style.minWidth = `${Math.max(w, b.offsetWidth)}px`;
  let back = 0; b.addEventListener('click', async () => {
    try { await t3copy(b.dataset.copy); t.textContent = DONE; } catch { t.textContent = b.dataset.fail || '위 주소를 길게 눌러 복사해 주세요'; b.dispatchEvent(new CustomEvent('copyfail', { bubbles: true })); }
    clearTimeout(back); back = setTimeout(() => { t.textContent = text; }, 2400);
  });
});
