const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { services, serviceTypes, detailUrl } = require('../services.js');
const { getWork } = require('../works.js');

const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const pages = ['index', 'products', 'product', 'portfolio', 'pricing', 'contact'];
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const header = read('partials/header.html').trim();
const footer = read('partials/footer.html').trim();
const card = read('partials/card.html').trim();
const viewer = read('partials/viewer.html').trim();

// HTML이 바뀌어도 브라우저에 이전 버전의 스타일과 동작이 남는 것을 방지한다.
function versionAssets(html) {
  return html.replace(/\b(src|href)="([\w.-]+\.(?:css|js))(?:\?v=[\da-f]+)?"/g, (_, attr, file) => {
    const hash = createHash('sha256').update(read(file)).digest('hex').slice(0, 12);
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
const preview = '<button type="button" data-reel="{{id}}" aria-haspopup="dialog" aria-label="{{title}} 재생"><img src="{{poster}}" alt=""></button>';

function cards(home) {
  const list = home ? [...services].sort((a, b) => a.homeOrder - b.homeOrder) : services;
  return list.map(service => {
    const [lead, ...others] = service.films.map(getWork);
    const info = {
      id: service.id,
      type: service.type,
      href: detailUrl(service),
      name: service.name,
      label: serviceTypes[service.type],
    };
    if (home) {
      const posters = [lead, ...others.slice(0, 2)]
        .map(work => fill('<span><img src="{{poster}}" alt="" loading="lazy"></span>', work)).join('\n      ');
      return fill(card, { ...info, copy: service.homeIntro }).replace('<!-- posters -->', () => posters);
    }
    const clips = others.map(work => fill(preview, work)).join('\n      ');
    return fill(catalogCard, {
      ...info, copy: service.intro,
      film: lead.id, title: lead.title, poster: lead.poster, time: lead.time,
    }).replace('<!-- previews -->', () => clips);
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
  if (['index', 'products', 'product', 'pricing'].includes(page)) {
    const action = page === 'pricing' ? '이 영상으로 견적 상담' : '이 스타일로 제작 상담';
    html = update(html, 'viewer', fill(viewer, { action }));
  }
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
