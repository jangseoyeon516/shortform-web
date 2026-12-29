(() => {
  const find = selector => document.querySelector(selector);
  const form = find('#request-form');
  const fields = form.elements;
  const params = new URLSearchParams(location.search);
  const initial = getService(params.get('product'));
  const request = initial && stories[initial.id].requests[Number(params.get('sample')) - 1];
  const requestedWork = getWork(params.get('work'));
  const choices = brief.quoteChoices(params);
  const saved = savedWorks.read();
  const selected = new Set();
  let pinned = initial?.id;
  let message;

  const styles = find('.style-grid');
  const references = find('#references');
  const receipt = find('.receipt');
  const status = receipt.querySelector('[role=status]');
  const fallback = receipt.querySelector('textarea');
  const mail = find('#mail');

  if (request && !fields.goal.value) fields.goal.value = request.text;
  if (requestedWork) selected.add(requestedWork.id);
  else if (params.get('from') === 'portfolio') saved.forEach(work => selected.add(work.id));

  renderStyles();
  bindPicker(showReferences);
  bindChoices();
  bindReceipt();
  styles.addEventListener('change', () => { pinned = fields.product.value; });
  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  showReferences();

  function renderStyles() {
    for (const service of homeServices) {
      const label = document.createElement('label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'product';
      radio.value = service.id;
      const picture = document.createElement('span');
      picture.className = 'style-image';
      picture.append(library.image(getWork(service.films[0]).poster));
      label.append(radio, picture, service.name.replace(/ 숏폼$/, ''));
      styles.append(label);
    }
  }

  function selectedWorks() {
    return works.filter(work => selected.has(work.id));
  }
  function showReferences() {
    fields.product.value = styleForReferences(selected, pinned);
    references.replaceChildren();
    for (const work of selectedWorks()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', work.title + ' 제외');
      const image = library.image(work.poster);
      button.append(image, work.title, ' ×');
      button.addEventListener('click', () => {
        selected.delete(work.id);
        showReferences();
        find('#pick').focus();
      });
      references.append(button);
    }
    update();
  }

  // 대화상자 안에서 바꾼 선택은 완료 버튼을 누른 경우에만 반영한다.
  function bindPicker(onApply) {
    const picker = find('#picker');
    const options = find('#work-options');
    const ordered = [...saved, ...works.filter(item => !saved.includes(item))];

    function showCount() {
      const count = picker.querySelectorAll('input:checked').length;
      find('#apply').textContent = count ? count + '편 선택 완료' : '선택 완료';
    }
    picker.addEventListener('change', showCount);
    find('#pick').addEventListener('click', () => {
      options.replaceChildren();
      for (const work of ordered) {
        const label = document.createElement('label');
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.value = work.id;
        check.checked = selected.has(work.id);
        const image = library.image(work.poster);
        const title = document.createElement('span');
        title.textContent = work.title;
        label.append(check, image, title);
        if (saved.includes(work)) {
          const tag = document.createElement('small');
          tag.textContent = '저장됨';
          label.append(tag);
        }
        options.append(label);
      }
      showCount();
      picker.showModal();
      options.scrollTop = 0;
    });
    find('#apply').addEventListener('click', () => {
      selected.clear();
      picker.querySelectorAll('input:checked').forEach(input => selected.add(input.value));
      onApply();
      picker.close();
    });
  }

  function bindChoices() {
    for (const group of form.querySelectorAll('.choice')) {
      const key = group.dataset.key;
      const input = fields[key];
      const custom = group.querySelector('.custom');
      function showCustom(value) {
        custom.hidden = value !== brief.custom;
        input.disabled = custom.hidden;
      }
      showCustom(choices.get(key));
      const values = [...brief.presets[key], brief.custom];
      library.choiceButtons(group.querySelector('.options'), values, choices, key, value => {
        showCustom(value);
        if (!custom.hidden) input.focus();
        update();
      });
    }
  }

  function value(key) {
    return brief.format(key, choices.get(key), fields[key].value.trim(), fields.unit.value);
  }

  function update() {
    const service = getService(fields.product.value);
    const title = service?.name || '맞춤 숏폼 제작';
    find('#summary-title').textContent = title;
    find('#goal-count').textContent = fields.goal.value.length + ' / 1,000';
    find('#prompt').textContent = service?.note || '';
    const draft = brief.compose(title, {
      count: value('count'), duration: value('duration'),
      deadline: value('deadline'), budget: value('budget'),
      goal: fields.goal.value.trim(),
      references: [...selectedWorks().map(work => work.title), fields.reference.value.trim()],
    });
    renderSummary(draft.entries);
    message = draft.message;
    mail.href = draft.mailto;
    fallback.hidden = true;
    status.textContent = '';
  }

  function renderSummary(entries) {
    const summary = find('#summary');
    summary.replaceChildren();
    for (const [label, text] of entries) {
      const longText = label === '요청사항' || label === '참고 영상';
      if (longText && !text) continue;
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = text || '미정';
      if (longText) detail.className = 'summary-text';
      if (!text) detail.className = 'unset';
      summary.append(term, detail);
    }
  }

  function bindReceipt() {
    // 미리보기가 화면보다 길면 하단 버튼이 보일 때까지 페이지와 함께 스크롤한다.
    new ResizeObserver(() => {
      receipt.style.setProperty('--receipt-height', receipt.offsetHeight + 'px');
    }).observe(receipt);
    const jump = find('#jump');
    jump.addEventListener('click', () => {
      receipt.focus({ preventScroll:true });
      receipt.scrollIntoView({ block:'start' });
    });
    find('#edit').addEventListener('click', () => {
      styles.querySelector('input:checked').focus({ preventScroll:true });
      form.scrollIntoView({ block:'start' });
    });
    find('#copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message);
        status.textContent = '상담 내용을 복사했어요.';
      } catch {
        fallback.value = message;
        fallback.hidden = false;
        fallback.select();
        status.textContent = '아래 내용을 선택해 직접 복사해 주세요.';
      }
    });
    mail.addEventListener('click', () => {
      status.textContent = '앱이 열리지 않거나 내용이 잘리면 상담 내용을 복사해 주세요.';
    });
  }
})();
