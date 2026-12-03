// 문의 알림 메일 Worker (선택). Pages 프로젝트에 서비스 바인딩 MAILER 로 연결한다.
// 필요한 것: 도메인에 Cloudflare Email Routing 켜기, 받는 주소를 Destination addresses 에 등록·확인,
//            이 Worker 에 send_email 바인딩 EMAIL (wrangler.toml 참고)
// 도메인 연결 뒤 관리자 화면 ‘검색·설정 > 테스트 메일 보내기’로 시험한다.
import { EmailMessage } from 'cloudflare:email';
const b64 = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 3 * 19) o += btoa(String.fromCharCode(...b.slice(i, i + 3 * 19))) + '\r\n'; return o; };
const word = s => '=?UTF-8?B?' + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + '?=';
export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return new Response('not found', { status: 404 });
    const { to = [], subject = '', text = '', html = '' } = await req.json();
    const from = env.FROM || 'noreply@example.com', bd = 'b' + crypto.randomUUID().replace(/-/g, '');
    const result = [];
    for (const rcpt of to.slice(0, 5)) {
      const raw = [`From: ${word(env.FROM_NAME || '진우시스템 홈페이지')} <${from}>`, `To: <${rcpt}>`, `Subject: ${word(subject)}`, `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`, `Date: ${new Date().toUTCString()}`,
        'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${bd}"`, '',
        `--${bd}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(text),
        `--${bd}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(html), `--${bd}--`, ''].join('\r\n');
      try { await env.EMAIL.send(new EmailMessage(from, rcpt, raw)); result.push({ rcpt, ok: true }); } catch (e) { result.push({ rcpt, ok: false, error: String(e.message || e) }); }
    }
    return Response.json({ result }, { status: result.some(r => r.ok) ? 200 : 502 });
  },
};
