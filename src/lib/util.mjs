export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const won = n => Math.round(n / 1e8).toLocaleString('ko-KR') + '억 원';
export const ymd = d => String(d).slice(0, 10).replace(/-/g, '.');

// 아주 작은 마크다운 변환기: ## 제목, 문단, -/1. 목록, | 표 |, **굵게**, [글](주소)
export function md(src) {
  const inline = t => esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>');
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  let out = [], i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]); const body = rows.slice(/^\|[\s:-]+\|/.test(rows[1] || '') ? 2 : 1);
      out.push('<div class="tbl-wrap"><table><thead><tr>' + head.map(c => `<th scope="col">${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        body.map(r => '<tr>' + cells(r).map((c, k) => k ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`).join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    if (/^[-*]\s+/.test(l)) { const it = []; while (i < lines.length && /^[-*]\s+/.test(lines[i])) { it.push(lines[i].replace(/^[-*]\s+/, '')); i++; } out.push('<ul>' + it.map(x => `<li>${inline(x)}</li>`).join('') + '</ul>'); continue; }
    if (/^\d+\.\s+/.test(l)) { const it = []; while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { it.push(lines[i].replace(/^\d+\.\s+/, '')); i++; } out.push('<ol>' + it.map(x => `<li>${inline(x)}</li>`).join('') + '</ol>'); continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(#{2,3}\s|\||[-*]\s|\d+\.\s)/.test(lines[i])) { p.push(lines[i]); i++; }
    out.push('<p>' + inline(p.join(' ')) + '</p>');
  }
  return out.join('\n');
}
export const plain = s => String(s || '').replace(/[#*|`>\[\]()-]/g, ' ').replace(/\s+/g, ' ').trim();
