(() => {
  const section = document.querySelector('#examples');
  const viewport = section.querySelector('.reel-window');
  const track = viewport.querySelector('.watch-grid');
  const cards = [...track.children];
  library.bindReels(track);
  const viewer = document.querySelector('#viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const previews = cards.map(card => createPreview(card.querySelector('video')));
  let inView = false, keyboardFocus = false;
  let pitch, center, targetSpeed, position, first, frame, lastTime, playbackCheck;

  function active() {
    return inView && !reduced.matches && !viewer.open && !document.hidden;
  }

  // 화면 밖으로 나간 카드만 반대쪽으로 옮겨 재생 중인 영상을 유지한다.
  function render() {
    if (!pitch || reduced.matches) return;
    position = (position % cards.length + cards.length) % cards.length;
    const start = Math.floor(position);
    if (start !== first) {
      first = start;
      cards.forEach((card, i) => {
        card.style.transform = i < first ? 'translateX(' + cards.length * pitch + 'px)' : '';
      });
    }
    track.style.transform = 'translate3d(' + (-position * pitch) + 'px,0,0)';
    const lead = 42 / pitch;
    const playing = active();
    previews.forEach((preview, i) => {
      const x = i + (i < first ? cards.length : 0) - position;
      preview.enable(playing && x > -1 - lead && x < 2 * center + lead);
    });
  }

  function measure() {
    viewport.classList.toggle('looping', !reduced.matches);
    if (reduced.matches) {
      track.style.transform = '';
      cards.forEach(card => { card.style.transform = ''; });
      position = undefined;
      return;
    }
    const gap = parseFloat(getComputedStyle(track).columnGap);
    pitch = cards[0].getBoundingClientRect().width + gap;
    targetSpeed = viewport.clientWidth <= 760 ? 54 : 60;
    const nextCenter = (viewport.clientWidth + gap) / (2 * pitch);
    if (position === undefined) {
      position = .5 - nextCenter;
    } else if (inView) {
      position += center - nextCenter;
    }
    center = nextCenter;
    first = undefined;
    render();
  }

  // 화면이 작을수록 이동 속도를 낮추고, 재개할 때는 서서히 가속한다.
  let speed = 0;
  function tick(time) {
    const dt = Math.min(50, Math.max(0, time - lastTime));
    lastTime = time;
    speed += (targetSpeed - speed) * (1 - Math.exp(-dt / 150));
    position += dt * speed / (1000 * pitch);
    render();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (active() && !keyboardFocus) {
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      speed = 0;
    }
    if (active()) {
      render();
      playbackCheck ??= setInterval(() => previews.forEach(preview => preview.check()), 800);
    } else {
      previews.forEach(preview => preview.enable(false));
      clearInterval(playbackCheck);
      playbackCheck = undefined;
    }
  }

  track.addEventListener('focusin', event => {
    const card = event.target.closest('[data-reel]');
    if (reduced.matches || !card?.matches(':focus-visible')) return;
    keyboardFocus = true;
    const bounds = card.getBoundingClientRect();
    const area = viewport.getBoundingClientRect();
    if (bounds.left < area.left || bounds.right > area.right) {
      position = cards.indexOf(card) + .5 - center;
    }
    sync();
  });
  track.addEventListener('focusout', () => { keyboardFocus = false; sync(); });

  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(viewport);
  sizes.observe(cards[0]);
  new IntersectionObserver(entries => {
    inView = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(viewport);
  reduced.addEventListener('change', () => { measure(); sync(); });
  new MutationObserver(sync).observe(viewer, { attributes:true, attributeFilter:['open'] });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);

  function resumeBlocked() {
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
    return { enable, check, resume };
  }
})();
