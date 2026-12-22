/* The diagram: the river from above and from the side, drawn from the real distances
   in data/river-map.json, at five moments listed in data/project.json. */
import {$, $$, esc, calm} from './util.js';

const DAMS = ['d4', 'd3', 'd2', 'd1'];
/* s = still standing, o = coming out, g = gone, by stage */
export const DAM_STATE = {
  before: {d4:'s', d3:'s', d2:'s', d1:'s'}, season1:{d4:'s', d3:'s', d2:'o', d1:'o'},
  winter: {d4:'s', d3:'s', d2:'g', d1:'g'}, season2:{d4:'o', d3:'o', d2:'g', d1:'g'},
  done:   {d4:'g', d3:'g', d2:'g', d1:'g'}
};
const FROM = {coffer:[1, 1], arches:[1, 4], jhooks:[1, 4], b1:[1, 4], b2:[3, 4], riffle:[4, 4], white:[2, 4]};
/* where each dam's drop is spread once it is out, metres below Sixth Street */
const RAMP = {d4:[372, 468], d3:[468, 640], d2:[640, 775], d1:[775, 905]};
const S0 = -70, S1 = 1305;
const NAMES = {i196:'I-196', bridge:'Bridge St', gillett:'Gillett Bridge', pearl:'Pearl St', blue:'Blue Bridge', fulton:'Fulton St'};

