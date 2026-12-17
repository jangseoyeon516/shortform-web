(() => {
  const viewer = document.querySelector('#viewer');
  const player = viewer?.querySelector('video');

  for (const dialog of document.querySelectorAll('dialog.library')) {
    dialog.querySelector('.close-panel').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  for (const button of document.querySelectorAll('[data-reel]')) {
    button.addEventListener('click', () => {
      viewer.setAttribute('aria-label', button.getAttribute('aria-label'));
      player.poster = button.querySelector('img').src;
      player.src = 'branding/' + button.dataset.reel + '.mp4';
      viewer.showModal();
      player.play().catch(() => { /* 브라우저가 재생을 제한하면 기본 컨트롤로 재생 */ });
    });
  }
  viewer?.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
  });

})();
