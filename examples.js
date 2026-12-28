(() => {
  const section = document.querySelector('#examples');
  const viewport = section.querySelector('.reel-window');
  const track = viewport.querySelector('.watch-grid');
  const cards = [...track.children];
  const controls = section.querySelector('.reel-controls');
  const toggle = controls.querySelector('.reel-toggle');
  const viewer = document.querySelector('#viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let paused = reduced.matches;
  let pitch, position, first, frame, lastTime, drag, keyboardFocus;
  let remaining = 0;

  // 한 바퀴를 카드 개수로 표현한다. 화면을 벗어난 카드만 뒤로 보내
  // 영상을 복제하거나 재생 중인 요소를 DOM에서 분리하지 않는다.
  function render() {
    position = (position % cards.length + cards.length) % cards.length;
    const start = Math.floor(position);
    if (start !== first) {
      first = start;
      cards.forEach((card, i) => {
        card.style.transform = i < first ? 'translateX(' + cards.length * pitch + 'px)' : '';
      });
    }
    track.style.transform = 'translate3d(' + (-position * pitch) + 'px,0,0)';
  }

  function measure() {
    pitch = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
    if (!pitch) return;
    const inset = (viewport.clientWidth - section.querySelector('.reel-heading').clientWidth) / 2;
    position ??= -Math.min(.6, inset / pitch);
    first = undefined;
    render();
  }

  function tick(time) {
    const dt = Math.min(50, time - lastTime);
    lastTime = time;
    if (remaining) {
      const delta = reduced.matches || Math.abs(remaining) < .002
        ? remaining : remaining * (1 - Math.exp(-dt / 80));
      position += delta;
      remaining -= delta;
    } else {
      position += dt * 0.035 / pitch;
    }
    render();
    frame = shouldMove() ? requestAnimationFrame(tick) : 0;
  }

  function active() {
    return visible.size && !viewer.open && !document.hidden;
  }

  function shouldMove() {
    return active() && !drag && (remaining || (!paused && !keyboardFocus));
  }

  function sync() {
    if (shouldMove() && !frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!shouldMove() && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    for (const video of visible) {
      if (paused || !active()) video.pause();
      else if (video.paused) video.play().catch(() => {
        if (video.paused) video.classList.remove('playing');
      });
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) visible.add(target);
      else {
        visible.delete(target);
        target.pause();
      }
    }
    sync();
  });
  function setPaused(value) {
    paused = value;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? '미리보기 자동 재생' : '미리보기 일시정지');
    sync();
  }
  toggle.addEventListener('click', () => setPaused(!paused));
  reduced.addEventListener('change', () => setPaused(reduced.matches));
  controls.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => {
      remaining += Number(button.dataset.step);
      sync();
    });
  });

  track.addEventListener('focusin', event => {
    const card = event.target.closest('[data-reel]');
    if (!card?.matches(':focus-visible')) return;
    keyboardFocus = true;
    remaining = 0;
    const bounds = card.getBoundingClientRect();
    const area = viewport.getBoundingClientRect();
    if (bounds.left < area.left + 8 || bounds.right > area.right - 8) {
      position = cards.indexOf(card) - .08;
      render();
    }
    sync();
  });
  track.addEventListener('focusout', () => { keyboardFocus = false; sync(); });

  // 세로 스크롤은 브라우저에 맡기고 가로로 끈 경우에만 카드 클릭을 막는다.
  let dragged = false;
  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    remaining = 0;
    drag = { id:event.pointerId, x:event.clientX, start:position };
    event.target.setPointerCapture(event.pointerId);
    sync();
  });
  track.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const delta = event.clientX - drag.x;
    if (!dragged && Math.abs(delta) < 6) return;
    dragged = true;
    position = drag.start - delta / pitch;
    render();
  });
  track.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    sync();
  });
  track.addEventListener('click', event => {
    if (dragged && event.detail) event.stopImmediatePropagation();
  }, true);

  controls.hidden = false;
  viewport.classList.add('running');
  measure();
  setPaused(paused);
  new ResizeObserver(measure).observe(viewport);
  new MutationObserver(sync).observe(viewer, { attributes:true, attributeFilter:['open'] });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  for (const video of track.querySelectorAll('video')) {
    video.muted = true;
    // 브라우저의 poster는 첫 재생 이후 사라지므로 별도 이미지 위에 준비된 영상만 표시한다.
    video.addEventListener('playing', () => {
      if (!video.paused && video.readyState >= video.HAVE_CURRENT_DATA) video.classList.add('playing');
    });
    const showCover = () => video.classList.remove('playing');
    for (const event of ['waiting', 'pause', 'error', 'emptied', 'abort']) {
      video.addEventListener(event, showCover);
    }
    observer.observe(video);
  }
})();
