/* Interactive toggle helpers for ide-demo.html (external file to stay strict-CSP clean). */
(() => {
  'use strict';
  const wb = document.getElementById('wb');
  const polBtn = document.getElementById('toggle-polarity');
  const empBtn = document.getElementById('toggle-empty');
  const group = document.getElementById('editor-group');

  polBtn?.addEventListener('click', () => {
    const isLight = wb.classList.contains('vs');
    wb.classList.toggle('vs', !isLight);
    wb.classList.toggle('vs-dark', isLight);
    polBtn.textContent = isLight ? 'IDE: Dark' : 'IDE: Light';
  });

  empBtn?.addEventListener('click', () => {
    const isEmpty = group.classList.toggle('empty');
    empBtn.textContent = isEmpty ? 'Editor: Empty' : 'Editor: Open';
  });
})();
