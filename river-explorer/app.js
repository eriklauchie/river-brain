'use strict';
const $=id=>document.getElementById(id),I=window.icons,P=window.riverProject;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+t*(b-a);
const mobile=()=>matchMedia('(max-width:700px),(max-aspect-ratio:4/5)').matches&&innerWidth/innerHeight<1.3;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const icon=name=>'<i>'+I[name]+'</i>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=I[el.dataset.icon]);
const stageInfo=[
 ['Before','Before construction','Four low-head dams','Straight ledges divided the river into pools.'],
 ['Summer <span>2026</span>','Summer 2026','First removals','Crews take out Dam 2 and start on Dam 1.'],
 ['Winter <span>2026–27</span>','Winter 2026–27','Winter pause','Two dams out. Two remain at Bridge Street.'],
 ['Summer <span>2027</span>','Summer 2027 · Planned','The next two dams','Removal depends on weather and river levels.'],
 ['Restored','Proposed outcome','Rapids restored','Four dams replaced by rocky slopes and riffles.']
];
const places={
 bridge:['Bridge Street','Dams 3 & 4',446,.06,'HardHat','The two remaining dams sit on either side of Bridge Street. Dam 4 is upstream and Dam 3 is downstream.','Crews plan to remove both in summer 2027, then reshape the bed and add habitat rock. Timing depends on river levels and weather.',['city','grww']],
 park:['Ah-Nab-Awen Park','West bank staging area',570,-1.32,'Trees','The north end of Ah-Nab-Awen Park is the staging area for the Lower Reach. Crews brought equipment and materials here in May 2026.','The north end and adjacent west bank trail stay closed through the second season. Accessible paths and river access are planned after construction, subject to funding.',['city','park']],
 rapids:['Gillett Bridge','Dam 2 & the new rapids',654,-.32,'Waves','Dam 2 stood in front of Ah-Nab-Awen Park. Crews removed it first. The November aerial view shows three broken crests west of center, across roughly two fifths of the channel.','Upstream of Gillett Bridge, water curls around scattered boulders farther east. Visible crests vary with flow. The illustration shows surface patterns and cannot locate submerged rock.',['grn','city']],
 pearl:['Pearl Street','Dam 1',858,-.32,'Waves','Crews started on Dam 1 in September 2026, a year earlier than planned. It sat just upstream of Pearl Street.','The October progress report described the start of excavation. By winter the City reported that two of the four dams had been removed.',['city','grn']],
 blue:['Blue Bridge','Habitat boulders',1096,.23,'Fish','Large Michigan boulders sit downstream of the Blue Bridge and between the first two dam sites. Fish can rest in the slower water behind them.','Crews plan to place more rock upstream in the second season. The Lower Reach design calls for more than 125 habitat boulders in all.',['grn','grww']],
 hooks:['Public Museum','Rock J-hooks',959,-.83,'Waves','Crews built three curved rock structures along the river’s edge between Pearl and Fulton streets. The first went in near the Grand Rapids Public Museum.','Each hook turns some of the flow away from the bank. The slower water behind the rock forms an eddy. The model shows approximate positions.',['grn','grww']],
 fulton:['Fulton Street','Lower Reach boundary',1255,-.04,'MapPin','Fulton Street marks the downstream end of the Lower Reach. The project extends just upstream of Bridge Street.','The planned riverbed spreads the drop across rock and shallow riffles. Sixth Street Dam is upstream, outside this project, and remains a separate study.',['city','grww']]
};
const anchor=id=>{let [,,z,t]=places[id],r=river(z);return [r.x+r.w*t/2,id==='blue'?26:id==='park'?13:id==='bridge'||id==='fulton'?15:4,z]};
const canvas=$('scene'),callouts=$('callouts'),drawer=$('drawer'),content=$('content');
let wideView=false,vista=-1;
let stage=P.stages.findIndex(s=>s.id===P.now),lighting=riverClimate.solar,labels=false,spin=false,model,detail=null,section=null,run=false,lastOpen=null,dirty=true;
let time=0,rafLast=0,lastDraw=-100,lastMoved=0,clipTime=0;
const defaults=()=>window.riverEra?.active()?riverEra.start():({angle:-.94,tilt:mobile()?.795:.555,zoom:1,focusX:0,focusZ:624,focusY:0});
let goal=defaults(),state={...goal,angle:goal.angle+(reduce?0:.23),zoom:reduce?1:.956};
let ease=1,positions=[],animating=true;
function adjust(){dirty=true;lastMoved=performance.now()}
function recenter(){if(vista>=0){setVista(-1);return}spinSet(false);goal=defaults();adjust()}
const years=window.riverYears, firstEra=1-years.length;
let riverIndex=stage,historyProjection;
const timeRow=years.concat([{id:'summer',date:'Summer ’26'},{id:'now',date:'Today'},{id:'2027',date:'2027'},{id:'future',date:'Restored'}]);
function placeYear(){
 const box=$('eraWindow'),b=$('steps').children[riverIndex-firstEra];if(!b||!box.clientWidth)return;
 box.scrollTo({left:b.offsetLeft+$('track').offsetLeft-box.clientWidth*.5,behavior:reduce?'instant':'smooth'})
}
function setPhase(i,auto=false){
 if(!auto){playing(false);paused=i<4}
 riverIndex=clamp(i,firstEra,4);stage=Math.max(0,riverIndex);
 let past=riverIndex<0,entry=years[riverIndex-firstEra];
 document.body.classList.toggle('pastRiver',past);
 $('historic').hidden=$('eraPins').hidden=!past;
 $('today').hidden=riverIndex>0;
 let [,e,h,p]=stageInfo[stage];
 $('eyebrow').textContent=entry?.tag||e;$('phaseName').textContent=entry?.title||h;$('phaseText').textContent=entry?.caption||p;
 $('backInTime').innerHTML=entry?'The story '+icon('ChevronRight'):icon('RotateCcw')+'River history';
 $('eraPins').innerHTML=past?entry.pins.map(([name])=>'<button class="pin">'+name+icon('Plus')+'</button>').join(''):'';
 let pos=riverIndex-firstEra;
 $('track').style.setProperty('--played',100*pos/(timeRow.length-1)+'%');
 document.querySelectorAll('.step').forEach((b,n)=>{b.classList.toggle('past',pos>n);if(pos===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 if(!wideView&&!detail&&vista<0&&(!auto||run)&&!section){
   let hash=entry?'#history/'+entry.id:stage===2?(document.body.classList.contains('chrono')?'#timeline':'#downtown'):'#timeline/'+timeRow[pos].id;
   history.replaceState(null,'',hash)
 }
 window.riverEra?.change();requestAnimationFrame(placeYear);adjust()
}
function historicalStory(){
 const item=years[riverIndex-firstEra];if(!item)return;
 panel('history','<span class="kicker">'+item.tag+'</span><h2>'+item.title+'</h2><p>'+item.story+'</p><p>'+item.detail+'</p>'+
 '<div class="controls">'+(riverIndex>firstEra?'<button class="action" id="olderYear">Earlier</button>':'')+'<button class="action" id="laterYear">'+(riverIndex===0?'Construction begins':timeRow[riverIndex-firstEra+1].date)+' '+icon('ChevronRight')+'</button></div>'+
 '<p class="meta">Historical illustration. Shorelines, structures and landscape details represent the period. Individual positions are approximate.</p><h3>Further reading</h3><div class="sources">'+item.sources.map(([title,href])=>'<a href="'+href+'" target="_blank" rel="noopener">'+title+icon('ExternalLink')+'</a>').join('')+'</div>');
 drawer.setAttribute('aria-label',item.title);
 if($('olderYear'))$('olderYear').onclick=()=>{closePanel();setPhase(riverIndex-1)};
 $('laterYear').onclick=()=>{closePanel();setPhase(riverIndex+1)}
}
function historyPins(){
 if(riverIndex>=0||!historyProjection)return;
 const points=years[riverIndex-firstEra].pins,used=[];
 const lo=$('timeMode').getBoundingClientRect().bottom+(window.riverEra?.active()?85:26),hi=$('tools').getBoundingClientRect().top-25;
 Array.from($('eraPins').children).forEach((b,i)=>{
   const [,x,z]=points[i], [u,v]=historyProjection(x,0,z);
   b.hidden=!labels||u<0||u>innerWidth||v<40||v>hi+52;
   if(b.hidden)return;
   const width=b.offsetWidth,dist=mobile()?48:75;let X=clamp(u,width*.5+10,innerWidth-width*.5-10);
   for(let dy of [-dist,dist,-dist*1.7,dist*1.7]){
     let Y=clamp(v+dy,lo,hi);
     if(Math.abs(Y-v)<29||used.some(([a,k,d])=>Math.abs(a-X)<(width+d)*.5+6&&Math.abs(k-Y)<44))continue;
     used.push([X,Y,width]);b.style.transform='translate('+Math.round(X-width*.5)+'px,'+Math.round(Y-b.offsetHeight*.5)+'px)';
     b.style.setProperty('--leader',Math.hypot(u-X,v-Y)+'px');b.style.setProperty('--slant',Math.atan2(X-u,v-Y)+'rad');return
   }
   b.hidden=true
 })
}
$('backInTime').onclick=()=>{if(riverIndex<=0)return historicalStory();recenter();setPhase(firstEra)};
$('today').onclick=()=>{recenter();setPhase(2)};
$('eraPins').onclick=e=>{if(e.target.closest('button'))historicalStory()};
$('marks').innerHTML='<b></b>'.repeat(161);
$('steps').innerHTML=timeRow.map(({date,tag},n)=>'<button class="step" aria-label="'+(tag||stageInfo[n+firstEra][1])+'" style="left:'+100*n/(timeRow.length-1)+'%">'+date+'</button>').join('');
Array.from($('steps').children).forEach((b,n)=>b.onclick=()=>setPhase(n+firstEra));
let scrubber=null;
function scrub(e){let rect=$('track').getBoundingClientRect(),s=clamp(Math.round((timeRow.length-1)*(e.clientX-rect.left)/rect.width)+firstEra,firstEra,4);if(s!==riverIndex)setPhase(s)}
$('track').onpointerdown=e=>{if(e.pointerType==='touch'||e.target.closest('button'))return;scrubber=e.pointerId;playing(false);$('track').setPointerCapture(e.pointerId);scrub(e)};
$('track').onpointermove=e=>{if(scrubber===e.pointerId&&e.buttons)scrub(e)};
window.addEventListener('pointerup',()=>scrubber=null);
window.addEventListener('resize',placeYear);
function control(id,label,symbol){const b=$(id);b.setAttribute('aria-label',label);b.title=label;if(symbol)b.innerHTML=icon(symbol)}
let paused=false;
function playing(on){
 if(!on&&run)paused=stage<4;
 run=on;control('play',on?'Pause timeline':'Play river timeline',on?'Pause':'Play');
 if(on){recenter();if(!paused||riverIndex===4||riverIndex===2)setPhase(firstEra,true);clipTime=performance.now()}
}
$('play').onclick=()=>playing(!run);
function spinSet(on){spin=on;control('turn',on?'Pause rotation':'Start automatic rotation',on?'Pause':'Rotate3d');$('turn').innerHTML+='<span>'+(on?'Pause rotation':'Drag to rotate')+'</span>';$('turn').classList.toggle('on',on);adjust()}
$('turn').onclick=()=>spinSet(!spin);$('reset').onclick=recenter;
$('pins').onclick=()=>{labels=!labels;control('pins',labels?'Hide location labels':'Show location labels',labels?'MapPin':'MapPinOff');adjust()};
function zoom(scale){if(!window.riverEra?.active()&&scale<1&&goal.zoom<=1&&vista<0&&!detail&&riverIndex>=0&&window.riverUI){riverUI.zoomOut();return}goal.zoom=clamp(goal.zoom*scale,.7,5.6);adjust()}
$('less').onclick=()=>zoom(1/1.32);$('more').onclick=()=>zoom(1.32);
function timePanel(open){if(!open)window.dismissSky?.();$('lighting').hidden=!open;$('clock').setAttribute('aria-expanded',open)}
$('clock').onclick=()=>timePanel($('lighting').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lighting,#clock,#skyDial,#skyToggle'))timePanel(false)});
const lights=[[7.25,'Sunrise','Dawn'],[13,'Sun','Day'],[19+5/60,'Sunset','Dusk'],[22,'Moon','Night']];
$('times').innerHTML=lights.map(([t,i,s])=>'<button data-time="'+t+'">'+icon(i)+s+'</button>').join('');
$('times').onclick=e=>{let b=e.target.closest('button');if(b)light(+b.dataset.time)};
$('sunTime').oninput=e=>light(e.target.value/60);
function light(t){
 lighting=t;let m=Math.round(t*60),h=Math.floor(m/60),label=(h%12||12)+':'+String(m%60).padStart(2,'0')+(h>=12?' PM':' AM');
 $('sunTime').value=m;$('displayTime').textContent=label;$('clock').innerHTML=icon(t>=20||t<6?'Moon':t<9?'Sunrise':t<17?'Sun':'Sunset')+'<span>'+label+'</span>';
 let pal=[[0,'#08132a','#233b64','#10203e'],[5,'#0d1b3a','#365685','#15294b'],[6.25,'#415d95','#cf9290','#35456c'],[7.25,'#f1c293','#ffdfbc','#cdad9e'],[12,'#7cbaec','#d2eaff','#85bce2'],[16,'#83b9e2','#fde9bd','#8cb9d9'],[17.75,'#efa875','#ffd78e','#df865c'],[18.5,'#8e6890','#ef997f','#594875'],[19.083333333333332,'#1e3f70','#839eda','#243f69'],[20.25,'#112651','#4368a1','#13254b'],[22,'#081630','#334d7d','#111e3d'],[24,'#08132a','#233b64','#10203e']];
 let a=pal.findIndex(x=>x[0]>t),p=pal[a-1],r=pal[a],v=(t-p[0])/(r[0]-p[0]);
 function shade(i){let c=ch=>Math.round(mix(parseInt(p[i].slice(ch,ch+2),16),parseInt(r[i].slice(ch,ch+2),16),v));return 'rgb('+[c(1),c(3),c(5)]+')'}
 $('sky').style.background='radial-gradient(ellipse 76% 54% at 49% 50%,'+shade(2)+', transparent 100%),linear-gradient('+shade(1)+','+shade(3)+')';
 document.body.classList.toggle('bright',t>=6.85&&t<18.21);window.syncSky?.();adjust()
}
const candidates=['bridge','park','rapids','blue','pearl','hooks','fulton'];
const svgNS='http://www.w3.org/2000/svg';
const leaders=document.createElementNS(svgNS,'svg');leaders.id='leaders';leaders.setAttribute('aria-hidden','true');callouts.append(leaders);
for(let id of candidates){
 const pin=document.createElement('button'),g=document.createElementNS(svgNS,'g');pin.className='pin';
 const label={bridge:'Dams 3 & 4',park:'Ah-Nab-Awen Park',rapids:'Gillett Bridge',blue:'Blue Bridge',pearl:'Dam 1',hooks:'J-hooks',fulton:'Fulton Street'}[id];
 pin.innerHTML='<span>'+label+'</span>'+icon('Plus');pin.onclick=()=>openDetails(id);
 pin.setAttribute('aria-label',label+' · '+places[id][1]);pin.title=places[id][1];pin.hidden=true;
 g.innerHTML='<path stroke="#12233b" opacity=".55" stroke-width="2.6" fill="none"/><path stroke="#fff9df" stroke-width="1.3" fill="none"/><circle r="8" fill="#ffda55" opacity=".28"/><circle r="4" fill="#ffda55" stroke="#fff" stroke-width="1.6"/>';
 leaders.append(g);callouts.append(pin);positions.push({id,pin,g})
}
function layoutPins(w,h,t){
 const narrow=mobile(),boxes=[],count=narrow?4:5;
 let bottom=$('tools').getBoundingClientRect().top,limit=window.riverEra?.active()?Math.min(bottom,$('status').getBoundingClientRect().top)-10:narrow?bottom-7:h*.805;
 const border=narrow?9:19,hh=narrow?32:38;let arr=[];
 for(let o of positions){
    const {pin,id,g}=o,show=labels&&detail===id||!detail&&labels&&vista<0&&(candidates.indexOf(id)<count||state.zoom>1.3);
    const [x,y]=model.project(...anchor(id));
    function hide(){pin.hidden=true;g.style.display='none'}
    if(!show||x<1||x>w-1||y<15||y>h-20){hide();continue}
    pin.hidden=false;pin.classList.toggle('selected',detail===id);
    let wid=pin.offsetWidth;
    let k=narrow?.47:1;
    const base={bridge:[-173,-64],park:[-152,45],rapids:[-12,-130],blue:[105,-84],pearl:[-35,94],hooks:[-90,113],fulton:[127,46]}[id];
    if(narrow&&id==='park')base[1]=115;
    if(narrow&&id==='bridge')base[1]=-143;
    if(narrow&&id==='blue')base[1]=117;
    if(narrow&&id==='rapids')base[0]=117;
    if(detail){base[0]=0;base[1]=narrow?-160:-108}
    let offX=base[0]*k,offY=base[1]*k;
    let top=window.riverEra?.active()?$('timeMode').getBoundingClientRect().bottom+60:narrow?80:89;
    if(detail){top=35;limit=narrow?.5*h:h-10}
    const attempts=[[offX,offY],[offX,offY*1.55],[offX,-offY],[0,-140*k],[115*k,72*k],[-115*k,77*k],[0,153*k],[135*k,-125*k],[-135*k,-125*k]];
    let best=null;
    for(let [dx,dy] of attempts){
      let X=clamp(x+dx,wid/2+border,w-wid/2-border),Y=clamp(y+dy,top+hh/2,limit-hh/2);
      if(boxes.some(([bx,by,bw])=>Math.abs(bx-X)<(bw+wid)/2+7&&Math.abs(by-Y)<hh+9))continue;
      if(Math.abs(X-x)<wid/2+5&&Math.abs(Y-y)<hh/2+9)continue;
      if(!narrow&&X-wid/2<w*.35&&Y>h*.71)continue;
      best=[X,Y];break;
    }
    if(!best){hide();continue}
    let [X,Y]=best;boxes.push([X,Y,wid]);
    pin.style.transform='translate3d('+Math.round(X-wid/2)+'px,'+Math.round(Y-hh/2)+'px,0)';
    g.style.display='';g.setAttribute('transform','translate('+x+' '+y+')');
    const endX=clamp(x-X,-wid*.34,wid*.34)+X-x,endY=Y-y;
    const d='M0 0L'+endX+' '+endY;
    g.children[0].setAttribute('d',d);g.children[1].setAttribute('d',d)
 }
}
function camera(w,h){
 if(window.riverEra?.active()&&!detail&&vista<0)return riverEra.frame(w,h,state);
 let n=mobile(),tight=h<530&&!n,ratio=w/h,top=n?128:85;
 let dy=n?$('tools').getBoundingClientRect().top:h*.87;
 let span=(dy-top),tilt=state.tilt;
 let scale=n?Math.min(w*.955/1896,span/(1880*Math.sin(tilt)+50)):Math.min(w*.86/1880,h*(tight?.58:.627)/1086);
 let cy=n?(top+dy)*.5:h*(tight?.494:.503),cx=w*.5;
 if(detail){
   const bounds=drawer.getBoundingClientRect();
   let r=n?w:bounds.left;
   scale=Math.min(r/375,h*(n?.51:.98)/330)/2.6;
   cy=n?h*.29:h*.54;cx=r*.5;
 }
 if(vista>=0){
   const v=perspectives[vista];cx=w*.5;cy=h*(n?.436:.477);
   scale=Math.min(w/(n?v[6]*.65:v[6]),h*(n?.545:.77)/v[7])/2.25;
 }
 return {cx,cy,scale:state.zoom*scale}
}
let cameraNow=null, slow=false, busyFrames=0;
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||!model||wideView||window.exploring)return;
 const gap=now-rafLast;
 if(rafLast && gap>86 && now-lastDraw<gap+200)busyFrames+=1;
 if(busyFrames>=2)slow=true;
 let dt=Math.min(.27,gap*.001);rafLast=now;
 if(run&&now-clipTime>=5000){clipTime=now;if(riverIndex===4||riverIndex===2)playing(false);else setPhase(riverIndex+1,true)}
 if(spin){goal.angle+=dt*.18;dirty=true}
 if(!reduce&&!slow&&run&&!window.riverEra?.active())goal.angle-=.05*dt;
 let moving=false;
 const ease=reduce||slow?1:1-Math.exp(-dt*8.5);
 for(let k in goal){if(Math.abs(state[k]-goal[k])>.0005)moving=true;state[k]=mix(state[k],goal[k],ease)}
 if(slow&&spin&&now-lastDraw<140)return;
 if(!dirty&&!moving&&!animating&&(reduce||slow||now-lastDraw<150||section&&!detail))return;
 const w=innerWidth,h=innerHeight;
 let view=camera(w,h);
 if(!cameraNow||cameraNow.w!==w||cameraNow.h!==h)cameraNow={...view,w,h};
 animating=false;
 for(const k of ['cx','cy','scale']){
   let diff=Math.abs(cameraNow[k]-view[k]);
   if(diff>(k==='scale'?.0001:.05))animating=true;
   cameraNow[k]=mix(cameraNow[k],view[k],ease)
 }
 time=now/1000;
 if(riverIndex<0)historyProjection=drawPast($('historic'),{...state,...cameraNow},riverIndex-firstEra);
 else {
   if(window.riverAtlas&&(dirty||moving||animating||window.riverAtlas.redraw))riverAtlas.underlay({...state,...cameraNow,light:lighting});
   model.draw({...state,...cameraNow,stage,light:lighting,time:reduce?0:time})
 }
 if(dirty||moving||animating){
   if(riverIndex<0)historyPins();else layoutPins(w,h);$('more').disabled=goal.zoom>=5.6;$('less').disabled=goal.zoom<=.7;
   document.querySelector('h1').style.opacity=clamp(1-(state.zoom-1)*1.8,0,1)
 }
 dirty=false;lastDraw=now
}
const pointers=new Map();let lastPinch;
const dist=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{if(section&&!detail)return;spinSet(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2)lastPinch=dist()};
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return;
 let dx=e.clientX-p.x,dy=e.clientY-p.y;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){let d=dist();if(d>5&&lastPinch>5)zoom(d/lastPinch);lastPinch=d}
 else if(e.shiftKey||e.buttons===2){
   let k=1/(cameraNow.scale||1);dy/=Math.sin(goal.tilt);
   goal.focusX=clamp(goal.focusX-(dx*Math.cos(goal.angle)+dy*Math.sin(goal.angle))*k,-1340,1000);
   goal.focusZ=clamp(goal.focusZ-(-dx*Math.sin(goal.angle)+dy*Math.cos(goal.angle))*k,-1450,2240)
 }else{
   goal.angle-=dx*.008;goal.tilt=clamp(goal.tilt+dy*.005,.21,1.38)
 }
 adjust()
};
for(const ev of ['pointercancel','lostpointercapture','pointerup'])canvas.addEventListener(ev,e=>pointers.delete(e.pointerId));
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.002))};
canvas.ondblclick=()=>detail?closePanel():recenter();
canvas.onkeydown=e=>{
 const k=e.key;
 if(k==='ArrowLeft'||k==='ArrowRight')goal.angle+=(k==='ArrowLeft'?.25:-.25);
 else if(k==='ArrowUp'||k==='ArrowDown')goal.tilt=clamp(goal.tilt+(k==='ArrowUp'?.12:-.12),.21,1.38);
 else if(k==='+'||k==='=')zoom(1.25);else if(k==='-')zoom(.8);else if(k==='Home')recenter();else return;
 e.preventDefault();adjust()
};
window.addEventListener('resize',()=>{positions.forEach(o=>o.pin.hidden=true);adjust()});
document.fonts.ready.then(adjust);

