// 각 장면의 시작 지점과 메뉴를 눌렀을 때 도착할 지점. 값은 전체 스크롤 거리의 비율이다.
const journeyMotion = (() => {
  const scenes = [
    { start: 0, stop: 0 },        // 발견
    { start: .181, stop: .273 }, // 기획
    { start: .366, stop: .47 },  // AI 영상 제작
    { start: .59, stop: .707 },  // 편집
    { start: .84, stop: .97 },   // 활용 예시
  ];
  const clamp = n => Math.min(1, Math.max(0, n));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const ease = n => n * n * (3 - 2 * n);
  const fade = (p, a, b) => ease(range(p, a, b));
  const windowAt = (p, a, b, c, d) => fade(p, a, b) * (1 - fade(p, c, d));

  function sceneAt(progress) {
    const next = scenes.findIndex(scene => scene.start > progress);
    return next < 0 ? scenes.length - 1 : Math.max(0, next - 1);
  }

  function filled(progress, index) {
    return range(progress, scenes[index].start, scenes[index + 1]?.start ?? .956);
  }

  // 작은 휠 입력은 보간하고, 먼 위치로 이동하거나 양 끝에 닿으면 즉시 맞춘다.
  function advance(progress, target, elapsed) {
    if (progress === undefined || target === 0 || target === 1 || Math.abs(target - progress) > .32) {
      return target;
    }
    const dt = Math.min(48, elapsed);
    const delta = (target - progress) * (1 - Math.exp(-dt / 49));
    const maxStep = dt * (.00021 + Math.abs(target - progress) * .006);
    const next = progress + Math.max(-maxStep, Math.min(maxStep, delta));
    return Math.abs(next - target) < .00008 ? target : next;
  }

  return { scenes, clamp, range, fade, windowAt, sceneAt, filled, advance };
})();

if (typeof module !== 'undefined') module.exports = journeyMotion;
