// 고객별 안내, 지역별 실적, 용어사전 페이지
import fs from 'node:fs';
import { esc } from './lib/util.mjs';
import { layout, pageHead, cta } from './lib/layout.mjs';
import { projectRow, nowYm, sortPosts, postList, regionOf, termId } from './lib/render.mjs';
import { SITE, BUSINESS } from './data/company.mjs';
import { AUDIENCES, REGIONS, OTHER_AREAS, GLOSSARY } from './data/extra.mjs';
import { USES } from './data/projects.mjs';
import { GALLERY, POST_PHOTOS, AUD_SHOTS } from './data/gallery.mjs';

const SZ = JSON.parse(fs.readFileSync(new URL('./data/imgsize.json', import.meta.url)));
const pic = (name, alt) => { const [w, h] = SZ[name] || []; return `<img src="/images/photo/${name}.webp" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`; };
const U = SITE.url;
const fig = (name, cap) => `<figure class="fig">${pic(name, cap)}<figcaption>${esc(cap)}</figcaption></figure>`;
const imgLd = (name, cap) => { const [w, h] = SZ[name] || []; return { '@type': 'ImageObject', contentUrl: `${U}/images/photo/${name}.webp`, caption: cap, width: w, height: h, creator: { '@id': U + '/#org' }, copyrightHolder: { '@id': U + '/#org' }, creditText: SITE.legalName }; };
const table = (rows, ym) => `<div class="tbl-wrap"><table class="ptable"><thead><tr><th scope="col">공사 기간</th><th scope="col">발주처</th><th scope="col">공사명</th><th scope="col">용도</th><th scope="col">지역</th></tr></thead><tbody>${rows.map(p => projectRow(p, ym)).join('')}</tbody></table></div>`;
const faqBlock = faq => `<div class="faq">${faq.map(([q, a]) => `<details><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const faqLd = (id, faq) => ({ '@type': 'FAQPage', '@id': id, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const REGION_SHOTS = {
  'gwangju-jeonnam': { link: '/insights/case-gwangju-lapenthill/', linkText: '라펜트힐 시공 사례 보기', photos: POST_PHOTOS['case-gwangju-lapenthill'] },
};

export function buildPages2({ list, posts }) {
  const pages = [], ym = nowYm();
  const add = o => pages.push({ path: o.path, html: layout(o), title: o.title, desc: o.desc, image: o.image });
  const bySlug = Object.fromEntries(sortPosts(posts).map(p => [p.slug, p]));

  // ───────── 고객별 안내 모음
  let trail = [['고객별 안내', '/solutions/']];
  add({ path: '/solutions/', trail, image: '/images/og/solutions.jpg',
    title: '고객별 안내 — 건설사·설계사무소·건축주·공공기관',
    desc: '건설사 구매·공무팀, 설계사무소·CM, 시행사·건축주, 공공기관·학교 발주 담당자가 진우시스템에 창호·커튼월 공사를 맡길 때 확인하는 내용을 거래처별로 정리했습니다.',
    keywords: '창호 협력업체, 커튼월 설계 협의, 사옥 커튼월, 학교 창호공사, 공공청사 커튼월',
    ld: [{ '@type': 'CollectionPage', url: U + '/solutions/', name: '진우시스템 고객별 안내', hasPart: AUDIENCES.map(a => ({ '@type': 'WebPage', name: a.title, url: `${U}/solutions/${a.slug}/` })) }],
    body: `${pageHead('고객별 안내', '같은 창호 공사라도 맡기시는 분에 따라 확인하실 내용이 다릅니다. 해당하는 안내를 골라 보세요.', trail)}
<section class="sec"><div class="wrap">
  <div class="aud">${AUDIENCES.map(a => { const n = list.filter(a.filter).length; return `<a class="aud-card" href="/solutions/${a.slug}/">${pic(a.photo, '')}<span class="aud-tx"><b>${esc(a.name)}</b><span>${esc(a.lead)}</span><small>관련 실적 ${n}건</small></span></a>`; }).join('')}</div>
</div></section>${cta()}` });

  for (const a of AUDIENCES) {
    const rows = list.filter(a.filter).slice(0, 14), total = list.filter(a.filter).length;
    const rel = a.posts.map(s => bySlug[s]).filter(Boolean);
    trail = [['고객별 안내', '/solutions/'], [a.name, `/solutions/${a.slug}/`]];
    add({ path: `/solutions/${a.slug}/`, trail, title: a.title, keywords: a.kw, image: `/images/og/solutions-${a.slug}.jpg`,
      desc: `${a.lead} ㈜진우시스템 관련 실적 ${total}건.`,
      ld: [{ '@type': 'WebPage', '@id': `${U}/solutions/${a.slug}/#page`, url: `${U}/solutions/${a.slug}/`, name: a.title, audience: { '@type': 'BusinessAudience', audienceType: a.name }, about: { '@id': U + '/#org' } }, faqLd(`${U}/solutions/${a.slug}/#faq`, a.faq)],
      body: `${pageHead(esc(a.title), esc(a.lead), trail)}
<section class="sec"><div class="wrap split">
  <div class="prose">${a.intro.map(t => `<p>${esc(t)}</p>`).join('')}
    <p class="hero-act"><a class="btn btn-p" href="/contact/?role=${a.slug}">${a.slug === 'contractors' ? '견적·서류 요청하기' : '상담 요청하기'}</a><a class="btn" href="/projects/">시공실적 보기</a></p></div>
  <figure class="fig">${pic(a.photo, a.name + ' 관련 시공 현장')}<figcaption>진우시스템 시공 현장</figcaption></figure>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>${esc(a.short)}에서 확인하시는 것</h2>
  <dl class="items">${a.points.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
</div></section>
${AUD_SHOTS[a.slug] ? `<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>현장 사진</h2><a class="more" href="/gallery/">시공 사진 전체 보기</a></div>
  <div class="gal gal-3">${AUD_SHOTS[a.slug].map(([n, c]) => fig(n, c)).join('')}</div>
</div></section>` : ''}
<section class="sec${AUD_SHOTS[a.slug] ? ' sec-tight-t' : ''}"><div class="wrap">
  <div class="sec-hd"><h2>${esc(a.listTitle)}</h2><a class="more" href="/projects/">전체 ${list.length}건 보기</a></div>
  <p class="note">관련 실적 ${total}건 가운데 최근 공사부터 ${rows.length}건입니다.</p>
  ${table(rows, ym)}
</div></section>
<section class="sec sec-mist"><div class="wrap narrow">
  <h2>자주 묻는 질문</h2>${faqBlock(a.faq)}
</div></section>
${rel.length ? `<section class="sec"><div class="wrap"><h2>함께 보면 좋은 자료</h2>${postList(rel.slice(0, 6))}</div></section>` : ''}
<section class="sec sec-tight-t"><div class="wrap"><h2 class="h-sm">다른 고객 안내</h2><ul class="others">${AUDIENCES.filter(x => x !== a).map(x => `<li><a href="/solutions/${x.slug}/">${esc(x.name)}</a></li>`).join('')}</ul></div></section>
${cta()}` });
  }

  // ───────── 지역별 실적
  const groups = REGIONS.map(g => ({ ...g, rows: list.filter(p => g.areas.includes(p.region)) }));
  trail = [['지역별 실적', '/regions/']];
  add({ path: '/regions/', trail,
    title: '지역별 시공실적 — 광주·전남, 수도권, 충청, 영남',
    desc: `진우시스템의 창호·커튼월 공사 실적을 지역별로 모았습니다. ${groups.map(g => `${g.name} ${g.rows.length}건`).join(', ')}.`,
    keywords: '광주 커튼월, 전남 창호공사, 경기 창호공사, 세종 창호, 대구 창호공사, 부산 커튼월',
    ld: [{ '@type': 'CollectionPage', url: U + '/regions/', name: '진우시스템 지역별 시공실적', hasPart: groups.map(g => ({ '@type': 'WebPage', name: g.name + ' 시공실적', url: `${U}/regions/${g.slug}/` })) }],
    body: `${pageHead('지역별 시공실적', '본사·공장이 있는 함평을 중심으로 전국 현장을 시공했습니다. 지역을 고르면 그 지역 공사만 모아 볼 수 있습니다.', trail)}
<section class="sec"><div class="wrap">
  <ul class="regions">${groups.map(g => `<li><a href="/regions/${g.slug}/"><b>${g.name}</b><span class="rg-n">${g.rows.length}<small>건</small></span><span class="rg-a">${[...new Set(g.rows.map(p => p.region))].join(' · ')}</span></a></li>`).join('')}
    <li class="rg-etc"><span><b>그 밖의 지역</b><span class="rg-n">${list.filter(p => OTHER_AREAS.includes(p.region)).length}<small>건</small></span><span class="rg-a">${OTHER_AREAS.join(' · ')}</span></span></li></ul>
  <p class="note">지역은 공사명으로 확인되는 경우에만 나눴습니다. 지역을 알 수 없는 공사 ${list.filter(p => !p.region).length}건은 전체 시공실적에서 볼 수 있습니다.</p>
</div></section>${cta()}` });

  for (const g of groups) {
    const cities = [...new Set(g.rows.map(p => p.region))];
    const uses = {}; g.rows.forEach(p => uses[p.use] = (uses[p.use] || 0) + 1);
    const clients = [...new Set(g.rows.map(p => p.client))];
    trail = [['지역별 실적', '/regions/'], [g.name, `/regions/${g.slug}/`]];
    add({ path: `/regions/${g.slug}/`, trail, keywords: g.kw,
      title: `${g.name} 창호·커튼월 시공실적 ${g.rows.length}건`,
      desc: `진우시스템의 ${g.name}(${cities.join('·')}) 창호·커튼월 공사 실적 ${g.rows.length}건. ${clients.slice(0, 5).join(', ')} 등 발주처의 ${Object.entries(uses).sort((a, b) => b[1] - a[1]).map(([k]) => USES[k]).slice(0, 3).join(', ')} 공사.`,
      ld: [{ '@type': 'CollectionPage', url: `${U}/regions/${g.slug}/`, name: `${g.name} 시공실적`, about: { '@id': U + '/#org' }, spatialCoverage: cities.map(c => ({ '@type': 'Place', name: c })),
        mainEntity: { '@type': 'ItemList', numberOfItems: g.rows.length, itemListElement: g.rows.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `${p.name} (${p.client}, ${p.start}–${p.end})` })) } }],
      body: `${pageHead(`${g.name} 시공실적`, `${cities.join(', ')}에서 수행한 창호·커튼월 공사 ${g.rows.length}건입니다.`, trail)}
<section class="sec"><div class="wrap split">
  <div class="prose">${g.text.map(t => `<p>${esc(t)}</p>`).join('')}</div>
  <dl class="spec spec-1">
    <div><dt>공사 건수</dt><dd>${g.rows.length}건</dd></div>
    <div><dt>지역</dt><dd>${cities.join(', ')}</dd></div>
    <div><dt>용도</dt><dd>${Object.entries(uses).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${USES[k]} ${n}건`).join(', ')}</dd></div>
    <div><dt>발주처</dt><dd>${clients.join(', ')}</dd></div>
  </dl>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>${g.name} 공사 목록</h2>${table(g.rows, ym)}
</div></section>
${REGION_SHOTS[g.slug] ? `<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>${g.name} 현장 사진</h2><a class="more" href="${REGION_SHOTS[g.slug].link}">${REGION_SHOTS[g.slug].linkText}</a></div>
  <div class="gal">${REGION_SHOTS[g.slug].photos.map(([n, c]) => fig(n, c)).join('')}</div>
</div></section>` : ''}
<section class="sec sec-tight-t"><div class="wrap"><h2 class="h-sm">다른 지역</h2><ul class="others">${groups.filter(x => x !== g).map(x => `<li><a href="/regions/${x.slug}/">${x.name} <i>${x.rows.length}</i></a></li>`).join('')}</ul></div></section>
${cta(`${g.name} 현장 견적이 필요하신가요?`, '현장 위치와 도면을 알려 주시면 일정과 함께 검토해 드립니다.')}` });
  }

  // ───────── 시공 사진
  trail = [['시공 사진', '/gallery/']];
  const galN = GALLERY.reduce((n, g) => n + g.photos.length, 0);
  add({ path: '/gallery/', trail, image: '/images/og/gallery.jpg',
    title: `시공 사진 ${galN}장 — 커튼월·알루미늄 창호 현장과 공장`,
    desc: `진우시스템이 제작·시공한 커튼월, 곡면 커튼월, 아파트 알루미늄 창호, 상가 저층부 창호, 시스템창호, 금속 외장 현장과 함평 공장 사진 ${galN}장.`,
    keywords: '커튼월 시공 사진, 알루미늄 창호 시공 사례, 곡면 커튼월, 아파트 창호 공사, 상가 창호, 시스템창호 시공, 커튼월 공장, 창호 제작 공장',
    ld: [{ '@type': ['CollectionPage', 'ImageGallery'], '@id': U + '/gallery/#gallery', url: U + '/gallery/', name: '진우시스템 시공 사진', about: { '@id': U + '/#org' }, inLanguage: 'ko-KR',
      hasPart: GALLERY.map(g => ({ '@type': 'ImageGallery', '@id': `${U}/gallery/#${g.slug}`, name: g.name, description: g.lead })),
      associatedMedia: GALLERY.flatMap(g => g.photos.map(([n, c]) => imgLd(n, `${g.name} — ${c}`))) }],
    body: `${pageHead('시공 사진', '진우시스템이 직접 제작하고 시공한 현장과 함평 공장에서 찍은 사진입니다. 공사 중 모습과 마감 후 모습을 공종별로 나눴습니다.', trail)}
<nav class="chips-bar" aria-label="사진 분류"><div class="wrap"><ul class="chips">${GALLERY.map(g => `<li><a class="chip" href="#${g.slug}">${esc(g.name)} <i>${g.photos.length}</i></a></li>`).join('')}</ul></div></nav>
${GALLERY.map((g, i) => `<section class="sec${i % 2 ? ' sec-mist' : ''}" id="${g.slug}"><div class="wrap">
  <div class="sec-hd"><h2>${esc(g.name)}</h2>${g.biz ? `<a class="more" href="/business/${g.biz}/">${esc(BUSINESS.find(b => b.slug === g.biz).title)} 안내</a>` : '<a class="more" href="/factory/">생산·품질관리 보기</a>'}</div>
  <p class="sec-lead">${esc(g.lead)}</p>
  <div class="masonry">${g.photos.map(([n, c]) => fig(n, c)).join('')}</div>