function rng(seed){ return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/* boulder spots shared with the map: s = metres along, t = across, -1 east bank to 1 west bank */
export const ROCKS = (() => {
  const r = rng(77), spots = (n, a, b) => Array.from({length:n}, () => [a + r() * (b - a), (r() * 2 - 1) * .8]);
  const arches = [686, 710, 734].flatMap(s => Array.from({length:15}, (_, i) => { const t = (i / 14) * 1.88 - .94; return [s + 15 * t * t, t]; }));
  const hook = (s, side) => Array.from({length:7}, (_, i) => { const a = i / 6; return [s - 34 * Math.sin(a * 2.1), side * (.96 - .42 * a)]; });
  return {arches, b1:[...spots(15, 790, 850), ...spots(20, 1108, 1235)], b2:[...spots(24, 455, 640), ...spots(8, 380, 435)],
    jhooks:[...hook(958, 1), ...hook(1050, 1), ...hook(1180, 1)]};
})();

export function makeDiagram(box, P, geo, onPick){
  const st = geo.stations, ids = P.stages.map(s => s.id);
  let stage = P.now, sel = null, p = target(stage), raf = 0, D = null;

  function target(id){ const o = {}; for(const d of DAMS) o[d] = {s:1, o:.5, g:0}[DAM_STATE[id][d]]; return o; }

  function profile(q){
    const pts = [];
    for(let s = S0; s <= S1; s += 3){
      let z = -.0009 * s - 2.6 * smooth((s + 3) / 6), rough = 0;
      for(const d of DAMS){
        const [a, b] = RAMP[d];
        z -= q[d] * smooth((s - st[d] + 3) / 6) + (1 - q[d]) * Math.max(0, Math.min(1, (s - a) / (b - a)));
        if(s > a && s < b) rough = Math.max(rough, 1 - q[d]);
        rough += q[d] * .8 * Math.max(0, 1 - Math.abs(s - st[d] - 14) / 14);
      }
      rough += 1.1 * Math.max(0, 1 - Math.abs(s - 16) / 16);
      pts.push([s, z + rough * .1 * Math.sin(s * .37) + rough * .05 * Math.sin(s * .91), rough]);
    }
    return pts;
  }

  function draw(){
    const W = Math.max(300, box.clientWidth), tall = W < 760;
    const r = rng(5);
    const fs = 14;
    let h = '', H;
    /* ---- plan ---- */
    const k = tall ? .56 : W / (S1 - S0);
    const X = s => (s - S0) * W / (S1 - S0);
    const half = tall ? 52 : Math.max(50, 67 * k), cx = 162, topY = 34, cy = topY + 26 + half;
    const at = tall ? (s, t) => [cx - t * half, (s - S0) * k] : (s, t) => [X(s), cy + t * half];
    const line = (a, b) => `M${a.map(n => n.toFixed(1))}L${b.map(n => n.toFixed(1))}`;
    const dot = ([s, t], R) => { const [x, y] = at(s, t), a = R * (.75 + r() * .5); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${a.toFixed(1)}" ry="${(a * .8).toFixed(1)}"/>`; };
    const R = tall ? 3.1 : Math.max(3, 4.2 * k);
    const planH = tall ? (S1 - S0) * k : cy + half + 30;
    const rect = (s0, t0, s1, t1, attr) => { const a = at(s0, t0), b = at(s1, t1); return `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(a[0] - b[0])}" height="${Math.abs(a[1] - b[1])}" ${attr}/>`; };
    const g = (f, inner, cls = '') => `<g data-f="${f}" class="${cls}" tabindex="0" role="button" aria-label="${esc(P.features[f].name)}">${inner}</g>`;

    h += rect(S0, -1, S1, 1, 'fill="#307FE2"');
    /* slow flow lines so the direction reads */
    for(let i = 0; i < 26; i++){ const s = S0 + 20 + r() * (S1 - S0 - 120), t = (r() * 2 - 1) * .85; h += `<path d="${line(at(s, t), at(s + 34, t))}" stroke="#8DBBF2" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`; }
    /* park on the west bank, Bridge Street to Pearl Street */
    const pw = tall ? 16 : 20;
    { const a = at(st.bridge + 8, 1), b = at(st.pearl - 8, 1);
      const [x, y, w, hh] = tall ? [a[0] - pw - 2, a[1], pw, b[1] - a[1]] : [a[0], a[1] + 3, b[0] - a[0], pw];
      h += g('park', `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${hh}" rx="4" fill="#34B78F"/>` + (tall
        ? `<text x="${x - 8}" y="${(a[1] + b[1]) / 2 - 8}" text-anchor="end" font-size="${fs}">Ah-Nab-</text><text x="${x - 8}" y="${(a[1] + b[1]) / 2 + 9}" text-anchor="end" font-size="${fs}">Awen Park</text>`
        : `<text x="${x + w / 2}" y="${y + 15}" text-anchor="middle" font-size="${fs}" font-weight="500" style="fill:#0E2A22">Ah-Nab-Awen Park</text>`)); }
    /* bridges */
    for(const b in NAMES){
      const a = at(st[b], -1.12), c = at(st[b], 1.12);
      h += `<path d="${line(a, c)}" stroke="#0F2855" stroke-width="${tall ? 7 : 11}" opacity=".92"/>`;
      const y = st[b] === st.pearl && tall ? c[1] + 6 : c[1] + 5;
      h += tall ? `<text x="${at(st[b], 1)[0] - pw - 8}" y="${y}" font-size="${fs}" text-anchor="end">${b === 'gillett' ? 'Gillett Br' : NAMES[b]}</text>`
                : `<text x="${a[0]}" y="22" font-size="${fs}" text-anchor="middle">${NAMES[b]}</text><path d="M${a[0]} 28V${a[1]}" stroke="#9DB6DF"/>`;
    }
    /* rock and works */
    const layer = (key, inner) => `<g class="fade" data-l="${key}">${inner}</g>`;
    h += layer('b1', g('boulders', `<g class="hit" fill="#F3E7CB">${ROCKS.b1.map(b => dot(b, R * .9)).join('')}</g>`));
    h += layer('b2', g('boulders', `<g class="hit" fill="#F3E7CB">${ROCKS.b2.map(b => dot(b, R * .9)).join('')}</g>`));
    { let w = ''; for(let i = 0; i < 34; i++){ const s = 700 + r() * 105, t = (r() * 2 - 1) * .86, a = at(s, t), b = at(s + 9, t + .05), c = at(s + 18, t); w += `M${a}Q${b} ${c}`; }
      h += layer('white', `<path d="${w}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`); }
    { let w = ''; for(let i = 0; i < 60; i++){ const s = r() < .5 ? 385 + r() * 200 : 800 + r() * 100, t = (r() * 2 - 1) * .86, a = at(s, t), b = at(s + 9, t + .05), c = at(s + 18, t); w += `M${a}Q${b} ${c}`; }
      h += layer('riffle', g('riffle', `${rect(385, -.95, 590, .95, 'fill="transparent" class="hit"')}<path d="${w}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`)); }
    h += layer('arches', g('arches', `${rect(676, -.97, 758, .97, 'fill="transparent" class="hit"')}<g fill="#F3E7CB">${ROCKS.arches.map(b => dot(b, R * 1.2)).join('')}</g>`));
    h += layer('jhooks', g('jhooks', `<g class="hit" fill="#F3E7CB">${ROCKS.jhooks.map(b => dot(b, R)).join('')}</g>`));
    { const a = at(612, 1), b = at(600, 0), c = at(684, .04), d = at(690, 1);
      h += layer('coffer', g('coffer', `<path class="hit" d="M${a}L${b}L${c}L${d}Z" fill="#B98B4E" fill-opacity=".85" stroke="#fff" stroke-width="${tall ? 3 : 5}" stroke-dasharray="1 ${tall ? 5 : 7}" stroke-linecap="round"/>`)); }
    /* dams, plan */
    const damLab = (d, x, y, anchor) => `<text x="${x}" y="${y}" font-size="15" font-weight="700" text-anchor="${anchor}">${d === 'sixth' ? 'Sixth Street Dam' : 'Dam ' + d[1]}</text><text data-st="${d}" x="${x}" y="${y + 17}" font-size="${fs}" text-anchor="${anchor}"></text>`;
    const base = planH;
    const profTop = tall ? planH + 62 : base + 62, profH = tall ? 130 : Math.max(130, W * .135), bottom = profTop + profH + (tall ? 30 : 22);
    for(const d of ['sixth', ...DAMS]){
      const a = at(st[d], -1), c = at(st[d], 1);
      let lab;
      if(tall) lab = damLab(d, cx + half + 10, a[1] + (d === 'd4' ? -8 : d === 'd3' ? 6 : 2), 'start');
      else lab = damLab(d, d === 'sixth' ? 2 : a[0], base + 14, d === 'sixth' ? 'start' : 'middle');
      const hit = tall ? `<rect class="hit" x="${cx - half - 2}" y="${a[1] - 7}" width="${half * 2 + 4}" height="14" rx="4" fill="transparent"/>` : `<rect class="hit" x="${a[0] - 8}" y="${cy - half - 3}" width="16" height="${half * 2 + 6}" rx="4" fill="transparent"/>`;
      h += g(d, `${hit}<path data-dam="${d}" d="${line(a, c)}" stroke="#fff" stroke-width="${tall ? 5 : 7}"/>${lab}`);
    }
    /* flow arrow */
    { const a = at(tall ? 250 : 60, 0), b = at(tall ? 330 : 150, 0);
      h += `<path d="${line(a, b)}" stroke="#fff" stroke-width="2.5" marker-end="url(#ar)"/>` + (tall ? '' : `<text x="${a[0]}" y="${a[1] - 10}" font-size="${fs}">Flows south</text>`); }

    /* ---- side view ---- */
    const zTop = .35, zBot = -10.4, Y = z => profTop + (zTop - z) / (zTop - zBot) * profH;
    h += `<text x="${tall ? 0 : 2}" y="${profTop - (tall ? 22 : 4)}" font-size="${fs}" ${tall ? 'font-weight="700"' : ''}>${tall ? 'The same river from the side' : ''}</text>`;
    h += `<path data-p="water" fill="#307FE2"/><path data-p="bed" fill="#C6B58E"/><path data-p="top" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`;
    for(const d of ['sixth', ...DAMS]) h += g(d, `<rect class="hit" data-wall="${d}" rx="2"/><text data-wl="${d}" font-size="${fs}" font-weight="700" text-anchor="middle">${tall && d !== 'sixth' ? d[1] : ''}</text>`);
    if(!tall) h += `<text x="${W - 4}" y="${profTop + 14}" font-size="${fs}" text-anchor="end">The same river from the side</text>`;
    H = bottom;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H.toFixed(0)}" role="group" aria-label="Diagram of the Lower Reach from above and from the side"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>${h}</svg>`;
    D = {X, Y, tall, bottom:Y(zBot), W};
    paintProfile(); paintStage();
  }

  function paintProfile(){
    if(!D) return;
    const {X, Y, bottom, tall} = D, pts = profile(p);
    const bedZ = s => -5.1 - .00265 * s - .9 * smooth((s + 3) / 60);
    const top = pts.map(([s, z]) => `${X(s).toFixed(1)} ${Y(z).toFixed(1)}`).join('L');
    const bed = pts.map(([s]) => [X(s).toFixed(1), Y(bedZ(s)).toFixed(1)].join(' ')).join('L');
    $('[data-p=water]', box).setAttribute('d', `M${top}L${X(S1)} ${bottom}L0 ${bottom}Z`);
    $('[data-p=top]', box).setAttribute('d', `M${top}`);
    $('[data-p=bed]', box).setAttribute('d', `M${bed}L${X(S1)} ${bottom}L0 ${bottom}Z`);
    for(const d of ['sixth', ...DAMS]){
      const s = st[d], q = d === 'sixth' ? 1 : p[d];
      const up = pts.find(a => a[0] >= s - 8)[1], y0 = Y(up) + 2, y1 = Y(bedZ(s)) + 3, w = tall ? 7 : 12;
      const e = $(`[data-wall=${d}]`, box);
      e.setAttribute('x', X(s) - w / 2); e.setAttribute('y', y0); e.setAttribute('width', w); e.setAttribute('height', y1 - y0);
      e.setAttribute('fill', q > .75 ? '#fff' : q > .2 ? '#FF8F1C' : 'transparent');
      e.setAttribute('stroke', q > .2 ? '#0F2855' : '#fff'); e.setAttribute('stroke-dasharray', q > .2 ? 'none' : '4 4');
      const l = $(`[data-wl=${d}]`, box); l.setAttribute('x', X(s)); l.setAttribute('y', y0 - 8);
    }
  }
  function paintStage(){
    const i = ids.indexOf(stage), state = DAM_STATE[stage];
    for(const e of $$('[data-l]', box)){
      const [a, b] = FROM[e.dataset.l], on = i >= a && i <= b;
      e.style.opacity = on ? 1 : 0; e.style.pointerEvents = on ? '' : 'none';
      for(const f of $$('[data-f]', e)) on ? f.setAttribute('tabindex', 0) : f.setAttribute('tabindex', -1);
      e.setAttribute('aria-hidden', !on);
    }
    for(const d of DAMS){
      const e = $(`[data-dam=${d}]`, box), s = state[d];
      e.setAttribute('stroke', s === 'o' ? '#FF8F1C' : '#fff');
      e.setAttribute('stroke-dasharray', s === 'g' ? '4 6' : 'none');
      e.setAttribute('stroke-width', s === 'g' ? 2 : D.tall ? 5 : 7);
      $(`[data-st=${d}]`, box).textContent = {s:'standing', o:'coming out', g:'gone'}[s];
    }
    $('[data-st=sixth]', box).textContent = 'stays';
    mark();
  }
  function mark(){ for(const e of $$('[data-f]', box)) e.classList.toggle('sel', e.dataset.f === sel); }

  box.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if(f) onPick(f.dataset.f); });
  box.addEventListener('keydown', e => { const f = e.target.closest('[data-f]'); if(f && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); onPick(f.dataset.f); } });
  let lastW = 0;
  new ResizeObserver(() => { if(Math.abs(box.clientWidth - lastW) > 1){ lastW = box.clientWidth; draw(); } }).observe(box);

  return {
    stage(id){
      stage = id; const from = {...p}, to = target(id), t0 = performance.now();
      if(D) paintStage();
      cancelAnimationFrame(raf);
      if(calm.matches || !D){ p = to; paintProfile(); return; }
      const tick = now => { const k = smooth((now - t0) / 700); for(const d of DAMS) p[d] = from[d] + (to[d] - from[d]) * k; paintProfile(); if(k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    },
    select(f){ sel = f; mark(); }
  };
}
