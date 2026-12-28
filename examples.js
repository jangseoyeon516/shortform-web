(() => {
  const section = document.querySelector('#examples');
  const viewport = section.querySelector('.reel-window');
  const track = viewport.querySelector('.watch-grid');
  const cards = [...track.children];
  const controls = section.querySelector('.reel-controls');
  const toggle = controls.querySelector('.reel-toggle');
  const viewer = document.querySelector('#viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const previews = cards.map(card => createPreview(card.querySelector('video')));
  let inView = false;
  let paused = reduced.matches;
  let waitingForGesture = false;
  let pitch, center, position, first, frame, lastTime, drag, keyboardFocus, playbackCheck;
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
    syncPreviews();
  }

  function measure() {
    const gap = parseFloat(getComputedStyle(track).columnGap);
    pitch = cards[0].getBoundingClientRect().width + gap;
    if (!pitch) return;
    // 회전 전 중앙에 보이던 카드가 새 화면의 중앙에도 오도록 카드 단위로 보정한다.
    const nextCenter = (viewport.clientWidth + gap) / (2 * pitch);
    if (position === undefined) {
      const inset = (viewport.clientWidth - section.querySelector('.reel-heading').clientWidth) / 2;
      position = -Math.min(.6, inset / pitch);
    } else if (inView) {
      position += center - nextCenter;
    }
    center = nextCenter;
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
    return inView && !viewer.open && !document.hidden;
  }

  function shouldMove() {
    return active() && !drag && (remaining || (!paused && !keyboardFocus));
  }

  // 이동 중인 동영상의 교차 알림 대신 화면에 그린 카드 위치로 재생 범위를 정한다.
  function syncPreviews() {
    const playing = !paused && active();
    const lead = 42 / pitch;
    for (let i = 0; i < previews.length; i++) {
      const x = i + (i < first ? cards.length : 0) - position;
      previews[i].enable(playing && x > -1 - lead && x < 2 * center + lead);
    }
  }

  function sync() {
    if (shouldMove() && !frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!shouldMove() && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    syncPreviews();
    if (active() && !paused) {
      playbackCheck ??= setInterval(() => previews.forEach(preview => preview.check()), 800);
    } else {
      clearInterval(playbackCheck);
      playbackCheck = undefined;
    }
  }

  const sectionObserver = new IntersectionObserver(entries => {
    inView = entries[entries.length - 1].isIntersecting;
    sync();
  });
  function setPaused(value, autoplayBlocked = false) {
    waitingForGesture = autoplayBlocked;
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
  sectionObserver.observe(viewport);
  // 자동 재생이 제한된 환경에서는 사용자가 직접 조작할 때 다시 시도한다.
  function resumeBlocked(event) {
    if (waitingForGesture && active() && !toggle.contains(event.target)) {
      setPaused(false);
      return;
    }
    for (const preview of previews) preview.resume();
  }
  window.addEventListener('pointerup', resumeBlocked);
  window.addEventListener('keydown', resumeBlocked);

  // 이동하는 카드에서 브라우저가 영상 레이어 대신 포스터만 그리는 경우가 있다.
  // 실제 영상 프레임을 카드에 직접 그리며 일시정지와 반복 경계에서는 마지막 컷을 유지한다.
  function frameRenderer(video) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (!context) return () => {};
    let pending, lastTime;
    const nativeFrames = typeof video.requestVideoFrameCallback === 'function';

    function draw() {
      if (video.readyState < video.HAVE_CURRENT_DATA || !video.videoWidth || video.seeking) return;
      if (lastTime === video.currentTime) return;
      if (!canvas.parentNode) {
        canvas.width = Math.min(432, video.videoWidth);
        canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      lastTime = video.currentTime;
      if (!canvas.parentNode) video.after(canvas);
    }

    function next() {
      pending = undefined;
      if (video.paused) return;
      draw();
      pending = nativeFrames ? video.requestVideoFrameCallback(next) : requestAnimationFrame(next);
    }
    // 일부 웹뷰는 화면 합성 중 프레임 콜백을 중단해도 재생 시간 이벤트는 보낸다.
    video.addEventListener('timeupdate', draw);
    return playing => {
      if (playing && pending === undefined) next();
      if (!playing && pending !== undefined) {
        if (nativeFrames) video.cancelVideoFrameCallback(pending);
        else cancelAnimationFrame(pending);
        pending = undefined;
      }
    };
  }

  function createPreview(video) {
    let enabled = false, blocked = false, lastPosition, stagnant = 0, retries = 0;
    const renderFrames = frameRenderer(video);
    video.muted = true;
    video.playsInline = true;

    function start() {
      video.muted = true;
      video.play().catch(error => {
        if (!enabled || !video.paused || error.name === 'AbortError') return;
        blocked = error.name === 'NotAllowedError';
        if (blocked && previews.every(preview => !preview.playable())) setPaused(true, true);
      });
    }

    function enable(value) {
      if (value === enabled) return;
      enabled = value;
      video.autoplay = enabled;
      blocked = false;
      stagnant = retries = 0;
      lastPosition = video.currentTime;
      if (enabled) start();
      else {
        renderFrames(false);
        video.pause();
      }
    }

    function check() {
      if (!enabled) return;
      if (!video.paused && video.currentTime !== lastPosition) {
        lastPosition = video.currentTime;
        stagnant = retries = 0;
        return;
      }
      // 반복 경계의 짧은 대기는 무시하고 재생 시간이 계속 정체된 카드만 복구한다.
      if (blocked || retries >= 2 || (!video.paused && ++stagnant < 3)) return;
      stagnant = 0;
      retries++;
      if (video.error || (!video.paused && video.readyState >= video.HAVE_CURRENT_DATA)) {
        video.load();
      }
      start();
    }

    function resume() {
      if (!enabled || (!blocked && !video.paused)) return;
      blocked = false;
      retries = 0;
      start();
    }
    video.addEventListener('playing', () => {
      if (!enabled) { video.pause(); return; }
      blocked = false;
      renderFrames(true);
    });
    return { enable, check, resume, playable:() => enabled && !blocked };
  }
})();
