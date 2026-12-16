const hero = document.querySelector('#intro');
const viewport = hero.querySelector('.reel-window');
const cards = [...viewport.querySelectorAll('.reel')];
const toggle = hero.querySelector('#toggle');
const ring = toggle.querySelector('.ring');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const interval = 4200;
const total = cards.length;
let current = 0;
let stagger = 0;
let paused = motion.matches;
let visible = true;
let timer;
let countdown;
let touch;
let swiped = false;

// 미리보기는 각 카드의 poster로 표시하고 가운데 영상만 불러온다.
function stopCountdown() {
  clearTimeout(timer);
  countdown?.cancel();
}

function playCurrent() {
  stopCountdown();
  const canPlay = visible && !document.hidden && !paused;
  cards.forEach((card, index) => {
    const video = card.querySelector('video');
    if (current !== index) {
      // 화면을 벗어난 영상은 디코더를 반납하고 해당 영상의 표지로 돌아간다.
      if (video.hasAttribute('src')) {
        video.onerror = null;
        video.removeAttribute('src');
        video.load();
      }
      return;
    }
    if (!canPlay) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) {
      const file = 'branding/' + card.dataset.clip;
      const sources = [file + '.mp4', video.dataset.original].filter(Boolean);
      if (video.canPlayType('video/webm; codecs="vp9"')) sources.unshift(file + '.webm');
      video.onerror = () => {
        if (current !== index || !sources.length) return;
        video.src = sources.shift();
        if (visible && !document.hidden && !paused) video.play().catch(() => {});
      };
      video.src = sources.shift();
    }
    video.muted = true;
    video.play().catch(error => {
      if (error.name === 'NotAllowedError' && index === current) setPaused(true);
    });
  });
  if (canPlay) {
    timer = setTimeout(() => show(current + 1), interval);
    if (!motion.matches) {
      countdown = ring.animate({strokeDashoffset: [100, 0]}, {duration: interval, fill: 'forwards'});
    }
  }
}

function setPaused(value) {
  paused = value;
  hero.classList.toggle('stopped', paused);
  toggle.setAttribute('aria-label', paused ? '자동 재생 시작' : '자동 재생 일시정지');
  const card = cards[current];
  card.setAttribute('aria-label', card.textContent.trim() + (paused ? ' 재생' : ' 일시정지'));
  playCurrent();
}

function show(index) {
  const radius = Math.floor(total / 2);
  const slotOf = i => (i - current + total + radius) % total - radius;
  // 홀수 개라도 마지막과 첫 영상 사이에서 높이가 교대로 이어지도록 한다.
  stagger = (stagger + Math.abs(slotOf(index))) % 2;
  current = (index + total) % total;
  cards.forEach((card, i) => {
    // 양쪽 화면 밖에서만 맨 끝 카드를 반대쪽으로 옮겨 무한 순환한다.
    const slot = slotOf(i);
    const previous = Number(card.style.getPropertyValue('--slot'));
    const wrap = Math.abs(slot - previous) > radius;
    if (wrap) card.style.transition = 'none';
    card.style.setProperty('--slot', slot);
    card.classList.toggle('down', (slot + stagger) % 2 !== 0);
    if (wrap) {
      void card.offsetWidth;
      card.style.removeProperty('transition');
    }
    card.tabIndex = i === current ? 0 : -1;
    if (i === current) card.setAttribute('aria-current', 'true');
    else {
      card.removeAttribute('aria-current');
      card.setAttribute('aria-label', card.textContent.trim() + ' 보기');
    }
  });
  hero.querySelector('.fraction strong').textContent = String(current + 1).padStart(2,'0');
  setPaused(paused);
}

toggle.addEventListener('click', () => setPaused(!paused));
hero.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => show(current + Number(button.dataset.step)));
});
cards.forEach((card, index) => {
  card.addEventListener('click', event => {
    if (event.detail && swiped) return;
    if (index === current) setPaused(!paused);
    else show(index);
  });
});
hero.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  show(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (viewport.contains(event.target)) cards[current].focus({preventScroll:true});
});

viewport.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  stopCountdown();
  swiped = false;
  touch = { id:event.pointerId, x:event.clientX, y:event.clientY };
  event.target.setPointerCapture(event.pointerId);
});
viewport.addEventListener('pointerup', event => {
  if (event.pointerId !== touch?.id) return;
  const dx = event.clientX - touch.x;
  const dy = event.clientY - touch.y;
  touch = null;
  swiped = Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy);
  if (swiped) show(current - Math.sign(dx));
  else playCurrent();
});
viewport.addEventListener('pointercancel', () => { touch=null; playCurrent(); });
motion.addEventListener('change', () => setPaused(motion.matches));
document.addEventListener('visibilitychange', playCurrent);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  playCurrent();
}).observe(viewport);
show(0);
