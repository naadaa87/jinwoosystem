// 실적·기술자료 화면. 빌드와 Worker가 같이 쓴다(관리자에서 고친 내용을 서버에서 바로 그려 주기 위해).
import { esc, md, plain, ymd } from './util.mjs';
import { layout, pageHead, cta } from './layout.mjs';
import { SITE } from '../data/company.mjs';
import { USES } from '../data/projects.mjs';
import { GLOSSARY, REGIONS, OTHER_AREAS } from '../data/extra.mjs';
import { BUSINESS } from '../data/company.mjs';
import { POST_PHOTOS } from '../data/gallery.mjs';
import SZ from '../data/imgsize.json' with { type: 'json' };

export const regionOf = r => (REGIONS.find(g => g.areas.includes(r)) || {}).slug || (OTHER_AREAS.includes(r) ? 'other' : '');
export const termId = t => { const g = GLOSSARY.find(x => x[0] === t); return (g ? g[1] : t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
export const tldrOf = p => Array.isArray(p.tldr) ? p.tldr : String(p.tldr || '').split('\n').map(x => x.trim()).filter(Boolean);

export const nowYm = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() + '.' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
export const pubProject = p => ({ id: p.id, client: p.client, name: p.name, start: p.start, end: p.end, use: p.use, region: p.region || '', works: p.works || '', featured: p.featured ? 1 : 0, photo: p.photo || '' });
export const sortProjects = list => [...list].sort((a, b) => (b.start + b.end).localeCompare(a.start + a.end));

export function projectStats(list) {
  const by = {}; list.forEach(p => { by[p.client] = (by[p.client] || 0) + 1; });
  const clients = Object.entries(by).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
  const uses = {}; list.forEach(p => { uses[p.use] = (uses[p.use] || 0) + 1; });
  const regions = new Set(list.map(p => p.region).filter(Boolean));
  const years = list.map(p => +p.start.slice(0, 4));
  return { total: list.length, clients, uses, regions: regions.size, from: Math.min(...years), to: Math.max(...list.map(p => +p.end.slice(0, 4))) };
}

export const projectRow = (p, ym) => `<tr data-c="${esc(p.client)}" data-u="${p.use}" data-g="${regionOf(p.region)}" data-y="${p.start.slice(0, 4)}"${p.featured ? ' class="feat"' : ''}>
<td class="c-per">${p.start}–${p.end}${p.end >= ym ? ' <span class="tag-on">진행 중</span>' : ''}</td>
<td class="c-cli">${esc(p.client)}</td>
<th scope="row" class="c-name">${esc(p.name)}${p.works ? ` <span class="tag">${esc(p.works)}</span>` : ''}</th>
<td class="c-use">${USES[p.use] || ''}</td>
<td class="c-reg">${esc(p.region) || '<span class="dim">—</span>'}</td>
</tr>`;

export function renderProjectsPage(all) {
  const list = sortProjects(all.filter(p => !p.hidden)).map(pubProject);
  const st = projectStats(list), ym = nowYm();
  const yrs = [...new Set(list.map(p => p.start.slice(0, 4)))].sort().reverse();
  const trail = [['시공실적', '/projects/']];
  const body = `${pageHead('시공실적', `${st.from}년부터 지금까지 수행한 주요 공사 ${st.total}건입니다. 발주처 ${st.clients.length}곳, 공동주택부터 학교·공공청사·공장까지 용도별로 살펴볼 수 있습니다.`, trail)}
<section class="sec"><div class="wrap">
  <ul class="dimrow" aria-label="실적 요약">
    <li><b>${st.total}</b><span>주요 공사 실적(건)</span></li>
    <li><b>${st.clients.length}</b><span>발주처(곳)</span></li>
    <li><b>${st.regions}</b><span>시공 지역(곳)</span></li>
    <li><b>${st.from}–${st.to}</b><span>실적 기간(진행 중 포함)</span></li>
  </ul>
  <h2 class="h-sm">발주처별 실적</h2>
  <p class="note">건설사 이름을 누르면 그 발주처의 공사만 추려 봅니다.</p>
  <div class="chips" id="cli-chips">${st.clients.filter(c => c[1] >= 2).map(([c, n]) => `<button type="button" class="chip" data-c="${esc(c)}">${esc(c)} <i>${n}</i></button>`).join('')}</div>
</div></section>
<section class="sec sec-tight"><div class="wrap">
  <form class="filters" id="pf" role="search" aria-label="실적 찾기">
    <label>용도<select name="u"><option value="">전체</option>${Object.entries(USES).map(([k, v]) => `<option value="${k}">${v} (${st.uses[k] || 0})</option>`).join('')}</select></label>
    <label>지역<select name="g"><option value="">전체</option>${REGIONS.map(g => `<option value="${g.slug}">${g.name} (${list.filter(p => regionOf(p.region) === g.slug).length})</option>`).join('')}<option value="other">전북·강원·제주 (${list.filter(p => regionOf(p.region) === 'other').length})</option></select></label>
    <label>착수 연도<select name="y"><option value="">전체</option>${yrs.map(y => `<option>${y}</option>`).join('')}</select></label>
    <label class="grow">검색<input type="search" name="q" placeholder="공사명·발주처·지역" autocomplete="off"></label>
    <button type="reset" class="btn btn-s">조건 지우기</button>
  </form>
  <p class="count" id="pcount" aria-live="polite">${st.total}건</p>
  <div class="tbl-wrap"><table class="ptable" id="ptable">
    <caption class="sr">진우시스템 주요 공사 실적 목록</caption>
    <thead><tr><th scope="col">공사 기간</th><th scope="col">발주처</th><th scope="col">공사명</th><th scope="col">용도</th><th scope="col">지역</th></tr></thead>
    <tbody>${list.map(p => projectRow(p, ym)).join('\n')}</tbody>
  </table></div>
  <p class="note">지역별로 모아 보기: ${REGIONS.map(g => `<a href="/regions/${g.slug}/">${g.name}</a>`).join(' · ')} · 시공 사례 글은 <a href="/insights/#cat-case">기술자료의 시공 사례</a>에 있습니다.</p>
  <p class="note">공사 기간이 끝나지 않은 공사는 ‘진행 중’으로 표시했습니다. 지역은 공사명으로 확인되는 경우에만 적었습니다. 실적증명이 필요하면 견적 문의로 요청해 주세요.</p>
</div></section>
${cta('비슷한 공사를 준비 중이신가요?', '용도와 규모를 알려 주시면 관련 실적 자료와 함께 견적을 드립니다.')}`;
  return layout({ path: '/projects/', image: '/images/og/projects.jpg', title: `시공실적 ${st.total}건 — 커튼월·알루미늄 창호 공사`, trail,
    desc: `진우시스템의 주요 공사 실적 ${st.total}건. 현대건설·현대엔지니어링·대우건설·중흥건설·대광건영 등 발주처 ${st.clients.length}곳의 공동주택, 주상복합, 학교, 공공청사 창호·커튼월 공사 목록.`,
    keywords: '창호공사 실적, 커튼월 시공 실적, 알루미늄 창호 시공 사례, 힐스테이트 창호공사, 중흥S클래스 창호, 대광로제비앙 창호',
    body, ld: [{ '@type': 'CollectionPage', '@id': SITE.url + '/projects/#page', url: SITE.url + '/projects/', name: '진우시스템 시공실적', about: { '@id': SITE.url + '/#org' },
      mainEntity: { '@type': 'ItemList', numberOfItems: st.total, itemListElement: list.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `${p.name} (${p.client}, ${p.start}–${p.end})` })) } }] });
}

