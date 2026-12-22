/* Live readings. Nothing here is ever guessed: a missing value stays missing. */
import {$, $$, esc, json, when} from './util.js';

const FLOW = '04119000', QUAL = '04118564';
const CODES = {'00060':'flow', '00065':'stage', '00010':'temp', '63680':'turb', '00300':'oxy'};
const NEED = [[FLOW, 'flow'], [FLOW, 'stage'], [QUAL, 'temp'], [QUAL, 'turb'], [QUAL, 'oxy']];
const PAGE = id => `https://waterdata.usgs.gov/monitoring-location/USGS-${id}/`;
export const LIVE = {v:{}, series:[], fc:null, median:null, wx:null, tried:false};
const subs = []; export const onLive = f => { subs.push(f); f(LIVE); };
const n = (v, d = 0) => v.toLocaleString('en-US', {maximumFractionDigits:d, minimumFractionDigits:d});
const wants = (site, key) => NEED.some(([s, k]) => s === site && k === key);

async function classicUsgs(){
  const j = await json(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${FLOW},${QUAL}&parameterCd=${Object.keys(CODES)}&siteStatus=all`, {cache:'no-store'});
  const v = {};
  for(const ts of j.value.timeSeries){
    const site = ts.sourceInfo.siteCode[0].value, key = CODES[ts.variable.variableCode[0].value];
    if(!wants(site, key)) continue;
    const pts = (ts.values[0]?.value || []).map(p => ({t:+new Date(p.dateTime), v:+p.value})).filter(p => isFinite(p.v) && p.v > -99999);
    if(pts.length) v[key] = pts.at(-1);
  }
  if(!Object.keys(v).length) throw new Error('no values');
  return v;
}
async function newUsgs(){
  const v = {};
  const got = await Promise.all([FLOW, QUAL].map(id => json(`https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?monitoring_location_id=USGS-${id}&f=json&limit=50`, {cache:'no-store'})));
  got.forEach((j, i) => { for(const {properties:p} of j.features){
    const key = CODES[p.parameter_code], val = p.value == null ? NaN : +p.value, at = +new Date(p.time);
    /* retired sensors are listed too, so keep the newest */
    if(wants([FLOW, QUAL][i], key) && isFinite(val) && val > -99999 && !(v[key]?.t >= at)) v[key] = {t:at, v:val};
  } });
  if(!Object.keys(v).length) throw new Error('no values');
  return v;
}
/* USGS is retiring the first service and it can be slow. If it fails, or takes more than
   2.5 seconds, its replacement joins in and the first good answer wins. */
function usgs(){
  const a = classicUsgs();
  return Promise.any([a, Promise.race([a.then(() => new Promise(() => {})), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(newUsgs)])
    .catch(() => { throw new Error('neither USGS service answered'); });
}
/* the past week, only if the Weather Service feed below did not bring it (this query is slow) */
async function week(){
  const j = await json(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${FLOW}&parameterCd=00065&period=P7D`);
  return j.value.timeSeries[0].values[0].value.map(p => ({t:+new Date(p.dateTime), v:+p.value})).filter(p => isFinite(p.v) && p.v > -99999);
}
async function forecast(){
  const j = await json('https://api.water.noaa.gov/nwps/v1/gauges/GDRM4/stageflow');
  const pts = (j.forecast?.data || []).map(p => ({t:+new Date(p.validTime), v:+p.primary})).filter(p => isFinite(p.v) && p.v > -900 && p.t > Date.now() - 36e5);
  const obs = (j.observed?.data || []).map(p => ({t:+new Date(p.validTime), v:+p.primary})).filter(p => isFinite(p.v) && p.v > -900 && p.t > Date.now() - 7 * 864e5);
  return {pts, obs, issued:j.forecast?.issuedTime};
}
async function median(){
  const r = await fetch(`https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=${FLOW}&statReportType=daily&statTypeCd=median&parameterCd=00060`);
  if(!r.ok) throw new Error('median ' + r.status);
  const rows = (await r.text()).split('\n').filter(l => l && l[0] !== '#').map(l => l.split('\t')), c = rows[0];
  const d = new Date(), hit = rows.slice(2).find(f => +f[c.indexOf('month_nu')] === d.getMonth() + 1 && +f[c.indexOf('day_nu')] === d.getDate());
  const m = hit ? +hit[c.indexOf('p50_va')] : NaN;
  return isFinite(m) ? m : null;
}
const weather = () => json('https://api.open-meteo.com/v1/forecast?latitude=42.9685&longitude=-85.6755&current=temperature_2m,apparent_temperature,wind_speed_10m,precipitation&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FDetroit').then(j => j.current);

