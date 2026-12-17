// 모든 페이지가 쓰는 틀. 빌드(build.mjs)와 Worker(글·실적 서버 렌더링)가 같이 쓴다.
import { esc } from './util.mjs';
import { SITE, BUSINESS } from '../data/company.mjs';
import { AUDIENCES, REGIONS } from '../data/extra.mjs';

export const V = '20261205a'; // css·js 캐시 버전. 고칠 때마다 올린다.

export const NAV = [
  ['/company/', '회사소개'], ['/business/', '사업분야'], ['/factory/', '생산·품질'],
  ['/projects/', '시공실적'], ['/gallery/', '시공 사진'], ['/certifications/', '인증·등록'], ['/solutions/', '고객별 안내'], ['/insights/', '기술자료'],
];

export const orgLd = () => ({
  '@type': ['GeneralContractor', 'Organization'], '@id': SITE.url + '/#org',
  name: SITE.legalName, alternateName: ['진우시스템', '㈜진우시스템', 'Jinwoo System Co., Ltd.'],
  url: SITE.url + '/', logo: SITE.url + '/images/icon-512.png', image: SITE.url + '/images/og.jpg',
  description: '커튼월·알루미늄 창호를 자체 공장에서 제작해 전국 현장에 시공하는 금속구조물·창호공사 전문건설업체',
  slogan: SITE.slogan, foundingDate: SITE.founded, founder: { '@type': 'Person', name: SITE.ceo }, taxID: SITE.bizNo,
  telephone: '+82-' + SITE.tel.replace(/^0/, ''), faxNumber: '+82-' + SITE.fax.replace(/^0/, ''),
  ...(SITE.email ? { email: SITE.email } : {}),
  address: { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: SITE.region, addressLocality: SITE.locality, streetAddress: SITE.street },
  areaServed: [{ '@type': 'Country', name: '대한민국' }, ...['광주광역시', '전라남도', '경기도', '인천광역시', '서울특별시', '충청남도', '충청북도', '세종특별자치시', '대전광역시', '대구광역시', '경상북도', '부산광역시', '경상남도', '울산광역시', '전북특별자치도', '강원특별자치도', '제주특별자치도'].map(name => ({ '@type': 'AdministrativeArea', name }))],
  identifier: { '@type': 'PropertyValue', propertyID: '사업자등록번호', value: SITE.bizNo },
  location: [{ '@type': 'Place', name: '본사·공장', address: SITE.addr }, ...SITE.branches.map(b => ({ '@type': 'Place', name: b }))],
  hasOfferCatalog: { '@type': 'OfferCatalog', name: '진우시스템 사업분야', itemListElement: BUSINESS.map(b => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: b.title, url: SITE.url + '/business/' + b.slug + '/' } })) },
  audience: AUDIENCES.map(a => ({ '@type': 'BusinessAudience', audienceType: a.name })),
  knowsAbout: ['커튼월', '유닛월', '커튼월룩', '알루미늄 창호', '알루미늄 단열창', '시스템창호', '방풍실', 'AL 시트 패널', '알루미늄 루버', '금속구조물·창호공사'],
  hasCredential: [
    ['건설업 등록: 금속창호·지붕건축물조립공사업', '광주광역시 광산구'], ['KS 제품인증 KS F 3117 창세트(알루미늄 단열창)', '한국표준협회'],
    ['기술혁신형 중소기업(Inno-Biz)', '중소벤처기업부'], ['경영혁신형 중소기업(Main-Biz)', '중소벤처기업부'], ['ISO 45001 안전보건경영시스템', '한국경총인증원'],
  ].map(([name, by]) => ({ '@type': 'EducationalOccupationalCredential', name, recognizedBy: { '@type': 'Organization', name: by } })),
});

export const crumbLd = (trail) => ({ '@type': 'BreadcrumbList', itemListElement: [['홈', '/'], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE.url + path })) });

const mark = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3"/><path d="M13 2v28M2 19h28" stroke="currentColor" stroke-width="3"/><rect x="16" y="5" width="11" height="11" fill="currentColor" opacity=".18"/></svg>`;

