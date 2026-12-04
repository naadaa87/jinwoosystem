// 진우시스템 홈페이지 Worker (Cloudflare Pages 고급 모드, dist/_worker.js 로 묶여 나간다)
// 하는 일: 견적 문의 접수, 관리자 API, 방문 통계, 실적·기술자료 서버 렌더링, 검색엔진 인증 태그 넣기
// 바인딩: DB(D1, 필수) · MAILER(알림 메일 Worker, 선택) · 변수 NOTIFY_EMAILS, ADMIN_SETUP_KEY(선택)
import { PROJECTS } from '../data/projects.mjs';
import { POSTS } from '../data/posts.mjs';
import { SITE } from '../data/company.mjs';
import { renderProjectsPage, renderInsightsIndex, renderPost, sortPosts } from '../lib/render.mjs';
import { esc } from '../lib/util.mjs';
import { STATIC_PATHS, BUILD_DATE, LLMS_BASE } from './generated.mjs';
import { tldrOf } from '../lib/render.mjs';

const SEED_REV = '2'; // 기본 글이 늘어나면 올린다. 이미 있는 글(관리자가 고친 글)은 덮어쓰지 않는다.
const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const bad = (m, s = 400) => J({ error: m }, s);
const kst = (t = Date.now()) => new Date(t + 9 * 3600e3);
const today = (t) => kst(t).toISOString().slice(0, 10);
const nowIso = () => kst().toISOString().slice(0, 19).replace('T', ' ');
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const enc = new TextEncoder();
async function sha(s) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(s))).slice(0, 22); }
async function pbkdf(pw, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode(msg))).replace(/[+/=]/g, '');
}
const rnd = (n = 24) => b64(crypto.getRandomValues(new Uint8Array(n))).replace(/[+/=]/g, '');