const postCard = p => `<li><a class="post" href="/insights/${p.slug}/"><span class="post-cat">${esc(p.cat)}</span><b>${esc(p.title)}</b><p>${esc(p.summary)}</p><time datetime="${p.date}">${ymd(p.date)}</time></a></li>`;
export const postList = posts => `<ul class="posts">${posts.map(postCard).join('')}</ul>`;
export const sortPosts = posts => [...posts].filter(p => p.published !== 0).sort((a, b) => String(b.date).localeCompare(String(a.date)));

const CATS = [['시공 사례', 'case'], ['기술자료', 'tech'], ['실무 가이드', 'guide'], ['회사 소식', 'news']];
export function renderInsightsIndex(all) {
  const posts = sortPosts(all), trail = [['기술자료', '/insights/']];
  const cats = [...CATS, ...[...new Set(posts.map(p => p.cat))].filter(c => !CATS.some(x => x[0] === c)).map((c, i) => [c, 'etc' + i])];
  const groups = cats.map(([c, id]) => [c, id, posts.filter(p => p.cat === c)]).filter(g => g[2].length);
  const body = `${pageHead('기술자료', '커튼월과 창호 공사를 준비하는 분들이 자주 묻는 내용과 진우시스템의 시공 사례를 실무 기준으로 정리합니다.', trail)}
<section class="sec sec-tight-b"><div class="wrap">
  <nav class="chips chips-nav" aria-label="분류">${groups.map(([c, id, l]) => `<a class="chip" href="#cat-${id}">${esc(c)} <i>${l.length}</i></a>`).join('')}<a class="chip" href="/glossary/">용어사전</a></nav>
</div></section>
${groups.length ? groups.map(([c, id, l], i) => `<section class="sec${i % 2 ? ' sec-mist' : ''}" id="cat-${id}"><div class="wrap"><h2>${esc(c)}</h2>${postList(l)}</div></section>`).join('') : '<section class="sec"><div class="wrap"><p class="empty">아직 올라온 글이 없습니다.</p></div></section>'}
${cta()}`;
  return layout({ path: '/insights/', title: '기술자료 — 커튼월·창호 공사 실무와 시공 사례', trail, body,
    desc: '커튼월 공법 비교, 누수 예방, 표면처리, 목업 시험, KS F 3117, 소방관 진입창, 견적 준비와 발주 일정, 시공 사례까지 창호·커튼월 공사 실무 자료를 진우시스템이 정리했습니다.',
    keywords: '커튼월 공법, 커튼월 누수, 창호 견적 준비, KS F 3117, 소방관 진입창, 커튼월 목업, 불소수지 도장, 창호 시공 사례',
    ld: [{ '@type': 'Blog', '@id': SITE.url + '/insights/#blog', url: SITE.url + '/insights/', name: '진우시스템 기술자료', inLanguage: 'ko-KR', publisher: { '@id': SITE.url + '/#org' },
      blogPost: posts.slice(0, 30).map(p => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE.url}/insights/${p.slug}/`, datePublished: p.date, articleSection: p.cat })) }] });
}

const BIZ_HINT = [['curtain-wall', /커튼월|유닛월|스틱월|목업/], ['aluminum-window', /알루미늄 창|AL창호|단열창|KS F 3117|계단실|프로젝트창/], ['system-window', /시스템창호/], ['metal-work', /AL 시트|루버|외장|표면처리|도장/], ['entrance', /방풍실|유리도어|자동문|폴딩도어/]];
export function renderPost(p, all) {
  const others = sortPosts(all).filter(x => x.slug !== p.slug);
  const same = others.filter(x => x.cat === p.cat).slice(0, 3);
  const more = (same.length >= 3 ? same : [...same, ...others.filter(x => x.cat !== p.cat)]).slice(0, 3);
  const trail = [['기술자료', '/insights/'], [p.title, `/insights/${p.slug}/`]];
  const text = p.title + ' ' + p.body;
  const terms = GLOSSARY.filter(([t]) => text.includes(t)).slice(0, 12);
  const biz = BIZ_HINT.filter(([, re]) => re.test(text)).map(([slug]) => BUSINESS.find(b => b.slug === slug)).filter(Boolean);
  const tl = tldrOf(p);
  const shots = POST_PHOTOS[p.slug] || [];
  const body = `<article class="art">
<header class="ph"><div class="wrap narrow">
  <nav class="crumb" aria-label="현재 위치"><a href="/">홈</a><a href="/insights/">기술자료</a><span aria-current="page">${esc(p.cat)}</span></nav>
  <h1>${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p>
  <p class="art-meta"><time datetime="${p.date}">${ymd(p.date)}</time>${p.updated && p.updated !== p.date ? `<span>수정 ${ymd(p.updated)}</span>` : ''}<span>${esc(SITE.legalName)} 공사팀</span></p>
</div></header>
<div class="wrap narrow prose">
${tl.length ? `<aside class="tldr" aria-label="핵심 요약"><h2>핵심 요약</h2><ul>${tl.map(x => `<li>${esc(x)}</li>`).join('')}</ul></aside>` : ''}
${shots.length ? `<div class="gal">${shots.map(([n, c]) => `<figure class="fig"><img src="/images/photo/${n}.webp" alt="${esc(c)}" width="${(SZ[n] || [])[0] || ''}" height="${(SZ[n] || [])[1] || ''}" loading="lazy" decoding="async"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>` : ''}
${md(p.body)}
${terms.length ? `<aside class="terms"><h2>이 글에 나온 용어</h2><dl>${terms.map(([t, en, d]) => `<div><dt><a href="/glossary/#${termId(t)}">${esc(t)}</a></dt><dd>${esc(d)}</dd></div>`).join('')}</dl></aside>` : ''}
${biz.length ? `<p class="art-biz">관련 사업분야: ${biz.map(b => `<a href="/business/${b.slug}/">${esc(b.title)}</a>`).join(' · ')}</p>` : ''}
</div>
</article>
${more.length ? `<section class="sec sec-mist"><div class="wrap"><h2 class="h-sm">다른 글</h2>${postList(more)}</div></section>` : ''}
${cta()}`;
  return layout({ path: `/insights/${p.slug}/`, title: p.title, desc: p.summary || plain(p.body).slice(0, 150), trail, body, type: 'article', modified: p.updated || p.date,
    keywords: [p.cat, ...terms.map(t => t[0])].join(', '),
    ld: [{ '@type': p.cat === '시공 사례' ? 'Article' : 'TechArticle', headline: p.title, description: p.summary, datePublished: p.date, dateModified: p.updated || p.date, inLanguage: 'ko-KR',
      mainEntityOfPage: `${SITE.url}/insights/${p.slug}/`, author: { '@id': SITE.url + '/#org' }, publisher: { '@id': SITE.url + '/#org' }, image: shots.length ? shots.map(([n]) => `${SITE.url}/images/photo/${n}.webp`) : SITE.url + '/images/og.jpg', articleSection: p.cat,
      ...(tl.length ? { abstract: tl.join(' ') } : {}),
      about: terms.slice(0, 6).map(([t, en, d]) => ({ '@type': 'DefinedTerm', name: t, alternateName: en, description: d, inDefinedTermSet: SITE.url + '/glossary/' })) }] });
}
