// 정적 페이지와 동적으로 생성하는 상품 예시에서 함께 사용하는 DOM 유틸리티.
const library = {
  image(src) {
    const image = new Image();
    image.alt = '';
    image.src = src;
    return image;
  },

  list(container, entries) {
    container.replaceChildren(...entries.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  },

  play(video, work) {
    video.poster = work.poster;
    video.src = work.src;
    video.play().catch(() => { /* 자동 재생 제한 시 표지와 기본 컨트롤 유지 */ });
  },

  release(video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  },
};

for (const dialog of document.querySelectorAll('dialog.library')) {
  const video = dialog.querySelector('video');
  if (video) dialog.addEventListener('close', () => {
    if (!dialog.open) library.release(video);
  });
  dialog.querySelector('.close-panel, [data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

for (const container of document.querySelectorAll('[data-reel-list]')) {
  const viewer = document.querySelector('#viewer');
  const player = viewer.querySelector('video');
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-reel]');
    if (!button) return;
    const work = getWork(button.dataset.reel);
    if (!work) return;
    viewer.setAttribute('aria-label', button.getAttribute('aria-label'));
    viewer.showModal();
    library.play(player, work);
  });
}
