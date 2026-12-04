(function () {
  'use strict';
  var PREVIEW = !!window.__PREVIEW;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 메뉴
  var nb = $('.nav-btn'), nav = $('#nav');
  if (nb) nb.addEventListener('click', function () { var o = nav.classList.toggle('open'); nb.setAttribute('aria-expanded', o); });

  // 주소 복사
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), old = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = '복사했습니다'; }, function () { b.textContent = t; });
      setTimeout(function () { b.textContent = old; }, 2500);
    });
  });

  // 방문 통계 (이름·연락처·IP는 남기지 않는다)
  function vid() { try { var v = localStorage.getItem('jw-vid'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('jw-vid', v); } return v; } catch (e) { return ''; } }
  function staff() { try { return localStorage.getItem('jw-staff') === '1'; } catch (e) { return false; } }
  function track(ev) {
    if (PREVIEW || staff() || navigator.webdriver) return;
    var first = false; try { first = !sessionStorage.getItem('jw-s'); sessionStorage.setItem('jw-s', '1'); } catch (e) {}
    var d = JSON.stringify({ p: location.pathname, e: ev || '', v: vid(), r: first ? document.referrer : '', u: first ? (new URLSearchParams(location.search).get('utm_source') || '') : '', m: window.innerWidth < 760 ? 1 : 0, f: first ? 1 : 0 });
    try { navigator.sendBeacon ? navigator.sendBeacon('/api/t', d) : fetch('/api/t', { method: 'POST', body: d, keepalive: true }); } catch (e) {}
  }
  if (!/^\/admin/.test(location.pathname)) track('');
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) track(a.getAttribute('data-ev')); });

  // 시공실적 찾기
  var pf = $('#pf'), pt = $('#ptable');
  if (pf && pt) {
    var rows = $$('tbody tr', pt), chips = $$('#cli-chips .chip'), cnt = $('#pcount'), cli = '';
    var apply = function () {
      var u = pf.u.value, g = pf.g ? pf.g.value : '', y = pf.y.value, q = pf.q.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (r) {
        var ok = (!u || r.dataset.u === u) && (!g || r.dataset.g === g) && (!y || r.dataset.y === y) && (!cli || r.dataset.c === cli) && (!q || r.textContent.toLowerCase().indexOf(q) > -1);
        r.hidden = !ok; if (ok) n++;
      });
      cnt.textContent = n + '건' + (cli ? ' · ' + cli : '');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.c === cli); });
    };
    pf.addEventListener('input', apply);
    pf.addEventListener('reset', function () { cli = ''; setTimeout(apply, 0); });
    pf.addEventListener('submit', function (e) { e.preventDefault(); });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); c.addEventListener('click', function () { cli = cli === c.dataset.c ? '' : c.dataset.c; apply(); if (cli) pt.scrollIntoView({ block: 'start' }); }); });
  }

  // 견적 문의
  var f = $('#inq');
  if (f) {
    try { var rq = new URLSearchParams(location.search).get('role'); if (rq && f.role) f.role.value = rq; } catch (e) {}
    var msg = $('#inq-msg'), btn = $('button[type=submit]', f);
    var say = function (t, c) { msg.textContent = t; msg.className = 'form-msg ' + (c || ''); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {}; new FormData(f).forEach(function (v, k) { if (k === 'works') (d.works = d.works || []).push(v); else d[k] = String(v).trim(); });
      if (!d.company || !d.name || !d.phone) return say('회사명, 담당자 성함, 연락처를 적어 주세요.', 'err');
      if (!/^[0-9+\-() ]{8,20}$/.test(d.phone)) return say('연락처를 숫자로 적어 주세요. 예: 010-0000-0000', 'err');
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return say('이메일 주소 형식을 확인해 주세요.', 'err');
      if (!f.agree.checked) return say('개인정보 수집·이용에 동의해 주세요.', 'err');
      if (PREVIEW) return say('미리보기 화면이라 실제로 접수되지는 않습니다. 배포한 뒤에는 관리자 화면 ‘문의’에 쌓입니다.', 'ok');
      btn.disabled = true; say('보내는 중입니다…');
      fetch('/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.j.error || '');
          track('inquiry');
          f.innerHTML = '<div class="form-done"><h2>문의를 접수했습니다</h2><p>담당자가 내용을 확인하고 남겨 주신 연락처로 연락드리겠습니다. 급한 건은 전화 062-945-7145로 연락해 주세요.</p><p>접수번호 ' + r.j.id + '</p></div>';
          f.scrollIntoView({ block: 'center' });
        })
        .catch(function (err) { btn.disabled = false; say(err.message || '보내지 못했습니다. 잠시 뒤 다시 시도하시거나 전화 062-945-7145로 연락해 주세요.', 'err'); });
    });
  }
})();
