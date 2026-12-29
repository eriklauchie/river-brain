/* The same four cameras stay in place as the period changes. Selecting
   a street uses its present-day position as a reference in older scenes. */
window.riverEra=(()=>{
 const active=()=>document.body.classList.contains('chrono');
 const spans=[
   ['Corridor','Leonard to Wealthy',-178,453],
   ['North','Leonard to Sixth',132,-648],
   ['Core','Sixth to Fulton',-7,632],
   ['South','Fulton to Wealthy',-326,1719]
 ];
 const group=document.createElement('div');
 group.id='eraScope';group.setAttribute('role','group');
 group.setAttribute('aria-label','View by present-day cross streets');
 group.innerHTML=spans.map(([name,title],i)=>'<button title="'+title+'" aria-label="'+title+'" aria-pressed="'+(i===0)+'">'+name+'</button>').join('');
 const scope=document.createElement('div');scope.id='eraLocation';
 scope.append(group);const label=document.createElement('span');scope.append(label);
 label.textContent=spans[0][1];
 $('tools').before(scope);
 let selected=0;
 function choose(i){
   selected=i;
   Array.from(group.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   label.textContent=spans[i][1];
 }
 for(const [i,b] of Array.from(group.children).entries())b.onclick=()=>{
   choose(i);spinSet(false);goal=defaults();adjust()
 };
 function start(){
   const n=mobile(),[,,focusX,focusZ]=spans[selected];
   return {angle:n?(selected===3?-.46:-.21):selected?-.92:-1.29,
      tilt:n?(selected?.84:.71):selected?.65:.70,
      focusX,focusZ,focusY:0,zoom:1};
 }
 function frame(w,h,s){
   const n=mobile(),ch=$('app').querySelector('header').getBoundingClientRect().bottom;
   const pad=h<490?19:n?57:42;
   const top=ch+pad;
   const bottom=Math.min($('tools').getBoundingClientRect().top,$('status').getBoundingClientRect().top);
   const room=Math.max(100,bottom-top),center=(bottom+top)*.5;
   let scale;
   if(!selected)scale=n?Math.min((w-16)/1490,room/(3570*Math.sin(s.tilt)+114)):Math.min((w-54)/3410,room/(2040*Math.sin(s.tilt)+115));
   else scale=n?Math.min(w/858,room/(1720*Math.sin(s.tilt)+35)):Math.min((w-38)/2030,room/(1760*Math.sin(s.tilt)+50));
   return {cx:w*.5,cy:center,scale:scale*s.zoom};
 }
 const skip=document.createElement('div');skip.id='eraSkip';
 skip.innerHTML='<button aria-label="Earlier period">'+icon('ChevronLeft')+'</button><button aria-label="Later period">'+icon('ChevronRight')+'</button>';
 $('yearHead').append(skip);
 const [prev,next]=skip.children;
 prev.onclick=()=>setPhase(riverIndex-1);next.onclick=()=>setPhase(riverIndex+1);
 $('steps').setAttribute('aria-label','Choose an illustrated period');
 $('timeline').setAttribute('role','region');$('timeline').setAttribute('aria-label','River timeline');
 const steps=Array.from($('steps').children);
 // The wide label distinguishes the forecast from completed work.
 steps[9].textContent='2027 plan';steps[10].textContent='Proposal';
 for(const [j,b] of steps.entries()){
    b.title=b.getAttribute('aria-label');b.onkeydown=e=>{
     if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
     e.preventDefault();const k=e.key==='Home'?0:e.key==='End'?steps.length-1:clamp(j+(e.key==='ArrowLeft'?-1:1),0,steps.length-1);
     steps[k].focus({preventScroll:true});steps[k].click()
    }
 }
 function change(){
   prev.disabled=riverIndex===firstEra;next.disabled=riverIndex===4;
   document.body.classList.toggle('futureEra',riverIndex>=3);
   if(riverIndex===4)$('eyebrow').textContent='Proposed design';
 }
 $('reset').addEventListener('click',()=>{if(active()){choose(0);recenter()}});
 window.addEventListener('resize',()=>{if(active()&&vista<0&&!detail){if(goal.zoom===1&&!spin)goal=start();adjust()}});
 change();
 return {active,start,frame,change,reset:()=>choose(0)}
})();