let run = null;
export const refresh = () => run ||= load().finally(() => { run = null; });
async function load(){
  const tell = () => subs.forEach(s => s(LIVE));
  /* each source paints as it lands. On failure the last reading stays, with its own time, and goes stale in plain sight */
  const take = (p, f) => p.then(x => { f(x); tell(); }).catch(e => console.warn('live:', e.message));
  await Promise.all([
    take(usgs(), v => { LIVE.v = v; }),
    take(forecast().then(async f => { LIVE.fc = f; return f.obs.length ? f.obs : week(); }, e => { console.warn('live:', e.message); return week(); }), s => { LIVE.series = s; }),
    LIVE.median == null ? take(median(), m => { LIVE.median = m; }) : null,
    take(weather(), w => { LIVE.wx = w; })
  ]);
  LIVE.tried = true; tell();
}
const old = r => Date.now() - r.t > 3 * 36e5;
const F = c => c * 9 / 5 + 32;
export function reading(key){
  const r = LIVE.v[key]; if(!r) return null;
  return {flow:[n(r.v), 'cfs'], stage:[n(r.v, 2), 'ft'], temp:[n(F(r.v)), '\u00b0F'], turb:[n(r.v, 1), 'FNU'], oxy:[n(r.v, 1), 'mg/L']}[key];
}
export function liveLine(){
  const v = LIVE.v; if(!Object.keys(v).length) return '';
  return Object.keys(v).map(k => `${{flow:'Discharge (USGS 04119000)', stage:'Gage height, not depth (USGS 04119000)', temp:'Water temperature (USGS 04118564)', turb:'Turbidity (USGS 04118564)', oxy:'Dissolved oxygen (USGS 04118564)'}[k]}: ${reading(k).join(' ')}, read ${when(v[k].t)}`).join('\n');
}

export function mountLive(){
  onLive(paint);
  refresh();
  setInterval(() => { if(!document.hidden) refresh(); }, 5 * 6e4);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) refresh(); });
  new ResizeObserver(chart).observe($('#chart'));
}
function paint(L){
  for(const k of ['flow', 'stage', 'temp']){
    const r = reading(k);
    $(`[data-live=${k}]`).innerHTML = r ? `${esc(r[0])}<small>${esc(r[1])}</small>` : L.tried ? 'No reading' : '...';
  }
  const ts = ['flow', 'stage', 'temp'].map(k => L.v[k]).filter(Boolean);
  const oldest = ts.length ? ts.reduce((a, b) => a.t < b.t ? a : b) : null;
  $('[data-live=asof]').textContent = oldest ? (old(oldest) ? 'Not current. Last reading ' : 'Live from USGS, ') + when(oldest.t) : L.tried ? 'The gauges cannot be reached right now' : 'Reading the gauges';

  /* one-sentence read */
  const {flow, stage} = L.v; let line = L.tried ? 'The gauges cannot be reached right now, so this page will not guess. Try the USGS links below.' : 'Reading the gauges.';
  if(flow){
    const m = L.median, q = m ? flow.v / m : null;
    line = `${n(flow.v)} cubic feet of water a second at Grand Rapids` + (q ? `, ${q < .6 ? 'well below' : q < .9 ? 'a little below' : q <= 1.1 ? 'about' : q <= 1.6 ? 'above' : 'well above'} the usual ${n(m)} for this date.` : '.');
    if(stage) line += stage.v >= 18 ? ' The river is above flood stage.' : stage.v >= 12 ? ' The river is at bankfull or higher.' : ` Flood stage is 18 ft and the gauge reads ${n(stage.v, 2)} ft.`;
    if(old(flow)) line = `Last reading ${when(flow.t)}: ` + line;
  }
  $('#nowline').textContent = line;

  const row = (name, key, site, note) => { const r = reading(key), v = L.v[key];
    return `<div><dt>${name}</dt><dd>${r ? `${esc(r[0])} <small>${esc(r[1])}</small>` : '<small>Not reporting</small>'}</dd><p>${note} <a href="${PAGE(site)}">USGS ${site}</a>${v && old(v) ? `. Not current, read ${when(v.t)}` : ''}</p></div>`; };
  let h = row('Water temperature', 'temp', QUAL, L.v.temp && F(L.v.temp.v) < 50 ? 'Cold enough to be dangerous within minutes.' : 'Read at North Park Street, upstream of downtown.')
    + row('Clarity', 'turb', QUAL, 'Turbidity. Lower is clearer; under 10 is fairly clear.')
    + row('Dissolved oxygen', 'oxy', QUAL, 'Trout and salmon do best at 7 or more.');
  if(L.fc?.pts.length){ const mx = L.fc.pts.reduce((a, b) => b.v > a.v ? b : a);
    h += `<div><dt>Highest in the forecast</dt><dd>${n(mx.v, 1)} <small>ft</small></dd><p>${when(mx.t)}. <a href="https://water.noaa.gov/gauges/GDRM4">National Weather Service</a></p></div>`; }
  else if(L.tried) h += '<div><dt>Forecast</dt><dd><small>Not available</small></dd><p><a href="https://water.noaa.gov/gauges/GDRM4">National Weather Service</a></p></div>';
  if(L.wx) h += `<div><dt>Air downtown</dt><dd>${n(L.wx.temperature_2m)} <small>\u00b0F</small></dd><p>Feels like ${n(L.wx.apparent_temperature)}, wind ${n(L.wx.wind_speed_10m)} mph. Weather model, <a href="https://open-meteo.com/">Open-Meteo</a></p></div>`;
  $('#reads').innerHTML = h;
  chart();
}