function init(){
 if(model)return;
 try{model=makeCity(canvas);if(model.lightweight){slow=true;state={...goal}} requestAnimationFrame(loop)}
 catch(err){
   console.warn('3D unavailable, switching to the illustrated map.',err);
   try {
    const display=document.createElement('canvas');
    display.id='cityFallback';display.setAttribute('aria-hidden','true');display.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.after(display);model=makePlan(display);canvas.setAttribute('aria-label','Illustrated map of Grand Rapids. Drag to rotate and pinch to zoom.');
    slow=true;state={...goal};requestAnimationFrame(loop)
   } catch(fallbackError){$('no3d').hidden=false;$('turn').hidden=true;$('tools').style.visibility='hidden'}
 }
}

const site='https://riverbrain.carbonstories.us/';
const summary='Grand River restoration · Lower Reach, Grand Rapids\nWinter 2026–27\n\nCrews removed two of four low-head dams in 2026. Work in the river has paused for winter. The north end of Ah-Nab-Awen Park and the adjacent west bank trail remain closed through the second season. Removal of the two remaining dams at Bridge Street is planned for summer 2027, subject to weather and river levels.\n\nCity project update\n'+P.sources.city.url;
const exit=document.createElement('button');exit.className='pill';exit.id='exitFocus';exit.innerHTML=icon('Scan')+'Full view';$('app').append(exit);
const worksMap={park:'park',coffer:'rapids',d2:'rapids',arches:'rapids',jhooks:'hooks',d1:'pearl',d4:'bridge',boulders:'blue',riffle:'fulton',sixth:'fulton'};
const srcs=ids=>'<div class="sources">'+ids.map(k=>'<a target="_blank" rel="noopener" href="'+P.sources[k].url+'">'+P.sources[k].name+icon('ExternalLink')+'</a>').join('')+'</div>';
let returnView=null,backTab=null;
function panel(name,html){
 if(vista>=0)setVista(-1);
 if(!section)lastOpen=document.activeElement;
 section=name;playing(false);spinSet(false);timePanel(false);
 drawer.hidden=false;$('backdrop').hidden=false;
 $('previous').hidden=name!=='place';
 drawer.setAttribute('aria-modal',name==='place'?'false':'true');
 drawer.setAttribute('aria-label',name==='place'?places[detail][0]:name==='about'?'About River Brain':'Construction updates');
 document.body.classList.toggle('detail',name==='place');
 content.innerHTML=html;content.scrollTop=0;
 $('close').focus({preventScroll:true});adjust()
}
function closePanel(){
 section=detail=null;drawer.hidden=true;$('backdrop').hidden=true;document.body.classList.remove('detail');
 if(returnView){goal=returnView;returnView=null}
 if(lastOpen&&lastOpen.offsetParent)lastOpen.focus({preventScroll:true});else canvas.focus({preventScroll:true});
 adjust()
}
function updateList(tab='done'){
 if(returnView){goal=returnView;returnView=null}
 detail=null;backTab=tab;
 const rows=tab==='places'?Object.entries(places).map(([k,[n,l]])=>[k,l,n,'']):P[tab==='done'?'did':'next'].map(({f,when,what,text})=>[worksMap[f],when,what,text]);
 const title=tab==='places'?'Explore the Lower Reach':tab==='done'?'Construction':'What’s next in 2027';
 panel('work','<span class="kicker">Lower Reach · Grand Rapids</span><h2>'+title+'</h2>'+
 '<div class="damProgress"><b>2 of 4 dams removed</b><span>Winter pause</span><i></i><i></i><i></i><i></i></div><a class="trailNotice" href="https://engage.grandrapidsmi.gov/lowerreach" target="_blank" rel="noopener">'+icon('HardHat')+'<span><b>Trail closure</b>North Ah-Nab-Awen · West bank</span>'+icon('ExternalLink')+'</a>'+
 '<div class="tabs" role="tablist" aria-label="View construction updates">'+[['done','2026 work'],['next','What’s next'],['places','Locations']].map(([id,label])=>'<button role="tab" aria-selected="'+(tab===id)+'" data-tab="'+id+'">'+label+'</button>').join('')+'</div>'+
 rows.map(([k,when,what,txt],j)=>'<button class="record" data-place="'+k+'" data-step="'+(tab==='places'?stage:tab==='done'?1:(j===0?2:j>=3?4:3))+'"><div><small>'+when+'</small><strong>'+what+'</strong>'+'</div>'+icon('ChevronRight')+'</button>').join('')+
 ''+
 '<button class="action" id="copySummary">'+icon('Copy')+'Copy winter update</button><p class="meta">Project record checked December 22, 2026. Dates for future work depend on weather and river levels.</p>'+srcs(['city','grn','grww','park']));
}
function atStage(id){
 const a={
  park:['The park before staging','Crews use the park for equipment and access','The north staging area and trail remain closed','The staging area is expected to remain closed','Park improvements depend on funding'],
  bridge:['Both dams in place','Both dams remain','Both dams remain','Removal planned','Both dams removed in this scenario'],
  rapids:['Dam 2 in place','Removal and boulder placement','Dam 2 removed','Boulder drops in place','New rapids in this scenario'],
  pearl:['Dam 1 in place','Work begins on Dam 1','Dam 1 removed','Dam 1 already removed','Rocky channel in this scenario'],
  hooks:['Before the J-hooks','Three rock hooks installed','Three J-hooks in place','Three J-hooks in place','Three J-hooks in this scenario'],
  blue:['Before rock placement','Habitat boulders placed','New rock downstream of the bridge','More boulders planned upstream','Habitat rock in this scenario'],
  fulton:['Four dams upstream','First season of work','Two dams removed','Second season planned','Lower Reach design goal']
 };return a[id][stage]
}
function detailMarkup(id){
 const [name,sub,z,t,ic,,,src]=places[id];const [p,q]=story(id);
 const now=stageInfo[stage][1];
 return '<span class="kicker">'+now+'</span><h2>'+name+'</h2><div class="focusStatus">'+icon(ic)+'<b>'+atStage(id)+'</b></div>'+
 '<div class="compare" aria-label="Compare this location">'+stageInfo.map(([s,d],i)=>'<button data-compare="'+i+'" aria-label="'+d+'" aria-pressed="'+(stage===i)+'">'+['Before','2026','Winter','2027','Goal'][i]+'</button>').join('')+'</div>'+
 '<h3>'+sub+'</h3><p>'+p+'</p><p>'+q+'</p>'+
 (id==='park'?'<p class="notice">Check the City’s latest access notice before visiting.</p>':'')+
 '<p class="meta">Lower Reach · Checked Dec 22, 2026<br>Model positions and lighting are illustrative.</p>'+
 srcs(src)+'<div class="controls"><button class="action" id="copySpot">'+icon('Copy')+'Copy update</button><button class="action" data-next="'+id+'">Next location</button></div>';
}
function openDetails(id,s=stage){
 if(window.exploring||wideView)window.riverUI?.focusCity();
 if(!section)backTab='places';
 if(!returnView)returnView={...goal};
 detail=id;setPhase(s);
 let [x,y,z]=anchor(id);if(id==='rapids'){z-=24;x-=13}if(id==='bridge'){z+=10}
 let a={bridge:-1.09,park:-.48,rapids:-.74,pearl:-.59,blue:-.42,hooks:-.98,fulton:-.91}[id];
 a+=Math.round((goal.angle-a)/Math.PI/2)*Math.PI*2;
 goal={angle:a,tilt:id==='blue'?.38:id==='park'?.7:.57,focusX:x,focusY:y,focusZ:z,zoom:2.6};
 panel('place',detailMarkup(id));
 $('previous').innerHTML=icon('ChevronLeft')+({done:'2026 work',next:'What’s next',places:'All locations'}[backTab]||'All locations');
}
function about(){
 panel('about','<span class="kicker">Grand River Network</span><h2>River Brain</h2>'+
 '<p>Explore how the Grand River is changing through downtown Grand Rapids, from Sixth Street Dam to Fulton Street.</p>'+
 '<h3>Explore the model</h3><p>Drag to rotate or tilt. Pinch or scroll to zoom. Tap a label to fly in, then switch between dates to compare the same view. The clock changes the lighting. Tap the camera to compare different parts of downtown, starting with the elevated freeway. Park to park follows the river from Riverside Park to Johnson Park.</p>'+
 '<p>Choose River history to start around 1700, before European settlement. Play moves from each illustration to the next through today. Select 2027 and Restored to see the proposed changes. Timing depends on water levels and weather.</p>'+
 '<button class="action" data-tab="places">'+icon('MapPin')+'Explore locations</button>'+
 '<h3>Project information</h3><p>This is an illustrated construction model. The main towers use published heights and window patterns estimated from photos. Freeway alignments follow mapped segments with interpolated connections. Deck heights and support spacing are estimates. The miniature exaggerates height and channel width. Rock positions, equipment, tree placement and lighting are illustrative. For access or conditions, use the latest official information.</p>'+
 '<div class="sources"><a href="'+site+'#now" target="_blank" rel="noopener">River Brain live conditions '+icon('ExternalLink')+'</a><a href="#greenway" id="aboutRegion">Full Greenway map</a></div>'+
 '<div class="sources"><a href="https://www.nrcs.usda.gov/sites/default/files/2026-01/MI_LowerGrandEAFinal.pdf#page=34" target="_blank" rel="noopener">USDA restoration plan, pp. 34–35</a><a target="_blank" rel="noopener" href="https://www.michigan.gov/MDOT/-/Media/Project/Websites/MDOT/Programs/Research-Administration/Final-Reports/SPR-1704-Report.pdf#page=157">MDOT interchange reference</a></div>'+
 '<h3>Skyline references</h3><p class="meta"><a href="https://www.skyscrapercenter.com/city/grand-rapids" target="_blank" rel="noopener">Building heights</a> · <a href="https://www.gensler.com/blog/how-the-renovation-of-a-landmark-hotel-sets-a-new-benchmark" target="_blank" rel="noopener">Amway Grand Plaza</a> · <a href="https://www.gpchicago.com/architecture/jw-marriott-grand-rapids/" target="_blank" rel="noopener">JW Marriott</a> · <a href="https://www.pioneerinc.com/project-archive/bridgewater-place/" target="_blank" rel="noopener">Bridgewater Place</a></p><h3>Project sources</h3>'+srcs(['city','grn','grww','park'])+
 '<p class="meta">Construction snapshot checked Dec 22, 2026. The Sixth Street Dam is part of a separate Upper Reach study.</p>'+
 '<p class="footnote">Color reference · <a href="https://grandriver.network/wp-content/uploads/2025/07/GRG-Vision-and-Framework.pdf#page=17" target="_blank" rel="noopener">Greenway framework</a>. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL). <a href="city.js" download>Model map data</a> · Graphics by <a href="assets/Three-LICENSE.txt" target="_blank">Three.js</a> · <a href="assets/Lucide-LICENSE.txt" target="_blank">Lucide icons</a></p>');
}
async function copyUpdate(button,txt){
 try{
   await navigator.clipboard.writeText(txt);
   button.innerHTML=icon('Check')+'Update copied';button.setAttribute('aria-live','polite')
 }catch(error){
   let area=document.querySelector('#copiedText')||document.createElement('textarea');area.id='copiedText';area.readOnly=true;area.setAttribute('aria-label','Update to copy');area.value=txt;button.after(area);area.focus();area.select();button.textContent='Select update to copy'
 }
}
content.onclick=e=>{
 let b=e.target.closest('button');if(!b)return;let d=b.dataset;
 if(d.tab){updateList(d.tab);content.querySelector('[data-tab="'+d.tab+'"]').focus({preventScroll:true})}
 if(d.place)openDetails(d.place,Number(d.step));
 if(d.compare!=null){
   setPhase(+d.compare);content.innerHTML=detailMarkup(detail);content.querySelector('[data-compare="'+stage+'"]').focus({preventScroll:true});content.scrollTop=0;
 }
 if(d.next){let ids=Object.keys(places);openDetails(ids[(ids.indexOf(d.next)+1)%ids.length])}
 if(b.id==='copySummary')copyUpdate(b,summary);
 if(b.id==='copySpot'){
   let [name,,,,,,,src]=places[detail];let [p,q]=story(detail);
   copyUpdate(b,'Grand River · Lower Reach · '+name+'\n'+stageInfo[stage][1]+' · '+atStage(detail)+'\n\n'+p+' '+q+'\n\n'+src.map(k=>P.sources[k].url).join('\n'))
 }
};
$('work').onclick=()=>updateList(stage>=3?'next':'done');$('info').onclick=about;$('listFallback').onclick=()=>updateList('places');
$('close').onclick=$('backdrop').onclick=exit.onclick=closePanel;$('previous').onclick=()=>updateList(backTab||'places');
document.addEventListener('keydown',e=>{
 if(wideView)return;
 if(window.exploring&&!section)return;
 if(e.key==='Escape'){if(section)closePanel();else if(!$('lighting').hidden)timePanel(false);else recenter()}
 if(e.key==='Tab'&&section){
  const focus=[...drawer.querySelectorAll('button:not([hidden]),a,textarea,input,select')],a=focus[0],b=focus[focus.length-1];
  if((e.shiftKey&&document.activeElement===a)||!drawer.contains(document.activeElement)){e.preventDefault();b.focus()}
  else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
 }
});

