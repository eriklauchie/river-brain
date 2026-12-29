/* Follow the mapped channel in either direction. Positions are along a line, not navigation advice. */
window.greenway3D=(()=>{
 const root=$('shore'),stops=corridorData.stops;
 const btn=(key,symbol,name)=>'<button id="rf'+key+'" aria-label="'+name+'" title="'+name+'">'+icon(symbol)+'</button>';
 root.innerHTML='<canvas tabindex="0" id="shoreScene" aria-label="3D Grand River. Drag to turn, pinch to zoom, or use arrows."></canvas>'+
 '<div class="rfTop"><div class="rfGlass rfLabel">'+btn('Map','Map','Show here on map')+'<div><small id="rfMi"></small><button id="rfSelect"><span id="rfName"></span>'+icon('ChevronDown')+'</button></div></div>'+
 '<div class="rfGlass">'+btn('Weather','SunMoon','Light and season')+btn('Dismiss','X','Leave River 3D')+'</div></div>'+
 '<div class="rfGlass rfZoom">'+btn('In','Plus','Zoom in')+btn('Out','Minus','Zoom out')+btn('Recenter','RotateCcw','Reset camera')+'</div>'+
 '<div class="rfBottom"><div id="rfSwitch" class="rfGlass"><button id="rfCity">'+icon('Building2')+'City model</button><button id="rfPhotos">'+icon('Camera')+'Photos</button></div>'+
 '<div class="rfGlass rfRoute">'+btn('Prev','ChevronLeft','Previous river stop')+btn('Play','Play','Travel downstream')+
 '<div id="rfBar"><div><span>Lowell</span><span>Grand Haven</span></div><input aria-label="Position along the river" type="range" min="0" max="10000" step="1" id="rfTravel"></div>'+btn('Next','ChevronRight','Next river stop')+'</div>'+
 '<div class="rfFoot">Illustrated shoreline · USGS · © OpenStreetMap</div></div>';
 const places=[[4,'Lowell'],[8,'Riverfront Park'],[15,'Ada'],[27,'Roselle Park'],[32,'Knapp Street'],[43,'Grand Rogue Park'],[49,'Riverside Park'],[58,'Canal Park'],[61,'Sixth Street'],[67,'Grand Rapids'],[73,'Blue Bridge'],[79,'Amphitheater'],[84,'Oxford Trail'],[90,'Millennium Park'],[91,'Johnson Park'],[97,'Grand River Park'],[99,'Grand Ravines'],[101,'Kuits Bayou'],[105,'Eastmanville'],[110,'Connor Bayou'],[113,'Grand Haven']];
 let scene,points,visible=false,raf=0,play=false,previous=0,here,nearest,drag=new Map();
 const canvas=$('shoreScene'),bar=$('rfTravel'),city=$('rfCity');
 const opts={yaw:0,pitch:.51,distance:325,progress:0};
 function reset(){Object.assign(opts,{yaw:0,pitch:.51,distance:325});if(opts.progress>.997)Object.assign(opts,{yaw:Math.PI,distance:500,pitch:.4});refresh()}
 function build(){
   scene=makeShore(canvas);
   points=places.map(([i,n],k)=>{let stop=stops[i];return {i,n,p:!k?0:k===places.length-1?1:scene.nearest([stop.lon,stop.lat])}}).sort((a,b)=>a.p-b.p)
 }
 function pause(){
   play=false;previous=0;
   $('rfPlay').innerHTML=icon('Play');$('rfPlay').setAttribute('aria-label','Travel downstream')
 }
 function refresh(){
   if(!visible||raf)return;
   raf=requestAnimationFrame(paint)
 }
 function paint(time){
   raf=0;if(!visible)return;
   if(play){
     let dt=previous?Math.min(240,time-previous):0;previous=time;
     opts.progress=Math.min(1,opts.progress+dt*.069/scene.length);
     if(opts.progress>=1)pause()
   }
   let pos=opts.progress;
   bar.value=Math.round(pos*10000);
   bar.style.setProperty('--progress',pos*100+'%');
   here=scene.pointAt(pos);
   nearest=points.reduce((a,b)=>Math.abs(a.p-pos)<Math.abs(b.p-pos)?a:b);
   const miles=(pos*scene.length/1609.344).toFixed(1);
   $('rfMi').textContent='≈ '+miles+' mi from Lowell';
   $('rfName').textContent=(Math.abs(pos-nearest.p)*scene.length>1000?'Near ':'')+nearest.n;
   bar.setAttribute('aria-valuetext',miles+' miles from Lowell, near '+nearest.n);
   const [x,z]=toRiverXY(here);
   city.hidden=z< -1390||z>2170||Math.abs(x)>970;
   $('rfPrev').disabled=pos<.00001;$('rfNext').disabled=pos>.99999;
   scene.render({...opts,dark:riverClimate.dark,month:riverClimate.month});
   if(play)refresh()
 }
 function jump(p){pause();opts.progress=clamp(p,0,1);refresh()}
 function step(delta){
   let a=delta<0?points.slice().reverse():points,q=a.find(x=>(x.p-opts.progress)*delta>.0003);
   jump(q?q.p:delta<0?0:1)
 }
 function start(key){
   visible=true;root.hidden=false;if(!scene)build();
   let p=.40986;
   if(key==='here'&&riverAtlas.cam.k>.035){
     p=scene.nearest(riverLL([riverAtlas.cam.x,riverAtlas.cam.z]).reverse())
   }else if(key==='here')p=points.find(s=>s.i===99).p;
   else if(key&&stops[+key]){let t=stops[+key];p=points.find(s=>s.i===+key)?.p??scene.nearest([t.lon,t.lat])}
   else if(/^p\d+$/.test(key))p=parseInt(key.slice(1))/10000;
   jump(p);reset();if(!key||+key===67){opts.distance=350;opts.pitch=.56;opts.yaw=.30}
 }
 function stop(){if(!visible)return;visible=false;pause();cancelAnimationFrame(raf);raf=0;drag.clear();root.hidden=true;scene.dispose();scene=null;canvas.width=canvas.height=1}
 const share=()=>{if(visible)history.replaceState(null,'','#river/p'+Math.round(opts.progress*10000))};
 $('rfSelect').onclick=()=>{
   pause();panel('shore','<span class="kicker">River 3D</span><h2>Along the Grand</h2>'+points.map(({n,p},i)=>'<button class="record" data-rf="'+i+'"><strong>'+n+'</strong><small>'+Math.round(scene.length*p/1609.344)+' mi</small></button>').join(''));
   drawer.setAttribute('aria-label','Choose a river stop');
   for(const b of content.querySelectorAll('[data-rf]'))b.onclick=()=>{closePanel();jump(points[+b.dataset.rf].p);reset();share()}
 };
 $('rfMap').onclick=()=>{let p=here;const center=()=>{if(!visible&&p)riverAtlas.goto(p,.85,true)};addEventListener('hashchange',center,{once:true});riverUI.go('map/return')};
 $('rfDismiss').onclick=()=>riverUI.go('map/return');
 $('rfWeather').onclick=()=>{pause();$('clock').click()};
 $('rfCity').onclick=()=>{let z=toRiverXY(here)[1];riverUI.go('city/'+(z< -925?9:z< -531?8:z< -100?7:z<305?0:z<820?4:z<1220?3:z<1840?11:12))};
 $('rfPhotos').onclick=()=>{let p=here;window.shotMap.near(p);riverUI.go('photos')};
 $('rfIn').onclick=()=>zoom(1.32);$('rfOut').onclick=()=>zoom(.75);
 $('rfRecenter').onclick=reset;$('rfPrev').onclick=()=>{step(-1);share()};$('rfNext').onclick=()=>{step(1);share()};
 $('rfPlay').onclick=()=>{if(play){pause();share();return}if(opts.progress>.99999)opts.progress=0;play=true;$('rfPlay').innerHTML=icon('Pause');$('rfPlay').setAttribute('aria-label','Pause downstream');refresh()};
 bar.oninput=()=>jump(+bar.value/10000);bar.onchange=share;
 function zoom(k){opts.distance=clamp(opts.distance/k,85,1200);refresh()}
 function pinch(){let [a,b]=drag.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY});dismissSky()};
 canvas.onpointermove=e=>{
   let p=drag.get(e.pointerId);if(!p)return;
   let d=drag.size===2?pinch():0,dx=e.clientX-p.x,dy=e.clientY-p.y;
   drag.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(d>1){zoom(pinch()/d);return}
   if(drag.size===1){opts.yaw-=dx*.006;opts.pitch=clamp(opts.pitch+dy*.005,.2,1.48);refresh()}
 };
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>drag.delete(e.pointerId));
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-125,125)*.0025))};
 canvas.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')opts.yaw+=e.key==='ArrowLeft'?.12:-.12;
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')jump(opts.progress+(e.key==='ArrowUp'?75:-75)/scene.length);
   else if(e.key==='+'||e.key==='=')zoom(1.25);else if(e.key==='-')zoom(.8);else if(e.key==='Home')reset();else return;
   refresh();e.preventDefault()
 };
 addEventListener('resize',refresh);
 return {start,stop,refresh}
})();