function chart(){
  const el = $('#chart'), W = el.clientWidth;
  if(!W) return;
  const step = Math.max(1, Math.floor(LIVE.series.length / 200));
  const a = LIVE.series.filter((_, i, s) => i % step === 0 || i === s.length - 1);
  const last = a.at(-1), b = (LIVE.fc?.pts || []).filter(p => !last || p.t > last.t);
  if(a.length + b.length < 2){ if(LIVE.tried) el.innerHTML = '<figcaption>Gage height</figcaption><p>No gage height history is available right now.</p>'; return; }
  const all = [...a, ...b], H = 280, m = {l:34, r:12, t:22, b:28};
  const t0 = all[0].t, t1 = all.at(-1).t, lo = Math.floor(Math.min(...all.map(p => p.v)) - .3), hi = Math.ceil(Math.max(...all.map(p => p.v)) + .3);
  const x = t => m.l + (t - t0) / (t1 - t0) * (W - m.l - m.r), y = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
  const path = p => 'M' + p.map(q => `${x(q.t).toFixed(1)} ${y(q.v).toFixed(1)}`).join('L');
  const stepY = Math.max(1, Math.ceil((hi - lo) / 5)); let g = '';
  for(let v = lo; v <= hi; v += stepY) g += `<path d="M${m.l} ${y(v)}H${W - m.r}" stroke="#C9D4E1"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const day = new Date(t0); day.setHours(24, 0, 0, 0);
  for(let i = 0, every = Math.ceil((t1 - t0) / 864e5 / (W / 80)); +day < t1 - 2e7; day.setDate(day.getDate() + 1), i++) if(i % every === 0) g += `<text x="${x(+day)}" y="${H - 6}" text-anchor="middle">${day.toLocaleDateString('en-US', {month:'short', day:'numeric'})}</text>`;
  for(const [v, t] of [[12, 'Bankfull, 12 ft'], [18, 'Flood stage, 18 ft'], [21, 'Moderate flood, 21 ft'], [23, 'Major flood, 23 ft']]) if(v > lo && v < hi) g += `<path d="M${m.l} ${y(v)}H${W - m.r}" stroke="#C5281C" stroke-width="1.5"/><text x="${m.l + 4}" y="${y(v) - 5}">${t}</text>`;
  if(a.length) g += `<path d="${path(a)}" fill="none" stroke="#1D4289" stroke-width="2.5"/><text x="${x(t0) + 2}" y="14">Measured</text>`;
  if(b.length) g += `<path d="${path(last ? [last, ...b] : b)}" fill="none" stroke="#1D4289" stroke-width="2.5" stroke-dasharray="3 5" stroke-linecap="round"/><text x="${W - m.r}" y="14" text-anchor="end">Forecast</text>`;
  if(last && b.length) g += `<path d="M${x(last.t)} ${m.t}V${H - m.b}" stroke="#7F8EA3"/><circle cx="${x(last.t)}" cy="${y(last.v)}" r="5" fill="#1D4289" stroke="#EEF3F8" stroke-width="2"/>`;
  const daily = Object.values(Object.fromEntries(all.map(p => [new Date(p.t).toDateString(), p])));
  const open = $('#chart details')?.open;
  el.innerHTML = `<figcaption>Gage height at Grand Rapids, feet: the past week${b.length ? ' and the forecast' : ''}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Line chart of gage height. The table below has the values.">${g}<path id="xh" stroke="#252A36" visibility="hidden"/></svg>
    <div class="tip" hidden></div>
    <details${open ? ' open' : ''}><summary>Show as a table</summary><table><tr><th>Last value of the day</th><th>Feet</th><th></th></tr>${daily.map(p => `<tr><td>${when(p.t)}</td><td>${n(p.v, 2)}</td><td>${last && p.t > last.t || !last ? 'Forecast' : 'Measured'}</td></tr>`).join('')}</table></details>`;
  const svg = $('svg', el), tip = $('.tip', el), xh = $('#xh', el);
  svg.onpointermove = e => {
    const r = svg.getBoundingClientRect(), t = t0 + (e.clientX - r.left - m.l) / (W - m.l - m.r) * (t1 - t0);
    const p = all.reduce((q, c) => Math.abs(c.t - t) < Math.abs(q.t - t) ? c : q);
    xh.setAttribute('d', `M${x(p.t)} ${m.t}V${H - m.b}`); xh.setAttribute('visibility', 'visible');
    tip.hidden = false; tip.textContent = `${n(p.v, 2)} ft, ${when(p.t)}${last && p.t > last.t ? ', forecast' : ''}`;
    tip.style.top = svg.offsetTop + y(p.v) - 42 + 'px'; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(p.t) - tip.offsetWidth / 2)) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); };
}