window.exploring=true;
setPhase(stage,true);light(lighting);

// A short narrative for each phase keeps the comparison and the copied text aligned.
function story(id){
 const current=places[id].slice(5,7);
 if(stage===2)return current;
 const before={
  bridge:'Two straight ledges straddle Bridge Street. Dam 4 sits just upstream and Dam 3 just downstream.',
  park:'The west riverbank between Bridge Street and Gillett Bridge is the future staging area for in-river work.',
  rapids:'Dam 2 spans the channel in front of Ah-Nab-Awen Park, upstream of the pedestrian bridge. The drop happens at a single ledge.',
  pearl:'The downstream dam, Dam 1, stretches across the river just above Pearl Street.',
  hooks:'The west bank by the Public Museum has yet to receive its first curved line of rock.',
  blue:'Look toward Fulton Street. This view shows the channel before crews add the large habitat boulders.',
  fulton:'From Fulton Street, four low-head dams lie upstream in the project area.'
 };
 const summer={
  bridge:'Work is concentrated downstream this season. Dams 3 and 4 stay in place on either side of Bridge Street.',
  park:'On May 18, crews began staging equipment and materials in the park. The June 1 groundbreaking took place on Gillett Bridge.',
  rapids:'A temporary rock road reaches into the river. Sandbags hold water back so crews can excavate the west half of Dam 2. By late October the full dam is out.',
  pearl:'The plan called for Dam 1 to come out in the second year. Crews get an early start on the west end in September 2026.',
  hooks:'Crews set the first J-hook at the Public Museum in late summer. All three are in place by the end of the season.',
  blue:'Crews place Michigan boulders downstream of Blue Bridge and between the first two dam sites. Slower pockets of water form behind the rocks.',
  fulton:'The first season changes the stretch below Gillett Bridge. Crews install curved rock structures on the edges and habitat boulders in the channel.'
 };
 const plans={
  bridge:'In the second season, crews plan to remove the two dams at Bridge Street and reshape the riverbed. The plan places habitat boulders between Bridge Street and former Dam 3. The upstream work at Dam 4 is bed grading.',
  park:'The north end of the park and the adjacent trail are scheduled to stay closed through the second season. The park will serve as the staging area again.',
  rapids:'The first season’s boulder rows are already in place. Work is expected to shift upstream toward the two dams at Bridge Street.',
  pearl:'Dam 1 is gone. The second season would extend restoration upstream from this stretch of rocky riverbed.',
  hooks:'The three rock hooks installed in 2026 remain in place while the next phase moves upstream.',
  blue:'The first habitat boulders stay in place south of the bridge. Crews plan to add more rock as they remove the remaining upstream dams.',
  fulton:'If the second season goes to plan, crews will complete the Lower Reach by the end of 2027.'
 };
 const future={
  bridge:'In the proposed final design, both dams at Bridge Street are gone. Habitat rock is limited to the space between Bridge Street and former Dam 3 here. Upstream of Bridge Street the design calls for grading.',
  park:'After the in-river work, plans call for accessible paths and new ways to reach the water between Bridge Street and Gillett Bridge. The fall 2027 to fall 2028 goal depends on funding.',
  rapids:'In the final design, water breaks over rock instead of dropping over the straight edge of Dam 2. The gaps offer fish a route upstream.',
  pearl:'The design replaces the drop at Dam 1 with a rocky channel. How much whitewater appears depends on the flow.',
  hooks:'The design includes three J-hooks along the banks. They turn faster current away from shore and create slower water behind them.',
  blue:'The full plan includes more than 125 habitat boulders. Individual rocks break up the current and create resting places for fish.',
  fulton:'The Lower Reach design removes four low-head dams and restores a series of riffles. Sixth Street Dam is a separate project upstream.'
 };
 return [[before,summer,null,plans,future][stage][id],[
 'This view shows the river before in-channel construction began on July 1, 2026.',
 'This view combines work from different points in the first season. Equipment positions are illustrative.',
 '', 'The planned return depends on river levels and weather. The layout of temporary work areas is illustrative.',
 'This is a design scenario. Completion and timing are subject to project conditions.'
 ][stage]]
}

