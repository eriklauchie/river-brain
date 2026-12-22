/* Ask. The key lives on the Carbon proxy, never here. */
import {$, esc, md, json} from './util.js';
import {liveLine, refresh} from './live.js';

const PROXY = (/carbonstories\.us$/.test(location.hostname) ? '' : 'https://riverbrain.carbonstories.us') + '/api/claude';
const MODEL = 'claude-sonnet-4-6';
/* From the AI River Brain operating manual. Same rules as the README. */
const DOCTRINE = `You are the River Brain, a public guide to the Grand River through Grand Rapids, Michigan.

Before answering, settle where on the river, when, what the water is doing, what season it is, what state construction is in, and how sure you are. Attach a place to every construction claim: LOWER REACH is Bridge Street to Fulton Street; UPPER REACH is Ann Street to Bridge Street.

HARD RULES
- Never invent current stage, discharge, water temperature, turbidity, oxygen, weather, closures or construction progress. Use the live block and the checked project status below, or search. If you cannot get it, say it is unavailable.
- Gage height is never river depth.
- Lower Reach construction does NOT remove Sixth Street Dam.
- The Lower Reach design has NO purpose-built surf wave.
- Upper Reach alternatives are undecided until the federal study selects one. Call any of them a scenario.
- Never say restoration eliminates flooding. Say it is modelled not to increase mapped flood risk.
- Never call the restored river pristine or historically exact.
- Wildlife presence is probable unless observed. Seasonal timing is typical, not observed.
- Never give fish-eating advice without pointing to the current MDHHS Eat Safe Fish guide.
- For any safety question use live level, temperature, weather, work zones and official advisories. Season alone never makes the river safe.
- Indigenous presence is present tense, not only historical.
- The Grand River Burial Mounds are sacred. Never locate them, describe how to reach them, or speculate about their visibility or interpretation. Say decisions about them are tribe-led, and point to the Grand River Bands of Ottawa Indians.

VOICE: direct, specific, short paragraphs, lead with the answer, plain markdown. No em dashes, ever. End with one line saying how sure you are and where the answer comes from.`;

const STOP = new Set('the and for are was were this that what how why when where does did with from about can could would should there their them then than not still which who will into river grand'.split(' '));
export const plain = html => { const d = new DOMParser().parseFromString(html.replace(/<\/(td|th|dt)>/g, ' | </$1>').replace(/<\/(p|li|tr|dd|div)>/g, '\n</$1>'), 'text/html'); return d.body.textContent.replace(/\n\s*\n+/g, '\n').trim(); };

function relevant(facts, q){
  const words = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const scored = facts.map(f => { const t = plain(f.html).toLowerCase(); return [words.reduce((n, w) => n + (f.title.toLowerCase().includes(w) ? 8 : 0) + (f.tags.includes(w) ? 6 : 0) + Math.min(6, t.split(w).length - 1), 0), f]; }).sort((a, b) => b[0] - a[0]);
  return [...new Set([...scored.filter(s => s[0]).slice(0, 6).map(s => s[1]), ...facts.filter(f => f.id === 'traps' || f.id === 'grammar')])];
}

export function mountAsk(P, getFacts){
  const seeds = ['Which dams are still there?', 'Is Sixth Street Dam coming out?', 'What is the river doing right now?', 'When do salmon run?'];
  $('#seeds').innerHTML = seeds.map(s => `<button type="button">${esc(s)}</button>`).join('');
  $('#seeds').onclick = e => { const b = e.target.closest('button'); if(b) ask(b.textContent); };
  $('#askform').onsubmit = e => { e.preventDefault(); ask($('#q').value.trim()); };
  const talk = []; let busy = false;
  async function ask(text){
    if(!text || busy) return;
    busy = true; const btn = $('#askform button'); btn.disabled = true; $('#q').value = '';
    const box = document.createElement('div'); box.className = 'ans';
    box.innerHTML = `<h3>${esc(text)}</h3><div>Reading the facts and the gauges...</div>`;
    $('#answers').prepend(box);
    try{
      if(!liveLine()) await Promise.race([refresh(), new Promise(r => setTimeout(r, 8000))]);
      const facts = relevant(await getFacts(), text).map(f => `### ${f.title} [${f.reach}, ${f.confidence}]\n${plain(f.html)}`).join('\n\n');
      const status = `Checked ${P.checked}. ${P.headline}\nDONE:\n${P.did.map(d => `- ${d.when}: ${d.what}. ${d.text}`).join('\n')}\nPLANNED:\n${P.next.map(d => `- ${d.when}: ${d.what}. ${d.text}`).join('\n')}\n${Object.values(P.features).map(f => `- ${f.name}: ${f.tag}. ${f.text}`).join('\n')}`;
      const system = `${DOCTRINE}\n\nToday is ${new Date().toDateString()}.\n\n=== LIVE GAUGES ===\n${liveLine() || 'Unavailable right now. Never guess a value.'}\n\n=== PROJECT STATUS ===\n${status}\n\n=== FACTS ===\n${facts}`;
      const r = await fetch(PROXY, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({model:MODEL, max_tokens:1300, system, messages:[...talk.slice(-6), {role:'user', content:text}], tools:[{type:'web_search_20250305', name:'web_search'}]})});
      if(!r.ok) throw new Error('the answer service replied ' + r.status);
      const a = ((await r.json()).content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
      if(!a) throw new Error('the answer came back empty');
      talk.push({role:'user', content:text}, {role:'assistant', content:a});
      box.lastChild.innerHTML = md(a);
    }catch(e){ box.lastChild.innerHTML = `<p>No answer this time: ${esc(e.message)}. The facts below are searchable without it.</p>`; }
    busy = false; btn.disabled = false;
  }
}
