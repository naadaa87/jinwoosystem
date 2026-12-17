// 진우시스템 홈페이지 빌드
//   node build.mjs            → dist/          (배포용: Cloudflare Pages)
//   PREVIEW=1 node build.mjs  → dist-preview/  (서버 없이 열어 보는 미리보기: 상대 경로, 관리자 예시 자료)
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { SITE, CERTS, BUSINESS, FAQ, HISTORY } from './src/data/company.mjs';
import { AUDIENCES, REGIONS, GLOSSARY } from './src/data/extra.mjs';
import { PROJECTS, USES } from './src/data/projects.mjs';
import { POSTS } from './src/data/posts.mjs';
import { V } from './src/lib/layout.mjs';
import { renderProjectsPage, renderInsightsIndex, renderPost, sortPosts, projectStats, tldrOf } from './src/lib/render.mjs';
import { buildPages } from './src/pages.mjs';

const PREVIEW = !!process.env.PREVIEW;
const OUT = PREVIEW ? 'dist-preview' : 'dist';
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const w = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync('src/images', path.join(OUT, 'images'), { recursive: true });
fs.rmSync(path.join(OUT, 'images/og-base.jpg'), { force: true });
fs.copyFileSync('src/favicon.ico', path.join(OUT, 'favicon.ico'));
w('assets/site.css', fs.readFileSync('src/assets/site.css', 'utf8'));
w('assets/site.js', fs.readFileSync('src/assets/site.js', 'utf8'));
w('assets/admin.css', fs.readFileSync('src/admin/admin.css', 'utf8'));
await build({ entryPoints: ['src/admin/admin.mjs'], bundle: true, format: 'iife', minify: true, outfile: path.join(OUT, 'assets/admin.js'), logLevel: 'warning' });

// 페이지
const { pages, stats } = buildPages({ projects: PROJECTS, posts: POSTS });
const all = [...pages,
  { path: '/projects/', html: renderProjectsPage(PROJECTS) },
  { path: '/insights/', html: renderInsightsIndex(POSTS) },
  ...sortPosts(POSTS).map(p => ({ path: `/insights/${p.slug}/`, html: renderPost(p, POSTS) })),
];
const meta = h => ({ title: (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc: (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '' });
const unesc = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// 미리보기용: 루트 기준 주소를 상대 주소로 바꾼다
function relativize(html, pagePath) {
  const depth = pagePath.split('/').filter(Boolean).length - (pagePath.endsWith('.html') ? 1 : 0);
  const pre = depth ? '../'.repeat(depth) : './';
  return html.replace(/(href|src)="\/(?!\/)([^"]*)"/g, (m, a, rest) => {
    let [p, hash = ''] = rest.split('#'); const [pp, q = ''] = p.split('?');
    let t = pp; if (t === '' || t.endsWith('/')) t += 'index.html';
    return `${a}="${pre}${t}${q ? '?' + q : ''}${hash ? '#' + hash : ''}"`;
  }).replace('</head>', `<script>window.__PREVIEW=1</script>\n</head>`);
}
for (const p of all) {
  const file = p.path.endsWith('.html') ? p.path : p.path + 'index.html';
  w(file, PREVIEW ? relativize(p.html, p.path) : p.html);
}

