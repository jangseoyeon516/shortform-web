(() => {
  const cards = [...document.querySelectorAll('.product')];
  const filters = document.querySelectorAll('[data-filter]');
  const details = document.querySelector('#description');
  const inquiry = document.querySelector('#inquiry');
  const select = inquiry.querySelector('select');
  const status = inquiry.querySelector('[role="status"]');
  const fallback = inquiry.querySelector('[readonly]');
  const viewer = document.querySelector('#viewer');
  const player = viewer.querySelector('video');

  function filterProducts(type) {
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === type));
    cards.forEach(card => card.hidden = type !== 'all' && card.dataset.type !== type);
  }
  const initialType = new URLSearchParams(location.search).get('type');
  if (initialType === 'short' || initialType === 'class') filterProducts(initialType);
  for (const filter of filters) {
    filter.addEventListener('click', () => filterProducts(filter.dataset.filter));
  }
  for (const link of document.querySelectorAll('.footer-links [data-product]')) {
    link.addEventListener('click', () => filterProducts(link.dataset.product));
  }

  for (const dialog of document.querySelectorAll('dialog.library')) {
    dialog.querySelector('.close-panel').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  cards.forEach(card => {
    const name = card.querySelector('strong').textContent;
    select.add(new Option(name, name));
    card.querySelector('button').addEventListener('click', () => {
      details.dataset.type = card.dataset.type;
      details.querySelector('.item-cover').src = card.querySelector('img').src;
      details.querySelector('.format-label').textContent = card.querySelector('.format-label').textContent;
      details.querySelector('h2').textContent = name;
      details.querySelector('.item-info').replaceChildren(card.querySelector('template').content.cloneNode(true));
      details.showModal();
      details.scrollTop = 0;
    });
  });

  for (const button of document.querySelectorAll('[data-reel]')) {
    button.addEventListener('click', () => {
      viewer.setAttribute('aria-label', button.getAttribute('aria-label'));
      player.poster = button.querySelector('img').src;
      player.src = 'branding/' + button.dataset.reel + '.mp4';
      viewer.showModal();
      player.play().catch(() => { /* 브라우저가 재생을 제한하면 기본 컨트롤로 재생 */ });
    });
  }
  viewer.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
  });

  function clearResult() {
    status.textContent = '';
    fallback.hidden = true;
  }
  inquiry.addEventListener('input', clearResult);
  for (const button of document.querySelectorAll('[data-brief]')) {
    button.addEventListener('click', event => {
      event.preventDefault();
      if (details?.open) {
        select.value = details.querySelector('h2').textContent;
        details.close();
      }
      clearResult();
      inquiry.showModal();
      inquiry.scrollTop = 0;
    });
  }
  document.querySelector('#copy-brief').addEventListener('click', async () => {
    const goal = inquiry.querySelector('[name="goal"]').value.trim();
    const deadline = inquiry.querySelector('[name="deadline"]').value.trim();
    const reference = inquiry.querySelector('[name=reference]')?.value.trim();
    const message = ['영상 제작 상담을 요청합니다.', '제작 상품  ' + select.value,
      ...(reference ? ['참고 영상  ' + reference] : []),
      '용도와 분량  ' + (goal || '협의 필요'), '희망 일정  ' + (deadline || '협의 필요')].join('\n');
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = '상담 내용을 복사했습니다.';
    } catch {
      fallback.value = message;
      fallback.hidden = false;
      fallback.select();
      status.textContent = '아래 내용을 선택해 직접 복사해 주세요.';
    }
  });
})();
