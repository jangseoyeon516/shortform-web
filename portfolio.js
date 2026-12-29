(() => {
  const find = selector => document.querySelector(selector);
  const search = find('.search input');
  const favoriteFilter = find('#favorites');
  const grid = find('#shorts');
  const empty = find('#empty');
  const dialog = find('#viewer');
  const video = dialog.querySelector('video');
  const problem = dialog.querySelector('[role=alert]');
  const saveCurrent = dialog.querySelector('.save');
  const saveLabel = saveCurrent.querySelector('span');
  const saved = new Set(savedWorks.read().map(work => work.id));

  let category = '전체';
  let savedOnly = false;
  let results = [];
  let queue = [];
  let current;
  // 목록에서만 경량 파일을 사용하고 상세 플레이어는 항상 원본을 연다.
  const lightweight = new Set(['hair-care','color-lenses','lip-tint','skin-care']);
  const autoplay = find('#autoplay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();

  function syncPreview(clip) {
    if (!visible.has(clip) || document.hidden || dialog.open || autoplay.ariaChecked !== 'true') {
      clip.pause();
      return;
    }
    if (!clip.paused) return;
    if (!clip.hasAttribute('src')) clip.src = clip.dataset.src;
    clip.muted = true;
    clip.play().catch(() => { /* 자동 재생이 제한되면 포스터를 유지한다. */ });
  }

  function syncPreviews() {
    visible.forEach(syncPreview);
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
      syncPreview(target);
    }
  });

  function setAutoplay(enabled) {
    autoplay.ariaChecked = String(enabled);
    syncPreviews();
  }
  function applyPreferences() {
    setAutoplay(!reduced.matches && !navigator.connection?.saveData);
  }
  applyPreferences();
  reduced.addEventListener('change', applyPreferences);
  autoplay.addEventListener('click', () => setAutoplay(autoplay.ariaChecked !== 'true'));
  document.addEventListener('visibilitychange', syncPreviews);
  window.addEventListener('pageshow', syncPreviews);
  // 모바일 브라우저가 첫 재생을 막은 경우 사용자 동작에서 다시 시도한다.
  window.addEventListener('pointerup', syncPreviews);
  window.addEventListener('keydown', syncPreviews);

  const tabs = ['전체','뷰티','패션','라이프스타일','자동차','푸드'].map(name=>{
    const tab = document.createElement('button');
    tab.textContent = name;
    tab.dataset.category = name;
    if (name==='전체') {
      const count = document.createElement('span');
      count.textContent = works.length;
      tab.append(count);
    }
    tab.addEventListener('click',()=>{
      category = name;
      render();
      tab.scrollIntoView({inline:'nearest',block:'nearest'});
    });
    find('#categories').append(tab);
    return tab;
  });

  function mark(button,work) {
    const active = saved.has(work.id);
    button.setAttribute('aria-pressed',active);
    button.setAttribute('aria-label',work.title+' 저장');
    button.title = active ? '저장 취소' : '영상 저장';
    if (button === saveCurrent) saveLabel.textContent = active ? '저장됨' : '저장';
  }
  function toggle(work) {
    if (saved.has(work.id)) saved.delete(work.id);
    else saved.add(work.id);
    savedWorks.write(saved);
    if (dialog.open) mark(saveCurrent,work);
    render();
  }
  const normalize = text => text.toLowerCase().replace(/\s+/g, '');
  const cards = works.map((work,i)=>{
    const card = find('#project').content.firstElementChild.cloneNode(true);
    const watch = card.querySelector('.watch');
    const save = card.querySelector('.save');
    const clip = card.querySelector('video');
    const image = card.querySelector('img');
    if (i<5) image.loading='eager';
    image.src = work.poster;
    card.querySelector('.duration span').textContent = work.time;
    card.querySelector('strong').textContent = work.title;
    card.querySelector('small').textContent = work.industry+'  ·  '+work.format;
    watch.setAttribute('aria-label',work.title+' 재생');
    clip.dataset.src = lightweight.has(work.id) ? 'previews/' + work.id + '.mp4' : work.src;
    clip.addEventListener('playing', () => clip.classList.add('ready'), { once:true });
    observer.observe(clip);
    watch.addEventListener('click',()=>{
      queue = results.slice();
      dialog.showModal();
      syncPreviews();
      play(work);
    });
    save.addEventListener('click',()=>toggle(work));
    grid.append(card);
    const searchText = normalize([work.title, work.industry, work.format, work.keywords].join(' '));
    return { card, work, save, searchText };
  });
  function render() {
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',category===tab.dataset.category));
    tabs[0].querySelector('span').textContent = savedOnly ? saved.size : works.length;
    favoriteFilter.setAttribute('aria-pressed',savedOnly);
    favoriteFilter.querySelector('span').textContent = saved.size;
    const query = normalize(search.value);
    results = [];
    for (const { card, work, save, searchText } of cards) {
      mark(save,work);
      card.hidden = (savedOnly && !saved.has(work.id)) ||
        (category!=='전체' && category!==work.industry) ||
        !searchText.includes(query);
      if (!card.hidden) results.push(work);
    }
    find('#results').textContent = '표시 중인 영상 '+results.length+'편';
    empty.hidden = results.length>0;
    if (empty.hidden) return;
    const noSaved = savedOnly && !saved.size;
    empty.querySelector('h2').textContent = noSaved ? '저장한 영상이 없어요.' : '조건에 맞는 영상이 없어요.';
    empty.querySelector('p').textContent = noSaved ? '영상 위의 북마크를 눌러 상담에 참고할 영상을 모아 보세요.' : '검색어를 줄이거나 다른 업종을 선택해 보세요.';
  }
  search.addEventListener('input',render);
  favoriteFilter.addEventListener('click',()=>{
    savedOnly = !savedOnly;
    category='전체';
    search.value='';
    render();
  });
  empty.querySelector('button').addEventListener('click',()=>{
    category='전체';
    savedOnly=false;
    search.value='';
    render();
    tabs[0].focus();
  });

  function play(work) {
    current=work;
    find('.request').href='contact.html?work='+work.id;
    problem.hidden=true;
    find('#film-name').textContent=work.title;
    dialog.querySelector('.industry').textContent = work.industry;
    dialog.querySelector('.format').textContent = work.format;
    find('.position').textContent=(queue.indexOf(work)+1)+' / '+queue.length;
    find('.prev').disabled=find('.next').disabled=queue.length<2;
    mark(saveCurrent,work);
    library.play(video, work);
  }
  function step(offset) { play(queue[(queue.indexOf(current)+offset+queue.length)%queue.length]); }
  find('.prev').addEventListener('click',()=>step(-1));
  find('.next').addEventListener('click',()=>step(1));
  dialog.addEventListener('keydown',e=>{
    if (e.target===video || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==='ArrowRight') step(1);
    if (e.key==='ArrowLeft') step(-1);
  });
  video.addEventListener('error',()=>{ if (dialog.open && video.hasAttribute('src')) problem.hidden=false; });
  problem.querySelector('button').addEventListener('click',()=>play(current));
  saveCurrent.addEventListener('click',()=>toggle(current));
  dialog.addEventListener('close',()=>{ queue=[]; syncPreviews(); });
  render();
})();
