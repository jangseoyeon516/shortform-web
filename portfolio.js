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
  const key = 'baro.portfolio.saved';
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) saved = new Set(works.filter(work=>ids.includes(work.id)).map(work=>work.id));
  } catch { /* 저장소 사용이 제한되면 페이지를 보는 동안만 저장한다. */ }

  let category = '전체';
  let savedOnly = false;
  let results = [];
  let queue = [];
  let current;
  const preview = document.createElement('video');
  preview.muted = true;
  preview.playsInline = true;
  preview.loop = true;
  preview.setAttribute('aria-hidden','true');
  let hoverTimer;

  function stopPreview() {
    clearTimeout(hoverTimer);
    if (!preview.parentElement) return;
    preview.pause();
    preview.remove();
    preview.removeAttribute('src');
    preview.load();
  }

  function startPreview(work,poster) {
    if (!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches ||
        navigator.connection?.saveData || dialog.open) return;
    stopPreview();
    hoverTimer = setTimeout(() => {
      preview.poster = work.poster;
      preview.src = work.src;
      poster.append(preview);
      preview.play().catch(()=>{ /* 미리보기가 제한되면 표지를 유지한다. */ });
    },240);
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stopPreview(); });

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
    button.setAttribute('aria-pressed',saved.has(work.id));
    button.setAttribute('aria-label',work.title+' 저장');
    button.title = saved.has(work.id) ? '저장 취소' : '영상 저장';
  }
  function toggle(work) {
    if (saved.has(work.id)) saved.delete(work.id);
    else saved.add(work.id);
    try { localStorage.setItem(key,JSON.stringify([...saved])); } catch { /* 세션 내에서 유지 */ }
    if (dialog.open) mark(saveCurrent,work);
    render();
  }
  const cards = works.map((work,i)=>{
    const card = find('#project').content.firstElementChild.cloneNode(true);
    const watch = card.querySelector('.watch');
    const save = card.querySelector('.save');
    const poster = card.querySelector('.poster');
    const image = card.querySelector('img');
    if (i<5) image.loading='eager';
    image.src = work.poster;
    card.querySelector('.duration span').textContent = work.time;
    card.querySelector('strong').textContent = work.title;
    card.querySelector('small').textContent = work.industry+'  ·  '+work.format;
    watch.setAttribute('aria-label',work.title+' 재생');
    watch.addEventListener('pointerenter',()=>startPreview(work,poster));
    watch.addEventListener('pointerleave',stopPreview);
    watch.addEventListener('click',()=>{
      stopPreview();
      queue = results.slice();
      dialog.showModal();
      play(work);
    });
    save.addEventListener('click',()=>toggle(work));
    grid.append(card);
    return {card,work,save};
  });
  const normalize = s=>s.toLowerCase().replace(/\s+/g,'');
  function render() {
    stopPreview();
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',category===tab.dataset.category));
    tabs[0].querySelector('span').textContent = savedOnly ? saved.size : works.length;
    favoriteFilter.setAttribute('aria-pressed',savedOnly);
    favoriteFilter.querySelector('span').textContent = saved.size;
    const query = normalize(search.value);
    results = [];
    for (const {card,work,save} of cards) {
      mark(save,work);
      card.hidden = (savedOnly && !saved.has(work.id)) ||
        (category!=='전체' && category!==work.industry) ||
        !normalize([work.title,work.industry,work.format,work.keywords].join(' ')).includes(query);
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
    find('.viewer-info p').textContent=work.industry+' · '+work.format;
    find('.position').textContent=(queue.indexOf(work)+1)+' / '+queue.length;
    find('.prev').disabled=find('.next').disabled=queue.length<2;
    mark(saveCurrent,work);
    video.poster=work.poster;
    video.src=work.src;
    video.play().catch(()=>{ /* 자동 재생 제한 시 기본 재생 버튼 사용 */ });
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
  dialog.addEventListener('close',()=>{ queue=[]; });
  render();
})();
