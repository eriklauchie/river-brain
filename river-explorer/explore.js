/* Entry point for the map, the historic city and seasonal habitat. */
window.riverUI=(()=>{
 const body=document.body,stops=window.corridorData.stops,atlas=riverAtlas;
 const {route}=window.classic;
 const clean=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const button=(x,code,text)=>'<button class="action" data-'+x+'="'+code+'">'+text+'</button>';
 const go=hash=>{if(location.hash==='#'+hash)route();else location.hash=hash};
 const modal=(name,html)=>{panel('explore',html);drawer.setAttribute('aria-label',name)};
 function setMode(mode){
   if(section)closePanel();timePanel(false);playing(false);spinSet(false);
   if(vista>=0)setVista(-1);
   if(wideView)classic.switchView(false);
   if(riverIndex<0)setPhase(2,true);
   if(mode!=='shore')window.greenway3D?.stop();
   if(mode!=='dive')riverLife.stop();
   if(mode!=='bank')window.riverBank?.stop();
   $('bank').hidden=mode!=='bank';
   if(mode!=='atlas')window.shotMap?.hide();
   window.exploring=['atlas','bank','dive','shore'].includes(mode);
   for(let key of ['atlas','dive','chrono','orbital','bank','shore'])body.classList.toggle(key,key===mode);
   $('explorer').hidden=mode!=='atlas';$('dive').hidden=mode!=='dive';
   canvas.tabIndex=window.exploring?-1:0;canvas.setAttribute('aria-hidden',String(window.exploring));
   for(let [id,on] of [['mapMode',!['chrono','dive','bank'].includes(mode)],['timeMode',mode==='chrono'],['lifeMode',mode==='dive'],['bankMode',mode==='bank']])$(id).setAttribute('aria-pressed',on);
   if(!window.exploring){init();recenter();atlas.redraw=true;adjust()}
 }
 function focusCity(){
   setMode('orbital');history.replaceState(null,'','#downtown');setPhase(2,true);light(riverClimate.solar);
 }
 function zoomOut(){
   setMode('atlas');atlas.open('downtown');atlas.move({...atlas.cam,k:atlas.cam.k*.56})
 }
 function applyHash(){
   let id=location.hash.slice(1);
   if(id==='river'||id.startsWith('river/')){setMode('shore');greenway3D.start(id.split('/')[1]);return true}
   if(id.startsWith('city/')){setMode('orbital');light(riverClimate.solar);setPhase(2,true);setVista(clamp(parseInt(id.split('/')[1])||0,0,perspectives.length-1));return true}
   if(id==='bank'||id.startsWith('bank/')){
     setMode('bank');riverBank.start(Math.min(12,Math.max(1,parseInt(id.split('/')[1])||riverClimate.month)));return true
   }
   if(id==='underwater'||id==='life'||id.startsWith('underwater/')){
     setMode('dive');riverLife.start(+id.split('/')[1],id.split('/')[2]);return true
   }
   if(id==='history'||id.startsWith('history/')||id.startsWith('timeline/')||id==='timeline'){
     setMode('chrono');light(riverClimate.solar);if(id==='timeline'){setPhase(2,true);return true}
     return false
   }
   if(id.startsWith('parks/tour')||id.startsWith('greenway/tour')){
     setMode('tour');return false
   }
   if(['downtown','rocks','skyline','freeway'].includes(id)){
     setMode('orbital');light(riverClimate.solar);return false
   }
   const sub=id.startsWith('parks/')?id.split('/')[1]:null;
   let v=id==='map/return'?'resume':id.startsWith('map/site/')?id.slice(4):['parks','greenway','michigan'].includes(id)?id:sub&&riverStretch.parts.some(r=>r[0]===sub)?sub:'downtown';
   setMode('atlas');atlas.open(id==='night'?'michigan':v);
   if(id==='work')updateList('done');
   if(id==='ask')askRiver();
   if(id==='photos'||id==='content'||id==='compare')shotMap.show(id==='compare');
   if(id==='night'){window.changeLight(22);history.replaceState(null,'','#night')}
   if(id==='now')$('readings').querySelector('button')?.click();
   if(id.startsWith('place/')){const n=stops.findIndex(s=>s.id===id.slice(6));if(n>=0){atlas.focus(n);place(n)}}
   return true
 }
 const status={anchor:'Place',completed:'Completed',construction:'Construction project',upcoming:'Upcoming',future:'Planned or studied'};
 const target={66:'park',67:'rapids',69:'rapids',71:'hooks',72:'blue',73:'blue',74:'rapids'};
 function place(i,back){
   let s=stops[i];if(!s)return;
   if(!body.classList.contains('atlas')){setMode('atlas');atlas.open('resume')}
   let where=riverStretch.locate(i),isOxford=i===84||s.name==='Oxford Trail Bridge';
   modal(s.name,'<span class="kicker">'+clean(s.place)+'</span><h2>'+clean(s.name)+'</h2><p>'+clean(s.blurb)+'</p>'+
     '<div class="controls">'+button('loc',i,'Center map')+button('jump','river/'+i,'River 3D')+(isOxford?button('jump','parks/tour/7','Oxford Trail tour'):'')+(target[i]?button('city',target[i],'View in 3D'):'')+'</div>'+
     '<p class="meta">'+clean(status[s.status])+' · Approximate location. Check current access with the project team.</p>'+
     '<div class="sources">'+(s.sources||[]).filter(x=>/^https:\/\//.test(x)).slice(0,2).map(x=>'<a href="'+clean(x)+'" target="_blank" rel="noopener">'+clean(new URL(x).hostname)+icon('ExternalLink')+'</a>').join('')+
     '<a target="_blank" rel="noopener" href="'+mapsAt(where,17)+'">Satellite view on Google Maps '+icon('ExternalLink')+'</a></div>');
   if(back){$('previous').hidden=false;$('previous').innerHTML=icon('ChevronLeft')+'Find a place'}
 }
 let phrase='',area='all',filter='all';
 function search(){
   modal('Find a place','<span class="kicker">Grand River Greenway</span><h2>Find a place</h2><div class="filters"><label class="query">'+icon('Search')+'<input type="search" id="placeTerm" value="'+clean(phrase)+'" aria-label="Search places" placeholder="Oxford Trail, a bridge or a park"></label>'+
   '<div class="drop"><select id="placeArea" aria-label="Map area"><option value="all">All places</option><option value="local">Park to park</option>'+riverStretch.parts.slice(1).map(p=>'<option value="'+p[0]+'">'+p[1]+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div>'+
   '<div class="drop"><select id="placeType" aria-label="Status"><option value="all">All statuses</option>'+Object.entries(status).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div></div><div class="resultLine"><b id="foundN"></b><button id="allReset">Clear filters</button></div><div id="found"></div>');
   const input=$('placeTerm'),region=$('placeArea'),type=$('placeType');region.value=area;type.value=filter;
   function render(){
     phrase=input.value;area=region.value;filter=type.value;
     let q=phrase.toLowerCase().trim(),tokens=q.split(/\s+/),match=stops.map((s,i)=>({...s,i})).filter(s=>
      (filter==='all'||s.status===filter)&&(area==='all'||(area==='local'?riverStretch.nameAt(s.i):riverStretch.parts.find(p=>p[0]===area)?.slice(6).includes(s.i)))&&tokens.every(v=>[s.name,s.place,s.blurb,s.lead].join(' ').toLowerCase().includes(v)));
     if(q)match.sort((a,b)=>Number(b.name.toLowerCase().startsWith(q))-Number(a.name.toLowerCase().startsWith(q)));
     $('foundN').textContent=match.length+(match.length===1?' place':' places');
     $('found').innerHTML=match.map(s=>'<button class="record" data-spot="'+s.i+'"><div><small>'+clean(s.place)+'</small><strong>'+clean(s.name)+'</strong></div>'+icon('MapPin')+'</button>').join('')||'<p>No matches. Try a neighborhood or remove a filter.</p>'
   }
   $('allReset').onclick=()=>{input.value='';type.value=region.value='all';render()};
   input.oninput=type.onchange=region.onchange=render;render();input.focus()
 }
 function tours(){
   modal('Guided tours','<span class="kicker">Grand River Greenway</span><h2>Take a tour</h2>'+
    [['parks/tour/1','Riverside to Johnson Park','11 stops · Parks, downtown and trails'],['parks/tour/7','Oxford Trail','Start at the railway bridge and follow the path into Black Hills.'],['greenway/tour/1','Lowell to Lake Michigan','7 stops · Across Kent and Ottawa counties'],['rocks','Boulder arches','Overhead · Gillett Bridge']].map(([url,title,s])=>'<button class="record" data-jump="'+url+'"><div><strong>'+title+'</strong><span>'+s+'</span></div>'+icon('Route')+'</button>').join('')+'<p class="meta">Map tours only · <a target="_blank" rel="noopener" href="https://www.lgrow.org/grand-river-water-trail">Paddle access & portages ↗</a></p>')
 }
 function aboutMap(){
   modal('About the map','<span class="kicker">Grand River Network</span><h2>River Brain</h2><p>Follow the Grand from downtown Grand Rapids to Lake Michigan. Drag to pan. Pinch or scroll to change scale. The compass turns north up. Choose 3D views to rotate the city.</p>'+
    '<div class="controls">'+button('jump','history','River history')+button('jump','rocks','Boulder arches')+button('jump','underwater','Underwater')+'</div>'+
    '<h3>Reading the map</h3><p>The Greenway framework counts 79 river miles. River 3D traces a simplified channel from Lowell to Lake Michigan, so its estimated distances are shorter. Green lines show trails. Orange dashes mark projects. The trail network has gaps. A marker does not confirm access.</p>'+
    '<p>The shaded area on the Michigan map is the Grand River watershed. Roads and rivers simplify as you zoom out. The downtown model emphasizes river width and building height. Its outlines, rocks and landscaping are approximate.</p>'+
    '<p>November 2026 aerial photographs informed the visible crests at Gillett and below the Blue Bridge. Exposed boulders and whitewater change with flow. Submerged structures are not surveyed here.</p>'+
    '<div class="sources"><a href="https://grandriver.network/wp-content/uploads/2025/07/GRG-Vision-and-Framework.pdf" target="_blank" rel="noopener">Grand River Greenway framework</a><a href="https://www.usgs.gov/national-hydrography" target="_blank" rel="noopener">USGS hydrography and watersheds</a><a href="https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html" target="_blank" rel="noopener">Census TIGER/Line</a><a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a></div>'+
    '<p class="meta"><a href="blocks.js" download>Buildings and roads</a> · <a href="region-data.js" download>Rivers and trails</a> · <a href="michigan.js" download>State geography</a></p>'+
    '<h3>More from River Brain</h3><div class="sources">'+[['ask','Ask the river'],['facts','Search facts'],['now','River conditions']].map(([h,t])=>'<a href="'+site+'#'+h+'" target="_blank" rel="noopener">'+t+icon('ExternalLink')+'</a>').join('')+'</div>')
 }
 const prev=$('previous').onclick;
 $('previous').onclick=()=>section==='explore'?search():prev();
 content.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if(d.spot!==undefined)place(+d.spot,true);
   if(d.loc!==undefined){closePanel();atlas.focus(+d.loc)}
   if(d.city){focusCity();openDetails(d.city,2)}
   if(d.jump)go(d.jump)
 });
 $('finder').onclick=search;$('mapMode').onclick=()=>body.classList.contains('atlas')?atlas.fly('downtown'):go('map/return');
 $('timeMode').onclick=()=>body.classList.contains('chrono')?go('map/return'):go('timeline');
 const monthPath=()=>+location.hash.split('/')[1]||riverClimate.month;
 $('lifeMode').onclick=()=>body.classList.contains('dive')?go('map/return'):go('underwater/'+(body.classList.contains('bank')?monthPath():riverClimate.month));
 $('bankMode').onclick=()=>body.classList.contains('bank')?go('map/return'):go('bank/'+(body.classList.contains('dive')?monthPath():riverClimate.month));
 $('tourOpen').onclick=tours;$('orbitCity').onclick=()=>go('city/7');$('orbitRiver').onclick=()=>go('river/here');$('creditMap').onclick=aboutMap;
 $('info').onclick=()=>body.classList.contains('atlas')?aboutMap():body.classList.contains('dive')?riverLife.guide():wideView?classic.notes():about();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!section&&(body.classList.contains('dive')||body.classList.contains('bank')||body.classList.contains('shore'))&&!e.defaultPrevented)go('map/return')},true);
 return {applyHash,focusCity,zoomOut,place,go,aboutMap}
})();
window.startReadings();window.setupRiverHub();window.classic.route();
