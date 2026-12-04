// 고정 페이지들 (빌드 때만 쓴다)
import fs from 'node:fs';
import { esc } from './lib/util.mjs';
import { layout, pageHead, cta } from './lib/layout.mjs';
import { projectStats, sortProjects, projectRow, nowYm, postList, sortPosts } from './lib/render.mjs';
import { SITE, HISTORY, CERTS, ENGINEERS, ORG, EQUIPMENT, BUSINESS, PROCESS, FAQ } from './data/company.mjs';
import { USES } from './data/projects.mjs';
import { AUDIENCES, REGIONS, OTHER_AREAS, BIZ_FAQ, QUALITY } from './data/extra.mjs';
import { buildPages2 } from './pages2.mjs';
import { GALLERY } from './data/gallery.mjs';

const GAL_OF = Object.fromEntries(GALLERY.filter(g => g.biz).map(g => [g.biz, g.slug]).reverse());
const GAL_N = GALLERY.reduce((n, g) => n + g.photos.length, 0);
const HOME_SHOTS = [['site-office-glass', '업무시설 커튼월', 'curtain-wall'], ['site-curved-court', '곡면 커튼월', 'curved'], ['site-highrise', '고층 아파트 창호', 'apartment'], ['site-storefront-row', '상가 저층부 창호', 'storefront'], ['factory-profiles', '함평 공장 프로파일 가공', 'factory']];

