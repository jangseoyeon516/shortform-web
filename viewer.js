// 모든 제작 예시는 같은 재생 화면을 사용한다.
const reelViewer = (() => {
  const dialog = document.querySelector('#viewer');
  const get = selector => dialog.querySelector(selector);
  const video = get('video');
  const play = get('.reel-play');
  const sound = get('.reel-sound');
  const seek = get('.reel-seek');
  const expand = get('.reel-expand');
  const notice = get('.reel-notice');
  const error = get('.reel-error');
  let noticeTimer;

  function notify(text) {
    clearTimeout(noticeTimer);
    notice.textContent = text;
    if (text) noticeTimer = setTimeout(() => { notice.textContent = ''; }, 1800);
  }

  function updatePlay() {
    play.classList.toggle('playing', !video.paused);
    play.setAttribute('aria-label', video.paused ? '영상 재생' : '영상 일시정지');
  }
  function updateSound() {
    sound.classList.toggle('muted', video.muted);
    sound.setAttribute('aria-label', video.muted ? '소리 켜기' : '소리 끄기');
  }
  function updateTime() {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    seek.max = duration;
    seek.value = video.currentTime;
    seek.style.setProperty('--played', (duration ? 100 * video.currentTime / duration : 0) + '%');
    seek.setAttribute('aria-valuetext', Math.floor(video.currentTime) + '초 / ' + Math.ceil(duration) + '초');
  }
  function togglePlayback() {
    if (video.paused) video.play().catch(updatePlay);
    else video.pause();
  }
  play.addEventListener('click', togglePlayback);
  sound.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', updateSound);
  for (const event of ['play','pause','ended']) video.addEventListener(event, updatePlay);
  for (const event of ['loadedmetadata','timeupdate','emptied']) video.addEventListener(event, updateTime);
  seek.addEventListener('input', () => {
    if (Number.isFinite(video.duration)) video.currentTime = seek.valueAsNumber;
  });

  // 전체 화면에서는 기기 기본 조작부를 사용해 영상 위의 모든 장식을 없앤다.
  expand.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  function restoreOverlay() {
    if (document.fullscreenElement !== video) video.controls = false;
  }
  expand.addEventListener('click', async () => {
    video.controls = true;
    try {
      if (document.fullscreenEnabled) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch {
      video.controls = false;
      notify('전체 화면을 열 수 없어요.');
    }
  });
  document.addEventListener('fullscreenchange', restoreOverlay);
  video.addEventListener('webkitendfullscreen', restoreOverlay);

  video.addEventListener('error', () => {
    if (dialog.open && video.hasAttribute('src')) error.hidden = false;
  });
  error.querySelector('button').addEventListener('click', () => {
    error.hidden = true;
    video.load();
    video.play().catch(updatePlay);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    notify('');
    video.controls = false;
  });

  function open(work, choices) {
    error.hidden = true;
    notify('');
    get('.reel-tags').textContent = '#' + work.industry + '  #' + work.format.replaceAll(' ', '');
    library.playWork(dialog, work, choices);
    updatePlay();
    updateSound();
    updateTime();
  }
  return { open };
})();
