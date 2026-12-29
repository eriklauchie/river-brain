/* Checks for the interactive map and the page around it. No install needed: node tests/explorer.mjs */
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), data = f => JSON.parse(read('data/' + f));
const scripts = dir => readdirSync(new URL(dir, root)).filter(f => f.endsWith('.js')).map(f => dir + f);
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, 'cannot find ' + a); return s.slice(i, j + b.length); };
const app = read('river-explorer/app.js'), page = read('index.html'), map = read('river-explorer/index.html');
const greenway = data('greenway.json'), project = data('project.json');
let failed = 0;
async function test(name, fn){
  try{ await fn(); console.log('ok   ' + name); }catch(e){ failed++; console.log('FAIL ' + name + '\n     ' + e.message.split("\n").slice(0, 14).join('\n     ')); }
}

/* details.js with stand-ins for the parts of the page it talks to */
async function details({at = 'https://riverbrain.carbonstories.us/river-explorer/index.html#map', online = true, framed = false} = {}){
  const spot = new URL(at), opened = [], page = {document:{getElementById:() => ({scrollIntoView(){}})}, location:{hash:''}, focus(){}};
  const w = {
    location:spot, URL, console:{warn(){}}, history:{replaceState(){}}, CSS:{}, opened, open:(...a) => opened.push(a),
    document:{body:{classList:{contains:() => false}}, querySelectorAll:() => [], addEventListener(){}, activeElement:null},
    content:{addEventListener(){}, querySelector:() => null, querySelectorAll:() => [], scrollTop:0}, MutationObserver:class{ observe(){} },
    fetch:async u => online ? {ok:true, json:async () => JSON.parse(read('data/' + u.split('/').pop()))} : {ok:false, status:404},
    icon:() => '', $:() => null, setPhase(){}, riverUI:{}, section:null, detail:null, stage:2, riverIndex:2, places:{bridge:['Bridge Street']}, anchor:() => [0, 0, 0], riverLL:() => [42.97, -85.67]
  };
  w.window = w; w.parent = framed ? page : w; w.page = page;
  const run = s => vm.runInContext(s, w);
  vm.createContext(w);
  run(read('river-explorer/region-data.js')); run(read('river-explorer/project.js')); run(read('river-explorer/hub.js').split('\n')[0]);
  run('const P=window.riverProject;' + between(app, 'const stageTitles', 'readStages();\n') + between(app, 'const site=', ';') + between(app, 'const worksAt=', 'list.map(f=>[f,id])));'));
  w.shipped = JSON.parse(run('JSON.stringify(corridorData.stops)'));
  run(read('river-explorer/details.js'));
  await w.riverDetails.ready;
  w.stops = w.corridorData.stops; w.run = run;
  return w;
}
const live = await details(), D = live.riverDetails, stop = id => live.stops.findIndex(s => s.id === id);
const words = html => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

