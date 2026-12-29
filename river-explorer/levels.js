/* Read a point observation against this month's distribution and NWS GDRM4.
   Sources: https://api.water.noaa.gov/nwps/v1/gauges/gdrm4
   https://waterdata.usgs.gov/blog/gage_height/ • checked 2026-12-28. */
window.riverLevel=(()=>{
 'use strict';
 const hours=36e5, station='00065', thresholds=[
  [12,'Action stage','Water can reach parts of Kent Trails and Indian Mounds Drive in Grandville.'],
  [18,'Minor flooding','Water can enter basements in low areas of Grand Rapids.'],
  [21,'Moderate flooding','Flooding can affect Ann Street and the city’s dikes.'],
  [23,'Major flooding','Neighborhoods upstream and downstream of downtown can flood extensively.']
 ];
 const monthFormat=new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',month:'long'});
 const monthIndex=new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',month:'numeric'});
 function describe(id,seq){
   const last=seq.at(-1);
   if(!last)return null;
   let [time,value]=last,month=monthFormat.format(time),index=+monthIndex.format(time)-1;
   const band=window.grandNormal?.[id]?.[index];
   const comparison=band&&band[3]>=50&&band[0]<band[2]?band:null;
   const category=comparison?(value<band[0]?'Low':value>band[2]?'High':'Typical'):'';
   let before=null,best=hours*.5;
   for(let point of seq){let gap=Math.abs(point[0]-(time-24*hours));if(gap<=best){before=point;best=gap}}
   const change=before?+(value-before[1]).toFixed(4):null;
   let tier=id===station?thresholds.filter(([ft])=>value>=ft).length:0;
   const title=tier?thresholds[tier-1][1]:category?category+' for '+month:'';
   return {time,value,month,band:comparison,category,tier,change,title,approx:best!==0}
 }
 function delta(m,d,short=false){
   if(d?.change==null)return '';
   const digits=m.dp,change=+(d.change*(m.id==='00010'?1.8:1)).toFixed(digits);
   const span=d.approx?'about 24h':'24h';
   if(change===0)return 'Steady over '+span;
   return (change>0?(short?'↑ ':'Up '):(short?'↓ ':'Down '))+Math.abs(change).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' '+m.unit+' in '+span
 }
 function distance(d){
   if(!d)return '';
   const amount=Math.abs(d.value-18).toFixed(2);
   return d.value===18?'At flood stage':amount+' ft '+(d.value<18?'below':'above')+' flood stage'
 }
 function strip(button,m,data,fresh){
   const d=describe(m.id,data);
   const status=d?.title||(d?'Water level':'Level unavailable'),change=delta(m,d,true).replace(' in about 24h',' / ~24h');
   button.dataset.alert=d?.tier>=2?'flood':d?.tier?'action':d?.category==='High'?'high':'normal';
   button.innerHTML='<strong><i></i>'+(fresh||!d?'':'<span class="earlier">Earlier · </span>')+status+'</strong>'+ (d?.band?'<span class="grMini" aria-hidden="true"><i style="left:'+Math.min(98,Math.max(2,25+50*(d.value-d.band[0])/(d.band[2]-d.band[0])))+'%"></i></span>':'')+
     (change?'<span class="grDelta">'+change+'</span>':'')+
     (d?'<span class="grFlood">'+distance(d)+'</span>':'')+
     '<span class="grLearn">Details <span aria-hidden="true">›</span></span>';
   button.setAttribute('aria-label',[fresh?'Latest water level':'Earlier water level',status,change,distance(d),'What this means'].filter(Boolean).join('. '))
 }
 function seasonScale(m,d,fmt){
   if(!d?.band)return '';
   const [lo,med,hi,n]=d.band;
   const p=Math.max(2,Math.min(98,25+(d.value-lo)*50/(hi-lo)));
   const years=window.grandPeriod?.[m.id]||'2018–2025';
   const key=m.id===station?'level':'flow';
   return '<section class="grRange"><b>'+d.month+' comparison</b><div class="grDial" aria-hidden="true">'+
   '<span>Low</span><span>Typical</span><span>High</span><i style="left:'+p.toFixed(2)+'%"></i></div>'+
   '<div class="grTicks"><b>'+fmt(m,lo)+'</b><b>'+fmt(m,hi)+' '+m.unit+'</b></div>'+
   '<p>Median <b>'+fmt(m,med)+' '+m.unit+'</b> · '+n+' days · '+years+'</p>'+
   '<small>Typical = middle 50% of '+d.month+' daily averages.</small></section>'
 }
 function floodScale(d){
   if(!d)return '';
   const max=Math.max(25,d.value+2);
   return '<h3>Grand Rapids flood stages</h3><div class="floodChart"><div class="floodAxis">'+[0,12,18,21,23].map((ft,i)=>'<span style="height:'+(([12,18,21,23,max][i]-ft)/max*100)+'%"></span>').join('')+'<em style="bottom:'+Math.max(0,d.value/max*100)+'%">'+d.value.toFixed(2)+' ft</em></div>'+
   '<div class="floodLabels">'+[...thresholds].reverse().map(([ft,title],i)=>'<span class="fl'+(4-i)+(d.tier===4-i?' reached':'')+'"><b>'+ft+' ft</b>'+title+'</span>').join('')+'</div></div>'+
   '<p class="meta">Trails can flood earlier. Levels alone can’t confirm safe access.</p><a class="grNws" href="https://water.noaa.gov/gauges/GDRM4" target="_blank" rel="noopener">NWS forecast & alerts ↗</a>'+
   '<details><summary>Local impacts by stage</summary><div class="grStages">'+thresholds.map(([ft,title,desc])=>'<div><b>'+ft+' ft</b><span>'+desc+'</span></div>').join('')+'</div></details>'
 }
 function body(m,seq,fmt,reading,dateLine,chart){
   const d=describe(m.id,seq),isLevel=m.id===station;
   const shift=delta(m,d);
   return '<h2>'+m.title+'</h2><div class="grValue">'+reading(m)+'</div><p class="meta">'+dateLine(m)+'</p>'+
    (d?'<div class="grSummary" data-tier="'+d.tier+'">'+(d.title?'<b>'+d.title+'</b>':'')+(shift?'<span>'+shift+'</span>':'')+(isLevel?'<span>'+distance(d)+'</span>':'')+'</div>':'')+
    '<p class="grMeaning">'+m.info+'</p>'+seasonScale(m,d,fmt)+
    (isLevel?floodScale(d):'')+
    '<h3>Past 72 hours</h3>'+chart(m,true)+
    (isLevel?'<p class="meta"><a href="https://waterdata.usgs.gov/blog/gage_height/" target="_blank" rel="noopener">How USGS measures water level</a></p>':'')
 }
 return {describe,strip,body,delta,distance}
})();