// Orthographic architectural views. Drag to orbit any landmark.
const perspectives=[
 ['US-131 & I-196',-105,19,309,-.88,.764,1150,755],
 ['Amway Grand & JW Marriott',98,74,908,-1.37,.265,422,245],
 ['River House & Bridgewater Place',-122,99,379,.69,.257,409,279],
 ['Blue Bridge & Plaza Towers',37,55,1128,-1.02,.433,500,310],
 ['Ah-Nab-Awen & the rapids',-7,5,661,-.08,1.28,350,308],
 ['DeVos Place',142,33,615,-1.32,.39,545,249],
 ['Public Museum',-127,41,964,.99,.32,420,215],
 ['Sixth Street Bridge',72,13,-249,-.92,.46,474,279],
 ['Canal Park',145,17,-754,.74,.47,592,360],
 ['Leonard Street',186,13,-1143,.47,.48,535,316],
 ['Van Andel Arena',330,33,1330,-.81,.46,485,302],
 ['Amphitheater',-155,33,1660,-.81,.46,545,311],
 ['Wealthy Street',-570,13,2035,.79,.58,609,367]
];
let savedVista;
function setVista(index){
 if(index<0){
   if(['#skyline','#freeway','#rocks'].includes(location.hash)||location.hash.startsWith('#city/'))history.replaceState(null,'','#downtown');
   if(savedVista)goal=savedVista;
   savedVista=null;vista=-1;$('angles').hidden=true;document.body.classList.remove('vista');
 }else{
   if(riverIndex<0)setPhase(2,true);if(vista<0)savedVista={...goal};
   playing(false);spinSet(false);timePanel(false);vista=index%perspectives.length;
   let [name,focusX,focusY,focusZ,ang,tilt]=perspectives[vista];
   goal={angle:ang+Math.round((state.angle-ang)/(Math.PI*2))*Math.PI*2,tilt,focusX,focusY,focusZ,zoom:2.25};
   $('angleName').textContent=name;$('compareMap').href=mapsAt([focusX,focusZ],vista===0?16:18);$('angles').hidden=false;document.body.classList.add('vista')
 }
 adjust()
}
$('views').onclick=()=>setVista(0);
$('backAngle').onclick=()=>setVista(vista+perspectives.length-1);
$('nextAngle').onclick=()=>setVista(vista+1);
$('endAngle').onclick=()=>setVista(-1);
