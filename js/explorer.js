/* The interactive map at the top of the page (river-explorer/, in a frame).
   Its views have addresses of their own: #photos, #city/9, #parks/oxford, #river/84.
   This page answers to the same ones, so a shared link opens the map where it should,
   and the page's address follows the map while someone uses it.
   A plain script, not a module: it runs right after the frame, before anything else loads. */
(() => {
'use strict';
const HOME = 'river-explorer/index.html';
/* Everything the map's own router knows, except the names this page uses for its
   sections (#map, #work, #now, #life, #ask). Those stay with the page. */
const VIEWS = /^(?:(?:photos|content|compare|parks|greenway|michigan|night|downtown|rocks|skyline|freeway|city|river|bank|underwater|history|timeline|place)(?:\/[\w-]+)*|map\/site\/\d+)$/;
const viewOf = hash => { const id = String(hash || '').replace(/^#/, ''); return VIEWS.test(id) ? id : ''; };

const frame = document.getElementById('explorer');
if(!frame) return;
let last = viewOf(location.hash), used = false, ready = false, wait = 0;
if(location.hash && !last) frame.loading = 'lazy';   // someone came for #ask or #now: load the map when they scroll up to it
frame.src = HOME + '#' + (last || 'map');

const inside = () => { try{ return frame.contentWindow.location.hash.slice(1); }catch{ return ''; } };
function show(view){
  used = false; last = view === 'map' ? '' : view;
  if(!ready){ frame.src = HOME + '#' + view; return; }
  /* replace, so the page's own step in the Back list is the only one. It needs the map's whole
     address: a bare '#city/7' is read against this page, which would load this page in its own frame. */
  try{ frame.contentWindow.location.replace(new URL(HOME + '#' + view, document.baseURI).href); }catch{ frame.src = HOME + '#' + view; }
}

addEventListener('hashchange', () => {
  const view = viewOf(location.hash);
  if(view){ if(view !== inside()) show(view); last = view; frame.scrollIntoView(); }
  else if(!location.hash && last) show('map');        // Back to the plain address after a view
});

/* Links on the page that open a view of the map. A second tap on the same view opens it again.
   Listens on the document because the links come after this script. */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if(!a) return;
  if(a.id === 'fullmap'){ a.href = HOME + '#' + (inside() || 'map'); return; }
  const view = viewOf(a.getAttribute('href'));
  if(view && location.hash === '#' + view){ show(view); frame.scrollIntoView(); }
});

/* The button in the header goes down to the page, then back up to the map. */
document.addEventListener('DOMContentLoaded', () => {
  const down = document.getElementById('down'), word = down.querySelector('span');
  new IntersectionObserver(([seen]) => {
    const past = !seen.isIntersecting, name = past ? 'Map' : 'More below';
    document.documentElement.classList.toggle('past', past);
    word.textContent = name; down.setAttribute('aria-label', past ? 'Back to the map' : name);
    down.setAttribute('href', past ? '#river-explorer' : '#diagram');
  }, {rootMargin:'-60px 0px 0px'}).observe(frame);
});

/* Keep the page's address in step, so copying it shares what is on screen. It only ever
   replaces the current address: the map's own steps already work with Back. It waits for a
   touch or a key in the map, and for the map to be what is on screen. */
function follow(){
  if(!used) return;
  clearTimeout(wait);
  wait = setTimeout(() => {
    if(frame.getBoundingClientRect().bottom < innerHeight / 2) return;
    const view = viewOf(inside());
    if(!view && location.hash && !viewOf(location.hash)) return;   // #ask and the like
    const to = view ? '#' + view : '';
    last = view;
    if(to !== location.hash) try{ history.replaceState(history.state, '', to || location.pathname + location.search); }catch{}
  }, 300);
}
frame.addEventListener('load', () => {
  ready = true;
  try{
    const w = frame.contentWindow, put = w.history.replaceState, touch = () => { used = true; };
    w.history.replaceState = function(...a){ put.apply(w.history, a); follow(); };
    w.addEventListener('hashchange', follow);
    w.addEventListener('pointerdown', touch, true); w.addEventListener('keydown', touch, true);
  }catch{}
});
})();
