'use strict';
/* What the panels say about a place.
   v7 ships names, positions and a first line for every place (region-data.js) and a copy of the
   project record (project.js). This file reads the live ones, ../data/greenway.json and
   ../data/project.json, joins them on id and writes the panels from them. If either cannot be
   loaded the panels say what v7 ships. It also holds the small links between the map and the
   page around it: rbShare, riverTop and riverDetails.toPage. */
window.riverDetails=(()=>{
const stops=window.corridorData.stops,esc=window.rbText;
const inRepo=/\/river-explorer\//.test(location.pathname);
let listDate='',openStop=-1,openBack=false,before='';

/* ---- words ---- */
const plain=v=>String(v??'').replace(/\s*\u2014\s*/g,', ').trim();
const text=v=>esc(plain(v));
const nice=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')?new Date(d+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'';
const status={anchor:'Place',completed:'Completed',construction:'Under construction',upcoming:'Upcoming',future:'Planned or studied'};
const tone={anchor:'#e7eddf',completed:'#5cd9a0',construction:'#ffad42',upcoming:'#ffdf52',future:'#ccb6ff'};

/* Notes the project list keeps for whoever edits it. They are not facts about a place. */
const INTERNAL=/\bschema\b|\bcarbon\b|\berik\b|\bmarker\b|sensitive site|\bOSM\b|downtown file|^listed here as|named .+ in the source$/i;
function factsOf(s){
 const drop=NEWER[s.id]?.drop;
 const all=(s.facts||[]).map(f=>plain(f).split('; ').filter(part=>!INTERNAL.test(part)).join('; ')).filter(f=>f&&!drop?.test(f));
 return [...all.filter(f=>!/^Route:/.test(f)),...all.filter(f=>/^Route:/.test(f))]
}

/* The project record is checked by hand and is newer than the project list, so it has the last
   word on the Lower Reach. keep: v7's own field already agrees with the project record. */
const NEWER={
 'ah-nab-awen-park':{blurb:()=>P.features.park.text,drop:/^Closed from May 2026/,tag:()=>P.features.park.tag},
 'lower-reach-rapids-restoration':{tag:()=>stageInfo[nowStage][2],blurb:b=>P.headline+' '+b,work:['d4','d3','d2','d1','arches','boulders','jhooks','riffle']},
 'lower-reach-dam-2-boulder-arch':{keep:['name','status','goal'],work:['d2','arches','coffer']},
 'sixth-street-dam':{work:['sixth'],upper:true},
 'gillett-bridge':{work:['arches']},
 'grpm-riverfront':{work:['jhooks']},
 'blue-bridge':{work:['boulders']},
 'ada-trail-connection':{tag:()=>'Possible connection',blurb:()=>'This is a possible link from the Knapp Street path to a future rail corridor trail. The connection point has not been confirmed.'}
};
const blurbOf=s=>{const b=NEWER[s.id]?.blurb;return b?b(s.blurb):s.blurb};

/* "Started spring 2026, due late fall 2026." The list keeps dates as people wrote them, so
   anything that is more than a date ("Opened late May 2026") is left in its own words. */
const DATE=/^(?:(?:by|after|early|late|mid|about) )*(?:(?:spring|summer|fall|autumn|winter|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)\.? ?)?(?:\d{1,2}, )?(?:\d{4})?(?: to (?:(?:early|late) )?(?:(?:spring|summer|fall|winter) )?\d{4})?$/i;
function datesOf(s){
 const parts=[],year=t=>Number((t.match(/\b20\d\d\b/g)||[]).pop()||0);
 const add=(value,word)=>{
   let [main,...rest]=plain(value).split(/ (?=\()/),extra=rest.join(' ');
   if(!main)return;
   if(/^TBD$/i.test(main)){if(!extra)return;main=extra.replace(/^\(|\)$/g,'');extra=''}
   if(DATE.test(main))parts.push([word,main.replace(/^(?:By|After|Early|Late|Mid|About|Spring|Summer|Fall|Autumn|Winter)\b/,w=>w.toLowerCase())+(extra&&extra!=='(planned)'?' '+extra:'')]);
   else parts.push(['',main[0].toUpperCase()+main.slice(1)+(extra?' '+extra:'')])
 };
 const began=year(s.start||'')&&year(s.start)<Number((listDate||P.checked).slice(0,4)),ahead=['upcoming','future'].includes(s.status)&&!began;
 add(s.start,ahead?'Planned start':'Started');
 add(s.goal,{completed:'Finished',anchor:'Finished',construction:'Due'}[s.status]||'Target');
 const said=parts.map(([word,v])=>(word?word+' ':'')+v);
 return parts.length>1&&parts.every(([word])=>word)?said[0]+', '+said[1][0].toLowerCase()+said[1].slice(1):said.join('. ')
}

/* ---- sources, by name ---- */
const HOSTS={
 'engage.grandrapidsmi.gov':'City of Grand Rapids','grandrapidsmi.gov':'City of Grand Rapids','training-pr.opencities.com':'City of Grand Rapids',
 'grandriver.network':'Grand River Network','downtowngr.org':'Downtown Grand Rapids Inc.','grandrapidswhitewater.org':'Grand Rapids WhiteWater',
 'kentcountymi.gov':'Kent County','app.kentcountymi.gov':'Kent County','kentcountyparksfoundation.squarespace.com':'Kent County Parks Foundation',
 'mi-plainfieldcharter.civicplus.com':'Plainfield Charter Township','cascadetwp.com':'Cascade Township','cannontwp.gov':'Cannon Township','cityofgrandville.com':'City of Grandville',
 'miottawa.org':'Ottawa County Parks','grandrivergreenway.org':'Ottawa County Greenway','michigan.gov':'State of Michigan','senate.michigan.gov':'Michigan Senate','committees.senate.michigan.gov':'Michigan Senate',
 'fox17online.com':'FOX 17','woodtv.com':'WOOD TV8','digital-release.woodtv.com':'WOOD TV8','woodradio.iheart.com':'WOOD Radio','wgvunews.org':'WGVU','michiganpublic.org':'Michigan Public',
 'spectrumlocalnews.com':'Spectrum News','crainsgrandrapids.com':'Crain’s Grand Rapids','grmag.com':'Grand Rapids Magazine','yahoo.com':'Yahoo News','mlive.com':'MLive','wgrd.com':'WGRD','whtc.com':'WHTC',
 'lowellsfirstlook.com':'Lowell’s First Look','rapidgrowthmedia.com':'Rapid Growth','grkids.com':'GRKIDS','getoffthecouchnews.blogspot.com':'Get Off the Couch News','walkingmichiganparks.blogspot.com':'Walking Michigan Parks',
 'en.wikipedia.org':'Wikipedia','outdoormichigan.org':'Outdoor Michigan','lowellareatrailway.org':'Lowell Area Trailway','fmrvrt.org':'River Valley Rail Trail','whitepinetrail.com':'White Pine Trail','northcountrytrail.org':'North Country Trail',
 'traillink.com':'TrailLink','greatruns.com':'Great Runs','mypacer.com':'Pacer','naturenearby.org':'Nature Nearby','ahealthiermichigan.org':'A Healthier Michigan','awesomemitten.com':'The Awesome Mitten','experiencegr.com':'Experience Grand Rapids',
 'historicbridges.org':'HistoricBridges.org','atlasobscura.com':'Atlas Obscura','waymarking.com':'Waymarking','topozone.com':'TopoZone','topoquest.com':'TopoQuest','pdga.com':'PDGA','howsyourriver.com':'How’s Your River','boatrampfinder.com':'Boat Ramp Finder','michiganwatertrails.org':'Michigan Water Trails',
 'bridgelookup.com':'Bridge Lookup','bridgecondition.com':'Bridge Condition','damindex.com':'Dam Index','eaglecreekre.com':'Eagle Creek Renewable Energy','ecoportal.net':'Ecoportal','activerain.com':'ActiveRain',
 'grandriverfront.com':'Grand Riverfront','gr-riverfront.squarespace.com':'Grand Riverfront','owen-ames-kimball.com':'Owen-Ames-Kimball','constructconnect.com':'ConstructConnect','projects.constructconnect.com':'ConstructConnect'
};
function sourceName(url){
 const u=new URL(url),host=u.hostname.replace(/^(?:www|m)\./,'');
 if(host==='content.govdelivery.com')return (/MIOTTAWA/i.test(u.pathname)?'Ottawa':'Kent')+' County news';
 if(host==='s3.amazonaws.com'&&u.pathname.startsWith('/downtowngr.org/'))return HOSTS['downtowngr.org'];
 return HOSTS[host]||host
}
const link=(url,name)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(name)+icon('ExternalLink')+'</a>';
function sourcesOf(s){
 const count={},urls=[...new Set(s.sources||[])].filter(u=>/^https:\/\/[^\s"<>]+$/.test(u)),names=urls.map(sourceName);
 return urls.map((u,i)=>{const n=names[i];count[n]=(count[n]||0)+1;return [u,names.filter(x=>x===n).length>1?n+' '+count[n]:n]})
}
const cite=keys=>'<p class="rbCite">'+[].concat(keys).filter(k=>P.sources[k]).map(k=>link(P.sources[k].url,P.sources[k].name)).join('')+'</p>';

/* ---- the river work, from the project record ---- */
const checked=()=>nice(P.checked)?'Checked '+nice(P.checked)+'.':'';
const feature=(key,open)=>{const f=P.features[key];return f?'<details class="rbWork"'+(open?' open':'')+'><summary><span>'+text(f.name)+'</span><em>'+text(f.tag)+'</em></summary><p>'+text(f.text)+'</p>'+(f.note?'<p class="meta">'+text(f.note)+'</p>':'')+cite(f.src)+'</details>':''};
const dated=rows=>rows.length?'<ul class="rbDated">'+rows.map(r=>'<li><small>'+text(r.when)+'</small>'+(r.text?'<b>'+text(r.what)+'</b><p>'+text(r.text)+'</p>':'<p>'+text(r.what)+'</p>')+(r.src?cite(r.src):'')+'</li>').join('')+'</ul>':'';
let folds=0;
/* A few things first, the rest one tap away. */
const more=html=>html?'<div class="rbFold" id="rbFold'+ ++folds+'" hidden>'+html+'</div><button class="rbMore" type="button" aria-expanded="false" aria-controls="rbFold'+folds+'" data-fold>More</button>':'';
const photosAt=(lat,lon,title)=>'<div class="placePhotos" data-lat="'+lat+'" data-lon="'+lon+'" data-title="'+text(title)+'"></div>';

/* Downtown panel. Today: what stands there now, then what was done and what comes next.
   A past or planned moment: the dated steps that belong to it. */
function work(id){
 const mine=row=>worksMap[row.f]===id,did=P.did.filter(mine),next=P.next.filter(mine);
 let body='';
 if(stage===nowStage){
   const rest=(did.length?'<h3>What crews did</h3>'+dated(did):'')+(next.length?'<h3>What comes next</h3>'+dated(next):'');
   body=worksAt[id].map((k,i)=>feature(k,!i)).join('')+more(rest)
 }else if(stage>0)body=dated(stage<nowStage?did:next);
 const [x,,z]=anchor(id),[lat,lon]=riverLL([x,z]);
 return body+photosAt(lat.toFixed(6),lon.toFixed(6),places[id][0])
}
/* Construction panel: the four figures the front page shows, each with its source. */
const figures=()=>'<dl class="rbFigures">'+P.figures.map(f=>'<div><dt>'+text(f.n)+'</dt><dd>'+text(f.t)+cite(f.src)+'</dd></div>').join('')+'</dl>';

/* ---- a place on the map ---- */
function flag(s){
 const d=datesOf(s),tag=NEWER[s.id]?.tag?.();
 return (s.status==='anchor'?'':'<div class="projectFlag"><b style="background:'+tone[s.status]+'"></b>'+text(status[s.status])+(tag?' · '+text(tag):'')+'</div>')+
 (d?'<p class="rbDates">'+text(d)+'.</p>':'')+(s.lead?'<p class="rbLead"><b>Lead</b> '+text(s.lead)+'</p>':'')
}
function facts(s){
 const f=factsOf(s),list=a=>'<ul class="rbFacts">'+a.map(x=>'<li>'+text(x)+'</li>').join('')+'</ul>',first=f.length>4?3:4;
 return f.length?'<h3>Facts</h3>'+list(f.slice(0,first))+more(f.length>first?list(f.slice(first)):''):''
}
function riverWork(s){
 const n=NEWER[s.id];if(!n?.work)return '';
 return '<h3>River work</h3>'+n.work.map((k,i)=>feature(k,!i&&n.work.length<5)).join('')+(n.upper?dated(P.upper.dates.map(d=>({...d,src:''})))+cite(P.upper.src):'')+'<p class="meta">'+checked()+'</p>'
}
/* controls: the buttons that belong to the view that opens the panel */
function place(i,controls='',extra=''){
 const s=stops[i];
 return '<span class="kicker">'+text(s.place)+'</span><h2>'+text(s.name)+'</h2>'+flag(s)+'<p>'+text(blurbOf(s))+'</p>'+controls+
 riverWork(s)+facts(s)+photosAt(s.lat,s.lon,s.name)+
 '<h3>Sources</h3><div class="rbSources">'+(sourcesOf(s).map(([u,n])=>link(u,n)).join('')||link('https://grandriver.network/projects/','Grand River Network projects'))+extra+'</div>'+
 '<p class="meta">'+({area:'The marker shows the general area. ',route:'The marker shows one point on the route. '}[s.precision]||'')+(listDate&&s.listed?'Project list checked '+nice(listDate)+'. ':'')+'Check current access before you go.</p>'
}
/* everything the search looks through */
const words=i=>{const s=stops[i];return [s.name,s.place,blurbOf(s),s.lead,status[s.status],...factsOf(s),...(NEWER[s.id]?.work||[]).flatMap(k=>[P.features[k]?.name,P.features[k]?.text])].join(' ').toLowerCase()};
/* the fact that made a place match, when its name does not say why */
function why(i,tokens){
 const s=stops[i],shown=(s.name+' '+s.place).toLowerCase(),missing=tokens.filter(t=>t&&!shown.includes(t));
 return missing.length&&factsOf(s).find(f=>missing.every(t=>f.toLowerCase().includes(t)))||''
}

/* ---- the address of an open panel: #place/<id> ---- */
function opened(i,back){
 openStop=i;openBack=!!back;
 if(!location.hash.startsWith('#place/'))before=location.hash;
 if(stops[i].id)history.replaceState(null,'','#place/'+stops[i].id)
}
function closed(){
 openStop=-1;
 if(location.hash.startsWith('#place/'))history.replaceState(null,'',before||'#map/return')
}

/* ---- live data ---- */
const FIELDS=['name','status','place','blurb','lead','start','goal','sources','facts','precision'];
function merge(list){
 const byId=new Map(stops.map(s=>[s.id,s]));
 for(const d of list.stops){
   const s=byId.get(d.id);
   if(!s){if(Number.isFinite(d.lat)&&Number.isFinite(d.lon)&&status[d.status])stops.push({...d,listed:true});continue}
   const keep=NEWER[d.id]?.keep||[];
   /* positions stay v7's: they are fitted to the river it draws */
   for(const k of FIELDS)if(!keep.includes(k)&&(d[k]!==undefined||['start','goal','lead'].includes(k)))s[k]=d[k];
   if(!status[s.status])s.status='anchor';
   s.listed=true
 }
 listDate=list.version
}
function useProject(fresh){
 if(!fresh.features||!fresh.stages?.length||JSON.stringify(fresh)===JSON.stringify(P))return;
 Object.assign(P,fresh);readStages();
 const was=nowStage;nowStage=stageNow();
 if(riverIndex===was&&!detail)riverIndex=nowStage;
 setPhase(riverIndex,true)
}
const get=async name=>{const r=await fetch('../data/'+name,{cache:'no-cache'});if(!r.ok)throw Error(name+' '+r.status);return r.json()};
/* River Brain's own facts, for the quick answers. The page shows each one in full at #c-<id>.
   Left out: notes on wording and sources, and anything about the burial mounds. */
let library=[];
function loadFacts(){
 if(!inRepo||library.length)return;
 get('facts.json').then(list=>library=list.filter(f=>!['grammar','traps','sources'].includes(f.id)&&!/mound/i.test(f.title+f.tags+f.html))).catch(()=>{})
}
function fact(tokens){
 let best=null,most=0;
 for(const f of library){
   const head=f.title.toLowerCase(),tags=f.tags.toLowerCase().split(/\s+/),n=tokens.reduce((n,t)=>n+(head.includes(t)?2:0)+(tags.includes(t)?1:0),0);
   if(n>most){best=f;most=n}
 }
 if(!best)return null;
 const doc=new DOMParser().parseFromString(best.html,'text/html');
 const lines=[...doc.querySelectorAll('p,li')].filter(p=>!p.closest('table')).map(p=>plain(p.textContent).replace(/\s+/g,' ')).filter(t=>t.length>30);
 const said=lines.find(t=>tokens.some(w=>t.toLowerCase().includes(w)))||lines[0]||'';
 return {id:best.id,title:plain(best.title),text:said.length>330?said.slice(0,said.lastIndexOf(' ',320))+'…':said}
}
function redraw(){
 /* leave a panel alone once someone is reading further down in it */
 if(!content.querySelector('.placePhotos')||content.querySelector('.rbMore[aria-expanded=true]')||content.scrollTop>40)return;
 if(section==='explore'&&openStop>=0){const i=openStop,back=openBack,at=document.activeElement?.id;riverUI.place(i,back);if(at)$(at)?.focus({preventScroll:true})}
 else if(section==='place'&&detail)content.innerHTML=detailMarkup(detail)
}
const ready=!inRepo?Promise.resolve():Promise.allSettled([get('greenway.json').then(merge),get('project.json').then(useProject)]).then(done=>{
 for(const d of done)if(d.status==='rejected')console.warn('Using the data that came with the map:',d.reason?.message);
 if(document.body.classList.contains('atlas'))window.riverAtlas?.refresh();
 redraw()
});

/* ---- panel behavior ---- */
content.addEventListener('click',e=>{
 const b=e.target.closest('[data-fold]');if(!b)return;
 const box=$(b.getAttribute('aria-controls')),open=box.hidden;
 box.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Less':'More'
});
/* the photos near a place come from the photo map */
new MutationObserver(()=>{
 for(const box of content.querySelectorAll('.placePhotos[data-lat]')){
   const {lat,lon,title}=box.dataset;delete box.dataset.lat;
   try{window.shotMap?.placePhotos?.(box,+lat,+lon,title)}catch(e){console.warn(e)}
 }
}).observe(content,{childList:true});

/* ---- the page around the map ---- */
const host=()=>{try{return parent!==window&&parent.document.getElementById('river-explorer')?parent:null}catch{return null}};
/* show a section of the page: scroll there when the map is part of it, open it otherwise */
function toPage(id){
 const page=host();
 if(!page){window.open(site+'#'+id,'_top');return}
 if(page.location.hash==='#'+id)page.document.getElementById(id)?.scrollIntoView();else page.location.hash=id;
 page.focus()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');
 if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||!host()||!a.href.startsWith(site+'#'))return;
 e.preventDefault();toPage(a.hash.slice(1))
});
/* the address to share for a view of the map */
const PAGE_OWN=/^(?:map|map\/return|work|now|life|ask|facts|log|upper|diagram|figure|main)?$/;
window.rbShare=hash=>{
 const id=String(hash??'').replace(/^#/,''),page=new URL(inRepo?'../':location.pathname,location.href);
 page.search='';page.hash=PAGE_OWN.test(id)?'':id;
 return page.href.replace(/#$/,'')
};
/* open an address in place of the whole page, for a sign in */
window.riverTop=url=>{
 let to;try{to=new URL(url,location.href)}catch{return false}
 if(to.protocol!=='https:'&&to.origin!==location.origin)return false;
 window.open(to.href,'_top');return true
};
return {place,work,figures,fact,loadFacts,checked,status,words,why,opened,closed,toPage,ready,host,datesOf,factsOf,sourcesOf}
})();

/* The screen itself never scrolls, only the lists inside it. A link such as #timeline shares its
   name with a box in the page, so the browser can jump to that box and push the screen up. Put it
   back, except while someone types, when a phone moves the page to clear its keyboard. */
document.addEventListener('scroll',e=>{
 const app=document.getElementById('app'),root=document.scrollingElement;
 if(e.target!==document&&e.target!==app)return;
 if(document.activeElement?.matches('input,textarea,select'))return;
 for(const el of [root,app])if(el&&(el.scrollTop||el.scrollLeft))el.scrollTo(0,0)
},true);
