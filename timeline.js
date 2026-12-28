// Range 요청을 지원하지 않는 정적 서버에서도 역방향으로 탐색할 수 있게 한다.
async function loadStory(video, source) {
  if (location.protocol !== 'file:') {
    try {
      const response = await fetch(source);
      if (response.ok) source = URL.createObjectURL(await response.blob());
    } catch { /* 원래 경로로 재시도 */ }
  }
  video.src = source;
  video.preload = 'auto';
  video.load();
}

function createTimeline(stage, extension) {
  const timeline = stage.querySelector('.timeline');
  const cut = stage.querySelector('.cut-time');
  const playhead = stage.querySelector('.playhead');
  const video = stage.querySelector('.scrub');
  const scene = stage.querySelector('.ai-scene');
  const result = scene.querySelector('.ai-result');
  const canvas = result.querySelector('canvas');
  const context = canvas.getContext('2d');
  const prompt = scene.querySelector('.scene-prompt span');
  const description = stage.querySelector('.direction-description');
  const directions = [...stage.querySelectorAll('.directions button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const strip = stage.querySelector('.strip');
  const wave = stage.querySelector('.sound');

  // 18fps 편집 소스의 컷 경계. 표시 타임코드는 24fps 기준.
  const fps = 18;
  const frames = [0, 41, 53, 80, 108, 125, 144, 191, 224, 245];
  const total = frames[frames.length - 1];
  const pad = n => String(n).padStart(2, '0');
  const clips = frames.slice(0, -1).map((start, i) => {
    const clip = document.createElement('i');
    clip.style.flex = frames[i + 1] - start;
    strip.append(clip);
    return clip;
  });
  for (let n = 0; n < 92; n++) {
    const bar = document.createElement('i');
    bar.style.height = (12 + 78 * Math.abs(Math.sin(n * .63) * Math.cos(n * .13))) + '%';
    wave.append(bar);
  }

  let lastFrame;
  function paint(progress) {
    playhead.style.left = progress * 100 + '%';
    const frame = Math.min(total - 1, Math.floor(progress * total));
    if (lastFrame === frame) return;
    lastFrame = frame;
    const time = frame / fps;
    cut.textContent = '00:' + pad(Math.floor(time)) + ':' + pad(Math.floor((time % 1) * 24));
    clips.forEach((clip, i) => {
      clip.classList.toggle('selected', frame >= frames[i] && frame < frames[i + 1]);
      clip.classList.toggle('joined', frame < frames[i]);
    });
  }

  // 탐색 중에는 마지막 요청만 기억하고 seeked에서 따라잡는다.
  let targetTime = 0;
  let requested = false;
  function seek() {
    if (video.readyState < 1 || video.seeking) return;
    const target = Math.min(video.duration - .09, targetTime);
    if (Math.abs(video.currentTime - target) > .035) video.currentTime = target;
  }
  video.addEventListener('loadedmetadata', seek);
  // 같은 편집 소스에서 선택한 컷만 왕복 재생한다. 앞뒤의 다른 컷은 보이지 않게 한다.
  let previewStart, previewEnd, previewActive = false, startedAt, animation;
  function selectDirection(button) {
    const index = Number(button.dataset.cut);
    previewStart = frames[index] + 1;
    previewEnd = frames[index + 1] - 2;
    result.dataset.cut = button.dataset.cut;
    prompt.textContent = button.dataset.prompt;
    description.textContent = '프롬프트 예시. ' + button.dataset.prompt;
    directions.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (previewActive) {
      scene.classList.remove('reveal');
      void scene.offsetWidth;
      startPreview();
    }
  }
  directions.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') !== 'true') selectDirection(button);
  }));
  selectDirection(directions[0]);

  function preview(time) {
    const span = previewEnd - previewStart;
    const step = Math.floor(Math.max(0, time - startedAt) * fps / 1000) % (2 * span);
    const frame = reduced.matches ? Math.round(span / 2) : span - Math.abs(step - span);
    targetTime = (previewStart + frame) / fps;
    seek();
    if (!reduced.matches) animation = requestAnimationFrame(preview);
  }
  function startPreview() {
    cancelAnimationFrame(animation);
    scene.classList.add('reveal');
    startedAt = performance.now();
    preview(startedAt);
  }
  reduced.addEventListener('change', () => { if (previewActive) startPreview(); });
  video.addEventListener('seeked', () => {
    const frame = Math.round(video.currentTime * fps);
    if (previewActive && frame >= previewStart && frame <= previewEnd && video.readyState >= 2) {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
    }
    seek();
  });

  return function drawTimeline(p) {
    timeline.style.opacity = journeyMotion.windowAt(p, .582, .62, .78, .811);
    video.style.opacity = p > .52 ? 1 : 0;
    const visibility = journeyMotion.windowAt(p, .372, .405, .5, .519);
    scene.style.opacity = visibility;
    if (previewActive !== (visibility > 0)) {
      previewActive = visibility > 0;
      if (previewActive) startPreview();
      else {
        cancelAnimationFrame(animation);
        scene.classList.remove('reveal');
      }
    }
    if (p <= .36 || p >= .86) return;
    const through = journeyMotion.range(p, .62, .78);
    if (p > .567 && p < .82) paint(through);
    if (!requested) {
      requested = true;
      loadStory(video, 'discovery/story.' + extension);
    }
    if (!previewActive) {
      targetTime = through * total / fps;
      seek();
    }
  };
}
