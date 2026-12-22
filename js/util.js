export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
/* house rule: no em dashes, wherever the text came from */
export const plainDash = s => String(s ?? '').replace(/\s*\u2014\s*/g, ', ');
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export async function json(url, opt){
  const r = await fetch(url, opt);
  if(!r.ok) throw new Error(url.split('?')[0] + ' answered ' + r.status);
  return r.json();
}
export const when = t => new Date(t).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit', ...(new Date(t).getFullYear() !== new Date().getFullYear() && {year:'numeric'}), timeZone:'America/Detroit'});
/* run fn once, when el is about to be seen */
export function near(el, fn){
  const io = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)){ io.disconnect(); fn(); } }, {rootMargin:'700px'});
  io.observe(el);
}
/* small markdown, input escaped first */
export function md(src){
  const inl = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>');
  let out = '', list = false, rows = [];
  const flush = () => {
    if(list){ out += '</ul>'; list = false; }
    if(rows.length){
      out += '<div class="scroll"><table>' + rows.map((r, i) => '<tr>' + r.map(c => i ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('') + '</tr>').join('') + '</table></div>';
      rows = [];
    }
  };
  for(const raw of plainDash(src).split('\n')){
    const l = raw.trim();
    if(/^\|.*\|$/.test(l)){ if(!/^[|\s:-]+$/.test(l)) rows.push(l.slice(1, -1).split('|').map(c => c.trim())); continue; }
    const li = l.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
    if(li){ if(rows.length) flush(); if(!list){ out += '<ul>'; list = true; } out += `<li>${inl(li[1])}</li>`; continue; }
    flush();
    if(l && !/^-{3,}$/.test(l)) out += /^#{1,4}\s/.test(l) ? `<p><b>${inl(l.replace(/^#+\s/, ''))}</b></p>` : `<p>${inl(l)}</p>`;
  }
  flush();
  return out;
}