await test('every script parses', async () => {
  const check = promisify(execFile);
  await Promise.all([...scripts('js/'), ...scripts('river-explorer/')].map(f => check(process.execPath, ['--check', new URL(f, root).pathname])));
});
await test('every id the map looks up is in its page or made by a script', () => {
  const all = scripts('river-explorer/').map(read).join('\n'), LOOK = /(?<![\w$])\$\('([\w-]+)'\)/g;
  /* some ids are handed to a helper that writes the button, or are written as id="bk'+name */
  const starts = [...all.matchAll(/\bid="([\w-]+)'\s*\+/g)].map(m => m[1]);
  const rest = map + all.replace(LOOK, ''), made = id => rest.includes('id="' + id + '"') || rest.includes("'" + id + "'") || starts.some(s => id.startsWith(s));
  const missing = [...new Set([...all.matchAll(LOOK)].map(m => m[1]))].filter(id => !made(id));
  assert.deepEqual(missing, []);
});
await test('every id the page looks up is in the page or made by a script', () => {
  const all = scripts('js/').map(read).join('\n'), made = new Set([...(page + all).matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]));
  const wanted = [...all.matchAll(/\$\('#([\w-]+)'\)|getElementById\('([\w-]+)'\)/g)].map(m => m[1] || m[2]);
  assert.deepEqual([...new Set(wanted)].filter(id => !made.has(id)), []);
  const ids = [...page.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
});
await test('files are linked by relative addresses that exist', () => {
  for(const [html, dir] of [[page, ''], [map, 'river-explorer/']])
    for(const [, url] of html.matchAll(/<(?:script|link|iframe|img|a)\b[^>]*?\b(?:src|href)="([^"#][^"]*)"/g)){
      assert(!/^\/(?!\/)/.test(url), 'starts at the domain root: ' + url);
      if(!/^(?:https?:|\/\/|mailto:|data:)/.test(url)) assert(existsSync(new URL(dir + url.split(/[?#]/)[0], root)), 'missing ' + dir + url);
    }
  const own = ['js/explorer.js', ...['details', 'app', 'explore', 'greenway', 'questions', 'hub'].map(f => 'river-explorer/' + f + '.js')].map(read).join('\n');
  assert.equal(own.match(/riverbrain\.carbonstories\.us/g).length, 1, 'only the fallback for a copy that runs alone may name the domain');
});
await test('the shipped project copy matches data/project.json', () => assert.deepEqual(JSON.parse(live.run('JSON.stringify(riverProject)')), project));
await test('every place in greenway.json is on the map with its facts, dates, lead and sources', () => {
  const inside = /schema has|OSM name|Erik|Carbon river map|downtown file|sensitive site|Marker placed|^Listed here as|named .+ in the source$/;
  for(const g of greenway.stops){
    const i = stop(g.id); assert(i >= 0, g.id + ' is not on the map');
    const html = D.place(i), said = words(html);
    for(const part of (g.facts || []).flatMap(f => f.split('; '))){
      const shown = said.includes(words(part).trim().replace(/\s*\u2014\s*/g, ', '));
      if(inside.test(part)) assert(!shown, g.id + ' shows a note to editors: ' + part);
      else assert(shown || g.id === 'ah-nab-awen-park' && /^Closed from May/.test(part), g.id + ' is missing: ' + part);
    }
    if(g.lead) assert(said.includes(words(g.lead).trim()), g.id + ' lead');
    for(const url of g.sources || []) assert(html.includes('href="' + url.replaceAll('&', '&amp;') + '"'), g.id + ' source ' + url);
    assert(!/undefined|null|NaN|\[object/.test(said), g.id + ' has junk in it');
    assert(html.includes('class="placePhotos"'), g.id + ' has no place for photos');
  }
});
await test('dates read as a sentence', () => {
  const s = (status, start, goal) => D.datesOf({id:'x', status, start, goal});
  assert.equal(s('construction', 'Spring 2026', 'Late fall 2026'), 'Started spring 2026, due late fall 2026');
  assert.equal(s('completed', 'Summer 2025', 'Fall 2025'), 'Started summer 2025, finished fall 2025');
  assert.equal(s('completed', 'Sept 2025', 'Opened Aug 2026'), 'Started Sept 2025. Opened Aug 2026');
  assert.equal(s('upcoming', 'Fall 2027', 'Fall 2028'), 'Planned start fall 2027, target fall 2028');
  assert.equal(s('future', 'TBD', '2031'), 'Target 2031');
  assert.equal(s('future', 'TBD', 'TBD'), '');
  for(const x of live.stops) assert(!/undefined|^TBD|\. TBD|\.\.|, ?,/.test(D.datesOf(x)), x.id + ': ' + D.datesOf(x));
});
await test('sources have names', () => {
  const bare = live.stops.flatMap(s => D.sourcesOf(s)).filter(([url, name]) => name === new URL(url).hostname.replace(/^(www|m)\./, ''));
  assert.deepEqual([...new Set(bare.map(b => b[1]))], []);
});
await test('search finds a place by its facts and says why', () => {
  const i = stop('chief-hazy-cloud-park'); assert(i >= 0);
  assert(D.words(i).includes('ball diamonds')); assert.match(D.why(i, ['diamonds']), /ball diamonds/);
  assert.equal(D.why(i, ['hazy']), '');
});
await test('without the live files the panels say what the map ships', async () => {
  const w = await details({online:false});
  assert.deepEqual(JSON.parse(w.run('JSON.stringify(corridorData.stops)')), w.shipped);
  for(let i = 0; i < w.stops.length; i++) assert(w.riverDetails.place(i).includes('<h2>'));
});
await test('no box on the map screen is named like the timeline link, which would scroll the page to it', () => {
  const html = readFileSync(new URL('../river-explorer/index.html', import.meta.url), 'utf8');
  assert.ok(!/\bid="timeline"/.test(html));
});

await test('the moments on the timeline use the project record', () => {
  const info = JSON.parse(live.run('JSON.stringify(stageInfo)'));
  project.stages.forEach((s, i) => { assert.equal(info[i][1], s.label + ' · ' + s.when); assert.equal(info[i][3], s.text); });
  assert.deepEqual(Object.keys(JSON.parse(live.run('JSON.stringify(worksMap)'))).sort(), Object.keys(project.features).sort(), 'a part of the record has no place in the model');
});
await test('the page forwards the map\'s addresses and keeps its own', () => {
  const VIEWS = vm.runInNewContext(read('js/explorer.js').match(/const VIEWS = (\/.*\/);/)[1]);
  for(const v of ['photos', 'photos/a-1_b', 'compare', 'compare/x', 'parks', 'parks/oxford', 'parks/tour/7', 'greenway', 'greenway/tour/1', 'river', 'river/84', 'underwater/5', 'underwater/10/riffle', 'timeline', 'timeline/2027', 'history/1883', 'city/9', 'bank/6', 'night', 'michigan', 'rocks', 'place/oxford-trail', 'map/site/50']) assert(VIEWS.test(v), v);
  for(const v of ['', 'stop=oxford-trail', 'c-flood', 'model', 'imd', 'mounds', 'reader', 'photos/<b>', ...[...page.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1])]) assert(!VIEWS.test(v), v);
  for(const id of ['diagram', 'figure', 'work', 'map', 'upper', 'now', 'life', 'ask', 'facts', 'log']) assert(page.includes('id="' + id + '"'), 'the page lost #' + id);
  assert(page.indexOf('id="river-explorer"') < page.indexOf('class="top"') && page.indexOf('class="top"') < page.indexOf('id="diagram"'));
});
await test('a link to a view moves the map, and never loads this page inside its own frame', () => {
  const at = 'https://riverbrain.carbonstories.us/', heard = {}, on = {};
  const w = {URL, setTimeout, clearTimeout, innerHeight:900, history:{replaceState(){}}, location:new URL(at), addEventListener:(k, f) => { heard[k] = f; }};
  let inner = '';
  /* like a browser: an address handed to the frame's location is read against the page that hands it over */
  const spot = {get hash(){ return new URL(inner).hash; }, replace(to){ inner = new URL(to, w.location.href).href; }};
  const frame = {contentWindow:{location:spot, history:{replaceState(){}}, addEventListener(){}}, set src(to){ inner = new URL(to, at).href; },
    addEventListener:(k, f) => { on[k] = f; }, scrollIntoView(){}, getBoundingClientRect:() => ({bottom:900})};
  w.document = {baseURI:at, getElementById:id => id === 'explorer' ? frame : null, addEventListener(){}};
  vm.runInNewContext(read('js/explorer.js'), w);
  assert.equal(inner, at + 'river-explorer/index.html#map');
  on.load();
  for(const view of ['rocks', 'city/7', 'river', 'photos', 'history', 'night']){
    w.location.hash = '#' + view; heard.hashchange();
    assert.equal(inner, at + 'river-explorer/index.html#' + view);
  }
  w.location.hash = ''; heard.hashchange();
  assert.equal(inner, at + 'river-explorer/index.html#map');
});
await test('shared addresses open the page that holds the map', async () => {
  assert.equal(live.rbShare('photos/abc'), 'https://riverbrain.carbonstories.us/#photos/abc');
  assert.equal(live.rbShare('#map'), 'https://riverbrain.carbonstories.us/');
  const pages = await details({at:'https://someone.github.io/river-brain/river-explorer/index.html?x=1#city/9', framed:true});
  assert.equal(pages.rbShare('#compare/p1'), 'https://someone.github.io/river-brain/#compare/p1');
  pages.riverDetails.toPage('ask'); assert.equal(pages.page.location.hash, 'ask');
  assert.equal(pages.riverTop('https://carbonstories.us/login'), true); assert.deepEqual(pages.opened.pop(), ['https://carbonstories.us/login', '_top']);
  assert.equal(pages.riverTop('javascript:alert(1)'), false); assert.equal(pages.opened.length, 0);
});
await test('css braces and html tags pair up', () => {
  for(const f of ['css/site.css', ...readdirSync(new URL('river-explorer/', root)).filter(f => f.endsWith('.css')).map(f => 'river-explorer/' + f)]){
    let depth = 0; for(const c of read(f).replace(/\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'/g, '')){ if(c === '{') depth++; if(c === '}') depth--; assert(depth >= 0, f); } assert.equal(depth, 0, f);
  }
  const VOID = /^(?:area|br|col|hr|img|input|link|meta|source|wbr)$/;
  for(const [name, html] of [['index.html', page], ['river-explorer/index.html', map]]){
    const open = [];
    for(const [, close, tag, self] of html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/g, '').matchAll(/<(\/?)([a-z][\w-]*)\b(?:"[^"]*"|'[^']*'|[^>"'])*?(\/?)>/gi)){
      if(VOID.test(tag) || self) continue;
      if(!close) open.push(tag); else assert.equal(open.pop(), tag, name + ': </' + tag + '>');
    }
    assert.deepEqual(open, [], name);
  }
});
await test('no em dashes in the words of the map', () => {
  for(const f of ['js/explorer.js', 'river-explorer/details.js', 'river-explorer/details.css', 'river-explorer/project.js', 'index.html']) assert(!read(f).includes('\u2014'), f);
  for(let i = 0; i < live.stops.length; i++) assert(!D.place(i).includes('\u2014'), live.stops[i].id);
});
await test('one bar under the map: the header, and nothing between it and the map', () => {
  const gap = page.slice(page.indexOf('</section>', page.indexOf('id="river-explorer"')) + 10, page.indexOf('class="top"'));
  assert.equal(gap.replace(/<header\s*$/, '').trim(), '');
  assert.equal(page.match(/<nav\b/g).length, 1); assert(page.includes('id="down"') && page.includes('id="fullmap"'));
});
await test('every done and next item has a date, a source and a photo in two sizes', () => {
  const seen = new Set();
  for(const x of [...project.did, ...project.next]){
    assert(x.when && x.what && x.text && x.alt, x.what); assert(/^https:/.test(project.sources[x.src]?.url), x.what + ' source');
    assert(!seen.has(x.photo), x.photo + ' is used twice'); seen.add(x.photo);
    for(const size of ['', '-s']) assert(existsSync(new URL(`art/work/${x.photo}${size}.webp`, root)), x.photo + size);
  }
});

console.log(failed ? '\n' + failed + ' failed' : '\nall passed');
process.exit(failed ? 1 : 0);