const SZ = JSON.parse(fs.readFileSync(new URL('./data/imgsize.json', import.meta.url)));
const pic = (name, alt, o = {}) => { const [w, h] = SZ[name] || []; return `<img src="/images/${o.dir || 'photo'}/${name}.webp" alt="${esc(alt)}" width="${w}" height="${h}"${o.cls ? ` class="${o.cls}"` : ''}${o.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`; };
const faqLd = (id, faq) => ({ '@type': 'FAQPage', '@id': id, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const BIZ_POSTS = { 'curtain-wall': ['curtain-wall-types', 'curtain-wall-leak-prevention', 'mock-up-test', 'case-asan-centum'], 'aluminum-window': ['ks-f-3117-window-set', 'apartment-window-items', 'low-e-double-glazing', 'firefighter-access-window'], 'system-window': ['ks-f-3117-window-set', 'low-e-double-glazing', 'aluminum-finish'], 'metal-work': ['aluminum-finish', 'curtain-wall-leak-prevention', 'case-gwangju-lapenthill'], 'entrance': ['case-gwangju-lapenthill', 'low-e-double-glazing', 'estimate-checklist'] };
const fig = (name, cap, o = {}) => `<figure class="fig${o.cls ? ' ' + o.cls : ''}">${pic(name, o.alt || cap)}<figcaption>${esc(cap)}</figcaption></figure>`;
const U = SITE.url;

export function buildPages({ projects, posts }) {
  const list = sortProjects(projects.filter(p => !p.hidden));
  const st = projectStats(list), ym = nowYm();
  const top = st.clients.filter(c => c[1] >= 2);
  const feat = list.filter(p => p.featured).slice(0, 10);
  const latest = [...sortPosts(posts).filter(p => p.cat === '시공 사례').slice(0, 1), ...sortPosts(posts).filter(p => p.cat !== '시공 사례')].slice(0, 6);
  const pages = [];
  const add = (o) => pages.push({ path: o.path, html: layout(o), title: o.title, desc: o.desc });

  // ───────── 홈
  const tlFrom = 2009, tlTo = 2026;
  const tl = [[2009, '법인 설립'], [2016, '전문건설업 등록'], [2018, '이노비즈 인증'], [2020, 'KS 제품인증'], [2022, '함평 공장 확장 이전'], [2026, 'ISO 45001 인증']];
  add({ path: '/', cls: 'home',
    title: '진우시스템 | 커튼월·알루미늄 창호 제작·시공 전문건설업체',
    desc: `㈜진우시스템은 함평 자체 공장에서 커튼월과 알루미늄 창호를 제작해 전국 현장에 시공하는 금속구조물·창호공사 전문건설업체입니다. KS F 3117 인증, 주요 실적 ${st.total}건.`,
    keywords: '커튼월 시공업체, 알루미늄 창호 제작, AL창호 공사, 금속구조물창호공사업, 창호공사 협력업체, 광주 커튼월, 전남 창호공사, 유닛월, 커튼월룩, 진우시스템',
    head: '<link rel="preload" as="image" href="/images/photo/factory-exterior.webp" fetchpriority="high">\n',
    ld: [{ '@type': 'WebPage', '@id': U + '/#home', url: U + '/', name: '진우시스템', about: { '@id': U + '/#org' }, primaryImageOfPage: U + '/images/og.jpg', significantLink: [...BUSINESS.map(b => U + '/business/' + b.slug + '/'), U + '/projects/', U + '/contact/'] }],
    body: `<section class="hero"><div class="wrap hero-in">
  <div class="hero-tx">
    <h1>커튼월과 알루미늄 창호,<br>공장에서 만들어<br>현장에서 끝냅니다</h1>
    <p class="lead">㈜진우시스템은 함평 자체 공장에서 창호를 제작하고 자체 공사팀이 시공하는 금속구조물·창호공사 전문건설업체입니다. ${st.from}년부터 현대건설, 현대엔지니어링, 대우건설, 중흥건설 등 ${st.clients.length}개 발주처의 현장 ${st.total}곳을 맡았습니다.</p>
    <div class="hero-act"><a class="btn btn-p" href="/contact/">견적 문의하기</a><a class="btn" href="/projects/">시공실적 ${st.total}건 보기</a></div>
  </div>
  <div class="elev" role="img" aria-label="진우시스템 본사 공장 외관, 시공 현장, 공장 조립 장면">
    <div class="elev-a">${pic('factory-exterior', '', { eager: true })}<span>본사·공장 — 함평군 학교면</span></div>
    <div class="elev-b">${pic('site-facade', '')}<span>현장 시공</span></div>
    <div class="elev-c">${pic('fab-curved-assembly', '')}<span>공장 제작</span></div>
  </div>
</div>
<div class="wrap"><ol class="tline" aria-label="주요 연혁">${tl.map(([y, t]) => `<li style="--x:${((y - tlFrom) / (tlTo - tlFrom) * 100).toFixed(1)}%"><b>${y}</b><span>${t}</span></li>`).join('')}</ol></div>
<div class="wrap"><ul class="trust" aria-label="등록·인증">
  <li><b>건설업 등록</b><span>금속창호·지붕건축물조립공사업</span></li>
  <li><b>KS F 3117</b><span>알루미늄 단열창 KS 제품인증</span></li>
  <li><b>Inno-Biz A</b><span>기술혁신형 중소기업</span></li>
  <li><b>Main-Biz</b><span>경영혁신형 중소기업</span></li>
  <li><b>ISO 45001</b><span>안전보건경영시스템</span></li>
  <li><b>직접생산확인</b><span>금속제 창</span></li>
</ul></div>
</section>

<section class="sec"><div class="wrap split">
  <div>
    <h2>제작과 시공을 한 회사가 맡으면 달라지는 것</h2>
    <p>창호 공사는 공장과 현장이 따로 움직이면 납기와 치수에서 문제가 생깁니다. 진우시스템은 절단·가공·조립을 함평 공장에서 직접 하고, 같은 회사 공사팀이 현장에 세웁니다. 도면이 바뀌면 공장이 바로 대응하고, 현장에서 생긴 문제는 제작 단계로 되돌려 고칩니다.</p>
    <ul class="checks">
      <li><b>직접 제작</b> Elumatec·FOM 가공 설비를 갖춘 자체 공장, 금속제 창 직접생산확인</li>
      <li><b>검증된 품질</b> 알루미늄 단열창 KS 제품인증(KS F 3117 창세트)</li>
      <li><b>안전한 현장</b> ISO 45001 안전보건경영시스템 인증</li>
      <li><b>전국 시공</b> ${st.regions}개 지역 현장 실적, 대구·충북 오송 지점</li>
    </ul>
    <p><a class="more" href="/company/">회사소개 보기</a></p>
  </div>
  <div class="cli">
    <h3>발주처별 실적</h3>
    <ol class="bars">${top.map(([c, n]) => `<li><span>${esc(c)}</span><i style="--b:${(n / top[0][1] * 100).toFixed(0)}%"></i><b>${n}건</b></li>`).join('')}</ol>
    <p class="note">공사지명원에 실린 주요 실적 ${st.total}건을 발주처별로 센 것입니다. 삼성물산, 호반건설, 한신공영, 한국농어촌공사 등 ${st.clients.length - top.length}곳이 더 있습니다.</p>
  </div>
</div></section>

<section class="sec sec-tight-t"><div class="wrap">
  <h2>누가 맡기시나요</h2>
  <p class="sec-lead">진우시스템에 공사를 맡기는 분들은 크게 네 부류입니다. 해당하는 안내에서 필요한 내용을 먼저 확인하세요.</p>
  <div class="aud">${AUDIENCES.map(a => `<a class="aud-card" href="/solutions/${a.slug}/">${pic(a.photo, '')}<span class="aud-tx"><b>${esc(a.name)}</b><span>${esc(a.lead)}</span><small>관련 실적 ${list.filter(a.filter).length}건</small></span></a>`).join('')}</div>
</div></section>

<section class="sec sec-mist"><div class="wrap">
  <h2>사업분야</h2>
  <p class="sec-lead">창호와 맞닿는 외장까지 한 번에 맡기실 수 있습니다. 기호는 창호 도면에서 쓰는 약호입니다.</p>
  <div class="sched">${BUSINESS.map(b => `<a class="sched-row" href="/business/${b.slug}/">
    <span class="code">${b.code}</span><span class="sched-tx"><b>${b.name}</b><span>${b.lead}</span></span>${pic(b.photo, b.photoAlt)}</a>`).join('')}</div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>현장 사진</h2><a class="more" href="/gallery/">시공 사진 ${GAL_N}장 보기</a></div>
  <p class="sec-lead">진우시스템이 직접 제작하고 시공한 현장입니다. 커튼월, 곡면 외벽, 아파트 창호, 상가 저층부까지 공사 중 모습과 마감 후 모습을 함께 실었습니다.</p>
  <div class="mosaic">${HOME_SHOTS.map(([n, c, k]) => `<a href="/gallery/#${k}" class="mosaic-i">${pic(n, c)}<span>${esc(c)}</span></a>`).join('')}</div>
</div></section>

<section class="sec sec-mist"><div class="wrap">
  <h2>공사는 이렇게 진행합니다</h2>
  <ol class="steps">${PROCESS.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>대표 실적</h2><a class="more" href="/projects/">전체 ${st.total}건 보기</a></div>
  <div class="tbl-wrap"><table class="ptable"><caption class="sr">대표 공사 실적</caption>
    <thead><tr><th scope="col">공사 기간</th><th scope="col">발주처</th><th scope="col">공사명</th><th scope="col">용도</th><th scope="col">지역</th></tr></thead>
    <tbody>${feat.map(p => projectRow(p, ym)).join('')}</tbody></table></div>
</div></section>

<section class="sec sec-mist"><div class="wrap split">
  <div>
    <div class="sec-hd"><h2>지역별 실적</h2><a class="more" href="/regions/">지역별로 보기</a></div>
    <ul class="regions regions-sm">${REGIONS.map(g => { const r = list.filter(p => g.areas.includes(p.region)); return `<li><a href="/regions/${g.slug}/"><b>${g.name}</b><span class="rg-n">${r.length}<small>건</small></span><span class="rg-a">${[...new Set(r.map(p => p.region))].join(' · ')}</span></a></li>`; }).join('')}</ul>
  </div>
  <div>
    <h2>함께한 발주처</h2>
    <p class="note" style="margin-top:0">공사지명원 실적표에 실린 발주처 ${st.clients.length}곳입니다.</p>
    <ul class="wall">${st.clients.map(([c]) => `<li>${esc(c)}</li>`).join('')}</ul>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>인증·등록</h2><a class="more" href="/certifications/">인증서 보기</a></div>
  <ul class="certs-mini">${CERTS.slice(0, 5).map(c => `<li><b>${c.name}</b><span>${c.body}</span></li>`).join('')}</ul>
</div></section>

<section class="sec sec-mist"><div class="wrap">
  <div class="sec-hd"><h2>기술자료와 시공 사례</h2><a class="more" href="/insights/">전체 글 보기</a></div>
  ${postList(latest)}
</div></section>
${cta()}` });

  // ───────── 회사소개
  let trail = [['회사소개', '/company/']];
  add({ path: '/company/', trail,
    title: '회사소개 — 금속구조물·창호공사 전문건설업체',
    desc: '2009년 설립한 ㈜진우시스템의 인사말, 회사 개요, 연혁, 조직과 기술인력, 오시는 길. 함평 자체 공장에서 커튼월·알루미늄 창호를 제작·시공합니다.',
    keywords: '진우시스템 회사소개, 진우시스템 연혁, 창호 전문건설업체, 함평 창호 공장',
    ld: [{ '@type': 'AboutPage', '@id': U + '/company/#page', url: U + '/company/', name: '진우시스템 회사소개', mainEntity: { '@id': U + '/#org' } }],
    body: `${pageHead('회사소개', '최고의 품질로 고객을 만족시킨다는 원칙으로, 창호를 직접 만들고 직접 시공합니다.', trail)}
<section class="sec"><div class="wrap split">
  <div class="prose">
    <h2>인사말</h2>
    <p>안녕하십니까. ㈜진우시스템 대표이사 ${SITE.ceo}입니다.</p>
    <p>저희는 금속구조물·창호공사를 전문으로 하는 회사입니다. “최고의 품질로 고객 만족”을 사업의 중심에 두고 2009년부터 한길을 걸어 왔습니다.</p>
    <p>여러 현장을 거치며 일반 커튼월 공법과 유닛월 공법의 노하우를 쌓았고, 공정마다 품질을 관리해 제조에서 시공까지 한 흐름으로 이어지는 체계를 갖췄습니다.</p>
    <p>앞으로도 기술 인력을 키우고 꾸준히 교육해 시공 기술을 높이겠습니다. 고급화하는 건축물에 걸맞은 창호를 만들고, 맡겨 주신 현장을 끝까지 책임지는 회사로 성장하겠습니다.</p>
    <p class="sign">㈜진우시스템 대표이사 <b>${SITE.ceo}</b></p>
  </div>
  ${fig('factory-exterior', '본사·공장 전경(함평군 학교면 후동길 2)')}
</div></section>
<section class="sec sec-mist" id="overview"><div class="wrap">
  <h2>회사 개요</h2>
  <dl class="spec">
    <div><dt>상호</dt><dd>${SITE.legalName}</dd></div>
    <div><dt>대표이사</dt><dd>${SITE.ceo}</dd></div>
    <div><dt>설립</dt><dd>2009년 4월 30일</dd></div>
    <div><dt>사업자등록번호</dt><dd>${SITE.bizNo}</dd></div>
    <div><dt>업종</dt><dd>건설업(금속구조물·창호공사), 제조업(창호)</dd></div>
    <div><dt>건설업 등록</dt><dd>${SITE.license} · ${SITE.licenseNo}</dd></div>
    <div><dt>본사·공장</dt><dd>${SITE.addr} (${SITE.addrLot})</dd></div>
    <div><dt>지점</dt><dd>${SITE.branches.join(', ')}</dd></div>
    <div><dt>전화·팩스</dt><dd>전화 ${SITE.tel} · 팩스 ${SITE.fax}</dd></div>
    <div><dt>주요 사업</dt><dd>커튼월, 알루미늄 창호, 시스템창호, 방풍실·유리도어, 금속 외장 공사</dd></div>
  </dl>
</div></section>
<section class="sec" id="history"><div class="wrap">
  <h2>연혁</h2>
  <ol class="hist">${[...HISTORY].reverse().map(([d, t]) => `<li><time>${d}</time><span>${t}</span></li>`).join('')}</ol>
</div></section>
<section class="sec sec-mist" id="org"><div class="wrap split">
  <div>
    <h2>조직</h2>
    <div class="org" role="img" aria-label="조직도: 대표이사 아래 관리팀, 공사팀(금속1팀·창호1팀·창호2팀), 생산팀">
      <div class="org-top">${ORG.top}</div>
      <div class="org-row">${ORG.teams.map(t => `<div class="org-team"><b>${t.name}</b><small>${t.lead}</small>${t.sub.length ? `<ul>${t.sub.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>
    </div>
    <p class="note">공사팀이 현장 설치를, 생산팀이 공장 가공·조립을 맡습니다.</p>
  </div>
  <div>
    <h2>기술 인력</h2>
    <div class="tbl-wrap"><table><thead><tr><th scope="col">자격</th><th scope="col">인원</th></tr></thead><tbody>${ENGINEERS.map(([n, c]) => `<tr><th scope="row">${n}</th><td>${c}명</td></tr>`).join('')}</tbody></table></div>
    <p class="note">공사지명원(2026) 기술자 보유 현황 기준입니다.</p>
  </div>
</div></section>
<section class="sec" id="location"><div class="wrap split">
  <div>
    <h2>오시는 길</h2>
    <dl class="spec spec-1">
      <div><dt>주소</dt><dd>${SITE.addr}</dd></div>
      <div><dt>전화</dt><dd><a href="tel:${SITE.tel}" data-ev="tel">${SITE.tel}</a></dd></div>
      <div><dt>팩스</dt><dd>${SITE.fax}</dd></div>
    </dl>
    <p class="map-links"><a class="btn btn-s" href="https://map.naver.com/p/search/${encodeURIComponent('함평군 학교면 후동길 2')}" rel="noopener" data-ev="map">네이버 지도</a><a class="btn btn-s" href="https://map.kakao.com/?q=${encodeURIComponent('함평군 학교면 후동길 2')}" rel="noopener" data-ev="map">카카오맵</a><button type="button" class="btn btn-s" data-copy="${SITE.addr}">주소 복사</button></p>
    <p class="note">방문 상담은 전화로 일정을 먼저 잡아 주세요.</p>
  </div>
  ${fig('factory-interior', '공장 내부')}
</div></section>
${cta()}` });

  // ───────── 사업분야 (모음 + 분야별)
  trail = [['사업분야', '/business/']];
  add({ path: '/business/', trail, image: '/images/og/business.jpg',
    title: '사업분야 — 커튼월·알루미늄 창호·시스템창호·금속 외장',
    desc: '진우시스템의 사업분야: 커튼월(스틱월·유닛월·커튼월룩), 알루미늄 창호, 시스템창호, 금속·외장 패널, 방풍실·유리도어. 제작부터 시공까지 직접 합니다.',
    keywords: '커튼월, 알루미늄 창호, 시스템창호, AL시트 패널, 방풍실, 금속구조물창호공사',
    ld: [{ '@type': 'CollectionPage', url: U + '/business/', name: '진우시스템 사업분야', hasPart: BUSINESS.map(b => ({ '@type': 'Service', name: b.title, url: `${U}/business/${b.slug}/` })) }],
    body: `${pageHead('사업분야', '외벽에 들어가는 창호와 금속 외장을 제작부터 시공까지 맡습니다.', trail)}
<section class="sec"><div class="wrap">
  <div class="sched">${BUSINESS.map(b => `<a class="sched-row" href="/business/${b.slug}/"><span class="code">${b.code}</span><span class="sched-tx"><b>${b.title}</b><span>${b.lead}</span></span>${pic(b.photo, b.photoAlt)}</a>`).join('')}</div>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>공사는 이렇게 진행합니다</h2>
  <ol class="steps">${PROCESS.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
</div></section>${cta()}` });

  for (const b of BUSINESS) {
    const rel = list.filter(b.related).slice(0, 8);
    trail = [['사업분야', '/business/'], [b.name, `/business/${b.slug}/`]];
    const bfaq = BIZ_FAQ[b.slug] || [], bposts = (BIZ_POSTS[b.slug] || []).map(s => posts.find(p => p.slug === s)).filter(Boolean);
    add({ path: `/business/${b.slug}/`, trail, title: b.title, keywords: b.kw, image: `/images/og/${b.slug}.jpg`,
      desc: `${b.lead} ㈜진우시스템이 자체 공장에서 제작하고 직접 시공합니다.`,
      ld: [{ '@type': 'Service', '@id': `${U}/business/${b.slug}/#service`, name: b.title, serviceType: b.name, description: b.lead, url: `${U}/business/${b.slug}/`, provider: { '@id': U + '/#org' }, areaServed: { '@type': 'Country', name: '대한민국' }, image: `${U}/images/og/${b.slug}.jpg`,
        hasOfferCatalog: { '@type': 'OfferCatalog', name: b.name + ' 시공 범위', itemListElement: b.items.map(([t, d]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: t, description: d } })) } },
        ...(bfaq.length ? [faqLd(`${U}/business/${b.slug}/#faq`, bfaq)] : [])],
      body: `${pageHead(`<span class="code code-lg">${b.code}</span>${b.title}`, b.lead, trail)}
<section class="sec"><div class="wrap split">
  <div class="prose">${b.intro.map(p => `<p>${p}</p>`).join('')}</div>
  ${fig(b.photo, b.photoAlt)}
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>시공 범위</h2>
  <dl class="items">${b.items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
</div></section>
<section class="sec"><div class="wrap">
  <div class="sec-hd"><h2>제작·시공 사진</h2><a class="more" href="/gallery/#${GAL_OF[b.slug]}">시공 사진 더 보기</a></div>
  <div class="gal${b.gallery.length % 3 === 0 ? ' gal-3' : ''}">${b.gallery.map(([n, c]) => fig(n, c)).join('')}</div>
  <p class="note">진우시스템이 직접 제작·시공한 현장과 공장에서 찍은 사진입니다.</p>
</div></section>
${rel.length ? `<section class="sec sec-mist"><div class="wrap">
  <div class="sec-hd"><h2>관련 실적</h2><a class="more" href="/projects/">전체 실적 보기</a></div>
  <div class="tbl-wrap"><table class="ptable"><thead><tr><th scope="col">공사 기간</th><th scope="col">발주처</th><th scope="col">공사명</th><th scope="col">용도</th><th scope="col">지역</th></tr></thead><tbody>${rel.map(p => projectRow(p, ym)).join('')}</tbody></table></div>
</div></section>` : ''}
${bfaq.length ? `<section class="sec"><div class="wrap narrow"><h2>${b.name} 자주 묻는 질문</h2><div class="faq">${bfaq.map(([q, a]) => `<details><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>` : ''}
${bposts.length ? `<section class="sec sec-mist"><div class="wrap"><h2>함께 보면 좋은 자료</h2>${postList(bposts)}</div></section>` : ''}
<section class="sec"><div class="wrap"><h2>다른 사업분야</h2><ul class="others">${BUSINESS.filter(x => x !== b).map(x => `<li><a href="/business/${x.slug}/"><span class="code">${x.code}</span>${x.name}</a></li>`).join('')}</ul></div></section>
${cta(`${b.name} 공사 견적이 필요하신가요?`)}` });
  }

  // ───────── 생산·설비
  trail = [['생산·품질', '/factory/']];
  add({ path: '/factory/', trail, image: '/images/og/factory.jpg',
    title: '생산·품질관리 — 함평 자체 공장과 가공 설비',
    desc: '진우시스템 함평 공장의 생산 라인, 가공 설비, 단계별 품질관리와 안전관리. Elumatec·FOM 설비로 알루미늄 창호와 커튼월을 직접 생산합니다. 직접생산확인, KS F 3117, ISO 45001.',
    keywords: '알루미늄 창호 공장, 커튼월 제작 공장, 창호 직접생산, 창호 품질관리, Elumatec, FOM, 함평 공장',
    ld: [{ '@type': 'WebPage', url: U + '/factory/', name: '진우시스템 생산·품질관리', about: { '@id': U + '/#org' } }],
    body: `${pageHead('생산·품질관리', '자재 야적장과 생산 라인을 갖춘 함평 공장에서 절단·가공·조립을 직접 하고, 단계마다 확인한 뒤 내보냅니다.', trail)}
<section class="sec"><div class="wrap">
  ${fig('factory-interior', '함평 공장 생산동 내부', { cls: 'fig-wide' })}
  <div class="split mt">
    <div class="prose">
      <h2>직접 만드는 공장</h2>
      <p>진우시스템은 2022년 6월 광주 평동산단에서 함평군 학교면으로 공장을 넓혀 옮겼습니다. 알루미늄 프로파일을 들여와 절단하고, 철물 자리와 배수 홀을 가공하고, 프레임으로 조립해 현장·동·부위별로 묶어 출하합니다.</p>
      <p>공장을 직접 운영하면 도면 변경에 바로 대응할 수 있고, 현장 공정에 맞춰 출하 순서를 조정할 수 있습니다. 곡면 프레임처럼 맞춤이 까다로운 제품은 공장에서 가조립해 확인한 뒤 내보냅니다.</p>
    </div>
    <dl class="spec spec-1">
      <div><dt>위치</dt><dd>${SITE.addr}</dd></div>
      <div><dt>구성</dt><dd>자재 야적장, 가공·조립 생산 라인</dd></div>
      <div><dt>생산 품목</dt><dd>알루미늄 창호, 커튼월 프레임·유닛, 금속 외장 부재</dd></div>
      <div><dt>확인·인증</dt><dd>직접생산확인(금속제 창), KS F 3117 창세트, ISO 45001</dd></div>
    </dl>
  </div>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <div class="sec-hd"><h2>제작 과정</h2><a class="more" href="/gallery/#factory">제작·출하 사진 더 보기</a></div>
  <div class="gal gal-3">${[['factory-profiles', '생산동에 쌓아 둔 커튼월용 알루미늄 프로파일'], ['detail-thermal-profile', '단열재가 들어간 커튼월 프로파일 단면'], ['fab-steel-mullion', '스틸 보강재를 넣은 커튼월 멀리언'], ['fab-curved-assembly', '곡면 프레임 가조립'], ['fab-system-curved', '곡면으로 가공한 시스템창호 프레임'], ['fab-packed', '가공을 마치고 부위별로 묶은 부재'], ['yard-steel-alu', '출하를 앞둔 알루미늄 바와 스틸 보강재'], ['shipping', '현장으로 나가는 자재'], ['site-material', '현장에 반입한 멀리언']].map(([n, c]) => fig(n, c)).join('')}</div>
</div></section>
<section class="sec" id="quality"><div class="wrap split">
  <div>
    <h2>단계별 품질 확인</h2>
    <p>KS 제품인증은 제품 시험만이 아니라 자재 관리, 공정 관리, 제품 검사, 설비 관리까지 심사합니다. 진우시스템은 KS 인증 공장으로서 아래 단계마다 확인하고 다음 단계로 넘깁니다.</p>
    <ol class="steps steps-v">${QUALITY.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
  </div>
  <div>
    <h2>안전 관리</h2>
    <p>2026년 9월 ‘창호 제작 및 창호구조물 창호공사’ 범위로 ISO 45001 안전보건경영시스템 인증을 받았습니다. 공장 작업과 현장 설치 모두 이 체계 안에서 관리합니다.</p>
    <ul class="dots"><li>현장 투입 전 안전교육과 보호구 지급</li><li>고소 작업·양중 작업 전 위험성 확인</li><li>원도급사 안전관리 기준과 약정 준수</li></ul>
    <p><a class="more" href="/certifications/">인증·등록 현황 보기</a></p>
  </div>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>주요 설비</h2>
  <div class="tbl-wrap"><table><caption class="sr">공장 보유 설비 목록</caption><thead><tr><th scope="col">설비</th><th scope="col">제조사</th><th scope="col">용량</th><th scope="col">수량</th><th scope="col">쓰임</th></tr></thead>
  <tbody>${EQUIPMENT.map(([n, m, c, q, u]) => `<tr><th scope="row">${n}</th><td>${m}</td><td>${c || '—'}</td><td>${q}대</td><td>${u || ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">공사지명원(2026) 공장 및 설비 현황 기준입니다.</p>
</div></section>
${cta('공장 실사가 필요하신가요?', '협력업체 등록 심사를 위한 공장 방문은 전화로 일정을 잡아 주세요.')}` });

  // ───────── 인증·등록
  trail = [['인증·등록', '/certifications/']];
  add({ path: '/certifications/', trail, image: '/images/og/certifications.jpg',
    title: '인증·등록 현황 — KS F 3117, 이노비즈, ISO 45001',
    desc: '진우시스템의 건설업 등록과 인증 현황. 금속창호·지붕건축물조립공사업, KS 제품인증(KS F 3117 알루미늄 단열창), Inno-Biz, Main-Biz, ISO 45001, 직접생산확인증명.',
    keywords: 'KS F 3117 인증 업체, 이노비즈 창호, ISO 45001 창호공사, 직접생산확인 금속제창, 금속구조물창호공사업 등록',
    ld: [{ '@type': 'WebPage', url: U + '/certifications/', name: '진우시스템 인증·등록 현황', about: { '@id': U + '/#org' } }],
    body: `${pageHead('인증·등록 현황', '협력업체 등록과 입찰 심사에서 확인하는 등록·인증 내용입니다.', trail)}
<section class="sec"><div class="wrap">
  <div class="tbl-wrap"><table><caption class="sr">인증·등록 목록</caption><thead><tr><th scope="col">구분</th><th scope="col">내용</th><th scope="col">번호·기간</th><th scope="col">발급 기관</th></tr></thead>
  <tbody>${CERTS.map(c => `<tr><th scope="row">${c.name}</th><td>${c.body}</td><td>${c.meta}</td><td>${c.issuer}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">유효기간이 있는 인증은 갱신 시점에 따라 달라질 수 있습니다. 제출용 사본은 견적 문의로 요청해 주세요.</p>
</div></section>
<section class="sec sec-mist"><div class="wrap">
  <h2>인증서</h2>
  <div class="certs">${CERTS.map(c => `<figure class="cert">${pic(c.key, c.name + ' 인증서', { dir: 'cert' })}<figcaption><b>${c.name}</b><span>${c.issuer}</span></figcaption></figure>`).join('')}</div>
</div></section>
<section class="sec"><div class="wrap narrow prose">
  <h2>각 인증이 뜻하는 것</h2>
  <p>인증마다 확인하는 내용이 다릅니다. KS 제품인증은 제품과 공장의 품질 수준을, 직접생산확인은 자체 설비와 인력으로 만든다는 사실을, ISO 45001은 안전보건 관리 체계를 확인합니다. 자세한 설명은 <a href="/insights/certifications-explained/">이노비즈·메인비즈·직접생산확인·ISO 45001의 뜻</a>에 정리했습니다.</p>
</div></section>${cta('협력업체 등록 서류가 필요하신가요?', '공사지명원, 등록증·인증서 사본, 실적 자료를 요청하시는 형식에 맞춰 드립니다.')}` });

  // ───────── 자주 묻는 질문
  trail = [['자주 묻는 질문', '/faq/']];
  add({ path: '/faq/', trail,
    title: '자주 묻는 질문 — 창호·커튼월 공사와 견적',
    desc: '진우시스템에 자주 묻는 질문. 시공 가능 지역, 견적 요청 방법과 필요한 자료, 제작·시공 범위, 보유 인증, 협력업체 등록 서류, 하자보수까지 답합니다.',
    keywords: '창호공사 견적 방법, 커튼월 견적, 창호 협력업체 등록, 커튼월과 커튼월룩 차이',
    ld: [{ '@type': 'FAQPage', '@id': U + '/faq/#faq', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    body: `${pageHead('자주 묻는 질문', '견적과 공사를 준비하면서 많이 물어보시는 내용입니다.', trail)}
<section class="sec"><div class="wrap narrow">
  <div class="faq">${FAQ.map(([q, a]) => `<details><summary><h2>${esc(q)}</h2></summary><p>${esc(a)}</p></details>`).join('')}</div>
</div></section>
<section class="sec sec-mist" id="facts"><div class="wrap narrow">
  <h2>회사 정보 한눈에 보기</h2>
  <dl class="spec spec-1">
    <div><dt>회사</dt><dd>${SITE.legalName} (대표이사 ${SITE.ceo}, 2009년 4월 설립)</dd></div>
    <div><dt>하는 일</dt><dd>커튼월·알루미늄 창호·시스템창호 제작과 시공, 금속 외장 공사</dd></div>
    <div><dt>건설업 등록</dt><dd>${SITE.license}</dd></div>
    <div><dt>인증</dt><dd>KS F 3117 창세트, Inno-Biz, Main-Biz, ISO 45001, 직접생산확인(금속제 창)</dd></div>
    <div><dt>실적</dt><dd>주요 공사 ${st.total}건(${st.from}–${st.to}), 발주처 ${st.clients.length}곳</dd></div>
    <div><dt>주소</dt><dd>${SITE.addr}</dd></div>
    <div><dt>연락처</dt><dd>전화 ${SITE.tel} · 팩스 ${SITE.fax}</dd></div>
  </dl>
</div></section>${cta()}` });

  // ───────── 견적 문의
  trail = [['견적 문의', '/contact/']];
  add({ path: '/contact/', trail,
    title: '견적 문의 — 커튼월·창호 공사 견적과 상담',
    desc: '커튼월·알루미늄 창호 공사 견적과 협력업체 등록 서류를 요청하세요. 현장 개요를 남기시면 담당자가 연락드립니다. 전화 062-945-7145.',
    keywords: '창호공사 견적, 커튼월 견적 문의, AL창호 견적, 창호 업체 문의',
    ld: [{ '@type': 'ContactPage', url: U + '/contact/', name: '진우시스템 견적 문의', about: { '@id': U + '/#org' } }],
    body: `${pageHead('견적 문의', '현장 개요를 남겨 주시면 담당자가 확인하고 연락드립니다.', trail)}
<section class="sec"><div class="wrap split split-form">
  <form class="form" id="inq" novalidate>
    <fieldset><legend>연락받으실 분</legend>
      <label>어떤 일을 하시나요<select name="role"><option value="">고르세요</option>${AUDIENCES.map(a => `<option value="${a.slug}">${a.name}</option>`).join('')}<option value="etc">기타</option></select></label>
      <div class="f2">
        <label>회사명 <em>필수</em><input name="company" required maxlength="60" autocomplete="organization"></label>
        <label>담당자 성함 <em>필수</em><input name="name" required maxlength="30" autocomplete="name"></label>
        <label>연락처 <em>필수</em><input name="phone" type="tel" required maxlength="20" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"></label>
        <label>이메일<input name="email" type="email" maxlength="80" autocomplete="email"></label>
      </div>
    </fieldset>
    <fieldset><legend>현장 정보</legend>
      <div class="f2">
        <label>현장명·공사명<input name="site" maxlength="80" placeholder="예: ○○ 공동주택 신축공사"></label>
        <label>현장 위치<input name="location" maxlength="60" placeholder="예: 경기 평택시"></label>
      </div>
      <div class="checks-f" role="group" aria-label="필요한 공사"><span>필요한 공사</span>
        ${['커튼월', '알루미늄 창호', '시스템창호', '방풍실·유리도어', '금속·외장 패널', '창호 교체·보수'].map(w => `<label><input type="checkbox" name="works" value="${w}">${w}</label>`).join('')}
      </div>
      <div class="f2">
        <label>예상 착수 시기<input name="schedule" maxlength="40" placeholder="예: 2027년 3월"></label>
        <label>요청 종류<select name="kind"><option>견적 요청</option><option>회사소개서·지명원 요청</option><option>협력업체 등록 서류 요청</option><option>기술 상담</option><option>기타</option></select></label>
      </div>
      <label>문의 내용<textarea name="message" rows="6" maxlength="2000" placeholder="건물 용도와 규모, 창호 물량, 필요한 서류 등을 적어 주세요. 도면과 내역서는 담당자가 연락드릴 때 받는 방법을 안내합니다."></textarea></label>
    </fieldset>
    <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="agree"><input type="checkbox" name="agree" required> 문의 답변을 위한 <a href="/privacy/" target="_blank" rel="noopener">개인정보 수집·이용</a>에 동의합니다. <em>필수</em></label>
    <p class="form-msg" id="inq-msg" role="status" aria-live="polite"></p>
    <button class="btn btn-p btn-lg" type="submit">문의 보내기</button>
  </form>
  <aside class="aside">
    <h2>바로 연락하기</h2>
    <dl class="spec spec-1">
      <div><dt>전화</dt><dd><a href="tel:${SITE.tel}" data-ev="tel">${SITE.tel}</a></dd></div>
      <div><dt>팩스</dt><dd>${SITE.fax}</dd></div>
      <div><dt>주소</dt><dd>${SITE.addr}</dd></div>
    </dl>
    <h3>준비하면 좋은 자료</h3>
    <ul class="dots"><li>입면도·평면도, 창호일람표</li><li>공내역서(엑셀)</li><li>유리·프레임 사양, 포함 범위</li><li>현장 위치와 예상 공정</li></ul>
    <p><a class="more" href="/insights/estimate-checklist/">견적 준비 자료 자세히 보기</a></p>
  </aside>
</div></section>` });

  // ───────── 개인정보처리방침
  trail = [['개인정보처리방침', '/privacy/']];
  add({ path: '/privacy/', trail, title: '개인정보처리방침',
    desc: '진우시스템 홈페이지 견적 문의에서 수집하는 개인정보의 항목, 이용 목적, 보관 기간, 권리 행사 방법을 안내합니다.',
    body: `${pageHead('개인정보처리방침', '', trail)}
<section class="sec"><div class="wrap narrow prose">
  <p>${SITE.legalName}(이하 ‘회사’)는 홈페이지 견적 문의를 받는 데 필요한 최소한의 개인정보만 수집합니다.</p>
  <h2>1. 수집하는 항목과 목적</h2>
  <div class="tbl-wrap"><table><thead><tr><th scope="col">구분</th><th scope="col">항목</th><th scope="col">목적</th></tr></thead><tbody>
    <tr><th scope="row">견적 문의(필수)</th><td>회사명, 담당자 성함, 연락처</td><td rowspan="2">견적·상담 답변, 요청 서류 전달</td></tr>
    <tr><th scope="row">견적 문의(선택)</th><td>이메일, 현장명·위치, 문의 내용</td></tr>
    <tr><th scope="row">방문 통계</th><td>방문한 페이지, 들어온 경로 종류, 기기 종류, 무작위 방문 번호</td><td>홈페이지 이용 현황 파악</td></tr>
  </tbody></table></div>
  <p>방문 통계에는 이름, 연락처, IP 주소를 남기지 않습니다.</p>
  <h2>2. 보관 기간</h2>
  <p>견적 문의 내용은 접수일부터 3년간 보관한 뒤 지웁니다. 삭제를 요청하시면 바로 지웁니다. 방문 통계의 무작위 방문 번호는 180일 뒤 지웁니다.</p>
  <h2>3. 제3자 제공과 처리 위탁</h2>
  <p>수집한 개인정보를 제3자에게 제공하지 않습니다. 홈페이지와 문의 내용은 Cloudflare, Inc.의 서버에 저장됩니다.</p>
  <h2>4. 정보주체의 권리</h2>
  <p>본인의 개인정보 열람, 정정, 삭제, 처리 정지를 언제든 요청할 수 있습니다. 아래 연락처로 요청하시면 지체 없이 처리합니다.</p>
  <h2>5. 개인정보 보호책임자</h2>
  <p>${SITE.legalName} 대표이사 ${SITE.ceo} · 전화 ${SITE.tel} · 팩스 ${SITE.fax}</p>
  <h2>6. 시행일</h2>
  <p>이 방침은 2026년 12월 3일부터 적용합니다.</p>
</div></section>` });

  // ───────── 404
  pages.push({ path: '/404.html', title: '페이지를 찾을 수 없습니다', desc: '', raw: true, html: layout({ path: '/404', title: '페이지를 찾을 수 없습니다', desc: '주소가 바뀌었거나 없는 페이지입니다.', noindex: true,
    body: `<section class="sec"><div class="wrap narrow"><h1>페이지를 찾을 수 없습니다</h1><p class="lead">주소가 바뀌었거나 없는 페이지입니다. 아래에서 찾으시는 내용을 골라 주세요.</p><p class="hero-act"><a class="btn btn-p" href="/">홈으로</a><a class="btn" href="/projects/">시공실적</a><a class="btn" href="/contact/">견적 문의</a></p></div></section>` }) });

  pages.push(...buildPages2({ list, posts }));
  return { pages, stats: st };
}
