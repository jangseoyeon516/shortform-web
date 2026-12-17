(() => {
  const grid = document.querySelector('.product-grid');
  const template = document.querySelector('#listing');
  const bar = document.querySelector('.compare-bar');
  const picked = bar.querySelector('.picked');
  const compare = document.querySelector('#compare');
  const dialog = document.querySelector('#comparison');
  const selected = new Set();
  const picks = new Map();

  for (const service of services) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.type = service.type;
    card.dataset.service = service.id;
    card.querySelector('.product-open').href = 'product.html?id=' + service.id;
    card.querySelector('.product-open').setAttribute('aria-label', service.name + ' 자세히 보기');
    card.querySelector('img').src = 'assets/' + service.cover;
    card.querySelector('.format-label').textContent = service.type === 'short' ? '숏폼' : '강의 영상';
    card.querySelector('strong').prepend(service.name);
    card.querySelector('.one-line').textContent = service.intro;
    const pick = card.querySelector('.pick');
    pick.setAttribute('aria-label', service.name + ' 비교');
    pick.addEventListener('click', () => {
      if (selected.has(service)) selected.delete(service);
      else selected.add(service);
      updateSelection();
    });
    picks.set(service, pick);
    grid.append(card);
  }

  for (const tab of document.querySelectorAll('[data-filter]')) {
    const type = tab.dataset.filter;
    tab.querySelector('span').textContent = services.filter(s => type === 'all' || s.type === type).length;
  }

  function updateSelection() {
    bar.hidden = !selected.size;
    compare.disabled = selected.size < 2;
    bar.querySelector('[role=status]').textContent = selected.size === 1 ? '하나 더 선택해 주세요' : '';
    picked.replaceChildren();
    for (const [service, button] of picks) {
      const active = selected.has(service);
      button.setAttribute('aria-pressed', active);
      button.disabled = !active && selected.size === 2;
    }
    for (const service of selected) {
      const remove = document.createElement('button');
      remove.setAttribute('aria-label', service.name + ' 비교에서 제외');
      remove.title = service.name + ' 제외';
      const cover = new Image();
      cover.src = 'assets/' + service.cover;
      cover.alt = '';
      const label = document.createElement('span');
      label.textContent = service.name;
      remove.append(cover, label, '×');
      remove.addEventListener('click', () => {
        selected.delete(service);
        updateSelection();
        const next = picked.querySelector('button') || picks.get(service);
        if (next.closest('[hidden]')) document.querySelector('[aria-pressed=true][data-filter]').focus();
        else next.focus({ preventScroll: true });
      });
      picked.append(remove);
    }
  }

  compare.addEventListener('click', () => {
    const body = dialog.querySelector('.comparison-body');
    body.replaceChildren();
    const pair = [...selected];
    function row(title, render) {
      if (title) {
        const heading = document.createElement('h3');
        heading.textContent = title;
        body.append(heading);
      }
      for (const service of pair) {
        const cell = document.createElement('div');
        render(cell, service);
        body.append(cell);
      }
    }
    row('', (cell, service) => {
      const cover = new Image();
      cover.src = 'assets/' + service.cover;
      cover.alt = '';
      const name = document.createElement('strong');
      name.textContent = service.name;
      cell.append(cover, name);
    });
    for (const [label, key] of [['추천 용도','uses'], ['제작 범위','scope'], ['준비 자료','materials'], ['견적 기준','basis']]) {
      row(label, (cell, service) => {
        if (key !== 'scope') {
          cell.textContent = service[key];
          return;
        }
        const tasks = document.createElement('ul');
        for (const task of service.scope) {
          const item = document.createElement('li');
          item.textContent = task;
          tasks.append(item);
        }
        cell.append(tasks);
      });
    }
    row('', (cell, service) => {
      const link = document.createElement('a');
      link.className = 'action';
      link.textContent = '상담하기';
      link.setAttribute('aria-label', service.name + ' 상담하기');
      link.href = 'contact.html?product=' + service.id;
      cell.append(link);
    });
    dialog.showModal();
    dialog.scrollTop = 0;
  });
})();