// ───────── DB
let ready = null;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, created TEXT, company TEXT, name TEXT, phone TEXT, email TEXT, site TEXT, location TEXT, works TEXT, schedule TEXT, kind TEXT, message TEXT, status TEXT DEFAULT 'new', memo TEXT DEFAULT '', updated TEXT)`,
  `CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, no INTEGER, client TEXT, name TEXT, amount INTEGER, start TEXT, "end" TEXT, use TEXT, region TEXT, works TEXT, featured INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, photo TEXT DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS posts (slug TEXT PRIMARY KEY, title TEXT, summary TEXT, body TEXT, cat TEXT, date TEXT, published INTEGER DEFAULT 1, updated TEXT)`,
  `CREATE TABLE IF NOT EXISTS stats (day TEXT, k TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(day, k))`,
  `CREATE TABLE IF NOT EXISTS uniq (day TEXT, vid TEXT, PRIMARY KEY(day, vid))`,
];
const insProject = (db, p) => db.prepare(`INSERT OR REPLACE INTO projects (id,no,client,name,amount,start,"end",use,region,works,featured,hidden,photo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
  .bind(p.id, p.no || 0, p.client, p.name, p.amount || 0, p.start, p.end, p.use, p.region || '', p.works || '', p.featured ? 1 : 0, p.hidden ? 1 : 0, p.photo || '');
const tl = p => (Array.isArray(p.tldr) ? p.tldr.join('\n') : String(p.tldr || ''));
const insPost = (db, p, mode = 'REPLACE') => db.prepare(`INSERT OR ${mode} INTO posts (slug,title,summary,body,cat,date,published,updated,tldr) VALUES (?,?,?,?,?,?,?,?,?)`)
  .bind(p.slug, p.title, p.summary || '', p.body || '', p.cat || '기술자료', p.date, p.published === 0 ? 0 : 1, p.updated || p.date, tl(p));
const MIGRATIONS = [`ALTER TABLE posts ADD COLUMN tldr TEXT DEFAULT ''`, `ALTER TABLE inquiries ADD COLUMN role TEXT DEFAULT ''`];
async function init(env) {
  if (!env.DB) return false;
  if (!ready) ready = (async () => {
    await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
    for (const m of MIGRATIONS) { try { await env.DB.prepare(m).run(); } catch (e) { /* 이미 있는 열 */ } }
    const s = await env.DB.prepare(`SELECT v FROM settings WHERE k='seeded'`).first();
    if (!s) {
      await env.DB.batch([...PROJECTS.map(p => insProject(env.DB, p)), ...POSTS.map(p => insPost(env.DB, p)),
        env.DB.prepare(`INSERT OR REPLACE INTO settings (k,v) VALUES ('seeded',?)`).bind(SEED_REV)]);
    } else if (s.v !== SEED_REV) {
      await env.DB.batch([...POSTS.map(p => insPost(env.DB, p, 'IGNORE')),
        ...POSTS.map(p => env.DB.prepare(`UPDATE posts SET tldr=? WHERE slug=? AND (tldr IS NULL OR tldr='')`).bind(tl(p), p.slug)),
        env.DB.prepare(`INSERT OR REPLACE INTO settings (k,v) VALUES ('seeded',?)`).bind(SEED_REV)]);
    }
    await env.DB.batch([env.DB.prepare(`INSERT OR IGNORE INTO settings (k,v) VALUES ('secret',?)`).bind(rnd(32)),
      env.DB.prepare(`INSERT OR IGNORE INTO settings (k,v) VALUES ('indexnow_key',?)`).bind([...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''))]);
    return true;
  })().catch(e => { ready = null; throw e; });
  return ready;
}
const getSet = async (env, keys) => { const r = await env.DB.prepare(`SELECT k,v FROM settings WHERE k IN (${keys.map(() => '?').join(',')})`).bind(...keys).all(); const o = {}; r.results.forEach(x => o[x.k] = x.v); return o; };
const putSet = (env, k, v) => env.DB.prepare(`INSERT OR REPLACE INTO settings (k,v) VALUES (?,?)`).bind(k, String(v ?? ''));
const bump = (env, day, k, n = 1) => env.DB.prepare(`INSERT INTO stats (day,k,n) VALUES (?,?,?) ON CONFLICT(day,k) DO UPDATE SET n=n+excluded.n`).bind(day, k, n);
const allProjects = async env => (await env.DB.prepare(`SELECT * FROM projects`).all()).results;
const allPosts = async env => (await env.DB.prepare(`SELECT * FROM posts`).all()).results;

// ───────── 관리자 인증
const cookie = (req, name) => (req.headers.get('cookie') || '').split(/;\s*/).map(c => c.split('=')).find(c => c[0] === name)?.[1] || '';
async function authed(req, env) {
  const [exp, sig] = cookie(req, 'jw_s').split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  const { secret } = await getSet(env, ['secret']);
  return !!secret && sig === await hmac(secret, 'admin.' + exp);
}
async function session(env) {
  const { secret } = await getSet(env, ['secret']); const exp = Date.now() + 12 * 3600e3;
  return `jw_s=${exp}.${await hmac(secret, 'admin.' + exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`;
}
const sameOrigin = req => { const o = req.headers.get('origin'); return !o || o === new URL(req.url).origin; };
const ipKey = async req => sha((req.headers.get('cf-connecting-ip') || '0') + today());

// ───────── 알림 메일 (MAILER 바인딩이 있을 때만)
async function notify(env, subject, rows, link) {
  if (!env.MAILER) return;
  const set = await getSet(env, ['notify_emails']);
  const to = (set.notify_emails || env.NOTIFY_EMAILS || '').split(/[,\s]+/).filter(x => /@/.test(x));
  if (!to.length) return;
  const html = `<table style="border-collapse:collapse;font:14px sans-serif">${rows.map(([k, v]) => `<tr><th style="text-align:left;padding:6px 14px 6px 0;color:#666;vertical-align:top">${esc(k)}</th><td style="padding:6px 0">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table><p><a href="${link}">관리자 화면 열기</a></p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\n' + link;
  try { const r = await env.MAILER.fetch('https://mailer/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to, subject, html, text }) });
    await putSet(env, 'mail_last', `${nowIso()} ${r.ok ? '보냄' : '실패 ' + r.status} (${to.length}곳)`).run();
  } catch (e) { await putSet(env, 'mail_last', `${nowIso()} 실패: ${String(e.message).slice(0, 80)}`).run(); }
}

// ───────── 방문 통계
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|scrapy|yeti|daumoa|facebookexternalhit|whatsapp|kakaotalk-scrap/i;
function source(ref, utm, host) {
  if (utm) return 'utm:' + utm.slice(0, 30).replace(/[^\w.-]/g, '');
  if (!ref) return 'direct';
  let h = ''; try { h = new URL(ref).hostname; } catch (e) { return 'other'; }
  if (h === host) return '';
  if (/chatgpt|openai|perplexity|claude\.ai|gemini\.google|copilot\.microsoft|wrtn|you\.com/.test(h)) return 'ai';
  if (/map\.naver|m\.place\.naver|place\.naver/.test(h)) return 'navermap';
  if (/naver\./.test(h)) return 'naver';
  if (/google\./.test(h)) return 'google';
  if (/daum\.net|kakao\.com/.test(h)) return 'daum';
  if (/bing\.com/.test(h)) return 'bing';
  return 'other';
}
async function track(req, env, ctx) {
  if (BOT.test(req.headers.get('user-agent') || '') || !sameOrigin(req)) return new Response(null, { status: 204 });
  let d; try { d = JSON.parse(await req.text()); } catch (e) { return new Response(null, { status: 204 }); }
  const day = today(), path = String(d.p || '/').slice(0, 80).replace(/[^\w\-/.]/g, '');
  const q = [];
  if (d.e) q.push(bump(env, day, 'ev:' + String(d.e).slice(0, 20).replace(/[^\w]/g, '')));
  else {
    q.push(bump(env, day, 'pv'), bump(env, day, 'pv:' + path), bump(env, day, d.m ? 'dev:m' : 'dev:d'));
    if (d.f) { const s = source(String(d.r || ''), String(d.u || ''), new URL(req.url).hostname); if (s) q.push(bump(env, day, 'src:' + s)); }
    const vid = String(d.v || '').slice(0, 40).replace(/[^\w]/g, '');
    if (vid) { const r = await env.DB.prepare(`INSERT OR IGNORE INTO uniq (day,vid) VALUES (?,?)`).bind(day, vid).run(); if (r.meta.changes) q.push(bump(env, day, 'uv')); }
  }
  const tot = await env.DB.prepare(`SELECT n FROM stats WHERE day=? AND k='pv'`).bind(day).first();
  if (!tot || tot.n < 30000) ctx.waitUntil(env.DB.batch(q));
  return new Response(null, { status: 204 });
}

// ───────── 견적 문의
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
async function inquiry(req, env, ctx) {
  if (!sameOrigin(req)) return bad('잘못된 요청입니다.', 403);
  let d; try { d = await req.json(); } catch (e) { return bad('내용을 읽지 못했습니다.'); }
  if (d.website) return J({ ok: true, id: 'Q000000-0000' }); // 스팸 방지 숨은 칸
  const r = { company: clip(d.company, 60), name: clip(d.name, 30), phone: clip(d.phone, 20), email: clip(d.email, 80), site: clip(d.site, 80), location: clip(d.location, 60),
    works: (Array.isArray(d.works) ? d.works : []).map(w => clip(w, 20)).slice(0, 8).join(', '), schedule: clip(d.schedule, 40), kind: clip(d.kind, 30) || '견적 요청', message: clip(d.message, 2000), role: clip(d.role, 20).replace(/[^a-z]/g, '') };
  if (!r.company || !r.name || !/^[0-9+\-() ]{8,20}$/.test(r.phone)) return bad('회사명, 담당자 성함, 연락처를 확인해 주세요.');
  if (r.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email)) return bad('이메일 주소 형식을 확인해 주세요.');
  const day = today(), ik = 'lim:inq:' + await ipKey(req);
  const lim = await env.DB.prepare(`SELECT n FROM stats WHERE day=? AND k=?`).bind(day, ik).first();
  if (lim && lim.n >= 10) return bad('오늘은 더 접수할 수 없습니다. 전화 ' + SITE.tel + '로 연락해 주세요.', 429);
  const dup = await env.DB.prepare(`SELECT id FROM inquiries WHERE phone=? AND message=? AND created > ?`).bind(r.phone, r.message, kst(Date.now() - 600e3).toISOString().slice(0, 19).replace('T', ' ')).first();
  if (dup) return J({ ok: true, id: dup.id });
  const id = 'Q' + day.slice(2).replace(/-/g, '') + '-' + String(Math.floor(1000 + Math.random() * 9000));
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO inquiries (id,created,company,name,phone,email,site,location,works,schedule,kind,message,status,memo,updated,role) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'new','',?,?)`)
      .bind(id, nowIso(), r.company, r.name, r.phone, r.email, r.site, r.location, r.works, r.schedule, r.kind, r.message, nowIso(), r.role),
    bump(env, day, ik), bump(env, day, 'inq')]);
  ctx.waitUntil(notify(env, `[진우시스템] 새 ${r.kind}: ${r.company} ${r.name}`, [['접수번호', id], ['종류', r.kind], ['거래처 구분', ROLE[r.role] || '—'], ['회사', r.company], ['담당자', r.name], ['연락처', r.phone], ['이메일', r.email], ['현장', r.site], ['위치', r.location], ['공사', r.works], ['착수 시기', r.schedule], ['내용', r.message]], new URL('/admin/#inquiries', req.url).href));
  return J({ ok: true, id });
}

// ───────── 관리자 API
const PUB_SET = ['naver_verify', 'google_verify', 'bing_verify', 'daum_verify', 'ga4', 'naver_wa', 'notice', 'notify_emails'];
const ROLE = { contractors: '건설사 구매·공무팀', architects: '설계사무소·CM', owners: '시행사·건축주', public: '공공기관·학교', etc: '기타' };

// ───────── IndexNow (네이버·빙 등에 바뀐 주소를 바로 알림)
const siteHost = () => new URL(SITE.url).hostname;
async function indexnow(env, req, paths) {
  if (new URL(req.url).hostname !== siteHost()) return { skipped: '운영 주소가 아니어서 보내지 않았습니다.' };
  const { indexnow_key: key } = await getSet(env, ['indexnow_key']);
  const urlList = [...new Set(paths)].slice(0, 1000).map(p => SITE.url + p);
  let res; try { const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: siteHost(), key, keyLocation: `${SITE.url}/${key}.txt`, urlList }) }); res = `${r.status}`; }
  catch (e) { res = '실패: ' + String(e.message).slice(0, 60); }
  await putSet(env, 'indexnow_last', `${nowIso()} · ${urlList.length}개 주소 · 응답 ${res}`).run();
  return { sent: urlList.length, res };
}
const allUrls = async env => ['/', ...STATIC_PATHS.map(x => x.p || x), '/projects/', '/insights/', ...sortPosts(await allPosts(env)).map(p => `/insights/${p.slug}/`)];
async function admin(req, env, ctx, path) {
  const m = req.method;
  if (m !== 'GET' && !sameOrigin(req)) return bad('잘못된 요청입니다.', 403);
  const body = async () => { try { return await req.json(); } catch (e) { return {}; } };
  const set0 = await getSet(env, ['admin_hash']);
  if (path === 'status') return J({ setup: !set0.admin_hash, authed: set0.admin_hash ? await authed(req, env) : false, needKey: !!env.ADMIN_SETUP_KEY, mailer: !!env.MAILER });
  if (path === 'setup' && m === 'POST') {
    if (set0.admin_hash) return bad('이미 비밀번호가 설정돼 있습니다.', 409);
    const d = await body();
    if (env.ADMIN_SETUP_KEY && d.key !== env.ADMIN_SETUP_KEY) return bad('설정 키가 맞지 않습니다.', 403);
    if (String(d.password || '').length < 10) return bad('비밀번호는 10자 이상으로 정해 주세요.');
    const salt = rnd(16); await putSet(env, 'admin_hash', salt + ':' + await pbkdf(d.password, salt)).run();
    return J({ ok: true }, 200, { 'set-cookie': await session(env) });
  }
  if (path === 'login' && m === 'POST') {
    const day = today(), lk = 'lim:login:' + await ipKey(req);
    const lim = await env.DB.prepare(`SELECT n FROM stats WHERE day=? AND k=?`).bind(day, lk).first();
    if (lim && lim.n >= 15) return bad('로그인 시도가 너무 많습니다. 내일 다시 시도해 주세요.', 429);
    const d = await body(); const [salt, hash] = (set0.admin_hash || ':').split(':');
    if (!hash || hash !== await pbkdf(String(d.password || ''), salt)) { await bump(env, day, lk).run(); return bad('비밀번호가 맞지 않습니다.', 401); }
    return J({ ok: true }, 200, { 'set-cookie': await session(env) });
  }
  if (path === 'logout') return J({ ok: true }, 200, { 'set-cookie': 'jw_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
  if (!(await authed(req, env))) return bad('로그인이 필요합니다.', 401);

  if (path === 'dashboard') {
    await env.DB.batch([ // 보관 기간이 지난 자료 지우기 (개인정보처리방침: 문의 3년, 방문 번호 180일)
      env.DB.prepare(`DELETE FROM inquiries WHERE created < ?`).bind(kst(Date.now() - 3 * 365 * 86400e3).toISOString().slice(0, 10)),
      env.DB.prepare(`DELETE FROM uniq WHERE day < ?`).bind(today(Date.now() - 180 * 86400e3)),
      env.DB.prepare(`DELETE FROM stats WHERE k LIKE 'lim:%' AND day < ?`).bind(today(Date.now() - 2 * 86400e3))]);
    const by = (await env.DB.prepare(`SELECT status, COUNT(*) n FROM inquiries GROUP BY status`).all()).results;
    const recent = (await env.DB.prepare(`SELECT id,created,company,name,kind,status FROM inquiries ORDER BY created DESC LIMIT 6`).all()).results;
    const d7 = today(Date.now() - 6 * 86400e3);
    const wk = (await env.DB.prepare(`SELECT k, SUM(n) n FROM stats WHERE day>=? AND k IN ('pv','uv','inq','ev:tel') GROUP BY k`).bind(d7).all()).results;
    const c = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM projects WHERE hidden=0) p, (SELECT COUNT(*) FROM posts WHERE published=1) s`).first();
    return J({ by, recent, week: Object.fromEntries(wk.map(x => [x.k, x.n])), projects: c.p, posts: c.s, build: BUILD_DATE });
  }
  if (path === 'inquiries') {
    if (m === 'GET') return J({ list: (await env.DB.prepare(`SELECT * FROM inquiries ORDER BY created DESC LIMIT 1000`).all()).results });
    const d = await body();
    if (m === 'PATCH') { if (!['new', 'review', 'quoted', 'won', 'closed'].includes(d.status)) return bad('상태 값이 맞지 않습니다.');
      await env.DB.prepare(`UPDATE inquiries SET status=?, memo=?, updated=? WHERE id=?`).bind(d.status, clip(d.memo, 2000), nowIso(), d.id).run(); return J({ ok: true }); }
    if (m === 'DELETE') { await env.DB.prepare(`DELETE FROM inquiries WHERE id=?`).bind(d.id).run(); return J({ ok: true }); }
  }
  if (path === 'projects') {
    if (m === 'GET') return J({ list: await allProjects(env) });
    const d = await body();
    if (m === 'POST') {
      const p = { id: clip(d.id, 20) || 'n' + Date.now().toString(36), no: +d.no || 0, client: clip(d.client, 40), name: clip(d.name, 100), amount: Math.max(0, Math.round(+d.amount || 0)), start: clip(d.start, 7), end: clip(d.end, 7), use: clip(d.use, 1), region: clip(d.region, 10), works: clip(d.works, 40), featured: d.featured ? 1 : 0, hidden: d.hidden ? 1 : 0, photo: clip(d.photo, 200) };
      if (!p.client || !p.name || !/^\d{4}\.\d{2}$/.test(p.start) || !/^\d{4}\.\d{2}$/.test(p.end) || !'AMCEPF'.includes(p.use) || p.use.length !== 1) return bad('발주처, 공사명, 기간(2026.01 형식), 용도를 확인해 주세요.');
      await insProject(env.DB, p).run(); ctx.waitUntil(indexnow(env, req, ['/projects/']).catch(() => {})); return J({ ok: true, item: p });
    }
    if (m === 'DELETE') { await env.DB.prepare(`DELETE FROM projects WHERE id=?`).bind(d.id).run(); return J({ ok: true }); }
    if (m === 'PUT' && d.reset) { await env.DB.batch([env.DB.prepare(`DELETE FROM projects`), ...PROJECTS.map(p => insProject(env.DB, p))]); return J({ ok: true }); }
  }
  if (path === 'posts') {
    if (m === 'GET') return J({ list: (await allPosts(env)).sort((a, b) => b.date.localeCompare(a.date)) });
    const d = await body();
    if (m === 'POST') {
      const slug = clip(d.slug, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
      const p = { slug, title: clip(d.title, 90), summary: clip(d.summary, 200), body: clip(d.body, 30000), cat: clip(d.cat, 20) || '기술자료', date: /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : today(), published: d.published ? 1 : 0, updated: today(), tldr: String(d.tldr || '').split('\n').map(x => clip(x, 200)).filter(Boolean).slice(0, 6).join('\n') };
      if (!slug || !p.title || !p.body) return bad('주소(영문), 제목, 본문을 적어 주세요.');
      if (d.orig && d.orig !== slug) await env.DB.prepare(`DELETE FROM posts WHERE slug=?`).bind(d.orig).run();
      await insPost(env.DB, p).run(); if (p.published) ctx.waitUntil(indexnow(env, req, [`/insights/${slug}/`, '/insights/']).catch(() => {})); return J({ ok: true, item: p });
    }
    if (m === 'DELETE') { await env.DB.prepare(`DELETE FROM posts WHERE slug=?`).bind(d.slug).run(); return J({ ok: true }); }
  }
  if (path === 'settings') {
    if (m === 'GET') return J({ set: await getSet(env, [...PUB_SET, 'mail_last', 'indexnow_key', 'indexnow_last']), envEmails: env.NOTIFY_EMAILS || '', mailer: !!env.MAILER, host: new URL(req.url).hostname, siteHost: siteHost() });
    const d = await body();
    await env.DB.batch(PUB_SET.filter(k => k in d).map(k => putSet(env, k, clip(d[k], k === 'notice' ? 200 : 300).replace(/[<>"]/g, ''))));
    return J({ ok: true });
  }
  if (path === 'indexnow' && m === 'POST') { const r = await indexnow(env, req, await allUrls(env)); return J({ ok: true, ...r, last: (await getSet(env, ['indexnow_last'])).indexnow_last || '' }); }
  if (path === 'mailtest' && m === 'POST') { await notify(env, '[진우시스템] 알림 메일 테스트', [['안내', '관리자 화면에서 보낸 테스트 메일입니다.']], new URL('/admin/', req.url).href); return J({ ok: true, last: (await getSet(env, ['mail_last'])).mail_last || 'MAILER 바인딩이 없습니다.' }); }
  if (path === 'password' && m === 'POST') {
    const d = await body(); const [salt, hash] = set0.admin_hash.split(':');
    if (hash !== await pbkdf(String(d.current || ''), salt)) return bad('현재 비밀번호가 맞지 않습니다.', 401);
    if (String(d.next || '').length < 10) return bad('새 비밀번호는 10자 이상으로 정해 주세요.');
    const s2 = rnd(16); await env.DB.batch([putSet(env, 'admin_hash', s2 + ':' + await pbkdf(d.next, s2)), putSet(env, 'secret', rnd(32))]);
    return J({ ok: true }, 200, { 'set-cookie': await session(env) });
  }
  if (path === 'kpi') {
    const u = new URL(req.url), days = Math.min(366, Math.max(1, +u.searchParams.get('days') || 30));
    const from = today(Date.now() - (days - 1) * 86400e3), prev = today(Date.now() - (2 * days - 1) * 86400e3);
    const rows = (await env.DB.prepare(`SELECT day,k,n FROM stats WHERE day>=? AND k NOT LIKE 'lim:%'`).bind(prev).all()).results;
    const tot = {}, old = {}, daily = {};
    for (const r of rows) { if (r.day >= from) { tot[r.k] = (tot[r.k] || 0) + r.n; if (['pv', 'uv', 'inq'].includes(r.k)) (daily[r.day] = daily[r.day] || {})[r.k] = r.n; } else old[r.k] = (old[r.k] || 0) + r.n; }
    const pick = pre => Object.entries(tot).filter(([k]) => k.startsWith(pre)).map(([k, n]) => [k.slice(pre.length), n]).sort((a, b) => b[1] - a[1]);
    const series = []; for (let i = days - 1; i >= 0; i--) { const d = today(Date.now() - i * 86400e3); series.push({ d, pv: daily[d]?.pv || 0, uv: daily[d]?.uv || 0, inq: daily[d]?.inq || 0 }); }
    return J({ days, tot, old, series, pages: pick('pv:').slice(0, 15), sources: pick('src:'), events: pick('ev:'), devices: pick('dev:') });
  }
  return bad('없는 기능입니다.', 404);
}

// ───────── HTML에 인증 태그·공지 넣기
async function decorate(res, env) {
  if (!env.DB || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  let s; try { s = await getSet(env, PUB_SET); } catch (e) { return res; }
  const v = [s.naver_verify && `<meta name="naver-site-verification" content="${esc(s.naver_verify)}">`, s.google_verify && `<meta name="google-site-verification" content="${esc(s.google_verify)}">`, s.bing_verify && `<meta name="msvalidate.01" content="${esc(s.bing_verify)}">`,
    s.ga4 && /^G-[A-Z0-9]+$/.test(s.ga4) && `<script async src="https://www.googletagmanager.com/gtag/js?id=${s.ga4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${s.ga4}')</script>`,
    s.naver_wa && /^[\w-]+$/.test(s.naver_wa) && `<script src="https://wcs.naver.net/wcslog.js" defer></script><script>window.addEventListener('load',function(){if(window.wcs){window.wcs_add={wa:'${s.naver_wa}'};wcs_do()}})</script>`].filter(Boolean).join('\n');
  if (!v && !s.notice) return res;
  let html = await res.text();
  if (v) html = html.replace('<!--verify-->', v);
  if (s.notice) html = html.replace('<!--notice-->', `<p class="notice">${esc(s.notice)}</p>`);
  const h = new Headers(res.headers); h.delete('content-length'); h.delete('etag');
  return new Response(html, { status: res.status, headers: h });
}
const page = (html, s = 200) => new Response(html, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });

async function sitemap(env, origin) {
  const posts = sortPosts(await allPosts(env));
  const u = [...STATIC_PATHS.map(x => [x.p, BUILD_DATE, x.i || []]), ['/projects/', today(), []], ['/insights/', posts[0]?.updated || BUILD_DATE, []], ...posts.map(p => [`/insights/${p.slug}/`, p.updated || p.date, []])];
  const img = i => i.map(([src, t]) => `<image:image><image:loc>${SITE.url}${src}</image:loc><image:title>${esc(t)}</image:title></image:image>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${u.map(([p, d, i]) => `<url><loc>${SITE.url}${p}</loc><lastmod>${d}</lastmod>${img(i)}</url>`).join('\n')}\n</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
async function rss(env) {
  const posts = sortPosts(await allPosts(env)).slice(0, 30);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(SITE.name)} 기술자료</title><link>${SITE.url}/insights/</link><description>커튼월·창호 공사 실무 자료</description><language>ko</language>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE.url}/insights/${p.slug}/</link><guid>${SITE.url}/insights/${p.slug}/</guid><pubDate>${new Date(p.date + 'T09:00:00+09:00').toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`).join('\n')}\n</channel></rss>`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (p.startsWith('/api/')) {
        if (!env.DB) return bad('데이터베이스(D1)가 연결되지 않았습니다. Pages 설정에서 DB 바인딩을 확인해 주세요.', 503);
        await init(env);
        if (p === '/api/t' && req.method === 'POST') return track(req, env, ctx);
        if (p === '/api/inquiry' && req.method === 'POST') return inquiry(req, env, ctx);
        if (p.startsWith('/api/admin/')) return admin(req, env, ctx, p.slice(11));
        return bad('없는 주소입니다.', 404);
      }
      if (req.method === 'GET' && env.DB) {
        let m, out = null;
        try {
          if (p === '/projects/') { await init(env); out = page(renderProjectsPage(await allProjects(env))); }
          else if (p === '/insights/') { await init(env); out = page(renderInsightsIndex(await allPosts(env))); }
          else if ((m = p.match(/^\/insights\/([a-z0-9-]+)\/$/))) { await init(env); const posts = await allPosts(env); const post = posts.find(x => x.slug === m[1] && x.published); if (post) out = page(renderPost(post, posts)); else { const nf = await env.ASSETS.fetch(new Request(new URL('/404.html', req.url))); return new Response(nf.body, { status: 404, headers: nf.headers }); } }
          else if (p === '/sitemap.xml') { await init(env); return sitemap(env); }
          else if (p === '/rss.xml') { await init(env); return rss(env); }
          else if (p === '/robots.txt') { await init(env); const { daum_verify: dv } = await getSet(env, ['daum_verify']); return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${SITE.url}/sitemap.xml\n${dv && /^[\w-]+$/.test(dv) ? `\n#DaumWebMasterTool:${dv}\n` : ''}`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } }); }
          else if ((m = p.match(/^\/([a-f0-9]{32})\.txt$/))) { await init(env); const { indexnow_key: k } = await getSet(env, ['indexnow_key']); if (k === m[1]) return new Response(k, { headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
          else if (p === '/llms-full.txt') { await init(env); const posts = sortPosts(await allPosts(env)); return new Response(LLMS_BASE + '\n\n# 기술자료 전문\n\n' + posts.map(x => `## ${x.title}\n주소: ${SITE.url}/insights/${x.slug}/\n분류: ${x.cat} · 작성 ${x.date}\n\n${x.summary}\n${tldrOf(x).length ? '\n핵심 요약:\n' + tldrOf(x).map(t => '- ' + t).join('\n') + '\n' : ''}\n${x.body}`).join('\n\n---\n\n'), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } }); }
        } catch (e) { out = null; console.log('ssr 실패, 정적 파일로 대신함:', e.message); }
        if (out) return decorate(out, env);
      }
      let res = await env.ASSETS.fetch(req);
      if (p.startsWith('/admin')) { res = new Response(res.body, res); res.headers.set('x-robots-tag', 'noindex, nofollow'); res.headers.set('cache-control', 'no-store'); return res; }
      if (url.hostname.endsWith('.pages.dev') && SITE.url.indexOf(url.hostname) < 0) { res = new Response(res.body, res); res.headers.set('x-robots-tag', 'noindex'); }
      return decorate(res, env);
    } catch (e) {
      console.log('오류:', e.stack || e.message);
      if (p.startsWith('/api/')) return bad('처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 500);
      return env.ASSETS.fetch(req);
    }
  },
};
