// 관리자 화면. 미리보기(서버 없음)에서는 예시 자료로 화면만 움직인다.
import { esc, md } from '../lib/util.mjs';

const PREVIEW = !!window.__PREVIEW;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const USES = { A: '공동주택', M: '주상복합·오피스텔', C: '상업·업무시설', E: '교육시설', P: '공공·의료·문화시설', F: '공장·산업시설' };
const ROLE = { contractors: '건설사', architects: '설계사무소·CM', owners: '시행사·건축주', public: '공공·학교', etc: '기타' };
const ST = { new: '새 문의', review: '검토 중', quoted: '견적 발송', won: '수주', closed: '종결' };
const fmt = n => (+n || 0).toLocaleString('ko-KR');
const eok = n => (n / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '억';
const SRC = { direct: '주소 입력·즐겨찾기', naver: '네이버 검색', navermap: '네이버 지도', google: '구글 검색', daum: '다음·카카오', bing: '빙', ai: 'AI 검색(ChatGPT 등)', other: '그 밖의 사이트' };
const EVN = { tel: '전화 걸기', map: '지도 열기', inquiry: '문의 보내기' };
let S = { tab: 'dashboard', mailer: false };

// ───────── 서버 연결 (미리보기에서는 흉내)
let mock = null;
async function seedMock() {
  const d = await fetch(window.__SEED || 'seed.json').then(r => r.json());
  const day = i => new Date(Date.now() - i * 864e5 + 9 * 36e5).toISOString().slice(0, 10);
  mock = { ...d, set: { notice: '' }, inq: [
    { id: 'Q261202-4821', created: day(1) + ' 14:12:05', company: '(예시) ○○종합건설', name: '김담당', phone: '010-0000-0000', email: 'sample@example.com', site: '△△지구 공동주택 신축공사', location: '경기 평택시', works: '알루미늄 창호, 커튼월', schedule: '2027년 4월', role: 'contractors', kind: '견적 요청', message: '부대시설과 근린생활시설 AL창호 견적 요청드립니다. 도면과 공내역서 전달 방법 안내 부탁드립니다.', status: 'new', memo: '' },
    { id: 'Q261130-1934', created: day(3) + ' 09:40:31', company: '(예시) □□건설', name: '이과장', phone: '010-0000-0000', email: '', site: '◇◇ 주상복합', location: '광주', works: '커튼월', schedule: '2027년 상반기', kind: '협력업체 등록 서류 요청', message: '협력업체 등록용 지명원과 인증서 사본 부탁드립니다.', status: 'review', memo: '지명원 PDF 발송 예정' },
    { id: 'Q261121-7350', created: day(12) + ' 16:02:11', company: '(예시) ☆☆건축사사무소', name: '박실장', phone: '010-0000-0000', email: '', site: '', location: '전남 나주시', works: '방풍실·유리도어', schedule: '', kind: '기술 상담', message: '방풍실 프레임 단면과 유리 사양 상담 원합니다.', status: 'quoted', memo: '11/24 견적서 발송' }],
    stats: Array.from({ length: 60 }, (_, i) => { const w = new Date(Date.now() - i * 864e5).getDay(); const b = (w === 0 || w === 6) ? 6 : 22; return { d: day(i), pv: Math.round(b * 2.6 + (i * 7) % 13), uv: b + (i * 5) % 9, inq: i % 9 === 1 ? 1 : 0 }; }) };
}
async function mockApi(m, p, b) {
  if (!mock) await seedMock();
  const ok = d => d;
  if (p === 'status') return ok({ setup: false, authed: true, mailer: false });
  if (p === 'dashboard') { const by = {}; mock.inq.forEach(q => by[q.status] = (by[q.status] || 0) + 1); const w = mock.stats.slice(0, 7); const sum = k => w.reduce((a, x) => a + x[k], 0);
    return ok({ by: Object.entries(by).map(([status, n]) => ({ status, n })), recent: mock.inq.slice(0, 6), week: { pv: sum('pv'), uv: sum('uv'), inq: sum('inq'), 'ev:tel': 9 }, projects: mock.projects.filter(x => !x.hidden).length, posts: mock.posts.length, build: '미리보기' }); }
  if (p === 'inquiries') { if (m === 'PATCH') Object.assign(mock.inq.find(x => x.id === b.id), { status: b.status, memo: b.memo }); if (m === 'DELETE') mock.inq = mock.inq.filter(x => x.id !== b.id); return ok({ list: mock.inq }); }
  if (p === 'projects') { if (m === 'POST') { const id = b.id || 'n' + Date.now(); const i = mock.projects.findIndex(x => x.id === id); const it = { ...b, id }; i < 0 ? mock.projects.push(it) : mock.projects[i] = it; } if (m === 'DELETE') mock.projects = mock.projects.filter(x => x.id !== b.id); return ok({ list: mock.projects }); }
  if (p === 'posts') { if (m === 'POST') { mock.posts = mock.posts.filter(x => x.slug !== (b.orig || b.slug)); mock.posts.unshift({ ...b, published: b.published ? 1 : 0 }); } if (m === 'DELETE') mock.posts = mock.posts.filter(x => x.slug !== b.slug); return ok({ list: mock.posts }); }
  if (p === 'settings') { if (m === 'POST') Object.assign(mock.set, b); return ok({ set: mock.set, envEmails: '', mailer: false }); }
  if (p.startsWith('kpi')) { const days = +(p.split('days=')[1] || 30); const cur = mock.stats.slice(0, Math.min(days, 60)), old = mock.stats.slice(days, days * 2); const sum = (a, k) => a.reduce((x, y) => x + y[k], 0);
    const tot = { pv: sum(cur, 'pv'), uv: sum(cur, 'uv'), inq: sum(cur, 'inq'), 'ev:tel': Math.round(sum(cur, 'uv') / 14), 'ev:map': Math.round(sum(cur, 'uv') / 30) };
    return ok({ days, tot, old: { pv: sum(old, 'pv'), uv: sum(old, 'uv'), inq: sum(old, 'inq') }, series: [...cur].reverse(), pages: [['/', .34], ['/projects/', .2], ['/business/curtain-wall/', .11], ['/company/', .09], ['/contact/', .08], ['/certifications/', .06], ['/insights/curtain-wall-types/', .05]].map(([k, r]) => [k, Math.round(tot.pv * r)]),
      sources: [['naver', .38], ['google', .22], ['direct', .2], ['ai', .08], ['navermap', .06], ['other', .06]].map(([k, r]) => [k, Math.round(tot.uv * r)]), events: [['tel', tot['ev:tel']], ['map', tot['ev:map']], ['inquiry', tot.inq]], devices: [['d', Math.round(tot.pv * .62)], ['m', Math.round(tot.pv * .38)]] }); }
  return ok({ ok: true, last: '미리보기에서는 메일을 보내지 않습니다.' });
}
async function api(m, p, b) {
  if (PREVIEW) return mockApi(m, p, b);
  const r = await fetch('/api/admin/' + p, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined, credentials: 'same-origin' });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && p !== 'login' && p !== 'password') { boot(); throw new Error('로그인이 필요합니다.'); }
  if (!r.ok) throw new Error(j.error || '처리하지 못했습니다.');
  return j;
}
const say = (el, t, c = '') => { el.textContent = t; el.className = 'msg ' + c; };
// 두 번 눌러야 지워지는 단추
function arm(btn, fn) { btn.addEventListener('click', () => { if (btn.classList.contains('arm')) return fn(); btn.classList.add('arm'); const t = btn.textContent; btn.textContent = '한 번 더 누르면 지웁니다'; setTimeout(() => { btn.classList.remove('arm'); btn.textContent = t; }, 4000); }); }
function download(name, text) {
  if (PREVIEW) return navigator.clipboard?.writeText(text).then(() => alertBar('미리보기에서는 파일 저장 대신 내용을 복사했습니다. 엑셀에 붙여 넣어 보세요.'), () => alertBar('미리보기에서는 파일을 저장할 수 없습니다.'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })); a.download = name; a.click();
}
const csv = rows => rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
function alertBar(t) { const b = $('#flash'); b.textContent = t; b.hidden = false; clearTimeout(alertBar.t); alertBar.t = setTimeout(() => b.hidden = true, 5000); }