</div></section>`).join('\n')}
<section class="sec sec-tight-t"><div class="wrap narrow">
  <p class="note">사진은 진우시스템 공사팀이 현장과 공장에서 직접 찍은 것입니다. 발주처와 현장 사정상 공사명을 밝히지 않은 사진이 있으며, 공사명이 필요한 경우 <a href="/projects/">시공실적</a>과 <a href="/insights/">시공 사례</a>를 참고해 주세요. 사진을 외부 자료에 쓰시려면 먼저 연락 주시기 바랍니다.</p>
</div></section>
${cta('비슷한 공사를 준비 중이신가요?', '도면이나 참고 사진을 보내 주시면 공법과 일정을 함께 검토해 드립니다.')}` });

  // ───────── 용어사전
  trail = [['용어사전', '/glossary/']];
  const sorted = [...GLOSSARY].sort((a, b) => a[0].localeCompare(b[0], 'ko'));
  add({ path: '/glossary/', trail,
    title: '창호·커튼월 용어사전 — 멀리언, 트랜섬, 커튼월룩, 단열바',
    desc: `창호·커튼월 도면과 내역서, 견적서에 나오는 용어 ${GLOSSARY.length}개를 현장에서 쓰는 뜻 그대로 풀었습니다. 멀리언, 트랜섬, 패스너, 커튼월룩, 단열바, 로이 유리, 열관류율 등.`,
    keywords: '커튼월 용어, 창호 용어, 멀리언 뜻, 트랜섬 뜻, 커튼월룩 뜻, 단열바, 로이유리, 열관류율, 스팬드럴',
    ld: [{ '@type': 'DefinedTermSet', '@id': U + '/glossary/', name: '창호·커튼월 용어사전', inLanguage: 'ko-KR', publisher: { '@id': U + '/#org' },
      hasDefinedTerm: sorted.map(([t, en, d]) => ({ '@type': 'DefinedTerm', '@id': `${U}/glossary/#${termId(t)}`, name: t, alternateName: en, description: d, inDefinedTermSet: U + '/glossary/' })) }],
    body: `${pageHead('창호·커튼월 용어사전', `도면과 내역서, 견적서에 자주 나오는 용어 ${GLOSSARY.length}개를 현장에서 쓰는 뜻 그대로 풀었습니다.`, trail)}
<section class="sec"><div class="wrap narrow">
  <nav class="chips chips-nav" aria-label="용어 바로가기">${sorted.map(([t]) => `<a class="chip" href="#${termId(t)}">${esc(t)}</a>`).join('')}</nav>
  <dl class="gloss">${sorted.map(([t, en, d]) => `<div id="${termId(t)}"><dt>${esc(t)} <span lang="en">${esc(en)}</span></dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
  <p class="note">용어 설명은 진우시스템이 현장 실무 기준으로 정리한 것입니다. 법령과 표준의 정의가 필요하면 원문을 확인해 주세요.</p>
</div></section>${cta()}` });

  return pages;
}
