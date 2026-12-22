/* The live map. MapLibre, loaded only when the map is about to be seen. */
import {$, $$, esc, json, calm, plainDash} from './util.js';
import {ROCKS, DAM_STATE} from './diagram.js';
import {onLive, reading, LIVE} from './live.js';

const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';
export const STATUS = {
  construction:['Being built', '#E8842C'], upcoming:['Next up', '#D9B32E'], completed:['Opened', '#1F8F5F'],
  future:['Planned or studied', '#6B4FBB'], anchor:['Places', '#7A8596']
};
/* the project layer already draws these */
const COVERED = new Map([['lower-reach-rapids-restoration', 'arches'], ['lower-reach-dam-2-boulder-arch', 'd2'], ['sixth-street-dam', 'sixth']]);
const VIEWS = {
  rapids: {bounds:[[-85.6795, 42.9622], [-85.6712, 42.9752]], pitch:38, bearing:0},
  greenway: {bounds:[[-85.83, 42.895], [-85.33, 43.085]], pitch:0, bearing:0}
};
const ROW = {arches:[1, 4], jhooks:[1, 4], b1:[1, 4], b2:[3, 4]};
const FEAT = {arches:'arches', jhooks:'jhooks', b1:'boulders', b2:'boulders'};
const WORD = {s:'standing', o:'coming out', g:'removed'};

function script(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('map library did not load')); document.head.append(s); }); }

