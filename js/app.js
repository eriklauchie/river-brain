import {$, $$, esc, json, near, md, plainDash} from './util.js';
import {makeDiagram} from './diagram.js';
import {mountLive} from './live.js';
import {makeMap} from './map.js';
import {mountAsk, plain} from './ask.js';

mountLive();
const once = fn => { let p; return () => p ||= fn().catch(e => { p = null; throw e; }); };
const getFacts = once(() => json('data/facts.json'));
const fail = (sel, what) => e => { console.warn(e); $(sel).innerHTML = `<p>${what} could not be loaded. Reload the page to try again.</p>`; };

start().catch(e => { console.error(e); $('#figure').innerHTML = '<p>The diagram could not be loaded. Reload the page to try again.</p>'; });

async function start(){
  const [P, geo] = await Promise.all([json('data/project.json', {cache:'no-cache'}), json('data/river-map.json')]);
  let stage = P.now, theMap = null;
  const link = k => `<a href="${esc(P.sources[k].url)}" rel="noopener">${esc(P.sources[k].name)}</a>`;
  const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'});

  $('#h1').textContent = P.headline;
  $('#checked').textContent = `Project status checked ${nice(P.checked)}.`;
  $('#stages').innerHTML = P.stages.map(s => `<button data-g="${s.id}"><b>${esc(s.label)}</b><span>${s.id === P.now ? 'Now, ' : ''}${esc(s.when)}</span></button>`).join('');
  $('#mapstage').innerHTML = P.stages.map(s => `<button data-g="${s.id}">${esc(s.label)}</button>`).join('');
  $('#figures').innerHTML = P.figures.map(f => `<div><dt>${esc(f.n)}</dt><dd>${esc(f.t)}. <span class="src">${link(f.src)}</span></dd></div>`).join('');
  /* Photo, title, date. The card opens the source; the longer wording stays in project.json for Ask. */
  const cards = a => a.map(d => `<li><a href="${esc(P.sources[d.src].url)}" target="_blank" rel="noopener"><img src="art/work/${d.photo}-s.webp" srcset="art/work/${d.photo}-s.webp 800w, art/work/${d.photo}.webp ${d.wide || 1600}w" sizes="(max-width:760px) 46vw, 400px" width="800" height="600" loading="lazy" decoding="async" alt="${esc(d.alt)}"><b>${esc(d.what)}</b><time>${esc(d.when)}</time><span class="unseen">Opens ${esc(P.sources[d.src].name)}</span></a></li>`).join('');
  $('#did').innerHTML = cards(P.did); $('#next').innerHTML = cards(P.next);
  $('#uppertext').textContent = P.upper.text;
  $('#upperdates').innerHTML = P.upper.dates.map(d => `<li><b>${esc(d.when)}</b>${esc(d.what)}</li>`).join('');
  $('#uppersrc').innerHTML = 'Source: ' + link(P.upper.src);
  $('#srclist').innerHTML = Object.values(P.sources).map(s => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>. ${esc(s.date)}</li>`).join('');

  const dia = makeDiagram($('#figure'), P, geo, pick);
  function setStage(id){
    stage = id;
    for(const b of $$('[data-g]')) b.setAttribute('aria-pressed', b.dataset.g === id);
    const s = P.stages.find(x => x.id === id);
    $('#stagetext').innerHTML = `<span class="tag${s.conf === 'planned' ? ' plan' : ''}">${s.id === P.now ? 'Where things stand now' : s.conf === 'planned' ? 'Planned, not done' : 'What happened'}</span><h3>${esc(s.label)}</h3><p>${esc(s.text)}</p>`;
    dia.stage(id); theMap?.stage();
  }
  function pick(f){
    dia.select(f); const x = P.features[f];
    $('#feature').innerHTML = `<span class="tag${/plan|stand|come/i.test(x.tag) ? ' plan' : ''}">${esc(x.tag)}</span><h3>${esc(x.name)}</h3><p>${esc(x.text)}</p>${x.note ? `<p class="meta">${esc(x.note)}</p>` : ''}<p class="meta">Sources: ${x.src.map(link).join(', ')}</p><button class="linkbtn" data-map="${f}">See it on the map</button>`;
  }
  $('#feature').innerHTML = '<h3>Tap a dam, a row of rock or the park</h3><p>Each one says what happened there, what comes next and who reported it.</p>';
  setStage(stage);
  { const s = $('#stages'), b = $('[aria-pressed=true]', s); s.scrollLeft = b.offsetLeft - s.offsetLeft - 16; }

  const loadMap = once(() => makeMap({P, geo, getStage:() => stage, pickFeature:pick}).then(m => theMap = m));
  document.addEventListener('click', async e => {
    const g = e.target.closest('[data-g]'); if(g) return setStage(g.dataset.g);
    const m = e.target.closest('[data-map]');
    if(m){ $('#map').scrollIntoView(); (await loadMap()).show(m.dataset.map); }
  });
  near($('#map'), () => loadMap().catch(fail('#mapbox', 'The map')));
  const stop = location.hash.match(/^#stop=([\w-]+)/);
  if(stop){ $('#map').scrollIntoView(); loadMap().then(m => m.openStop(stop[1])); }
  addEventListener('hashchange', () => { const h = location.hash.match(/^#stop=([\w-]+)/); if(h) loadMap().then(m => m.openStop(h[1])); });
  mountAsk(P, getFacts);
}

/* ---- wildlife ---- */
near($('#life'), async () => {
  try{
    const [brain, art] = await Promise.all([json('data/brain.json'), json('art/art.json')]);
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], r = $('#mon');
    const paint = () => {
      const m = +r.value; $('#monname').textContent = M[m]; r.setAttribute('aria-valuetext', M[m]);
      const here = brain.life_calendar.filter(a => a.presence_by_month[m] > 0 && !/milfoil|loosestrife|phragmites/i.test(a.name)).sort((a, b) => !!art[b.name] - !!art[a.name] || b.presence_by_month[m] - a.presence_by_month[m]);
      $('#animals').innerHTML = here.map(a => `<li>${art[a.name] ? `<img src="art/${esc(art[a.name].s)}-t.webp" alt="" loading="lazy">` : ''}<b>${esc(a.name)}</b><small>${a.presence_by_month[m] > 1 ? 'Active' : 'Present'}</small><p>${esc(plainDash(a.months[m].text))}</p></li>`).join('');
    };
    r.value = new Date().getMonth(); r.oninput = paint; paint();
  }catch(e){ fail('#animals', 'The wildlife calendar')(e); }
});

/* ---- facts ---- */
async function facts(){
  try{
    const F = await getFacts(), box = $('#factlist');
    F.forEach(f => f.text = (f.title + ' ' + f.tags + ' ' + plain(f.html)).toLowerCase());
    box.innerHTML = F.map(f => `<details class="f" id="c-${f.id}"><summary>${esc(f.title)}</summary><div class="bd">${f.html}</div></details>`).join('') + '<p id="nofact" hidden>Nothing matches. Try one word.</p>';
    $('#factq').oninput = e => { const q = e.target.value.trim().toLowerCase(); let n = 0; for(const f of F){ const hit = !q || f.text.includes(q); $('#c-' + f.id).hidden = !hit; n += hit; } $('#nofact').hidden = n > 0; };
    const open = () => { const m = location.hash.match(/^#c-[\w-]+$/), d = m && $(m[0]); if(d){ d.open = true; d.scrollIntoView(); } };
    open(); addEventListener('hashchange', open);
  }catch(e){ fail('#factlist', 'The facts')(e); }
}
/* once, when someone gets there or when an address asks for one fact */
let listed;
const showFacts = () => listed ??= facts();
/^#c-/.test(location.hash) ? showFacts() : near($('#facts'), showFacts);
addEventListener('hashchange', () => { if(/^#c-/.test(location.hash)) showFacts(); });

/* ---- weekly notes: newest week only, cleaned of the robot's preamble ---- */
near($('#log'), async () => {
  try{
    const u = await json('data/updates.json', {cache:'no-cache'}), day = u.entries[0]?.date;
    const clean = b => b.replace(/^[\s\S]*?(?=^\s*[-•*]\s)/m, '')
      .split(/\n(?=\s*[-•]\s)/).filter(x => !/\bmounds?\b/i.test(x)).map(x => x.replace(/\s*\n\s*/g, ' ').replace(/^[-•\s]+/, '').replace(/^-{2,}\s*/, '').trim()).filter(x => x.length > 20).map(x => '- ' + x).join('\n');
    const e = u.entries.filter(x => x.date === day).map(x => [x.title, clean(x.body)]).filter(x => x[1]);
    $('#loglist').innerHTML = `<p class="src">Searched ${esc(day)}</p>` + e.map(([t, b]) => `<details class="f"><summary>${esc(t)}</summary><div class="bd">${md(b)}</div></details>`).join('');
  }catch(e){ fail('#loglist', 'The notes')(e); }
});
