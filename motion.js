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

  // 투명한 캔버스 여백을 제외하고 회전 중인 뚜껑과 유리 모서리까지 포함한다.
  // 각도에 따라 확대 배율이 출렁이지 않도록 전체 회전에서 같은 여유 폭을 쓴다.
  function fitBottle(x, y, size, width, height, bottom) {
    const gap = Math.min(18, width * .04, bottom * .045);
    const center = height * .48;
    size = Math.min(size, (bottom - 2*gap) / 1.2, (width - 2*gap) / 1.12);
    const side = width / 2 - gap - size * .56;
    return {
      x: limit(x, Math.max(0, side)),
      y: Math.max(gap + size * .56, Math.min(center + y, bottom - gap - size * .64)) - center,
      size
    };
  }

  // 병 너비와 깊이를 따라 같은 간격으로 나눈 수면. 높이 단위는 렌더러와 같다.
  const cols = 25, rows = 15, count = cols * rows;
  const limit = (n, max) => Math.max(-max, Math.min(max, n));

  function liquidStep(prev, pose, time, reduced) {
    const { x, y, size, tilt, turn } = pose;
    const level = -Math.tan(tilt * Math.PI / 180);
    const rest = { x, y, turn, time, level, vx: 0, vy: 0, spin: 0, moving: false };
    if (!prev || reduced || size <= 0 || Math.hypot(x - prev.x, y - prev.y) > size) return rest;

    const elapsed = (time - prev.time) / 1000;
    if (elapsed > .25 && prev.moving) return rest;
    const dt = elapsed > 0 && (prev.moving || elapsed < .1) ? elapsed : 1 / 60;
    const rotation = turn - prev.turn - Math.round(turn - prev.turn);
    if (!prev.moving && x === prev.x && y === prev.y && rotation === 0 && prev.level === level) return rest;

    // 각 칸에 수평면으로부터의 변위와 속도를 저장한다. 회전 중에도 중력 방향은 고정된다.
    const heights = prev.heights ? prev.heights.slice() : new Float32Array(count);
    const speeds = prev.speeds ? prev.speeds.slice() : new Float32Array(count);
    const pressure = new Float32Array(count);
    // 벽에서 반사되는 파동까지 안정적으로 계산하도록 한 번에 3ms 이하로 나눈다.
    const steps = Math.ceil(dt * 360);
    const h = dt / steps;
    const follow = 1 - Math.exp(-h * 19);
    const targetX = limit((x - prev.x) / size / dt, 4);
    const targetY = limit((y - prev.y) / size / dt, 6);
    const targetSpin = limit(rotation / dt, 4);
    let { vx, vy, spin } = prev;
    let energy;
    for (let step = 1; step <= steps; step++) {
      const angle = (prev.turn + rotation * step / steps) * 2 * Math.PI;
      const c = Math.cos(angle), s = Math.sin(angle);
      const ax = (targetX - vx) * follow / h;
      const ay = (targetY - vy) * follow / h;
      vx += ax * h;
      vy += ay * h;
      spin += (targetSpin - spin) * follow;
      const lean = .006 * (ax - level * ay);
      const outward = 24 * Math.tanh(spin / 2) ** 2;
      const gravity = 1 - .22 * Math.tanh(ay / 36);
      for (let i = 0; i < count; i++) {
        const a = i % cols - 12, b = Math.floor(i / cols) - 7;
        const across = 25 * (a * c - b * s);
        heights[i] += (prev.level - level) * across * .45 / steps;
        // 병 어깨에 닿은 물결은 이웃 칸으로 퍼지게 한다.
        const ceiling = Math.min(0, heights[i] + Math.max(0, level * across + 74));
        pressure[i] = gravity * heights[i] - lean * across + outward * (a*a + b*b) / 144
          + ceiling * 1.5 + .003 * speeds[i];
      }

      // 벽 바깥으로 흐르지 않도록 인접한 칸끼리만 압력 차를 교환한다.
      energy = 0;
      for (let i = 0; i < count; i++) {
        const p = pressure[i], col = i % cols;
        let diff = 0;
        if (col > 0) diff += pressure[i-1] - p;
        if (col < cols-1) diff += pressure[i+1] - p;
        if (i >= cols) diff += pressure[i-cols] - p;
        if (i < count-cols) diff += pressure[i+cols] - p;
        speeds[i] += (9800 * diff - 6.8 * speeds[i]) * h;
        heights[i] += speeds[i] * h;
        energy = Math.max(energy, Math.abs(heights[i]), Math.abs(speeds[i]) / 15);
      }
    }
    if (energy < .3 && Math.hypot(vx, vy, spin) < .01) return rest;
    return { ...rest, heights, speeds, vx, vy, spin, moving: true };
  }

  // 화면 좌표를 병 안쪽 좌표로 돌린 뒤 주변 네 칸의 높이를 보간한다.
  function liquidHeight({ heights, level }, x, z, c, s) {
    const still = level * x;
    if (!heights) return still;
    const u = 12 + limit((x*c + z*s) / 25, 12);
    const v = 7 + limit((z*c - x*s) / 25, 7);
    const a = Math.min(Math.floor(u), cols-2), b = Math.min(Math.floor(v), rows-2);
    const line = i => heights[i] + (heights[i+1] - heights[i]) * (u-a);
    const i = a + b*cols;
    return still + (1-v+b) * line(i) + (v-b) * line(i+cols);
  }

  return { scenes, clamp, range, fade, windowAt, sceneAt, filled, advance, fitBottle, liquidStep, liquidHeight };
})();

if (typeof module !== 'undefined') module.exports = journeyMotion;