export function layout({ path, title, desc, keywords = '', body, ld = [], trail = [], type = 'website', image = '/images/og.jpg', noindex = false, cls = '', head = '', modified = '' }) {
  const url = SITE.url + path;
  const fullTitle = path === '/' ? title : `${title} | ${SITE.name}`;
  const graph = { '@context': 'https://schema.org', '@graph': [orgLd(),
    { '@type': 'WebSite', '@id': SITE.url + '/#site', url: SITE.url + '/', name: SITE.name, inLanguage: 'ko-KR', publisher: { '@id': SITE.url + '/#org' } },
    ...(trail.length ? [crumbLd(trail)] : []), ...ld] };
  const cur = p => (path === p || (p !== '/' && path.startsWith(p))) ? ' aria-current="page"' : '';
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">\n` : ''}<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(SITE.url + image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(fullTitle)}">${modified ? `\n<meta property="article:modified_time" content="${modified}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#ffffff">
<!--verify-->
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="text/plain" title="AI용 회사 요약" href="/llms.txt">
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.name)} 기술자료" href="/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=${V}">
${head}<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
</head>
<body class="${cls}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<!--notice-->
<header class="hd">
  <div class="wrap hd-in">
    <a class="brand" href="/" aria-label="${esc(SITE.name)} 홈">${mark}<span class="brand-tx"><b>진우시스템</b><small>${esc(SITE.slogan)}</small></span></a>
    <button class="nav-btn" type="button" aria-expanded="false" aria-controls="nav">메뉴</button>
    <nav id="nav" class="nav" aria-label="주 메뉴">
      ${NAV.map(([p, n]) => `<a href="${p}"${cur(p)}>${n}</a>`).join('\n      ')}
      <a class="nav-cta" href="/contact/"${cur('/contact/')}>견적 문의</a>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="ft">
  <div class="wrap">
    <div class="ft-top">
      <div class="ft-about">
        <p class="ft-name">${esc(SITE.legalName)}</p>
        <p>커튼월·알루미늄 창호 제작·시공<br>금속구조물·창호공사 전문건설업</p>
        <p class="ft-tel"><a href="tel:${SITE.tel}" data-ev="tel">${SITE.tel}</a></p>
      </div>
      <nav class="ft-cols" aria-label="바닥 메뉴">
        <div><b>회사</b><a href="/company/">회사소개</a><a href="/factory/">생산·품질</a><a href="/certifications/">인증·등록</a><a href="/projects/">시공실적</a><a href="/gallery/">시공 사진</a><a href="/company/#location">오시는 길</a></div>
        <div><b>사업분야</b>${BUSINESS.map(b => `<a href="/business/${b.slug}/">${b.name}</a>`).join('')}</div>
        <div><b>고객별 안내</b>${AUDIENCES.map(a => `<a href="/solutions/${a.slug}/">${a.name}</a>`).join('')}</div>
        <div><b>지역별 실적</b>${REGIONS.map(r => `<a href="/regions/${r.slug}/">${r.name}</a>`).join('')}</div>
        <div><b>자료</b><a href="/insights/">기술자료</a><a href="/glossary/">창호·커튼월 용어사전</a><a href="/faq/">자주 묻는 질문</a><a href="/contact/">견적 문의</a></div>
      </nav>
    </div>
    <dl class="titleblock">
      <div><dt>상호</dt><dd>${esc(SITE.legalName)}</dd></div>
      <div><dt>대표이사</dt><dd>${esc(SITE.ceo)}</dd></div>
      <div><dt>사업자등록번호</dt><dd>${esc(SITE.bizNo)}</dd></div>
      <div><dt>전화 · 팩스</dt><dd><a href="tel:${SITE.tel}" data-ev="tel">${SITE.tel}</a> · ${SITE.fax}</dd></div>
      <div class="wide"><dt>본사·공장</dt><dd>${esc(SITE.addr)}</dd></div>
      <div class="wide"><dt>건설업 등록</dt><dd>${esc(SITE.license)}</dd></div>
    </dl>
    <p class="ft-copy">© ${esc(SITE.legalName)} <a href="/privacy/">개인정보처리방침</a></p>
  </div>
</footer>
<script src="/assets/site.js?v=${V}" defer></script>
<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body>
</html>`;
}

// 페이지 머리(제목 띠)
export const pageHead = (h1, lead, trail) => `<section class="ph"><div class="wrap">
  <nav class="crumb" aria-label="현재 위치"><a href="/">홈</a>${trail.map(([n, p], i) => i === trail.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${p}">${esc(n)}</a>`).join('')}</nav>
  <h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}
</div></section>`;

export const img = (name, alt, { w, h, cls = '', lazy = true } = {}) => `<img src="/images/photo/${name}.webp" alt="${esc(alt)}"${w ? ` width="${w}" height="${h}"` : ''}${cls ? ` class="${cls}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;

export const cta = (t = '도면과 내역서를 보내 주시면 검토 후 견적을 드립니다', s = '현장 개요만 있어도 됩니다. 협력업체 등록 서류도 함께 요청하실 수 있습니다.') => `<section class="cta"><div class="wrap cta-in">
  <div><h2>${t}</h2><p>${s}</p></div>
  <div class="cta-act"><a class="btn btn-p" href="/contact/">견적 문의하기</a><a class="btn btn-tel" href="tel:${SITE.tel}" data-ev="tel">전화 ${SITE.tel}</a></div>
</div></section>`;