// ───────── 시작
async function boot() {
  let s; try { s = await api('GET', 'status'); } catch (e) { app.innerHTML = `<div class="login"><h1>관리자 화면을 열 수 없습니다</h1><p>${esc(e.message)}</p></div>`; return; }
  S.mailer = s.mailer;
  if (s.setup) return setupView(s);
  if (!s.authed) return loginView();
  try { localStorage.setItem('jw-staff', '1'); } catch (e) {}
  shell();
}
function setupView(s) {
  app.innerHTML = `<form class="login"><h1>관리자 비밀번호 정하기</h1><p class="small mute">처음 한 번만 정합니다. 10자 이상으로 정해 주세요.</p>
    ${s.needKey ? '<label>설정 키<input name="key" type="password" required autocomplete="off"></label>' : ''}
    <label>새 비밀번호<input name="pw" type="password" minlength="10" required autocomplete="new-password"></label>
    <label>한 번 더<input name="pw2" type="password" minlength="10" required autocomplete="new-password"></label>
    <p class="msg"></p><button class="btn btn-p">비밀번호 저장</button></form>`;
  const f = $('form', app);
  f.onsubmit = async e => { e.preventDefault(); if (f.pw.value !== f.pw2.value) return say($('.msg', f), '두 비밀번호가 다릅니다.', 'err');
    try { await api('POST', 'setup', { password: f.pw.value, key: f.key?.value }); boot(); } catch (err) { say($('.msg', f), err.message, 'err'); } };
}
function loginView() {
  app.innerHTML = `<form class="login"><h1>진우시스템 관리자</h1><label>비밀번호<input name="pw" type="password" required autocomplete="current-password" autofocus></label><p class="msg"></p><button class="btn btn-p">로그인</button></form>`;
  const f = $('form', app);
  f.onsubmit = async e => { e.preventDefault(); try { await api('POST', 'login', { password: f.pw.value }); boot(); } catch (err) { say($('.msg', f), err.message, 'err'); } };
}
const TABS = [['dashboard', '한눈에 보기'], ['inquiries', '문의'], ['projects', '시공실적'], ['posts', '기술자료'], ['kpi', '방문 통계'], ['settings', '검색·설정']];
function shell() {
  app.innerHTML = `<header class="top"><div class="top-in"><b>진우시스템 관리자<small>${PREVIEW ? '미리보기' : ''}</small></b>
    <nav class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}">${n}${k === 'inquiries' ? '<i id="newn" hidden></i>' : ''}</button>`).join('')}</nav>
    <a class="btn btn-x" href="${PREVIEW ? '../index.html' : '/'}">홈페이지 보기</a>${PREVIEW ? '' : '<button class="btn btn-x" id="logout">로그아웃</button>'}</div></header>
    <main>${PREVIEW ? '<p class="banner">미리보기 화면입니다. 문의 3건과 방문 통계는 화면 확인용 예시이고, 여기서 고친 내용은 저장되지 않습니다. 시공실적과 기술자료는 실제 자료입니다.</p>' : ''}<p class="banner" id="flash" hidden></p><div id="view"></div></main>`;
  $$('.tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
  if ($('#logout')) $('#logout').onclick = async () => { await api('POST', 'logout'); boot(); };
  const h = location.hash.slice(1); go(TABS.some(t => t[0] === h) ? h : 'dashboard');
}
function go(tab) {
  S.tab = tab; if (!PREVIEW) history.replaceState(null, '', '#' + tab);
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const v = $('#view'); v.innerHTML = '<p class="mute">불러오는 중…</p>';
  VIEWS[tab](v).catch(e => { v.innerHTML = `<p class="msg err">${esc(e.message)}</p>`; });
}
const stTag = s => `<span class="st st-${s}">${ST[s] || s}</span>`;

const VIEWS = {
  // ───────── 한눈에 보기
  async dashboard(v) {
    const d = await api('GET', 'dashboard'); const by = Object.fromEntries(d.by.map(x => [x.status, x.n]));
    const nn = $('#newn'); nn.hidden = !by.new; nn.textContent = by.new || '';
    v.innerHTML = `<div class="tiles">
      <div class="tile"><span>확인 전 문의</span><b>${fmt(by.new)}</b><small>검토 중 ${fmt(by.review)} · 견적 발송 ${fmt(by.quoted)}</small></div>
      <div class="tile"><span>최근 7일 방문자</span><b>${fmt(d.week.uv)}</b><small>페이지뷰 ${fmt(d.week.pv)}</small></div>
      <div class="tile"><span>최근 7일 문의 접수</span><b>${fmt(d.week.inq)}</b><small>전화 걸기 ${fmt(d.week['ev:tel'])}회</small></div>
      <div class="tile"><span>공개 중인 실적</span><b>${fmt(d.projects)}</b><small>기술자료 ${fmt(d.posts)}편</small></div></div>
      <div class="grid g2"><section class="card"><h2>최근 문의</h2>${d.recent.length ? `<div class="tw"><table><tbody>${d.recent.map(q => `<tr class="click" data-id="${q.id}"><td class="mute small">${q.created.slice(5, 16)}</td><td><b>${esc(q.company)}</b> ${esc(q.name)}</td><td>${esc(q.kind)}</td><td>${stTag(q.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">아직 들어온 문의가 없습니다.</p>'}
        <p style="margin-top:12px"><button class="btn btn-x" data-go="inquiries">문의 전체 보기</button></p></section>
      <section class="card"><h2>운영하면서 챙길 일</h2><ul class="todo">
        <li>새 문의는 하루 안에 연락하고, 상태를 ‘검토 중’으로 바꿔 두세요.</li>
        <li>새로 계약한 공사는 ‘시공실적’에 바로 추가하세요. 홈페이지 실적 수와 검색 노출이 함께 늘어납니다.</li>
        <li>한 달에 한 편 정도 ‘기술자료’를 올리면 검색과 AI 답변에 회사가 더 자주 나옵니다.</li>
        <li>‘검색·설정’에서 네이버·구글 인증 코드를 넣고 사이트맵을 제출하세요.</li>
        <li>인증 유효기간이 바뀌면 알려 주세요. 인증·등록 페이지는 저장소에서 고칩니다.</li></ul>
        <p class="small mute" style="margin-top:12px">사이트 빌드: ${esc(d.build)}</p></section></div>`;
    $$('[data-go]', v).forEach(b => b.onclick = () => go(b.dataset.go));
    $$('tr.click', v).forEach(r => r.onclick = () => { S.openInq = r.dataset.id; go('inquiries'); });
  },

  // ───────── 문의
  async inquiries(v) {
    let { list } = await api('GET', 'inquiries');
    v.innerHTML = `<div class="bar"><h1 style="margin:0">견적·상담 문의</h1><select id="fs"><option value="">모든 상태</option>${Object.entries(ST).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      <input type="search" id="fq" placeholder="회사·담당자·현장 검색"><span class="sp"></span><button class="btn btn-x" id="exp">엑셀용 파일 저장</button></div>
      <div class="tw"><table><thead><tr><th>접수</th><th>상태</th><th>회사·담당자</th><th>종류</th><th>현장</th><th>공사</th><th>연락처</th></tr></thead><tbody id="tb"></tbody></table></div>
      <dialog id="dq"></dialog>`;
    const tb = $('#tb'), dq = $('#dq');
    const draw = () => { const s = $('#fs').value, q = $('#fq').value.trim().toLowerCase();
      const rows = list.filter(x => (!s || x.status === s) && (!q || JSON.stringify(x).toLowerCase().includes(q)));
      tb.innerHTML = rows.length ? rows.map(x => `<tr class="click" data-id="${x.id}"><td class="mute small">${x.created.slice(0, 16)}</td><td>${stTag(x.status)}</td><td><b>${esc(x.company)}</b><br>${esc(x.name)}${x.role ? ` <span class="mute small">· ${ROLE[x.role] || ''}</span>` : ''}</td><td>${esc(x.kind)}</td><td>${esc(x.site)}<br><span class="mute small">${esc(x.location)}</span></td><td>${esc(x.works)}</td><td>${esc(x.phone)}</td></tr>`).join('') : '<tr><td colspan="7" class="mute">조건에 맞는 문의가 없습니다.</td></tr>';
      $$('tr.click', tb).forEach(r => r.onclick = () => open(r.dataset.id)); };
    const open = id => { const x = list.find(q => q.id === id); if (!x) return;
      dq.innerHTML = `<form class="dlg" method="dialog"><div class="dlg-hd"><h2>${esc(x.company)} · ${esc(x.name)}</h2><span class="mute small">${x.id} · ${x.created.slice(0, 16)}</span></div>
        <dl class="kv"><dt>종류</dt><dd>${esc(x.kind)}</dd><dt>거래처 구분</dt><dd>${ROLE[x.role] || '—'}</dd><dt>연락처</dt><dd><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>${x.email ? ` · <a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : ''}</dd>
        <dt>현장</dt><dd>${esc(x.site) || '—'} ${x.location ? '(' + esc(x.location) + ')' : ''}</dd><dt>필요한 공사</dt><dd>${esc(x.works) || '—'}</dd><dt>착수 시기</dt><dd>${esc(x.schedule) || '—'}</dd><dt>내용</dt><dd>${esc(x.message) || '—'}</dd></dl>
        <div class="f2"><label>진행 상태<select name="status">${Object.entries(ST).map(([k, n]) => `<option value="${k}"${k === x.status ? ' selected' : ''}>${n}</option>`).join('')}</select></label><span></span></div>
        <label>메모 (통화 내용, 견적 금액, 다음 할 일)<textarea name="memo" rows="4">${esc(x.memo)}</textarea></label><p class="msg"></p>
        <div class="dlg-ft"><button type="button" class="btn btn-d l" id="del">문의 지우기</button><button type="button" class="btn" id="cls">닫기</button><button type="button" class="btn btn-p" id="sav">저장</button></div></form>`;
      const f = $('form', dq); $('#cls', dq).onclick = () => dq.close();
      $('#sav', dq).onclick = async () => { try { await api('PATCH', 'inquiries', { id, status: f.status.value, memo: f.memo.value }); x.status = f.status.value; x.memo = f.memo.value; dq.close(); draw(); } catch (e) { say($('.msg', dq), e.message, 'err'); } };
      arm($('#del', dq), async () => { await api('DELETE', 'inquiries', { id }); list = list.filter(q => q.id !== id); dq.close(); draw(); });
      dq.showModal(); };
    $('#fs').onchange = draw; $('#fq').oninput = draw;
    $('#exp').onclick = () => download('진우시스템_문의_' + new Date().toISOString().slice(0, 10) + '.csv', csv([['접수번호', '접수일시', '상태', '종류', '거래처 구분', '회사', '담당자', '연락처', '이메일', '현장', '위치', '공사', '착수 시기', '내용', '메모'], ...list.map(x => [x.id, x.created, ST[x.status], x.kind, ROLE[x.role] || '', x.company, x.name, x.phone, x.email, x.site, x.location, x.works, x.schedule, x.message, x.memo])]));
    draw(); if (S.openInq) { open(S.openInq); S.openInq = null; }
  },

  // ───────── 시공실적
  async projects(v) {
    let { list } = await api('GET', 'projects');
    v.innerHTML = `<div class="bar"><h1 style="margin:0">시공실적</h1><select id="fu"><option value="">모든 용도</option>${Object.entries(USES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      <input type="search" id="fq" placeholder="공사명·발주처 검색"><span class="sp"></span><button class="btn btn-x" id="exp">엑셀용 파일 저장</button><button class="btn btn-p" id="add">실적 추가</button></div>
      <p class="small mute" id="sum"></p>
      <div class="tw" style="max-height:68vh"><table><thead><tr><th>기간</th><th>발주처</th><th>공사명</th><th>용도</th><th>지역</th><th class="num">도급금액</th><th>표시</th></tr></thead><tbody id="tb"></tbody></table></div>
      <p class="small mute" style="margin-top:10px">도급금액은 이 화면에서만 보이고 홈페이지에는 나가지 않습니다. ‘대표’로 표시한 공사는 첫 화면 대표 실적에 나옵니다(첫 화면은 다음 빌드 때 반영, 시공실적 페이지는 바로 반영).</p>
      <dialog id="dp"></dialog>`;
    const tb = $('#tb'), dp = $('#dp');
    const draw = () => { const u = $('#fu').value, q = $('#fq').value.trim().toLowerCase();
      const rows = list.filter(x => (!u || x.use === u) && (!q || (x.name + x.client + x.region).toLowerCase().includes(q))).sort((a, b) => (b.start + b.end).localeCompare(a.start + a.end));
      $('#sum').textContent = `${rows.length}건 · 도급금액 합계 ${eok(rows.reduce((a, x) => a + (+x.amount || 0), 0))} 원 (부가세 포함 여부는 지명원 기준)`;
      tb.innerHTML = rows.map(x => `<tr class="click" data-id="${x.id}"><td class="small">${x.start}–${x.end}</td><td>${esc(x.client)}</td><td><b>${esc(x.name)}</b>${x.works ? ` <span class="mute small">${esc(x.works)}</span>` : ''}</td><td class="small">${USES[x.use] || ''}</td><td class="small">${esc(x.region) || '—'}</td><td class="num">${fmt(x.amount)}</td><td class="small">${x.featured ? '<span class="st st-quoted">대표</span> ' : ''}${x.hidden ? '<span class="st st-closed">숨김</span>' : ''}</td></tr>`).join('');
      $$('tr.click', tb).forEach(r => r.onclick = () => edit(list.find(x => x.id === r.dataset.id))); };
    const edit = x => { const n = !x; x = x || { client: '', name: '', amount: '', start: '', end: '', use: 'A', region: '', works: '', featured: 0, hidden: 0 };
      dp.innerHTML = `<form class="dlg"><div class="dlg-hd"><h2>${n ? '실적 추가' : '실적 고치기'}</h2></div>
        <div class="f2"><label>발주처<input name="client" required maxlength="40" value="${esc(x.client)}" placeholder="예: 현대건설"></label><label>용도<select name="use">${Object.entries(USES).map(([k, t]) => `<option value="${k}"${k === x.use ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <label>공사명<input name="name" required maxlength="100" value="${esc(x.name)}"></label>
        <div class="f3"><label>착수 (2026.01 형식)<input name="start" required pattern="\\d{4}\\.\\d{2}" value="${esc(x.start)}" placeholder="2026.01"></label><label>종료<input name="end" required pattern="\\d{4}\\.\\d{2}" value="${esc(x.end)}" placeholder="2027.06"></label><label>지역<input name="region" maxlength="10" value="${esc(x.region)}" placeholder="예: 경기"></label></div>
        <div class="f2"><label>도급금액 (원, 홈페이지 비공개)<input name="amount" inputmode="numeric" value="${x.amount || ''}"></label><label>공종 표시 (선택)<input name="works" maxlength="40" value="${esc(x.works)}" placeholder="예: 커튼월"></label></div>
        <label class="row"><input type="checkbox" name="featured"${x.featured ? ' checked' : ''}> 대표 실적으로 표시</label>
        <label class="row"><input type="checkbox" name="hidden"${x.hidden ? ' checked' : ''}> 홈페이지에서 숨기기</label><p class="msg"></p>
        <div class="dlg-ft">${n ? '' : '<button type="button" class="btn btn-d l" id="del">실적 지우기</button>'}<button type="button" class="btn" id="cls">닫기</button><button class="btn btn-p">저장</button></div></form>`;
      const f = $('form', dp); $('#cls', dp).onclick = () => dp.close();
      f.onsubmit = async e => { e.preventDefault(); const b = { id: x.id, no: x.no, client: f.client.value.trim(), name: f.name.value.trim(), amount: +String(f.amount.value).replace(/[^\d]/g, '') || 0, start: f.start.value.trim(), end: f.end.value.trim(), use: f.use.value, region: f.region.value.trim(), works: f.works.value.trim(), featured: f.featured.checked ? 1 : 0, hidden: f.hidden.checked ? 1 : 0 };
        try { const r = await api('POST', 'projects', b); list = PREVIEW ? r.list : [...list.filter(p => p.id !== r.item.id), r.item]; dp.close(); draw(); } catch (err) { say($('.msg', dp), err.message, 'err'); } };
      if (!n) arm($('#del', dp), async () => { await api('DELETE', 'projects', { id: x.id }); list = list.filter(p => p.id !== x.id); dp.close(); draw(); });
      dp.showModal(); };
    $('#fu').onchange = draw; $('#fq').oninput = draw; $('#add').onclick = () => edit();
    $('#exp').onclick = () => download('진우시스템_시공실적.csv', csv([['발주처', '공사명', '도급금액', '착수', '종료', '용도', '지역', '공종'], ...list.map(x => [x.client, x.name, x.amount, x.start, x.end, USES[x.use], x.region, x.works])]));
    draw();
  },

  // ───────── 기술자료
  async posts(v) {
    let { list } = await api('GET', 'posts');
    v.innerHTML = `<div class="bar"><h1 style="margin:0">기술자료·소식</h1><span class="sp"></span><button class="btn btn-p" id="add">새 글 쓰기</button></div>
      <div class="tw"><table><thead><tr><th>날짜</th><th>분류</th><th>제목</th><th>주소</th><th>상태</th></tr></thead><tbody id="tb"></tbody></table></div>
      <p class="small mute" style="margin-top:10px">저장하면 홈페이지 기술자료 목록과 사이트맵, RSS에 바로 반영됩니다.</p><dialog id="dw" style="width:min(980px,96vw)"></dialog>`;
    const tb = $('#tb'), dw = $('#dw');
    const draw = () => { tb.innerHTML = list.map(p => `<tr class="click" data-s="${p.slug}"><td class="small">${p.date}</td><td class="small">${esc(p.cat)}</td><td><b>${esc(p.title)}</b></td><td class="small mute">/insights/${p.slug}/</td><td>${p.published ? '<span class="st st-won">공개</span>' : '<span class="st st-closed">비공개</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="mute">아직 글이 없습니다. ‘새 글 쓰기’로 첫 글을 올려 보세요.</td></tr>';
      $$('tr.click', tb).forEach(r => r.onclick = () => edit(list.find(p => p.slug === r.dataset.s))); };
    const edit = p => { const n = !p; p = p || { slug: '', title: '', summary: '', body: '', cat: '기술자료', date: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), published: 1 };
      dw.innerHTML = `<form class="dlg"><div class="dlg-hd"><h2>${n ? '새 글 쓰기' : '글 고치기'}</h2></div>
        <label>제목 <span class="mute" id="tl"></span><input name="title" required maxlength="90" value="${esc(p.title)}"></label>
        <div class="f3"><label>주소 (영문 소문자·숫자·-)<input name="slug" required pattern="[a-z0-9-]+" maxlength="60" value="${esc(p.slug)}" placeholder="unit-wall-guide"></label><label>분류<select name="cat">${['기술자료', '실무 가이드', '시공 사례', '회사 소식'].map(c => `<option${c === p.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label><label>날짜<input name="date" type="date" value="${p.date}"></label></div>
        <label>요약 (검색 결과에 보이는 문장, 80–150자 권장) <span class="mute" id="sl"></span><textarea name="summary" rows="2" maxlength="200">${esc(p.summary)}</textarea></label>
        <label>핵심 요약 (한 줄에 하나, 2–4줄 권장 — 글 맨 위 상자와 AI 검색 답변에 쓰입니다)<textarea name="tldr" rows="3" maxlength="900">${esc(Array.isArray(p.tldr) ? p.tldr.join('\n') : (p.tldr || ''))}</textarea></label>
        <div class="grid g2"><label>본문 <span class="mute small" style="font-weight:400">## 소제목 · - 목록 · 1. 순서 · | 표 | · **굵게**</span><textarea name="body" rows="16" required>${esc(p.body)}</textarea></label>
        <div><span class="small" style="font-weight:600;color:var(--ink)">미리보기</span><div class="pv" id="pv"></div></div></div>
        <label class="row"><input type="checkbox" name="published"${p.published ? ' checked' : ''}> 홈페이지에 공개</label><p class="msg"></p>
        <div class="dlg-ft">${n ? '' : '<button type="button" class="btn btn-d l" id="del">글 지우기</button>'}<button type="button" class="btn" id="cls">닫기</button><button class="btn btn-p">저장</button></div></form>`;
      const f = $('form', dw), pv = $('#pv', dw);
      const up = () => { pv.innerHTML = md(f.body.value); $('#tl', dw).textContent = f.title.value.length + '자'; $('#sl', dw).textContent = f.summary.value.length + '자'; };
      f.oninput = up; up(); $('#cls', dw).onclick = () => dw.close();
      f.onsubmit = async e => { e.preventDefault(); const b = { orig: p.slug, slug: f.slug.value.trim(), title: f.title.value.trim(), summary: f.summary.value.trim(), tldr: f.tldr.value, body: f.body.value, cat: f.cat.value, date: f.date.value, published: f.published.checked ? 1 : 0 };
        try { const r = await api('POST', 'posts', b); list = PREVIEW ? r.list : [r.item, ...list.filter(x => x.slug !== p.slug && x.slug !== r.item.slug)].sort((a, c) => c.date.localeCompare(a.date)); dw.close(); draw(); } catch (err) { say($('.msg', dw), err.message, 'err'); } };
      if (!n) arm($('#del', dw), async () => { await api('DELETE', 'posts', { slug: p.slug }); list = list.filter(x => x.slug !== p.slug); dw.close(); draw(); });
      dw.showModal(); };
    $('#add').onclick = () => edit(); draw();
  },

  // ───────── 방문 통계
  async kpi(v) {
    S.days = S.days || 30; S.metric = S.metric || 'uv';
    const d = await api('GET', 'kpi?days=' + S.days), t = d.tot, o = d.old;
    const diff = (a, b) => !b ? '<small class="mute">앞 기간 자료 없음</small>' : `<small class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}% (앞 ${S.days}일 ${fmt(b)})</small>`;
    const MN = { uv: '방문자', pv: '페이지뷰', inq: '문의 접수' };
    const max = Math.max(1, ...d.series.map(x => x[S.metric]));
    const hb = (rows, names) => { const m = Math.max(1, ...rows.map(r => r[1])); return rows.length ? `<ul class="hb">${rows.map(([k, n]) => `<li><span>${esc(names ? (names[k] || k.replace(/^utm:/, '홍보 링크: ')) : k)}</span><i style="--b:${(n / m * 100).toFixed(0)}%"></i><b>${fmt(n)}</b></li>`).join('')}</ul>` : '<p class="mute small">아직 자료가 없습니다.</p>'; };
    v.innerHTML = `<div class="bar"><h1 style="margin:0">방문 통계</h1><select id="pd">${[[7, '최근 7일'], [30, '최근 30일'], [90, '최근 90일'], [365, '최근 1년']].map(([n, l]) => `<option value="${n}"${n === S.days ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="tiles"><div class="tile"><span>방문자</span><b>${fmt(t.uv)}</b>${diff(t.uv || 0, o.uv)}</div><div class="tile"><span>페이지뷰</span><b>${fmt(t.pv)}</b>${diff(t.pv || 0, o.pv)}</div>
        <div class="tile"><span>문의 접수</span><b>${fmt(t.inq)}</b>${diff(t.inq || 0, o.inq)}</div><div class="tile"><span>문의 전환율</span><b>${t.uv ? ((t.inq || 0) / t.uv * 100).toFixed(1) : '0'}%</b><small>방문자 가운데 문의를 남긴 비율</small></div>
        <div class="tile"><span>전화 걸기</span><b>${fmt(t['ev:tel'])}</b><small>전화번호를 누른 횟수</small></div></div>
      <section class="card"><div class="bar"><h2 style="margin:0">날마다 보기</h2><select id="mt">${Object.entries(MN).map(([k, n]) => `<option value="${k}"${k === S.metric ? ' selected' : ''}>${n}</option>`).join('')}</select><span class="sp small mute">가장 많은 날 ${fmt(max)}</span></div>
        <div class="chart" role="img" aria-label="${MN[S.metric]} 일별 막대 그래프">${d.series.map(x => `<div class="col" tabindex="0" style="--h:${(x[S.metric] / max * 100).toFixed(1)}%"><i></i><em>${x.d.slice(5).replace('-', '.')} · ${MN[S.metric]} ${fmt(x[S.metric])}</em></div>`).join('')}</div>
        <div class="axis"><span>${d.series[0]?.d.slice(5).replace('-', '.')}</span><span>${d.series[d.series.length - 1]?.d.slice(5).replace('-', '.')}</span></div>
        <details style="margin-top:12px"><summary class="small">표로 보기</summary><div class="tw" style="max-height:260px;margin-top:8px"><table><thead><tr><th>날짜</th><th class="num">방문자</th><th class="num">페이지뷰</th><th class="num">문의</th></tr></thead><tbody>${[...d.series].reverse().map(x => `<tr><td>${x.d}</td><td class="num">${fmt(x.uv)}</td><td class="num">${fmt(x.pv)}</td><td class="num">${fmt(x.inq)}</td></tr>`).join('')}</tbody></table></div></details></section>
      <div class="grid g2"><section class="card"><h2>들어온 경로</h2>${hb(d.sources, SRC)}</section><section class="card"><h2>많이 본 페이지</h2>${hb(d.pages)}</section>
        <section class="card"><h2>방문자가 누른 것</h2>${hb(d.events, EVN)}</section><section class="card"><h2>기기</h2>${hb(d.devices, { d: '컴퓨터', m: '휴대폰' })}</section></div>
      <section class="card small"><h3>숫자 읽는 법</h3><p>방문자는 같은 기기를 하루에 한 번만 셉니다. 이름·연락처·IP는 남기지 않고, 검색 로봇과 관리자 화면에 로그인한 기기는 뺍니다. 홍보 글에 넣는 링크 끝에 <code>?utm_source=blog</code>처럼 붙이면 그 경로로 따로 셉니다.</p>
        <label class="row"><input type="checkbox" id="stf"> 이 기기의 홈페이지 방문은 통계에서 빼기</label></section>`;
    $('#pd').onchange = e => { S.days = +e.target.value; go('kpi'); }; $('#mt').onchange = e => { S.metric = e.target.value; go('kpi'); };
    const stf = $('#stf'); try { stf.checked = localStorage.getItem('jw-staff') === '1'; stf.onchange = () => localStorage.setItem('jw-staff', stf.checked ? '1' : '0'); } catch (e) { stf.disabled = true; }
  },

  // ───────── 검색·설정
  async settings(v) {
    const { set, envEmails, mailer } = await api('GET', 'settings');
    const seo = await fetch(window.__SEO || '/admin/seo.json').then(r => r.json()).catch(() => ({ pages: [], site: '' }));
    const chk = (n, lo, hi) => n < lo ? `<span class="warnc">${n}자 · 짧음</span>` : n > hi ? `<span class="warnc">${n}자 · 김</span>` : `<span class="okc">${n}자</span>`;
    v.innerHTML = `<div class="grid g2">
      <form class="card" id="fv"><h2>검색엔진 등록</h2><p class="small mute">각 서비스에서 받은 인증 코드(메타 태그의 content 값)를 붙여 넣으면 모든 페이지에 자동으로 들어갑니다.</p>
        <label>네이버 서치어드바이저 인증 코드<input name="naver_verify" value="${esc(set.naver_verify)}"></label>
        <label>구글 서치 콘솔 인증 코드<input name="google_verify" value="${esc(set.google_verify)}"></label>
        <label>빙 웹마스터 도구 인증 코드<input name="bing_verify" value="${esc(set.bing_verify)}"></label>
        <label>다음 웹마스터도구 PIN 코드 (robots.txt에 자동으로 들어갑니다)<input name="daum_verify" value="${esc(set.daum_verify)}"></label>
        <div class="f2"><label>구글 애널리틱스 측정 ID (선택)<input name="ga4" placeholder="G-XXXXXXXXXX" value="${esc(set.ga4)}"></label><label>네이버 애널리틱스 ID (선택)<input name="naver_wa" value="${esc(set.naver_wa)}"></label></div>
        <p class="small">제출할 주소: 사이트맵 <code>${esc(seo.site)}/sitemap.xml</code> · RSS <code>${esc(seo.site)}/rss.xml</code></p>
        <p class="small"><a href="https://searchadvisor.naver.com/" rel="noopener">네이버 서치어드바이저</a> · <a href="https://search.google.com/search-console" rel="noopener">구글 서치 콘솔</a> · <a href="https://www.bing.com/webmasters" rel="noopener">빙 웹마스터 도구</a> · <a href="https://webmaster.daum.net/" rel="noopener">다음 웹마스터도구</a></p>
        <p class="msg"></p><button class="btn btn-p">저장</button></form>
      <div><form class="card" id="fn"><h2>상단 공지</h2><p class="small mute">적어 두면 모든 페이지 맨 위에 한 줄로 보입니다. 비우면 사라집니다.</p>
        <label>공지 문구<input name="notice" maxlength="200" value="${esc(set.notice)}" placeholder="예: 12월 30일–1월 2일은 휴무입니다."></label><p class="msg"></p><button class="btn btn-p">저장</button></form>
      <form class="card" id="fm"><h2>문의 알림 메일</h2><p class="small mute">${mailer ? '새 문의가 들어오면 아래 주소로 알립니다.' : '알림 메일 기능이 아직 연결되지 않았습니다. 도메인을 연결한 뒤 설정합니다(배포 안내 참고).'}</p>
        <label>받는 주소 (여러 개는 쉼표로)<input name="notify_emails" value="${esc(set.notify_emails || envEmails)}" placeholder="name@example.com"></label>
        <p class="small mute">${esc(set.mail_last ? '마지막 발송: ' + set.mail_last : '')}</p><p class="msg"></p><button class="btn btn-p">저장</button> <button type="button" class="btn" id="mt"${mailer ? '' : ' disabled'}>테스트 메일 보내기</button></form></div></div>
      <section class="card"><h2>검색엔진에 바뀐 내용 바로 알리기 (IndexNow)</h2>
        <p class="small mute">기술자료를 저장하거나 시공실적을 고치면 네이버·빙 등 IndexNow를 지원하는 검색엔진에 자동으로 알립니다. 사이트 전체를 한 번에 알리고 싶을 때 아래 단추를 누르세요. 운영 주소에서만 보냅니다.</p>
        <p class="small">확인 키 파일: ${set.indexnow_key ? `<code>/${esc(set.indexnow_key)}.txt</code>` : '처음 접속 때 자동으로 만듭니다'}</p>
        <p class="small mute" id="inl">${esc(set.indexnow_last ? '마지막 전송: ' + set.indexnow_last : '아직 보낸 적이 없습니다.')}</p>
        <p class="msg" id="inm"></p><button type="button" class="btn btn-p" id="inb">전체 주소 알리기</button></section>
      <section class="card"><h2>페이지별 검색 문구 점검</h2><p class="small mute">검색 결과에 보이는 제목은 15–40자, 설명은 70–160자가 알맞습니다. 문구는 빌드할 때 정해지므로 고치려면 저장소에서 수정합니다.</p>
        <div class="tw" style="max-height:420px"><table><thead><tr><th>주소</th><th>제목</th><th>설명</th></tr></thead><tbody>${seo.pages.map(p => `<tr><td class="small">${esc(p.path)}</td><td>${esc(p.title)}<br><span class="small">${chk(p.title.length, 15, 45)}</span></td><td class="small">${esc(p.desc)}<br>${chk(p.desc.length, 70, 165)}</td></tr>`).join('')}</tbody></table></div></section>
      ${PREVIEW ? '' : `<form class="card" id="fp" style="max-width:520px"><h2>비밀번호 바꾸기</h2><label>현재 비밀번호<input name="current" type="password" required autocomplete="current-password"></label><label>새 비밀번호 (10자 이상)<input name="next" type="password" minlength="10" required autocomplete="new-password"></label><p class="msg"></p><button class="btn btn-p">바꾸기</button></form>`}`;
    const bind = (id, keys) => { const f = $(id); f.onsubmit = async e => { e.preventDefault(); const b = {}; keys.forEach(k => b[k] = f[k].value.trim()); try { await api('POST', 'settings', b); say($('.msg', f), '저장했습니다.', 'ok'); } catch (err) { say($('.msg', f), err.message, 'err'); } }; };
    bind('#fv', ['naver_verify', 'google_verify', 'bing_verify', 'daum_verify', 'ga4', 'naver_wa']); bind('#fn', ['notice']); bind('#fm', ['notify_emails']);
    $('#inb').onclick = async () => { try { const r = await api('POST', 'indexnow', {}); say($('#inm'), r.skipped || `${r.sent}개 주소를 보냈습니다. 응답 ${r.res}`, r.skipped ? '' : 'ok'); if (r.last) $('#inl').textContent = '마지막 전송: ' + r.last; } catch (e) { say($('#inm'), e.message, 'err'); } };
    $('#mt').onclick = async () => { try { const r = await api('POST', 'mailtest', {}); say($('#fm .msg'), r.last, 'ok'); } catch (e) { say($('#fm .msg'), e.message, 'err'); } };
    const fp = $('#fp'); if (fp) fp.onsubmit = async e => { e.preventDefault(); try { await api('POST', 'password', { current: fp.current.value, next: fp.next.value }); fp.reset(); say($('.msg', fp), '비밀번호를 바꿨습니다.', 'ok'); } catch (err) { say($('.msg', fp), err.message, 'err'); } };
  },
};
boot();