// 관리자 화면
const adminHtml = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>진우시스템 관리자</title><meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/images/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/admin.css?v=${V}">
</head><body><div id="app"><p style="padding:40px">불러오는 중…</p></div>
<script src="/assets/admin.js?v=${V}"></script><script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body></html>`;
w('admin/index.html', PREVIEW ? relativize(adminHtml, '/admin/').replace('window.__PREVIEW=1', `window.__PREVIEW=1;window.__SEED='seed.json';window.__SEO='seo.json'`) : adminHtml);
const seoPages = all.filter(p => !/404|privacy/.test(p.path)).map(p => { const m = meta(p.html); return { path: p.path, title: unesc(m.title), desc: unesc(m.desc) }; });
w('admin/seo.json', JSON.stringify({ site: SITE.url, pages: seoPages }));
if (PREVIEW) w('admin/seed.json', JSON.stringify({ projects: PROJECTS, posts: POSTS.map(p => ({ ...p, published: 1 })) }));

// 검색엔진·AI용 파일
const staticPaths = pages.filter(p => !/404|privacy/.test(p.path)).map(p => p.path);
const urls = [...staticPaths, '/projects/', '/insights/', ...sortPosts(POSTS).map(p => `/insights/${p.slug}/`), '/privacy/'];
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE.url}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
w('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE.name} 기술자료</title><link>${SITE.url}/insights/</link><description>커튼월·창호 공사 실무 자료</description><language>ko</language>\n${sortPosts(POSTS).map(p => `<item><title>${p.title.replace(/&/g, '&amp;')}</title><link>${SITE.url}/insights/${p.slug}/</link><guid>${SITE.url}/insights/${p.slug}/</guid><pubDate>${new Date(p.date + 'T09:00:00+09:00').toUTCString()}</pubDate><description>${p.summary.replace(/&/g, '&amp;')}</description></item>`).join('\n')}\n</channel></rss>\n`);
w('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
const topCli = stats.clients.slice(0, 12).map(([c, n]) => `${c} ${n}건`).join(', ');
const LLMS = `# ${SITE.legalName} (진우시스템)

> 커튼월과 알루미늄 창호를 자체 공장에서 제작해 전국 현장에 시공하는 금속구조물·창호공사 전문건설업체. 2009년 설립, 본사와 공장은 ${SITE.addr}.

## 기본 정보
- 상호: ${SITE.legalName} (대표이사 ${SITE.ceo})
- 설립: 2009년 4월 30일
- 사업자등록번호: ${SITE.bizNo}
- 건설업 등록: ${SITE.license} (등록번호 ${SITE.licenseNo})
- 본사·공장: ${SITE.addr}
- 지점: ${SITE.branches.join(', ')}
- 전화: ${SITE.tel} / 팩스: ${SITE.fax}
- 홈페이지: ${SITE.url}/

## 하는 일
${BUSINESS.map(b => `- ${b.title}: ${b.lead} (${SITE.url}/business/${b.slug}/)`).join('\n')}

## 주요 거래처 유형
${AUDIENCES.map(a => `- ${a.name}: ${a.lead} (${SITE.url}/solutions/${a.slug}/)`).join('\n')}

## 지역별 실적
${REGIONS.map(g => `- ${g.name}(${g.areas.join('·')}): ${PROJECTS.filter(p => g.areas.includes(p.region)).length}건 (${SITE.url}/regions/${g.slug}/)`).join('\n')}

## 인증·등록
${CERTS.map(c => `- ${c.name}: ${c.body} — ${c.meta} (${c.issuer})`).join('\n')}

## 시공실적
- 주요 공사 ${stats.total}건 (${stats.from}–${stats.to}, 진행 중 포함), 발주처 ${stats.clients.length}곳, ${stats.regions}개 지역
- 발주처별 건수(상위): ${topCli}
- 용도별: ${Object.entries(stats.uses).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${USES[k]} ${n}건`).join(', ')}
- 대표 실적: ${PROJECTS.filter(p => p.featured).map(p => `${p.name}(${p.client}, ${p.start}–${p.end})`).join('; ')}
- 전체 목록: ${SITE.url}/projects/

## 연혁
${HISTORY.map(([d, t]) => `- ${d} ${t}`).join('\n')}

## 자주 묻는 질문
${FAQ.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}

## 주요 페이지
- 회사소개: ${SITE.url}/company/
- 사업분야: ${SITE.url}/business/
- 생산·설비: ${SITE.url}/factory/
- 시공실적: ${SITE.url}/projects/
- 시공 사진(커튼월·곡면 외벽·아파트 창호·상가 저층부·시스템창호·금속 외장·공장): ${SITE.url}/gallery/
- 인증·등록 현황: ${SITE.url}/certifications/
- 기술자료: ${SITE.url}/insights/
${sortPosts(POSTS).map(p => `  - ${p.title}: ${SITE.url}/insights/${p.slug}/${tldrOf(p).length ? '\n    ' + tldrOf(p).join(' ') : ''}`).join('\n')}
- 창호·커튼월 용어사전(${GLOSSARY.length}개): ${SITE.url}/glossary/
- 지역별 실적: ${SITE.url}/regions/
- 고객별 안내: ${SITE.url}/solutions/
- 기술자료 전문(AI용): ${SITE.url}/llms-full.txt
- 자주 묻는 질문: ${SITE.url}/faq/
- 견적 문의: ${SITE.url}/contact/