export async function makeMap({P, geo, getStage, pickFeature}){
  const [gw, gg] = await Promise.all([json('data/greenway.json'), json('data/greenway-geo.json')]);
  const stops = gw.stops.filter(s => !COVERED.has(s.id)), shown = new Set(['construction', 'upcoming', 'completed', 'future']);
  let map = null, pins = {}, q = '', loaded = false;

  /* ---- side panel works with or without the map itself ---- */
  const src = u => { try{ return new URL(u).hostname.replace(/^www\./, ''); }catch{ return u; } };
  function stopCard(s){
    const facts = (s.facts || []).filter(f => !/schema|carbon/i.test(f));
    $('#mapcard').innerHTML = `<h3>${esc(s.name)}</h3><p><span class="dot" style="--c:${STATUS[s.status][1]};display:inline-block;vertical-align:-1px;margin-right:7px"></span>${STATUS[s.status][0]}${s.goal ? `. ${s.status === 'completed' ? 'Listed completion' : 'Goal'}: ${esc(plainDash(s.goal))}` : ''}</p>
      <p>${esc(plainDash(s.blurb))}</p>${facts.length ? `<ul>${facts.slice(0, 5).map(f => `<li>${esc(plainDash(f))}</li>`).join('')}</ul>` : ''}
      <p class="src">${s.precision === 'site' ? '' : 'The marker shows the general area. '}Sources: ${s.sources.slice(0, 3).map(u => `<a href="${esc(u)}" rel="noopener">${esc(src(u))}</a>`).join(', ')}</p>`;
    $('#mapside').scrollTop = 0;
  }
  function featureCard(f){
    const x = P.features[f], dam = /^d\d$/.test(f) ? DAM_STATE[getStage()][f] : null;
    $('#mapcard').innerHTML = `<h3>${esc(x.name)}</h3><p><b>${dam ? 'At this moment: ' + WORD[dam] : esc(x.tag)}</b></p><p>${esc(x.text)}</p>${x.note ? `<p class="src">${esc(x.note)}</p>` : ''}
      <p class="src">Sources: ${x.src.map(k => `<a href="${esc(P.sources[k].url)}" rel="noopener">${esc(P.sources[k].name)}</a>`).join(', ')}</p>`;
    $('#mapside').scrollTop = 0;
  }
  function gaugeCard(id){
    const up = id === '04118564';
    const rows = (up ? [['Water temperature', 'temp'], ['Turbidity', 'turb'], ['Dissolved oxygen', 'oxy']] : [['Flow', 'flow'], ['Gage height', 'stage']])
      .map(([l, k]) => `<tr><td>${l}</td><td><b>${reading(k)?.join(' ') || 'Not reporting'}</b></td></tr>`).join('');
    $('#mapcard').innerHTML = `<h3>${up ? 'North Park Street gauge' : 'Grand Rapids gauge'}</h3><table>${rows}</table><p>${up ? 'Upstream of downtown.' : 'By Fulton Street. Gage height is not the depth of the river.'} <a href="https://waterdata.usgs.gov/monitoring-location/USGS-${id}/">USGS ${id}</a></p>`;
  }
  function intro(){
    $('#mapcard').innerHTML = `<h3>Tap anything on the map</h3><p>Greenway project statuses were last reviewed on ${esc(new Date(gw.version + 'T12:00').toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}))}.</p>`;
  }
  const visible = () => stops.filter(s => q ? (s.name + ' ' + s.place + ' ' + s.blurb).toLowerCase().includes(q) : shown.has(s.status));
  function list(){
    const v = visible().sort((a, b) => Object.keys(STATUS).indexOf(a.status) - Object.keys(STATUS).indexOf(b.status));
    $('#maplist').innerHTML = v.map(s => `<li><button data-stop="${esc(s.id)}"><span class="dot" style="--c:${STATUS[s.status][1]}"></span><span>${esc(s.name)}<small>${STATUS[s.status][0]}, ${esc(s.place.replace(/, MI$/, ''))}</small></span></button></li>`).join('') || '<li>Nothing matches. Try a street, a town or a park.</li>';
    if(loaded){
      map.getSource('stops').setData({type:'FeatureCollection', features:v.map(s => ({type:'Feature', properties:{id:s.id, c:STATUS[s.status][1]}, geometry:{type:'Point', coordinates:[s.lon, s.lat]}}))});
      map.setFilter('segs', ['in', ['get', 'st'], ['literal', [...shown]]]);
    }
  }
  function openStop(id){
    if(COVERED.has(id)) return featureCard(COVERED.get(id));
    const s = stops.find(x => x.id === id); if(!s) return false;
    stopCard(s); history.replaceState(null, '', '#stop=' + id);
    map?.flyTo({center:[s.lon, s.lat], zoom:s.precision === 'site' ? 15.5 : 14, pitch:0, animate:!calm.matches});
    return true;
  }
  $('#mapfilter').innerHTML = Object.entries(STATUS).map(([k, [t, c]]) => `<button data-s="${k}" aria-pressed="${shown.has(k)}"><span class="dot" style="--c:${c}"></span>${t}</button>`).join('');
  $('#mapfilter').onclick = e => { const b = e.target.closest('button'); if(!b) return; const k = b.dataset.s; shown.has(k) ? shown.delete(k) : shown.add(k); b.setAttribute('aria-pressed', shown.has(k)); list(); };
  $('#mapq').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  $('#maplist').onclick = e => { const b = e.target.closest('[data-stop]'); if(b) openStop(b.dataset.stop); };
  intro(); list();

  /* ---- geometry: metres along and share across, to longitude and latitude ---- */
  const order = Object.entries(geo.stations).sort((a, b) => a[1] - b[1]);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  function ll([s, t]){
    let i = 0; while(i < order.length - 2 && s > order[i + 1][1]) i++;
    const [a, sa] = order[i], [b, sb] = order[i + 1], k = (s - sa) / (sb - sa);
    return mix(mix(geo.lines[a][0], geo.lines[b][0], k), mix(geo.lines[a][1], geo.lines[b][1], k), (1 - t) / 2);
  }
  const fc = features => ({type:'FeatureCollection', features});
  const dams = () => fc(['sixth', 'd4', 'd3', 'd2', 'd1'].map(d => ({type:'Feature', properties:{f:d, st:d === 'sixth' ? 's' : DAM_STATE[getStage()][d]}, geometry:{type:'LineString', coordinates:geo.lines[d]}})));
  const rocks = fc(Object.keys(ROW).flatMap(k => ROCKS[k].map(p => ({type:'Feature', properties:{k, f:FEAT[k]}, geometry:{type:'Point', coordinates:ll(p)}}))));
  const segs = fc(/* only routes traced from OpenStreetMap: the hand-sketched ones land in the river */ gw.segments.flatMap(s => (gg.segments[s.id] || []).map(c => ({type:'Feature', properties:{id:s.id, st:s.status, c:STATUS[s.status][1]}, geometry:{type:'LineString', coordinates:c}}))));

  function stage(){
    if(!loaded) return;
    const id = getStage(), i = P.stages.findIndex(s => s.id === id);
    map.getSource('dams').setData(dams());
    map.setFilter('rocks', ['in', ['get', 'k'], ['literal', Object.keys(ROW).filter(k => i >= ROW[k][0] && i <= ROW[k][1])]]);
    for(const d of ['d4', 'd3', 'd2', 'd1']){ const st = DAM_STATE[id][d], el = pins[d];
      el.classList.toggle('gone', st === 'g'); el.classList.toggle('out', st === 'o');
      el.firstChild.textContent = `Dam ${d[1]}, ${WORD[st]}`; }
  }
  const go = v => { const c = VIEWS[v]; map.fitBounds(c.bounds, {pitch:c.pitch, bearing:c.bearing, padding:24, animate:loaded && !calm.matches}); };

  async function boot(){
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = ML + '.css'; document.head.append(css);
    await script(ML + '.js');
    const ml = window.maplibregl;
    /* OpenFreeMap needs no key. If it is down, plain OpenStreetMap tiles stand in. */
    const style = await json('https://tiles.openfreemap.org/styles/positron').catch(() => ({version:8, sources:{base:{type:'raster', tileSize:256, tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], maxzoom:19, attribution:'\u00a9 OpenStreetMap contributors'}}, layers:[{id:'base', type:'raster', source:'base'}]}));
    $('#mapbox').innerHTML = '';
    map = new ml.Map({container:'mapbox', bounds:VIEWS.rapids.bounds, fitBoundsOptions:{padding:24}, pitch:VIEWS.rapids.pitch, minZoom:9, maxZoom:18.5, cooperativeGestures:true, attributionControl:{compact:true},
      style});
    map.addControl(new ml.NavigationControl({visualizePitch:true}), 'top-right');
    map.on('error', e => console.warn('map:', e.error?.message || e));
    await new Promise(ok => map.once('load', ok));
    const src = (id, data) => map.addSource(id, {type:'geojson', data});
    map.addSource('sat', {type:'raster', tileSize:256, tiles:['https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'], maxzoom:16, attribution:'Imagery: USGS The National Map'});
    map.addLayer({id:'sat', type:'raster', source:'sat', layout:{visibility:'none'}});
    src('dams', dams()); src('rocks', rocks); src('segs', segs); src('stops', fc([]));
    /* the base style is grey; make its water read as water */
    if(map.getLayer('water')) map.setPaintProperty('water', 'fill-color', '#8DBBF2');
    if(map.getLayer('waterway')) map.setPaintProperty('waterway', 'line-color', '#8DBBF2');
    map.addLayer({id:'segs', type:'line', source:'segs', layout:{'line-cap':'round', 'line-join':'round'}, paint:{'line-color':['get', 'c'], 'line-width':['interpolate', ['linear'], ['zoom'], 10, 4, 15, 7]}});
    map.addLayer({id:'rocks', type:'circle', source:'rocks', minzoom:12.5, paint:{'circle-color':'#F3E7CB', 'circle-stroke-color':'#6E6142', 'circle-stroke-width':1, 'circle-radius':['interpolate', ['linear'], ['zoom'], 13, 1.2, 15.5, 4, 18, 13], 'circle-pitch-alignment':'map'}});
    map.addLayer({id:'dams', type:'line', source:'dams', filter:['!=', ['get', 'st'], 'g'], paint:{'line-color':['match', ['get', 'st'], 'o', '#FF8F1C', '#252A36'], 'line-width':['interpolate', ['linear'], ['zoom'], 12, 2, 16, 9]}});
    map.addLayer({id:'gone', type:'line', source:'dams', filter:['==', ['get', 'st'], 'g'], paint:{'line-color':'#fff', 'line-width':2.5, 'line-dasharray':[2, 2]}});
    map.addLayer({id:'stops', type:'circle', source:'stops', paint:{'circle-color':['get', 'c'], 'circle-stroke-color':'#fff', 'circle-stroke-width':2, 'circle-radius':['interpolate', ['linear'], ['zoom'], 10, 6, 15, 10]}});

    const pin = (cls, txt, at, anchor, fn, offset) => { const b = document.createElement('button'); b.className = 'pin ' + cls; b.innerHTML = '<span></span>'; b.firstChild.textContent = txt; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); new ml.Marker({element:b, anchor, offset}).setLngLat(at).addTo(map); return b; };
    pin('dam', 'Sixth Street Dam', geo.lines.sixth[1], 'left', () => pick('sixth'), [6, 0]);
    for(const d of ['d4', 'd3', 'd2', 'd1']) pins[d] = pin('dam', '', geo.lines[d][1], 'left', () => pick(d), [6, d === 'd4' ? -8 : d === 'd3' ? 8 : 0]);
    pin('dam', 'Ah-Nab-Awen Park', [-85.6766, 42.9691], 'right', () => pick('park'));
    const g1 = pin('gauge', 'Gauge', [-85.67725, 42.96308], 'right', () => gaugeCard('04119000'));
    const g2 = pin('gauge', 'Gauge', [-85.66083, 43.02278], 'bottom', () => gaugeCard('04118564'));
    onLive(() => { const f = reading('flow'), s = reading('stage'), t = reading('temp'), none = LIVE.tried ? 'Gauge not reachable' : 'Reading gauge';
      g1.firstChild.innerHTML = f || s ? `<b>${f ? f.join(' ') : ''}</b>${s ? `<br>${s.join(' ')} gage height` : ''}` : none;
      g2.firstChild.innerHTML = t ? `<b>${t.join(' ')}</b> water` : none; });

    const pick = f => { featureCard(f); pickFeature(f); };
    const hits = ['stops', 'rocks', 'dams', 'gone'];
    const box = p => [[p.x - 7, p.y - 7], [p.x + 7, p.y + 7]];
    map.on('click', e => { const h = map.queryRenderedFeatures(box(e.point), {layers:hits})[0]; if(!h) return; h.layer.id === 'stops' ? openStop(h.properties.id) : pick(h.properties.f); });
    map.on('mousemove', e => { map.getCanvas().style.cursor = map.queryRenderedFeatures(box(e.point), {layers:hits}).length ? 'pointer' : ''; });
    const wide = () => $('#mapbox').classList.toggle('wide', map.getZoom() < 13.6); map.on('zoom', wide); wide();
    loaded = true; stage(); list();

    $('#mapview').onclick = e => { const b = e.target.closest('button'); if(!b) return; press('#mapview', b); go(b.dataset.v); };
    $('#mapbase').onclick = e => { const b = e.target.closest('button'); if(!b) return; press('#mapbase', b); const s = b.dataset.b === 'sat';
      map.setLayoutProperty('sat', 'visibility', s ? 'visible' : 'none'); if(map.getLayer('bld')) map.setLayoutProperty('bld', 'visibility', s ? 'none' : 'visible');
      if(s) $('#mapcard').innerHTML = '<h3>Satellite photo</h3><p>The photo may be older than the 2026 work. The lines and rocks drawn on top show the moment you picked.</p>'; };
    /* buildings in 3D, once everything else is up */
    map.once('idle', async () => { try{
      const c = await json('data/city.json');
      src('bld', fc(c.buildings.filter(b => b.p.length > 2 && b.p[0][0] > 42.955 && b.p[0][0] < 42.985 && b.p[0][1] < -85.664).map(b => ({type:'Feature', properties:{h:b.h || 6}, geometry:{type:'Polygon', coordinates:[[...b.p, b.p[0]].map(([a, o]) => [o, a])]}}))));
      map.addLayer({id:'bld', type:'fill-extrusion', source:'bld', minzoom:13.5, layout:{visibility:$('#mapbase [data-b=sat]').getAttribute('aria-pressed') === 'true' ? 'none' : 'visible'}, paint:{'fill-extrusion-color':'#D8DEE6', 'fill-extrusion-height':['get', 'h'], 'fill-extrusion-opacity':.75}}, 'stops');
    }catch(e){ console.warn('buildings:', e.message); } });
  }
  const press = (g, b) => $$('button', $(g)).forEach(x => x.setAttribute('aria-pressed', x === b));

  try{ await boot(); }
  catch(e){ console.warn(e); map = null; $('#mapbox').innerHTML = '<p class="mapload">The map cannot be drawn in this browser. The diagram above and the project list beside this still work.</p>'; }
  return {stage, openStop, show(f){ featureCard(f); if(map){ const at = {park:[-85.6766, 42.9691], arches:ll([730, 0]), jhooks:ll([1060, .8]), boulders:ll([1150, 0]), riffle:ll([480, 0]), coffer:ll([640, .5])}[f] || ll([geo.stations[f], 0]); map.flyTo({center:at, zoom:16.3, pitch:38, animate:!calm.matches}); } }};
}
