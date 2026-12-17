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
  video.addEventListener('seeked', seek);

  return function drawTimeline(p) {
    timeline.style.opacity = journeyMotion.windowAt(p, .582, .62, .78, .811);
    video.style.opacity = p > .52 ? 1 : 0;
    if (p <= .4 || p >= .86) return;
    const through = journeyMotion.range(p, .62, .78);
    if (p > .567 && p < .82) paint(through);
    targetTime = through * total / fps;
    if (!requested) {
      requested = true;
      loadStory(video, 'discovery/story.' + extension);
    }
    seek();
  };
}
