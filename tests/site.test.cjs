const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const {
  services, homeServices, getService, serviceForWork, styleForReferences,
  contactUrl, sampleContactUrl, pricingUrl, detailUrl,
} = require('../services.js');
const stories = require('../stories.js');
const { works, getWork, savedWorks, homeReels, workContactUrl } = require('../works.js');
const brief = require('../brief.js');
const motion = require('../motion.js');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const checkAsset = file => assert.ok(fs.statSync(path.join(root, file)).size > 0, file);

test('정적 페이지의 공통 영역이 원본과 일치한다', () => {
  execFileSync(process.execPath, ['scripts/sync-pages.cjs', '--check'], { cwd: root });
});

test('각 페이지의 메뉴, 로컬 파일과 스크립트를 확인한다', () => {
  for (const page of fs.readdirSync(root).filter(file => file.endsWith('.html'))) {
    const html = read(page);
    assert.doesNotMatch(html, /theme\.js|theme-toggle|data-theme/, page);
    assert.match(html, /<link rel="stylesheet" href="theme\.css\?v=\w+">/, page);
    assert.equal(html.includes('<html lang="ko" class="home">'), page === 'index.html', page);
    const header = html.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
    assert.equal(header.match(/aria-current="page"/g)?.length, 1, page);
    for (const [, file] of html.matchAll(/(?:src|href)="([^"?#:]+)(?:[?#][^"]*)?"/g)) {
      checkAsset(file);
    }
    const assets = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css)[^"]*)"/g)].map(match => match[1]);
    for (const url of assets) assert.match(url, /\?v=[a-f0-9]{12}$/, page + ' ' + url);
    const scripts = assets.map(url => url.split('?')[0]).filter(file => file.endsWith('.js'));
    // 같은 페이지에 로드되는 고전 스크립트 사이의 전역 이름 충돌도 확인한다.
    new Script(scripts.map(read).join('\n;\n'), { filename: page });
  }
});

