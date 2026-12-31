// 메일 주소나 글 복사. 글자가 바뀌어도 버튼의 크기는 그대로 둔다
document.querySelectorAll('[data-copy]').forEach((b) => {
  const t = b.querySelector('span') || b, text = t.textContent, DONE = '복사했습니다';
  b.setAttribute('aria-live', 'polite'); t.textContent = DONE; const w = b.offsetWidth; t.textContent = text; b.style.minWidth = `${Math.max(w, b.offsetWidth)}px`;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); t.textContent = DONE; } catch { t.textContent = b.dataset.fail || '위 주소를 길게 눌러 복사해 주세요'; }
    setTimeout(() => { t.textContent = text; }, 2400);
  });
});
