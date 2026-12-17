(() => {
  const find = selector => document.querySelector(selector);
  const form = find('#request-form');
  const fields = form.elements;
  const params = new URLSearchParams(location.search);
  const initial = getService(params.get('product'));
  const requestedWork = getWork(params.get('work'));
  const references = find('#references');
  const picker = find('#picker');
  const status = find('.receipt [role=status]');
  const fallback = find('.receipt textarea');
  const mail = find('#mail');
  const selected = new Set(requestedWork ? [requestedWork.id] : []);
  const saved = savedWorks.read();
  if (!requestedWork && params.get('from') === 'portfolio') {
    saved.forEach(work => selected.add(work.id));
  }
  fields.kind.value = initial?.type || (selected.size ? 'short' : 'unknown');

  function setProducts() {
    const kind = fields.kind.value;
    find('#product-field').hidden = kind === 'unknown';
    const options = services.filter(service => service.type === kind)
      .map(service => new Option(service.name, service.id));
    fields.product.replaceChildren(new Option('상담 후 결정', ''), ...options);
  }
  setProducts();
  if (initial) fields.product.value = initial.id;

  function selectedWorks() {
    return works.filter(work => selected.has(work.id));
  }
  function showReferences() {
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
        update();
        find('#pick').focus();
      });
      references.append(button);
    }
  }
  find('#pick').addEventListener('click', () => {
    const options = find('#work-options');
    options.replaceChildren();
    for (const work of [...saved, ...works.filter(item => !saved.includes(item))]) {
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.value = work.id;
      check.checked = selected.has(work.id);
      const image = library.image(work.poster);
      label.append(check, image, work.title);
      if (saved.includes(work)) {
        const tag = document.createElement('small');
        tag.textContent = '저장됨';
        label.append(tag);
      }
      options.append(label);
    }
    picker.showModal();
    options.scrollTop = 0;
  });
  find('#apply').addEventListener('click', () => {
    selected.clear();
    picker.querySelectorAll('input:checked').forEach(input => selected.add(input.value));
    showReferences();
    update();
    picker.close();
  });

  const choices = new Map();
  const previous = new Map();
  let activeKind = fields.kind.value;

  function renderChoices(key) {
    const group = find('[data-key="' + key + '"]');
    const options = group.querySelector('.options');
    const custom = group.querySelector('.custom');
    const items = key === 'duration' ? brief.lengths[fields.kind.value] : brief.presets[key];
    const controls = [...items, brief.custom].map(text => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.addEventListener('click', () => {
        if (choices.get(key) === text) choices.delete(key);
        else choices.set(key, text);
        sync();
        if (!custom.hidden) fields[key].focus();
        update();
      });
      return button;
    });
    function sync() {
      for (const button of controls) button.setAttribute('aria-pressed', choices.get(key) === button.textContent);
      custom.hidden = choices.get(key) !== brief.custom;
      fields[key].disabled = custom.hidden;
    }
    options.replaceChildren(...controls);
    sync();
  }

  function changeKind() {
    previous.set(activeKind, { product: fields.product.value, length: choices.get('duration'),
      duration: fields.duration.value, unit: fields.unit.value });
    activeKind = fields.kind.value;
    const state = previous.get(activeKind);
    setProducts();
    fields.product.value = state?.product || '';
    fields.duration.value = state?.duration || '';
    fields.unit.value = state?.unit || (activeKind === 'class' ? '분' : '초');
    choices.set('duration', state?.length);
    renderChoices('duration');
  }

  function value(key) {
    return brief.format(key, choices.get(key), fields[key].value.trim(), fields.unit.value);
  }

  fields.unit.value = activeKind === 'class' ? '분' : '초';
  for (const group of form.querySelectorAll('.choice')) renderChoices(group.dataset.key);

  const receipt = find('.receipt');
  const jump = find('#jump');
  jump.addEventListener('click', () => {
    receipt.focus({ preventScroll:true });
    receipt.scrollIntoView({ block:'start' });
  });
  find('#edit').addEventListener('click', () => {
    find('.kind input:checked').focus({ preventScroll:true });
    form.scrollIntoView({ block:'start' });
  });

  let message;
  function update() {
    const service = getService(fields.product.value);
    const kind = serviceTypes[fields.kind.value];
    const title = service?.name || kind;
    const image = find('.summary-item img');
    const src = 'assets/' + (service?.cover || 'mark.svg');
    if (image.getAttribute('src') !== src) image.src = src;
    image.classList.toggle('logo', !service);
    find('.summary-item strong').textContent = title;
    find('#prompt').textContent = service?.note || '';
    const draft = brief.compose(title, {
      count: value('count'), duration: value('duration'),
      deadline: value('deadline'), budget: value('budget'),
      goal: fields.goal.value.trim(),
      references: [...selectedWorks().map(work => work.title), fields.reference.value.trim()],
    });
    const summary = find('#summary');
    summary.replaceChildren();
    for (const [label, text] of draft.entries) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = text || '미정';
      if (!text) detail.className = 'unset';
      summary.append(term, detail);
    }
    message = draft.message;
    mail.href = draft.mailto;
    fallback.hidden = true;
    status.textContent = '';
  }
  form.addEventListener('input', event => {
    if (event.target.name === 'kind') changeKind();
    update();
  });
  form.addEventListener('submit', event => event.preventDefault());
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
  showReferences();
  update();
})();
