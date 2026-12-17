(() => {
  const find = selector => document.querySelector(selector);
  const form = find('#request-form');
  const fields = form.elements;
  const params = new URLSearchParams(location.search);
  const initial = services.find(service => service.id === params.get('product'));
  const requestedWork = works.find(work => work.id === params.get('work'));
  const references = find('#references');
  const picker = find('#picker');
  const status = find('.receipt [role=status]');
  const fallback = find('.receipt textarea');
  const mail = find('#mail');
  const selected = new Set(requestedWork ? [requestedWork.id] : []);
  let saved = [];
  try {
    const stored = JSON.parse(localStorage.getItem('baro.portfolio.saved'));
    if (Array.isArray(stored)) saved = works.filter(work => stored.includes(work.id));
  } catch { /* 저장 목록이 없어도 영상을 직접 선택할 수 있습니다. */ }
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
      const image = new Image();
      image.src = work.poster;
      image.alt = '';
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
      const image = new Image();
      image.src = work.poster;
      image.alt = '';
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
  find('.picker-header button').addEventListener('click', () => picker.close());
  find('#apply').addEventListener('click', () => {
    selected.clear();
    picker.querySelectorAll('input:checked').forEach(input => selected.add(input.value));
    showReferences();
    update();
    picker.close();
  });

  const choices = new Map();
  const presets = {
    count: ['1편', '3편', '5편', '10편'],
    deadline: ['1주 이내', '2주 이내', '한 달 이내'],
    budget: ['50만 원 미만', '50~100만 원', '100~300만 원']
  };
  const lengths = {
    short: ['15초', '30초', '60초'],
    class: ['5분', '10분', '20분', '30분'],
    unknown: ['30초', '1분', '5분', '10분']
  };
  const previous = new Map();
  let activeKind = fields.kind.value;

  function renderChoices(key) {
    const group = find('[data-key="' + key + '"]');
    const options = group.querySelector('.options');
    const custom = group.querySelector('.custom');
    const items = key === 'duration' ? lengths[fields.kind.value] : presets[key];
    const controls = [...items, '직접 입력'].map(text => {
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
      custom.hidden = choices.get(key) !== '직접 입력';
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
    const raw = fields[key].value.trim();
    if (!find('[data-key="' + key + '"]')) return raw;
    const choice = choices.get(key);
    if (choice !== '직접 입력') return choice || '';
    if (!raw || key === 'deadline') return raw;
    const number = raw.replaceAll(',', '');
    if (!/^\d+(\.\d+)?$/.test(number)) return raw;
    const units = { count:'편', duration:fields.unit.value, budget:'만 원' };
    return Number(number).toLocaleString('ko-KR', { maximumFractionDigits: 6 }) + units[key];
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
    const service = services.find(item => item.id === fields.product.value);
    const kind = { short:'숏폼 영상', class:'강의 영상', unknown:'상담 후 결정' }[fields.kind.value];
    const title = service?.name || kind;
    const image = find('.summary-item img');
    const src = 'assets/' + (service?.cover || 'mark.svg');
    if (image.getAttribute('src') !== src) image.src = src;
    image.classList.toggle('logo', !service);
    find('.summary-item strong').textContent = title;
    find('#prompt').textContent = service?.note || '';
    const films = [...selectedWorks().map(work => work.title), value('reference')].filter(Boolean);
    const entries = [
      ['제작 편수', value('count')], ['한 편당 길이', value('duration')],
      ['희망 일정', value('deadline')], ['전체 예산', value('budget')],
      ['요청사항', value('goal')], ['참고 영상', films.join(', ')]
    ];
    const summary = find('#summary');
    summary.replaceChildren();
    for (const [label, text] of entries) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = text || '미정';
      if (!text) detail.className = 'unset';
      summary.append(term, detail);
    }
    message = ['안녕하세요. 영상 제작 견적을 문의드립니다.', '', '제작 상품  ' + title,
      ...entries.map(([label, text]) => label + '  ' + (text || '미정'))].join('\r\n');
    mail.href = 'mailto:?subject=' + encodeURIComponent('[영상 제작 문의] ' + title)
      + '&body=' + encodeURIComponent(message);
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
