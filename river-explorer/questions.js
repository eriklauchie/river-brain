/* The guide works with the same observations and project data as the UI.
   The full Ask service belongs to the existing River Brain host. */
(()=>{
const esc=window.rbText|| (v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'));
const prompts=['Is the water high?','Which dams remain?','What fish are here?','Where have we shot?'];
let historyLog=[];
function result(title,text,dest='',label='',source='River Brain',href=''){
 return {title,text,dest,label,source,href}
}
function guide(q){
 const str=q.toLowerCase().replace(/[-‑’]/g,' ').trim(), has=pat=>pat.test(str),m=(/^#(?:underwater|bank)\//.test(location.hash)?Number(location.hash.split('/')[1]):null)||riverClimate.month;
 const project='Project update · '+P.checked;
 const dam=(t,d)=>result(t,d,'work','Construction',project,P.sources.city.url);
 const animal=(a,b,link)=>result(a,b,link,'Explore in 3D','Seasonal guide · Illustrative',site+'#life');
 if(has(/safe|swim|paddl|kayak|canoe|drink|bacter|coli|toxic|harmful|warning|advisory|\beat\b|launch my/))return result('Check current advisories','A gauge cannot establish safe access, ice strength or water quality. Check local closures and posted warnings before going near the water.','now','Gauge readings','City of Grand Rapids',P.sources.city.url);
 if(has(/burial|sacred|mound/))return result('Grand River Bands of Ottawa Indians','The mounds are sacred. The community leads decisions about their care and interpretation.','','','Grand River Bands of Ottawa Indians','https://www.grandriverbands.com/');
 if(has(/before and after|before after|compare.*photo|compare.*flight|matched photo/))return result('Before & after','Slide across the matched camera views to see what changed between flights.','compare','Compare photos','Photo map');
 if(has(/photo|shoot|shot|camera|drone|footage/))return result('Photo locations','The camera symbols mark where each image was taken. Select a group for the individual frames.','photos','Photo map','Content map');
 if(has(/(air |weather|outside|\brain|snow|sky|cold out)/)&&!has(/water temp/)){
   const wx=riverClimate.wx;
   return result('Grand Rapids',wx?wx.temp+'°F · '+wx.desc+'. Observed at the airport '+new Date(wx.time).toLocaleString('en-US',{timeZone:'America/Detroit',dateStyle:'medium',timeStyle:'short'})+' ET.':'There is no recent weather report in this view. See the NWS forecast below.','map','Map','NWS · KGRR','https://forecast.weather.gov/MapClick.php?lat=42.9685&lon=-85.6755')
 }
 if(has(/water level|gage|gauge|depth|deep\b|high\b|low\b|flood|rising|falling|going up|going down|flow|current speed|fast\b|discharge|cfs|turbid|clear\b|muddy|oxygen|temperature|water temp|cold|warm|right now|river doing|water today|river today/)&&!has(/dam|histor|fish|wildlife|salmon|bridge|park|long|shallow/)){
   const id=has(/turbid|clear|muddy/)?'63680':has(/oxygen/)?'00300':has(/temp|cold|warm/)?'00010':has(/flow|fast|current speed|discharge|cfs/)&&!has(/flood/)?'00060':'00065';
   const obs=riverObservations().find(o=>o.id===id),d=obs.status;
   let a=!d?'No reading available.':(d.title?d.title+'. ':'')+(id==='00065'?(d.change===null?'':d.change===0?'Steady over 24 hours. ':(d.change>0?'Up ':'Down ')+Math.abs(d.change).toFixed(2)+' ft over '+(d.approx?'about ':'')+'24 hours. ')+riverLevel.distance(d)+'. Gauge height measures the surface above a fixed reference. Depth varies across the river.':id==='00060'?'This is the volume passing the gauge each second. Speed varies across the channel.':id==='63680'?'Higher values mean cloudier water. Turbidity cannot measure bacteria.':id==='00300'?'This measures dissolved oxygen available to fish at North Park Street.':'Measured in the water at North Park Street.');
   return result((obs.value?obs.value+' '+obs.unit+' · ':'')+obs.title,a,'gauge/'+id,'See chart',obs.when,'https://waterdata.usgs.gov/monitoring-location/USGS-'+(['00065','00060'].includes(id)?'04119000':'04118564')+'/')
 }
 if(has(/sixth|6th|lamprey|upper reach/))return dam('Sixth Street Dam',P.upper.text);
 if(has(/rock|boulder|arches|riffle|j ?hook|whitewater/)){
   const [key,dest]=has(/hook/)?['jhooks','city/6']:has(/habitat/)?['boulders','city/3']:['arches','rocks'],f=P.features[key];
   return result(f.name+' · '+f.tag,f.text,dest,'See it in 3D',project,P.sources[[].concat(f.src)[0]].url)
 }
 if(has(/dam|construct|restor|remov|build|how many remain|dredg|next|happening|work zone|progress|project|when.*finish/)){
   const ahead=has(/next|finish|2027/)&&P.stages[nowStage+1],end=P.next.find(x=>x.f==='riffle');
   if(ahead)return dam(stageInfo[nowStage+1][1],ahead.text+(end?' '+end.what+': '+end.when+'. '+end.text:''));
   return dam(P.figures[0].n+' dams removed',P.headline+' '+P.stages[nowStage].text+' Sixth Street Dam is a separate project.')
 }
 if(has(/muskrat|duck|bird|heron|mammal|mallard|bank|wildlife|animal/))return animal('Along the bank','Look for a swimming muskrat and mallards in the shallows. Try June for ducklings and a hunting great blue heron.','bank/6');
 if(has(/salmon|chinook/))return animal('Fall run','Chinook return from Lake Michigan in late summer and fall. September and October are good months to explore their upstream migration.','underwater/10/riffle');
 if(has(/sturgeon/))return animal('Lake sturgeon','Watch the bottom in the spring riffle. These uncommon visitors use four sensory barbels to search for food.','underwater/5/riffle');
 if(has(/alga|periphyton|slime/))return animal('Life on rocks','Periphyton is a thin layer of algae and other organisms on submerged rocks. Tap the leaf for a close-up. This view cannot detect harmful blooms.','underwater/7/riffle');
 if(has(/fish|turtle|mussel|crayfish|steelhead|underwater|walleye|bass|bluegill|trout/)){
   const when=has(/summer|turtle|bluegill|bass/)?7:has(/fall|autumn/)?10:has(/spring/)?5:has(/winter|steelhead|walleye/)?1:m;
   const description=['Steelhead and walleye hold in deeper water.','White suckers move upstream. Look for steelhead and smallmouth near the rocks.','Smallmouth bass, bluegill and painted turtles use sheltered margins.','Chinook move upstream, followed by steelhead in cooler water.'][Math.floor((when%12)/3)];
   return animal('Seasonal wildlife',description+' Individual sightings vary.','underwater/'+when)
 }
 if(has(/first people|indigenous|before|native|odawa|anishinaabe|owashtanong|tribe|settle|history|canal|mill|log jam|logjam|18\d\d|19\d\d/)){
   let entry=years[has(/log ?jam|1883/)?3:has(/1904/)?4:has(/mill|canal|1850/)?2:has(/182|trade|trader/)?1:has(/196|freeway/)?5:0];
   return result(entry.title,entry.story,'history/'+entry.id,'View timeline','River history','https://www.riverforall.com/history/')
 }
 if(has(/where.*oxford|oxford.*trail/))return result("Oxford Trail",corridorData.stops[84].blurb,"parks/oxford","View trail","Grand River Network",corridorData.stops[84].sources[0]);
 if(has(/long|where.*(start|end|begin|drain|empty)|length|miles|watershed|lake michigan|source|greenway/))return result('Across Michigan','The Grand flows from Hillsdale County to Lake Michigan at Grand Haven. The Greenway follows 79 river miles between Lowell and the lake.','greenway','Follow the Greenway','Grand River Network','https://grandriver.network/');
 const words=str.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!('the what which are tell where how about from river grand please find there can you with park bridge trail'.split(' ')).includes(w));
 let best=null,score=0;
 for(const stop of corridorData.stops){
   const name=stop.name.toLowerCase();
   const n=words.filter(v=>name.includes(v)).length;
   if(n>score){best=stop;score=n}
 }
 if(best)return result(best.name,best.blurb,'place/'+best.id,'See on map',best.place,best.sources?.[0]||'');
 const known=riverDetails.fact(words);
 if(known)return result(known.title,known.text,'','','River Brain facts',site+'#c-'+known.id);
 const n=words.length?corridorData.stops.findIndex((s,i)=>words.every(w=>riverDetails.words(i).includes(w))):-1;
 if(n>=0){const s=corridorData.stops[n];return result(s.name,riverDetails.why(n,words)||s.blurb,'place/'+s.id,'See on map',s.place,s.sources?.[0]||'')}
 return result('Try the full river guide','I couldn’t match that to the observations, places or history in this map. Ask the full River Brain service for a researched answer.','','','River Brain · Ask',site+'#ask');
}
window.riverGuide=guide;
function host(){
 try{
   if(window.parent===window||parent.location.origin!==location.origin)return;
   const d=parent.document,form=d.getElementById('askform'),box=d.getElementById('answers'),input=d.getElementById('q');
   if(form&&box&&input&&typeof form.onsubmit==='function')return {form,box,input}
 }catch{}
}
function render(){
 const el=$('askLog');if(!el)return;
 el.innerHTML=historyLog.map(({q,a},i)=>'<article><div class="rbUser">'+esc(q)+'</div><h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p>'+
 (a.href&&/^https:\/\//.test(a.href)?'<a class="rbSource" target="_blank" rel="noopener" href="'+esc(a.href)+'">'+esc(a.source)+' '+icon('ExternalLink')+'</a>':'<small>'+esc(a.source)+'</small>')+
 '<div class="rbLinks">'+(a.dest?'<button class="action" data-route="'+esc(a.dest)+'">'+esc(a.label)+'</button>':'')+
 (host()?'<button data-deeper="'+i+'">Ask full service</button>':!a.dest?'<button data-copyq="'+i+'">Copy question</button>':'')+'</div><div class="rbDeep" aria-live="polite"></div></article>').join('');
}
function more(idx,button){
 const app=host(),reply=button.parentElement.nextElementSibling;
 if(!app){reply.textContent='Use Ask on the main site.';return}
 const {form,input,box}=app;
 if(form.querySelector('button')?.disabled||input.value.trim()){reply.textContent='Finish the question already open on the main page first.';return}
 const first=box.firstElementChild;
 input.value=historyLog[idx].q;form.requestSubmit();
 const entry=box.firstElementChild;
 if(entry===first||!entry){reply.textContent='See Ask on the main site.';return}
 button.disabled=true;reply.textContent='Checking sources…';
 const finish=()=>{obs.disconnect();clearTimeout(timer);reply.textContent=entry.lastElementChild?.innerText||'See Ask on the main page.';button.disabled=false};
 const obs=new MutationObserver(()=>{if(!form.querySelector('button')?.disabled)finish()});
 obs.observe(entry,{childList:true,characterData:true,subtree:true});
 const timer=setTimeout(finish,65000)
}
window.askRiver=()=>{
 riverDetails.loadFacts();
 panel('ask','<span class="kicker">Grand River · Field guide</span><h2>Ask the river</h2><form id="askLocal"><input id="question" maxlength="500" aria-label="Your river question" placeholder="What’s happening on the river?" required autocomplete="off"><button aria-label="Ask">'+icon('Send')+'</button></form><div class="askIdeas">'+prompts.map(q=>'<button>'+esc(q)+'</button>').join('')+'</div><div id="askLog" aria-live="polite"></div><p class="meta">Quick answers use the map, seasonal guide and dated readings.</p><div class="sources"><a href="'+site+'#ask" target="_blank" rel="noopener">Full River Brain service '+icon('ExternalLink')+'</a></div>');
 drawer.setAttribute('aria-label','Ask the river');
 const input=$('question');
 const send=q=>{if(!q)return;historyLog.unshift({q,a:guide(q)});historyLog.length=Math.min(6,historyLog.length);input.value='';render();content.scrollTop=0};
 $('askLocal').onsubmit=e=>{e.preventDefault();send(input.value.trim())};
 content.querySelector('.askIdeas').onclick=e=>{if(e.target.tagName==='BUTTON')send(e.target.textContent)};
 $('askLog').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const {route,deeper,copyq}=b.dataset;
   if(deeper!==undefined)return more(+deeper,b);
   if(copyq!==undefined){const q=historyLog[+copyq].q;navigator.clipboard?.writeText(q).then(()=>b.textContent='Copied').catch(()=>{input.value=q;input.select()});return}
   if(!route)return;
   if(route.startsWith('gauge/'))return riverObservations().find(m=>m.id===route.split('/')[1]).open();
   closePanel();riverUI.go(route)
 };
 render();if(!mobile())input.focus()
}
})();