test('영상을 열 수 있는 네 화면은 같은 세로 뷰어와 재생 스크립트를 사용한다', () => {
  for (const page of ['index', 'product', 'portfolio', 'pricing']) {
    const html = read(page + '.html');
    assert.equal(html.match(/id="viewer"/g)?.length, 1, page);
    const scripts = [...html.matchAll(/<script defer src="([\w.-]+)\?/g)].map(m => m[1]);
    assert.ok(scripts.includes('viewer.js') && scripts.indexOf('viewer.js') > scripts.indexOf('library.js'), page);
    const frame = html.match(/<dialog [^>]*id="viewer"[\s\S]*?<\/dialog>/)[0];
    assert.match(frame, /<video [^>]*playsinline[^>]*loop/);
    assert.match(frame, /class="request" href="contact.html"/);
    for (const icon of ['save', 'share']) {
      assert.ok(frame.includes('<span class="reel-' + icon + '" aria-hidden="true">'), page + ' ' + icon);
    }
    for (const control of ['play', 'sound', 'expand', 'seek']) {
      assert.ok(frame.includes('class="reel-' + control + '"'), page + ' ' + control);
    }
  }
});

test('상품마다 제작 단계와 예시, 상담·요금·상세 링크가 맞는다', () => {
  assert.deepEqual(Object.keys(stories).sort(), services.map(s => s.id).sort());
  for (const service of services) {
    assert.equal(getService(service.id), service);
    const story = stories[service.id];
    assert.ok(service.films.length >= 2);
    assert.equal(story.steps.length, service.scope.length);
    for (const id of service.films) {
      assert.ok(getWork(id), id);
      assert.equal(serviceForWork(id), service);
    }
    assert.equal(detailUrl(service), 'product.html?id=' + service.id);
    assert.equal(contactUrl(service), 'contact.html?product=' + service.id);
    assert.equal(pricingUrl(service), 'pricing.html?type=' + service.type + '#' + service.id);
  }
  assert.deepEqual(services.flatMap(s => s.films).sort(), works.map(w => w.id).sort());
  assert.equal(getService('invalid'), undefined);
  assert.equal(serviceForWork('invalid'), undefined);
});

test('중고차 관련 작품은 중고차 상품으로 연결하고 신차 장기렌트는 구분한다', () => {
  const car = getService('used-car');
  assert.equal(car.name, '중고차 숏폼');
  for (const id of ['21','03']) assert.equal(serviceForWork(id), car);
  for (const id of ['01','12']) assert.equal(serviceForWork(id).id, 'scenario');
  for (const file of ['index.html','products.html']) {
    assert.match(read(file), /href="product\.html\?id=used-car"/);
    assert.doesNotMatch(read(file), /src="(?:undefined|)"/);
  }
});

test('상세에서는 영상 해설 없이 제작 결과물과 맞춤 항목, 완성작 목록을 제공한다', () => {
  const detail = read('product.html').match(/<section class="deliverables"[\s\S]*?<\/section>/)[0];
  assert.match(detail, /class="examples" data-reel-list/);
  assert.equal(read('product.html').match(/data-reel-list/g).length, 1);
  assert.doesNotMatch(detail, /장면별 재생|대표 영상 살펴보기|chapter-caption|<video/);
  for (const service of services) {
    const { pitch, headline, outcome, customization, volume, quoteGuide, requests } = stories[service.id];
    for (const field of [pitch, headline, outcome, customization, volume, quoteGuide, service.materials]) {
      assert.ok(field?.trim(), service.name);
    }
    assert.match(volume, /\d+초/, service.name);
    assert.equal(new Set(service.films).size, service.films.length);
    assert.equal(requests.length, 2);
    for (const { title, text, count, duration } of requests) {
      assert.ok(title && text && text.length < 1000);
      assert.deepEqual([...brief.quoteChoices(new URLSearchParams({ count, duration }))],
        [['count', count], ['duration', duration]]);
    }
  }
});

test('모든 상품의 상담 예시에서 편수와 길이가 유지된다', () => {
  for (const service of services) {
    stories[service.id].requests.forEach((request, i) => {
      const link = sampleContactUrl(service, i, request);
      const params = new URL(link, 'https://example.test/').searchParams;
      assert.equal(params.get('product'), service.id);
      assert.equal(params.get('sample'), String(i + 1));
      assert.deepEqual(Object.fromEntries(brief.quoteChoices(params)), {
        count: request.count, duration: request.duration,
      });
    });
  }
});

test('요금 안내에서 상품이나 영상을 거쳐도 현재 선택한 편수와 길이만 전달한다', () => {
  const choices = brief.quoteChoices(new URLSearchParams({ count: '3편', duration: '15초', budget: '100~300만 원' }));
  const params = link => Object.fromEntries(new URL(link, 'https://example.test/').searchParams);
  assert.deepEqual(params(contactUrl(getService('used-car'), choices)), {
    product: 'used-car', count: '3편', duration: '15초',
  });
  choices.delete('duration');
  assert.deepEqual(params(workContactUrl(getWork('03'), choices)), { work: '03', count: '3편' });
  assert.equal(workContactUrl(getWork('03')), 'contact.html?work=03');
});

test('참고 영상이 모두 같은 상품일 때만 자동 선택하고 직접 고른 상품을 우선한다', () => {
  assert.equal(styleForReferences([]), '');
  assert.equal(styleForReferences(new Set(['03', '21'])), 'used-car');
  assert.equal(styleForReferences(['03', '11']), '');
  assert.equal(styleForReferences(['03'], 'product'), 'product');
  assert.equal(styleForReferences(['03'], ''), '');
});

test('작품 ID가 중복되지 않고 영상과 포스터가 존재한다', () => {
  assert.equal(new Set(works.map(w => w.id)).size, works.length);
  for (const work of works) {
    checkAsset(work.src);
    checkAsset(work.poster);
    checkAsset(work.preview);
  }
  for (const [, id] of read('index.html').matchAll(/data-reel="([^"]+)"/g)) assert.ok(getWork(id), id);
});

test('히어로 바로 아래에서 무음 미리보기와 전체 영상이 같은 작품을 가리킨다', () => {
  const home = read('index.html');
  const sections = [...home.matchAll(/<section [^>]*id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sections.slice(0, 3), ['services', 'examples', 'products']);
  const examples = home.match(/<section [^>]*id="examples"[^>]*>([\s\S]*?)<\/section>/)[1];
  const cards = [...examples.matchAll(/<button [^>]*data-reel="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.deepEqual(cards.map(([, id]) => id), homeReels.map(reel => reel.id));
  assert.equal(new Set(cards.map(([, id]) => id)).size, 8);
  for (const [, id, body] of cards) {
    const cover = body.match(/<img [^>]*src="([^"]+)"/)?.[1];
    assert.equal(cover, getWork(id).poster);
    checkAsset(cover);
    const video = body.match(/<video [^>]*>/)[0];
    for (const attr of ['muted', 'loop', 'playsinline', 'preload="none"']) assert.ok(video.includes(attr));
    assert.ok(video.includes('poster="' + getWork(id).poster + '"'));
    const src = video.match(/src="([^"]+)"/)[1];
    assert.equal(src, getWork(id).preview);
    checkAsset(src);
  }
});

test('메인 상품 카드의 대표 이미지와 예시 편수, 상세 링크가 상품 정보와 일치한다', () => {
  const cards = [...read('index.html').matchAll(/<article class="product" data-service="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  const ordered = [...services].sort((a, b) => a.homeOrder - b.homeOrder);
  assert.deepEqual(homeServices, ordered);
  assert.deepEqual(cards.map(([, id]) => id), ordered.map(service => service.id));
  for (const [, id, body] of cards) {
    const service = getService(id);
    assert.equal(body.match(/<img src="([^"]+)"/)[1], getWork(service.films[0]).poster);
    assert.equal(body.match(/href="([^"]+)"/)[1], detailUrl(service));
    assert.ok(body.includes('예시 ' + service.films.length + '편'));
  }
});

test('제작 상품 목록에서 모든 썸네일과 상품명은 재생 팝업 없이 해당 상품 상세로 연결된다', () => {
  const html = read('products.html');
  assert.doesNotMatch(html, /data-reel\b|id="viewer"/);
  const cards = [...html.matchAll(/<article class="product" data-service="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.deepEqual(cards.map(([, id]) => id), services.map(service => service.id));
  for (const [, id, body] of cards) {
    const service = getService(id);
    const [, href, content] = body.match(/<a class="product-open" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    assert.equal(href, detailUrl(service));
    assert.doesNotMatch(content, /<button|aria-haspopup/);
    assert.ok(content.includes(service.name));
    assert.ok(content.includes('예시 ' + service.films.length + '편'));
    const posters = [...content.matchAll(/<img [^>]*src="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(posters, service.films.map(film => getWork(film).poster));
  }
});

test('저장 목록은 중복 및 삭제된 작품을 제외하고 손상된 데이터도 처리한다', t => {
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  savedWorks.write([works[0].id, 'invalid', works[0].id]);
  assert.deepEqual(savedWorks.read(), [works[0]]);
  storage.set(savedWorks.key, '{');
  assert.deepEqual(savedWorks.read(), []);
});

test('상담 입력에서 선택 해제, 직접 입력, 숫자 단위와 자유 문구를 보존한다', () => {
  assert.equal(brief.format('duration', undefined, '30', '초'), '');
  assert.equal(brief.format('duration', '5분', '30', '초'), '5분');
  assert.equal(brief.format('duration', brief.custom, '1.5', '분'), '1.5분');
  assert.equal(brief.format('budget', brief.custom, '1,200'), '1,200만 원');
  assert.equal(brief.format('deadline', brief.custom, '다음 달 초'), '다음 달 초');
});

test('요금 안내에서 선택한 편수와 길이만 상담에 반영한다', () => {
  const params = new URLSearchParams('product=review&count=3편&duration=15초&budget=100');
  assert.deepEqual([...brief.quoteChoices(params)], [['count', '3편'], ['duration', '15초']]);
  assert.equal(brief.quoteChoices(new URLSearchParams('count=직접 입력&duration=0초')).size, 0);
  assert.equal(brief.quoteChoices(new URLSearchParams()).size, 0);
});

test('받는 사람이 비어 있는 이메일 초안과 복사 문구가 일치한다', () => {
  const draft = brief.compose('제품 광고 숏폼', { goal: 'A+B & C #1', references: ['향수', '', '틴트'] });
  const url = new URL(draft.mailto);
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.pathname, '');
  assert.equal(url.searchParams.get('body'), draft.message);
  assert.match(draft.message, /향수, 틴트/);
  assert.match(draft.message, /제작 편수  미정/);
});

test('히어로 단계 이동 지점과 진행 표시가 일치한다', () => {
  const buttons = [...read('index.html').matchAll(/data-scene="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(buttons, motion.scenes.map((_, i) => i));
  motion.scenes.forEach(({ start, stop }, i) => {
    assert.equal(motion.sceneAt(start), i);
    assert.equal(motion.sceneAt(stop), i);
    assert.equal(motion.filled(start, i), 0);
    assert.equal(motion.filled(1, i), 1);
  });
});

test('양방향 스크롤 보간은 목표를 넘지 않고 끝점과 큰 이동은 즉시 반영한다', () => {
  for (const [start, target] of [[.3, .52], [.52, .3]]) {
    let p = start;
    for (let i = 0; i < 100 && p !== target; i++) {
      const next = motion.advance(p, target, 16);
      assert.ok((next - p) * (target - p) > 0);
      assert.ok((target - next) * (target - p) >= 0);
      p = next;
    }
    assert.equal(p, target);
  }
  assert.equal(motion.advance(.14, 0, 16), 0);
  assert.equal(motion.advance(.9, 1, 16), 1);
  assert.equal(motion.advance(.1, .8, 16), .8);
});

test('모바일에서 회전하는 병의 뚜껑과 바닥이 헤더, 문구, 단계 메뉴를 침범하지 않는다', () => {
  for (const [width,height] of [[320,504],[375,603],[360,736],[390,780],[430,868],[844,336]]) {
    for (const bottom of [height-60, height*.54]) {
      for (const dx of [-.4,0,.4]) {
        for (const dy of [-.4,0,.4]) {
          const {x,y,size} = motion.fitBottle(width*dx,height*dy,500,width,height,bottom);
          assert.ok(size > 0 && size <= 500);
          assert.ok(Math.abs(x)+size*.56 < width/2);
          assert.ok(height*.48+y-size*.56 > 0);
          assert.ok(height*.48+y+size*.64 < bottom);
        }
      }
    }
  }
  // AI 원본 사진에서 출발하는 작은 병은 기준점과 크기를 유지한다.
  const slot = motion.fitBottle(-94,-200,108,390,780,520);
  assert.deepEqual(slot, {x:-94,y:-200,size:108});
});

test('향수는 이동 방향에 따라 출렁이고 정지한 뒤 수평으로 돌아온다', () => {
  const pose = { x: 0, y: 0, size: 200, tilt: 0, turn: 0 };
  const start = motion.liquidStep(null, pose, 0);
  const right = { ...pose, x: 20 };
  let state = motion.liquidStep(start, right, 1000);
  const height = liquid => motion.liquidHeight(liquid, 280, 0, 1, 0);
  assert.ok(height(state) > 0 && state.moving);
  assert.equal(height(state), -height(motion.liquidStep(start, { ...pose, x: -20 }, 1000)));
  let reversed = false;
  for (let t = 1016; t < 3000; t += 16) {
    state = motion.liquidStep(state, right, t);
    if (height(state) < 0) reversed = true;
  }
  assert.ok(reversed && !state.moving);
  assert.ok(height(state) === 0);
});

test('회전 경계에서 잔물결이 튀지 않고 동작 줄이기 설정에서는 즉시 안정된다', () => {
  const pose = { x: 0, y: 0, size: 300, tilt: 10, turn: 1 };
  const start = motion.liquidStep(null, pose, 0);
  const wrapped = motion.liquidStep(start, { ...pose, turn: 0 }, 16);
  assert.equal(wrapped.moving, false);
  const spun = motion.liquidStep(wrapped, { ...pose, turn: .1 }, 32);
  assert.ok(spun.moving && spun.heights.some(h => h > 0));
  const still = motion.liquidStep(spun, pose, 48, true);
  assert.equal(still.moving, false);
  assert.equal(motion.liquidHeight(still, 200, 50, 1, 0), -Math.tan(Math.PI / 18) * 200);
  assert.equal(motion.liquidStep(spun, pose, 1500).moving, false);
});

test('회전과 방향 전환 중에도 앞뒤 파동이 전파되고 액체의 총량이 유지된다', () => {
  for (const dt of [8, 16, 20, 33, 80]) {
    let state, depthChange = 0;
    for (let time = 0; time < 1200; time += dt) {
      const t = time / 1200;
      const pose = { x: 140*Math.sin(9*t), y: 40*Math.sin(6*t), turn: t*3, tilt: 21, size: 220 };
      state = motion.liquidStep(state, pose, time);
      if (!state.moving) continue;
      const mean = state.heights.reduce((sum, value) => sum+value, 0) / state.heights.length;
      assert.ok(Math.abs(mean) < .01);
      const front = motion.liquidHeight(state, 60, 150, 1, 0);
      const back = motion.liquidHeight(state, 60, -150, 1, 0);
      depthChange = Math.max(depthChange, Math.abs(front-back));
    }
    assert.ok(depthChange > 5);
    for (let i = 0; i < 150 && state.moving; i++) {
      state = motion.liquidStep(state, { ...state, size: 220, tilt: 21 }, state.time + 16);
    }
    assert.equal(state.moving, false);
  }
});
