/* Grand River, Michigan. Observations from the USGS Water Data APIs.
   gaugeSeries is a static fallback. Never infer a missing measurement. */
(()=>{
'use strict';
const H=3600000, main='04119000',north='04118564',tz='America/Detroit';
const specs=[
 ['00060',main,'Flow','ft³/s',0,'Streamflow','Cubic feet passing the gauge each second. Current speed varies across the river.'],
 ['00065',main,'Water level','ft',2,'Water level','The gauge near Fulton measures surface height above a fixed zero. Depth varies across the river.'],
 ['00010',north,'Water temp','°F',1,'Water temperature','Water temperature at North Park Street. Warmer shallows and cooler pools support different fish.'],
 ['00300',north,'Oxygen','mg/L',1,'Dissolved oxygen','Oxygen available to fish, in milligrams per liter. Cooler water generally holds more.'],
 ['63680',north,'Turbidity','FNU',1,'Turbidity','Larger numbers mean cloudier water. This sensor cannot detect harmful bacteria.']
].map(([id,site,label,unit,dp,title,info])=>({id,site,label,unit,dp,title,info}));
const byId=id=>document.getElementById(id);
const stamp=(ms,year=false)=>new Date(ms).toLocaleString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,hour:'numeric',minute:'2-digit',timeZone:tz}).replace(':00 ',' ')+' ET';
const val=(m,x)=>m.id==='00010'?32+x*1.8:x;
const fmt=(m,x)=>x.toLocaleString('en-US',{minimumFractionDigits:m.dp,maximumFractionDigits:m.dp});
const cacheKey='grand-river-usgs-v1';
const valid=([t,v])=>Number.isFinite(t)&&t>0&&t<=Date.now()+6e4&&Number.isFinite(v)&&v> -9999;
let holder,current=specs[0],busy=false,lastTry=0,status='',cacheAt=0;
const points={},observed=new Set();
const recent=m=>observed.has(m.id)&&!!points[m.id].length&&Date.now()-points[m.id].at(-1)[0]<2*H;
function accept(data){
 let count=0;
 for(const m of specs){
   const seq=data?.[m.id];
   if(!Array.isArray(seq))continue;
   const sorted=seq.filter(p=>Array.isArray(p)&&valid(p)).sort((a,b)=>a[0]-b[0]).slice(-2000);
   if(!sorted.length||sorted.at(-1)[0]<(points[m.id].at(-1)?.[0]||0))continue;
   points[m.id]=sorted;observed.add(m.id);count++;
 }
 return count
}
function chart(m,detail=false){
 const seq=points[m.id],width=detail?346:74,height=detail?162:30;
 const empty='<svg aria-hidden="true" width="74" height="30" viewBox="0 0 74 30"></svg>';
 if(seq.length<2)return detail?'<p class="meta">No trend available.</p>':empty;
 const times=seq.map(p=>p[0]),values=seq.map(p=>val(m,p[1]));
 const t0=times[0],t1=times.at(-1),low=Math.min(...values),high=Math.max(...values);
 const left=detail?55:3,right=detail?335:70,top=detail?14:4,bottom=detail?130:26;
 const X=t=>left+(right-left)*(t-t0)/(t1-t0||1);
 const Y=v=>low===high?(bottom+top)/2:bottom-(bottom-top)*(v-low)/(high-low);
 let line='',axes='';
 for(let i=0;i<seq.length;i++)line+=(!i||times[i]-times[i-1]>1.3*H?'M':'L')+X(times[i]).toFixed(1)+' '+Y(values[i]).toFixed(1);
 if(detail){
   const labels=high===low?[low]:[low,high];
   for(const v of labels)axes+='<path d="M55 '+Y(v)+'H335" stroke="#cad5e2"/><text x="48" y="'+(Y(v)+5)+'" text-anchor="end">'+fmt(m,v)+'</text>';
   axes+='<text x="0" y="155">'+stamp(t0)+'</text><text x="345" y="155" text-anchor="end">'+stamp(t1)+'</text>';
 }
 const opts=detail?'role="img" aria-label="'+m.title+' from '+stamp(t0)+' to '+stamp(t1)+'. Low '+fmt(m,low)+', high '+fmt(m,high)+' '+m.unit+'" style="width:100%;height:auto;display:block;margin:15px 0;color:#293f8d"':'aria-hidden="true" width="74" height="30"';
 return '<svg '+opts+' viewBox="0 0 '+width+' '+height+'" font-size="13" fill="currentColor">'+axes+
 '<path d="'+line+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(detail?2.6:1.7)+'"/><circle cx="'+right+'" cy="'+Y(values.at(-1))+'" r="'+(detail?4:2.5)+'"/></svg>'
}
function reading(m){
 const p=points[m.id].at(-1);
 return p?fmt(m,val(m,p[1]))+' <em>'+m.unit+'</em>':'—'
}
function dateLine(m){
 const p=points[m.id].at(-1);
 if(!p)return 'No observation';
 return (!observed.has(m.id)?'Saved snapshot':recent(m)?'USGS':'Older reading')+' · '+stamp(p[0],true)
}
const symbols=Object.fromEntries(Object.entries({
 '00065':'<path d="M5 3v18M5 4h6M5 8h3M5 12h6M5 16h3M5 20h6M14 9l3-4 3 4m-6 6 3 4 3-4M17 5v14"/>',
 '00060':'<path d="M2 7q3-4 7 0t7 0h6M2 13q3-4 7 0t7 0h6M2 19q3-4 7 0t7 0h6"/>',
 '00010':'<path d="M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v8m6-12h2m-2 4h2"/><circle cx="12" cy="17" r="1.5"/>',
 '00300':'<circle cx="9" cy="14" r="7"/><circle cx="17" cy="5" r="3"/><circle cx="20" cy="15" r="1.6"/><path d="M6 14q.5-3 3-3"/>'
}).map(([id,p])=>[id,'<svg class="gIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+p+'</svg>']));
function paint(){
 const shown=[specs[1],specs[0],specs[2],specs[3]];
 const stamps=shown.map(m=>points[m.id].at(-1)?.[0]).filter(Boolean);
 const oldest=Math.min(...stamps),newest=Math.max(...stamps);
 const source=shown.every(recent)?'USGS':shown.every(m=>!observed.has(m.id))?'Snapshot':shown.every(m=>observed.has(m.id)&&!recent(m))?'USGS · Older':'USGS · Mixed';
 const when=!stamps.length?'Unavailable':oldest===newest?stamp(oldest,Date.now()-oldest>30*24*H):'See times';
 riverLevel.strip(byId('riverSummary'),specs[1],points['00065'],recent(specs[1]));
 holder.children[0].innerHTML='<b>Grand Rapids, MI</b><small>'+source+' · '+when+'</small>';
 shown.forEach((m,i)=>{
   const b=holder.children[i+1];
   b.innerHTML='<div><small>'+symbols[m.id]+m.label+'</small><b>'+reading(m)+'</b></div>'+chart(m);
   b.title=m.title+' · '+dateLine(m);
   if(!recent(m)&&source==='USGS · Mixed')b.querySelector('small').textContent=m.label+' *';
 });
 if(byId('gLive')&&!byId('drawer').hidden)updatePanel()
}
function updatePanel(){
 const m=current;
 byId('gLive').innerHTML=riverLevel.body(m,points[m.id],fmt,reading,dateLine,chart);
 byId('gNotice').textContent=busy?'Checking USGS…':status;
 byId('gRefresh').setAttribute('aria-disabled',String(busy));
 for(const s of specs){
   const b=byId('g'+s.id);
   b.setAttribute('aria-pressed',String(s===m));
   b.style.color=s===m?'#0c65a3':'inherit';
   b.innerHTML='<span>'+s.title+'<br><small>'+dateLine(s)+'</small></span><b style="white-space:nowrap">'+reading(s)+'</b>';
 }
}
function show(m){
 current=m;
 panel('gauges','<span class="kicker">Grand River · Grand Rapids</span><div id="gLive"></div>'+
 '<p class="meta" id="gNotice" role="status"></p><button type="button" class="action" id="gRefresh">Refresh readings</button>'+
 '<h3>Station readings</h3>'+specs.map((s,i)=>(i===0?'<p class="meta">Grand Rapids · USGS 04119000</p>':i===2?'<p class="meta" style="margin-top:18px">North Park Street NE · USGS 04118564</p>':'')+'<button type="button" id="g'+s.id+'" class="record"></button>').join('')+
 '<p class="meta">Provisional USGS data · Eastern time. Snapshots show saved readings.</p>'+
 '<div class="sources">'+[[main,'USGS · Grand Rapids'],[north,'USGS · North Park Street'],['https://water.noaa.gov/gauges/GDRM4','NOAA · River forecast'],['https://forecast.weather.gov/MapClick.php?lat=42.9685&amp;lon=-85.6755','NWS · Grand Rapids weather']].map(([url,title])=>'<a href="'+(url.startsWith('https')?url:'https://waterdata.usgs.gov/monitoring-location/USGS-'+url+'/')+'" target="_blank" rel="noopener">'+title+'</a>').join('')+'</div>');
 byId('drawer').setAttribute('aria-label','Grand River station readings');
 byId('gRefresh').onclick=()=>refresh(true);
 for(const s of specs)byId('g'+s.id).onclick=()=>{current=s;updatePanel();byId('content').scrollTop=0;byId('close').focus({preventScroll:true})};
 updatePanel()
}
async function refresh(manual=false){
 const now=Date.now();
 if(busy)return;
 if(!manual&&now-Math.max(lastTry,cacheAt)<15*6e4){paint();return}
 if(manual&&now-lastTry<60000){status='Checked recently. Try again in '+Math.ceil((60000-now+lastTry)/1000)+' seconds.';paint();return}
 lastTry=now;busy=true;paint();
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),14500);
 try{
   const from=new Date(now-72*H).toISOString().replace(/\.\d+Z$/,'Z');
   const url='https://api.waterdata.usgs.gov/ogcapi/v1/collections/continuous/items?monitoring_location_id=USGS-04118564,USGS-04119000&parameter_code=00010,00300,63680,00060,00065&datetime='+from+'/..&f=json&limit=5000&skipGeometry=true&properties=parameter_code,time,value,monitoring_location_id';
   const answer=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!answer.ok)throw Error('USGS unavailable');
   const {features}=await answer.json(),data={};
   for(const m of specs){
     const series=new Map();
     for(const {properties:p} of features){
       if(p?.parameter_code!==m.id||p.monitoring_location_id!=='USGS-'+m.site||p.value==null||!String(p.value).trim())continue;
       const t=Date.parse(p.time),v=Number(p.value);
       if(valid([t,v]))series.set(t,v)
     }
     data[m.id]=[...series]
   }
   const n=accept(data);
   if(!n)throw Error('Empty response');
   cacheAt=Date.now();
   try{sessionStorage.setItem(cacheKey,JSON.stringify({data,at:cacheAt}))}catch{}
   status=n<specs.length?'Some sensors did not update. Check each timestamp.':'USGS checked '+stamp(cacheAt)+'.';
 }catch{status='USGS could not update. Check the observation dates before using these readings.'}
 finally{clearTimeout(timeout);busy=false;paint()}
}
window.riverObservations=()=>specs.map(m=>({id:m.id,title:m.title,unit:m.unit,value:points[m.id]?.length?fmt(m,val(m,points[m.id].at(-1)[1])):null,when:dateLine(m),status:riverLevel.describe(m.id,points[m.id]||[]),fresh:recent(m),open:()=>show(m)}));
window.startReadings=function(){
 if(holder)return;
 holder=byId('readings');if(!holder)return;
 for(const m of specs)points[m.id]=(window.gaugeSeries?.[m.id]||[]).filter(valid);
 try{
   const saved=JSON.parse(sessionStorage.getItem(cacheKey));
   if(saved&&Number.isFinite(saved.at)&&saved.at<=Date.now()&&accept(saved.data)){cacheAt=saved.at;status='USGS last checked '+stamp(cacheAt,true)+'.'}
 }catch{}
 holder.innerHTML='<button type="button" class="station"></button>'+'<button type="button" class="metric"></button>'.repeat(4)+'<button type="button" id="riverSummary"></button>';
 Array.from(holder.children).forEach((b,i)=>{b.onclick=()=>show(specs[[1,1,0,2,3,1][i]])});
 refresh();
 setInterval(()=>{if(!document.hidden)refresh()},15*6e4);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}
})();
