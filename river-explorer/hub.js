window.rbText=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
window.setupRiverHub=function(){
 const c=riverClimate, sky=$('skyDial'),toggle=$('skyToggle'),months='January February March April May June July August September October November December'.split(' ');
 const stamp=h=>{let total=Math.round(h*60),hr=Math.floor(total/60);return (hr%12||12)+':'+String(total%60).padStart(2,'0')+(hr<12?' AM':' PM')};
 function labelsOn(v){
   labels=!!v;
   try{localStorage.setItem('river-names-v6',labels?'on':'off')}catch{}
   document.body.classList.toggle('noNames',!labels);
   control('pins',labels?'Hide location labels':'Show location labels',labels?'MapPin':'MapPinOff');
   $('pins').setAttribute('aria-pressed',String(labels));riverAtlas.setLabels(labels);
   adjust();
 }
 addEventListener('atlaslabels',e=>labelsOn(e.detail));
 let saved=false;try{saved=localStorage.getItem('river-names-v6')==='on'}catch{}
 labelsOn(saved);$('pins').onclick=()=>labelsOn(!labels);
 $('rbHome').onclick=()=>riverUI.go('map');
 $('navMore').onclick=()=>{
   const options=[['finder','Search','Find a place'],['photos','Camera','Photo map'],['river3','Waves','River 3D'],['city3','Building2','City 3D'],['work','HardHat','Construction'],['marks','MapPin',labels?'Hide labels':'Show labels'],['wx','SunMoon','Weather & time'],['tour','Route','Tours'],['info','Info','About River Brain'],['page','ChevronDown',riverDetails.host()?'Rest of the page':'River Brain page']];
   panel('more','<h2>River Brain</h2>'+options.map(([id,s,n])=>'<button class="record" data-option="'+id+'"><strong>'+n+'</strong>'+icon(s)+'</button>').join(''));
   drawer.setAttribute('aria-label','More tools');
   for(const b of content.querySelectorAll('[data-option]'))b.onclick=()=>{
     const key=b.dataset.option;closePanel();
     if(key==='marks')labelsOn(!labels);
     else if(key==='river3')riverUI.go('river');
     else if(key==='city3')riverUI.go('city/7');
     else if(key==='photos'||key==='wx'){
       if(!document.body.classList.contains('atlas'))riverUI.go('map/return');
       const open=()=>{if(document.body.classList.contains('atlas')){if(key==='photos')shotMap.show();else openSky()}else requestAnimationFrame(open)};
       requestAnimationFrame(open)
     }else if(key==='tour')$('tourOpen').click();
     else if(key==='info')riverUI.aboutMap();
     else if(key==='page')riverDetails.toPage('diagram');
     else $(key).click()
   }
 };
 $('askOpen').onclick=()=>askRiver();
 sky.innerHTML='<div class="skyRow"><b>Grand Rapids</b><button id="resetSky" type="button">Now</button><button id="closeSky" aria-label="Close weather">'+icon('X')+'</button></div><div id="localSky"></div><div class="skyRow"><b id="seasonName"></b><output id="localTime"></output></div><input id="localHour" type="range" min="0" max="1439" step="1" aria-label="Local time preview"><div id="dayparts">'+[['Sunrise','Dawn'],['Sun','Day'],['Sunset','Dusk'],['Moon','Night']].map(([s,k],i)=>'<button data-part="'+i+'">'+icon(s)+k+'</button>').join('')+'</div><div id="seasonButtons">'+months.map((m,i)=>'<button aria-label="'+m+'" data-season="'+(i+1)+'">'+m.slice(0,3)+'</button>').join('')+'</div><div id="weatherHelp"></div>';
 function metric(){return c.wx?c.wx.temp+'°F · '+c.wx.desc:months[c.month-1]}
 function wxIcon(){
   let d=c.instant&&c.wx?.desc||'';
   return /snow|flurr/i.test(d)?'Snow':/rain|drizzle|shower/i.test(d)?'Rain':c.dark>.75?'Moon':c.dark>.1?'Sunset':/cloud|fog/i.test(d)?'CloudSun':'Sun'
 }
 window.syncSky=()=>{
   const ico=icon(wxIcon()),m=months[c.month-1],w=c.wx;
   toggle.innerHTML=ico+'<span>'+(w&&c.instant?w.temp+'°F':m.slice(0,3))+'</span><em>'+stamp(c.hour)+'</em>';
   toggle.setAttribute('aria-label','Weather and time of day, '+(c.instant?metric():m+' preview')+' '+stamp(c.hour));
   $('clock').innerHTML=ico+'<span>'+stamp(c.hour)+'</span>';
   $('localSky').innerHTML=w?'<a aria-label="Grand Rapids airport observation" href="https://forecast.weather.gov/data/obhistory/KGRR.html" target="_blank" rel="noopener">'+(c.instant?'':'Now · ')+rbText(metric())+' · KGRR '+stamp(w.hour)+'</a>':'Weather unavailable · Seasonal view';
   $('seasonName').textContent=m+(c.instant?'':' preview');
   $('localTime').textContent=stamp(c.hour);$('localHour').value=Math.round(c.hour*60);$('localHour').setAttribute('aria-valuetext',stamp(c.hour));
   $('resetSky').setAttribute('aria-pressed',String(c.instant));
   $('weatherHelp').textContent='Sunrise '+stamp(c.rise)+'   ·   Sunset '+stamp(c.set)+' ET';
   for(let b of sky.querySelectorAll('[data-season]'))b.setAttribute('aria-pressed',+b.dataset.season===c.month);
   for(let b of sky.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed', +b.dataset.part===(c.dark>=.85?3:c.dark<.1?1:c.hour<12?0:2));
   document.body.classList.toggle('nightMap',c.dark>.56);
   document.body.dataset.season=c.season;
   weatherLayer();
   if(document.body.classList.contains("shore"))window.greenway3D?.refresh();
 };
 function refresh(m,h,instant){
   c.instant=instant;c.update(m,h);light(c.solar);
   if(document.body.classList.contains('atlas'))riverAtlas.refresh();
   else {riverAtlas.redraw=true;adjust()}
 }
 function live(){const t=c.now();refresh(t.month,t.hour,true)}
 window.changeLight=h=>refresh(c.month,h,false);
 function openSky(){
   sky.hidden=false;$('clock').setAttribute('aria-expanded','true');toggle.setAttribute('aria-expanded','true');
   syncSky();
 }
 window.dismissSky=()=>{sky.hidden=true;toggle.setAttribute('aria-expanded','false');$('clock').setAttribute('aria-expanded','false')};
 toggle.onclick=$('clock').onclick=()=>sky.hidden?openSky():dismissSky();
 $('closeSky').onclick=dismissSky;
 $('resetSky').onclick=live;
 $('localHour').oninput=e=>changeLight(+e.target.value/60);
 $('dayparts').onclick=e=>{const b=e.target.closest('[data-part]');if(b)changeLight([c.rise,13,c.set+.12,22][+b.dataset.part])};
 $('seasonButtons').onclick=e=>{const b=e.target.closest('[data-season]');if(b)refresh(+b.dataset.season,c.hour,false)};
 document.addEventListener('keydown',e=>{if(!sky.hidden&&e.key==='Escape'){e.stopImmediatePropagation();dismissSky();(document.body.classList.contains('atlas')?toggle:$('clock')).focus()}},true);
 let weatherAnimation=0,weatherKey='';
 function weatherLayer(){
   const layer=$('precip'),snow=c.snow,city=document.body.classList.contains('atlas')?riverAtlas.cam.k>.045&&!document.body.classList.contains('placing'):document.body.matches('.chrono,.orbital');
   const visible=c.instant&&city&&(snow||/rain|drizzle|shower/i.test(c.wx?.desc||'')),key=[!!visible,snow,innerWidth,innerHeight].join();
   if(key===weatherKey)return;weatherKey=key;
   cancelAnimationFrame(weatherAnimation);layer.hidden=!visible;if(!visible)return;
   const w=layer.width=innerWidth,h=layer.height=innerHeight,ctx=layer.getContext('2d');
   function paint(ms){
     ctx.clearRect(0,0,w,h);ctx.fillStyle=snow?'#ffffffbd':'#b6e1ff99';
     for(let j=0;j<Math.min(380,w*h/3900);j++){
       let q=Math.sin(j*12.16),x=((j*179.685+ms*.018+Math.sin(ms*.001+j)*7)%w),y=(j*63.2+(ms*.001*(snow?40:315))*(1+.42*q))%h;
       if(snow){ctx.beginPath();ctx.arc(x,y,1.3+.75*q,0,Math.PI*2);ctx.fill()}
       else ctx.fillRect(x,y,1,6+q*3)
     }
     if(!reduce)weatherAnimation=requestAnimationFrame(paint)
   }paint(0);
 }
 addEventListener('atlaschange',weatherLayer);
 addEventListener('resize',weatherLayer);addEventListener('hashchange',weatherLayer);
 let pending=false;
 async function forecast(){
   if(pending||document.hidden)return;
   pending=true;
   try{
     const r=await fetch('https://api.weather.gov/stations/KGRR/observations/latest',{credentials:'omit',signal:AbortSignal.timeout(10000)});
     if(!r.ok)throw Error();
     const p=(await r.json()).properties,age=Date.now()-Date.parse(p.timestamp);
     if(!Number.isFinite(age)||age< -60000||age>10800000||!Number.isFinite(p.temperature?.value)||!p.temperature.unitCode.endsWith('degC'))throw Error();
     const desc=p.textDescription||'Observation';
     const d=new Date(p.timestamp),hm=d.toLocaleString('en-US',{timeZone:'America/Detroit',hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).split(':');
     c.wx={desc,hour:+hm[0]+hm[1]/60,temp:Math.round(32+1.8*p.temperature.value),time:+d,snow:/snow|flurr/i.test(desc)&&!/blowing dust/i.test(desc)}
   }catch{if(c.wx&&Date.now()-c.wx.time>10800000)c.wx=null}
   finally{pending=false;if(c.instant&&!!c.wx?.snow!==c.snow)live();else syncSky()}
 }
 syncSky();forecast();setInterval(forecast,900000);setInterval(()=>{if(!document.hidden&&c.instant){const t=c.now();if(t.month!==c.month||Math.abs(t.hour-c.hour)>.001)live()}},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(c.instant)live();if(!c.wx||Date.now()-c.wx.time>2700000)forecast()}});
};
