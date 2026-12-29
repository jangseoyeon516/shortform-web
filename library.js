// 새 문서의 첫 화면이 준비되는 동안 직전 화면을 유지한다.
// 하단 이미지나 영상, 느린 요청 때문에 페이지 이동이 길어지지 않게 한다.
window.addEventListener('pagereveal', event => {
  if (!event.viewTransition) return;

  const root = document.documentElement;
  root.classList.add('preparing-view');
  const reveal = () => root.classList.remove('preparing-view');
  const timeout = setTimeout(reveal, 250);
  const images = [...document.querySelectorAll('.site-header img, main img:not([hidden])')]
    .filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0 &&
        rect.left < innerWidth && rect.right > 0;
    });
  const ready = images.map(image => {
    if (image.loading === 'lazy') image.loading = 'eager';
    return image.decode();
  });
  // 첫 레이아웃 전에는 fonts.ready가 이미 완료된 상태일 수 있다.
  Promise.allSettled([document.fonts.load('560 16px Pretendard'), ...ready]).then(() => {
    clearTimeout(timeout);
    reveal();
  });
});

// 접힌 메뉴는 헤더 높이와 본문의 스크롤 위치를 바꾸지 않는다.
(() => {
  const header = document.querySelector('.site-header');
  const button = header?.querySelector('.menu-toggle');
  if (!button) return;
  const mobile = matchMedia('(max-width:720px)');
  const expanded = () => button.getAttribute('aria-expanded') === 'true';
  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  button.hidden = false;
  button.addEventListener('click', () => setOpen(!expanded()));
  document.addEventListener('click', event => {
    if (expanded() && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (expanded() && !header.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded()) {
      setOpen(false);
      button.focus({ preventScroll:true });
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
  window.addEventListener('pagehide', () => setOpen(false));
})();

// 정적 페이지와 동적으로 생성하는 상품 예시에서 함께 사용하는 DOM 유틸리티.
const library = {
  image(src) {
    const image = new Image();
    image.alt = '';
    image.src = src;
    return image;
  },

  preview(work) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.reel = work.id;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', work.title + ' 재생');
    button.append(this.image(work.poster));
    return button;
  },

  list(container, entries) {
    container.replaceChildren(...entries.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  },

  // 홈·상품 목록·요금 안내에서 같은 분류의 항목을 표시한다.
  bindFilters(buttons, items, initialType, onChange) {
    const matches = (item, type) => type === 'all' || item.dataset.type === type;
    const typeOf = button => button.dataset.filter ?? button.dataset.type;
    function apply(type) {
      for (const button of buttons) button.setAttribute('aria-pressed', typeOf(button) === type);
      for (const item of items) item.hidden = !matches(item, type);
    }
    for (const button of buttons) {
      const type = typeOf(button);
      const count = button.querySelector('span');
      if (count) count.textContent = items.filter(item => matches(item, type)).length;
      button.addEventListener('click', () => {
        apply(type);
        onChange(type);
      });
    }
    apply([...buttons].some(button => typeOf(button) === initialType) ? initialType : 'all');
  },

  // 한 항목만 선택할 수 있으며 같은 버튼을 다시 누르면 선택을 해제한다.
  choiceButtons(container, values, choices, key, onChange) {
    const buttons = values.map(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = value;
      button.addEventListener('click', () => {
        if (choices.get(key) === value) choices.delete(key);
        else choices.set(key, value);
        sync();
        onChange(choices.get(key));
      });
      return button;
    });
    function sync() {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', choices.get(key) === values[i]));
    }
    sync();
    container.replaceChildren(...buttons);
  },

  bindReels(container, choices) {
    const dialog = document.querySelector('#viewer');
    container.addEventListener('click', event => {
      const button = event.target.closest('[data-reel]');
      if (!button) return;
      const work = getWork(button.dataset.reel);
      if (work) this.playWork(dialog, work, choices);
    });
  },

  playWork(dialog, work, choices) {
    const video = dialog.querySelector('video');
    dialog.querySelector('#film-name').textContent = work.title;
    dialog.querySelector('.request').href = workContactUrl(work, choices);
    if (!dialog.open) dialog.showModal();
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