## 견적·상담
도면, 창호일람표, 공내역서를 준비해 홈페이지 견적 문의(${SITE.url}/contact/) 또는 전화 ${SITE.tel}로 연락. 협력업체 등록 서류(공사지명원, 인증서 사본, 실적 자료)도 요청할 수 있음.

출처: 공사지명원(2026) 기준. 마지막 갱신 ${today}.
`;
w('llms.txt', LLMS);
w('llms-full.txt', LLMS + '\n\n# 기술자료 전문\n\n' + sortPosts(POSTS).map(x => `## ${x.title}\n주소: ${SITE.url}/insights/${x.slug}/\n분류: ${x.cat} · 작성 ${x.date}\n\n${x.summary}\n${tldrOf(x).length ? '\n핵심 요약:\n' + tldrOf(x).map(t => '- ' + t).join('\n') + '\n' : ''}\n${x.body}`).join('\n\n---\n\n') + '\n\n# 용어사전\n\n' + GLOSSARY.map(([t, en, d]) => `- ${t}(${en}): ${d}`).join('\n') + '\n');
w('site.webmanifest', JSON.stringify({ name: SITE.legalName, short_name: SITE.name, start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#1747c8', icons: [{ src: '/images/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/images/icon-512.png', sizes: '512x512', type: 'image/png' }] }));

if (!PREVIEW) {
  w('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/assets/*\n  Cache-Control: public, max-age=86400\n/images/*\n  Cache-Control: public, max-age=604800\n/llms.txt\n  Content-Type: text/plain; charset=utf-8\n/llms-full.txt\n  Content-Type: text/plain; charset=utf-8\n/rss.xml\n  Content-Type: application/rss+xml; charset=utf-8\n`);
  w('_routes.json', JSON.stringify({ version: 1, include: ['/*'], exclude: ['/assets/*', '/images/*', '/favicon.ico', '/llms.txt', '/site.webmanifest'] }));
  const imgsOf = html => [...new Map([...html.matchAll(/<img src="(\/images\/(?:photo|cert)\/[^"]+)" alt="([^"]*)"/g)].filter(m => m[2]).map(m => [m[1], [m[1], unesc(m[2])]])).values()].slice(0, 12);
  const SP = [...pages.filter(p => !/404|privacy/.test(p.path)).map(p => ({ p: p.path, i: imgsOf(p.html) })), { p: '/privacy/', i: [] }];
  fs.writeFileSync('src/worker/generated.mjs', `// build.mjs가 만든 파일\nexport const STATIC_PATHS = ${JSON.stringify(SP)};\nexport const BUILD_DATE = '${today}';\nexport const LLMS_BASE = ${JSON.stringify(LLMS)};\n`);
  await build({ entryPoints: ['src/worker/worker.mjs'], bundle: true, format: 'esm', target: 'es2022', minify: false, outfile: path.join(OUT, '_worker.js'), define: { 'process.env.SITE_URL': JSON.stringify(SITE.url) }, logLevel: 'warning' });
}

// 점검
const sum = PROJECTS.reduce((a, p) => a + p.amount, 0);
console.log(`${OUT}: 페이지 ${all.length}쪽, 실적 ${stats.total}건(발주처 ${stats.clients.length}곳, ${stats.regions}개 지역, 합계 ${(sum / 1e8).toFixed(1)}억), 글 ${POSTS.length}편, 주소 ${SITE.url}`);
for (const p of seoPages) { if (p.title.length > 48 || p.desc.length < 60 || p.desc.length > 170) console.log('  문구 길이 확인:', p.path, p.title.length, p.desc.length); }
