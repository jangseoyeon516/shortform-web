const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { services, homeServices, serviceTypes, detailUrl } = require('../services.js');
const { getWork, homeReels } = require('../works.js');

const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const pages = ['index', 'products', 'product', 'portfolio', 'pricing', 'contact'];
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const header = read('partials/header.html').trim();
const footer = read('partials/footer.html').trim();
const card = read('partials/card.html').trim();
const homeReel = read('partials/home-reel.html').trim();
const viewer = read('partials/viewer.html').trim();

// HTML이 바뀌어도 브라우저에 이전 버전의 스타일과 동작이 남는 것을 방지한다.
const versions = new Map();
function versionAssets(html) {
  return html.replace(/\b(src|href)="([\w.-]+\.(?:css|js))(?:\?v=[\da-f]+)?"/g, (_, attr, file) => {
    if (!versions.has(file)) {
      versions.set(file, createHash('sha256').update(read(file)).digest('hex').slice(0, 12));
    }
    const hash = versions.get(file);
    return `${attr}="${file}?v=${hash}"`;
  });
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error('Unknown field: ' + key);
    return values[key].replaceAll('&', '&amp;').replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  });
}

const catalogCard = read('partials/catalog-card.html').trim();
const preview = '<span><img src="{{poster}}" alt=""></span>';

function cards(home) {
  const list = home ? homeServices : services;
  return list.map(service => {
    const [lead, ...others] = service.films.map(getWork);
    const info = {
      id: service.id,
      type: service.type,
      href: detailUrl(service),
      name: service.name,
      label: serviceTypes[service.type],
      copy: home ? service.homeIntro : service.intro,
      poster: lead.poster,
      count: String(service.films.length),
    };
    if (home) return fill(card, info);
    const clips = others.map(work => fill(preview, work)).join('\n          ');
    return fill(catalogCard, info).replace('<!-- previews -->', () => clips);
  }).join('\n');
}

function reels() {
  return homeReels.map(reel => {
    const work = getWork(reel.id);
    if (!work) throw new Error('Unknown home reel: ' + reel.id);
    return fill(homeReel, { ...reel, poster: work.poster, preview: work.preview });
  }).join('\n');
}

// 지정한 주석 안쪽만 갱신해 페이지별 본문과 정적 링크를 보존한다.
function update(html, name, content) {
  const start = '<!-- shared:' + name + ' -->';
  const end = '<!-- /shared:' + name + ' -->';
  const i = html.indexOf(start);
  const j = html.indexOf(end);
  if (i < 0 || j < i || i !== html.lastIndexOf(start) || j !== html.lastIndexOf(end)) {
    throw new Error('Check markers: ' + name);
  }
  const indent = html.slice(html.lastIndexOf('\n', i) + 1, i);
  const body = content.split('\n').map(line => indent + line).join('\n');
  return html.slice(0, i + start.length) + '\n' + body + '\n' + indent + html.slice(j);
}

for (const page of pages) {
  const file = page + '.html';
  const original = read(file);
  const home = page === 'index';
  const active = page === 'product' ? 'products' : page;
  const links = {
    contact: page === 'contact' ? '#top' : page === 'portfolio' ? 'contact.html?from=portfolio' : 'contact.html',
    home: home ? '#top' : 'index.html',
    prefix: home ? '' : 'index.html',
  };
  const nav = header.replace(/\{\{current:(\w+)\}\}/g, (_, key) => key === active ? ' aria-current="page"' : '');
  let html = update(original, 'header', fill(nav, links));
  html = update(html, 'footer', fill(footer, links));
  if (['index', 'product', 'pricing', 'portfolio'].includes(page)) {
    const action = page === 'pricing' ? '이 영상으로 견적 상담' : '이 스타일로 제작 상담';
    html = update(html, 'viewer', fill(viewer, { action }));
  }
  if (home) html = update(html, 'reels', reels());
  if (home || page === 'products') html = update(html, 'cards', cards(home));
  html = versionAssets(html);
  if (html === original) continue;
  if (check) {
    console.error(file + ' — run node scripts/sync-pages.cjs');
    process.exitCode = 1;
  } else {
    fs.writeFileSync(path.join(root, file), html);
  }
}
