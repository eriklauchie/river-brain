/* The photographs remain unaltered. Each registered pair carries a transform
   from normalized coordinates in the later photograph to the earlier one. */
window.riverCompare=(()=>{
 function valid(p){
   if(!p||typeof p.before!=='string'||!Array.isArray(p.H)||p.H.length!==9||!Array.isArray(p.crop)||p.crop.length!==4)return;
   let [x,y,w,h]=p.crop;
   if(!p.H.concat(p.crop).every(n=>Number.isFinite(n)&&Math.abs(n)<50)||Math.min(w,h)<.02||x<0||y<0||x+w>1.001||y+h>1.001)return;
   return {before:p.before.slice(0,200),title:String(p.title||'Grand River').slice(0,75),H:p.H,crop:p.crop,reference:String(p.reference||'Landmarks').slice(0,100),order:Number(p.order)||0}
 }
 function pairs(rows){
   let byId=new Map(rows.map(s=>[s.id,s]));
   return rows.flatMap(b=>(b.matches||[]).flatMap(pair=>{
     let m=valid(pair),a=m&&byId.get(m.before);
     return a?.image&&b.image&&a.capturedAt.slice(0,10)<b.capturedAt.slice(0,10)?[{a,b,m}]:[]
   })).sort((a,b)=>a.m.order-b.m.order)
 }
 function show(list,initial,locate){
   if(!list.length)return;
   const d=document.createElement('dialog');d.id='riverCompare';d.setAttribute('aria-label','Before and after');
   const btn=(name,label,art)=>'<button id="cmp'+name+'" type="button" aria-label="'+label+'" title="'+label+'">'+icon(art)+'</button>';
   d.innerHTML='<div class="compareTop"><div><small id="cmpCount"></small><h2 id="cmpTitle"></h2></div><div class="cmpTools">'+btn('Grow','Zoom comparison','Expand')+btn('Locate','Show camera pins','MapPinned')+btn('Close','Close comparison','X')+'</div></div>'+
    '<div class="compareStage"><div id="cmpViewport"><div class="cmpStack"><img id="cmpA" alt="Earlier flight" draggable="false"></div><div class="cmpLater"><div class="cmpStack"><img id="cmpB" alt="Later flight" draggable="false"></div></div><div id="cmpLine"><span>'+icon('MoveHorizontal')+'</span></div>'+
    '<div id="cmpDateA"></div><div id="cmpDateB"></div><input id="cmpRange" type="range" min="0" max="100" value="50" step="0.1" aria-label="Reveal earlier photo"></div><span id="cmpNote">Loading photographs…</span></div>'+
    '<div id="cmpFoot"><div id="cmpReference"></div><div class="cmpNav">'+btn('Back','Previous comparison','ChevronLeft')+'<div id="cmpList"></div>'+btn('Next','Next comparison','ChevronRight')+'</div></div>';
   document.body.append(d);let i=Math.max(0,list.findIndex(s=>s.a.id===initial||s.b.id===initial));
   let v=$('cmpViewport'),bar=$('cmpRange'),stage=v.parentElement,a=$('cmpA'),b=$('cmpB'),obs,count=0,grow=false;
   const fmt=p=>new Date(p.capturedAt.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
   function move(){
     v.style.setProperty('--split',bar.value+'%');bar.setAttribute('aria-valuetext',Math.round(bar.value)+'% earlier photo');
     $('cmpDateA').style.opacity=bar.value<12?0:1;$('cmpDateB').style.opacity=bar.value>88?0:1
   }
   function layout(){
     if(!a.naturalWidth||!b.naturalWidth||!d.open)return;
     let {crop:[x,y,w,h],H}=list[i].m,r=a.naturalWidth/a.naturalHeight*w/h;
     const turn=stage.clientWidth>stage.clientHeight&&r<.88;
     let zoom=grow?1.54:1;
     let width=Math.min(turn?stage.clientHeight:stage.clientWidth,(turn?stage.clientWidth:stage.clientHeight)*r)*zoom,height=width/r;
     let boxWidth=Math.min(stage.clientWidth,turn?height:width),boxHeight=Math.min(stage.clientHeight,turn?width:height);
     if(turn){[boxWidth,boxHeight]=[boxHeight,boxWidth]}
     v.style.width=(turn?boxHeight:boxWidth)+'px';v.style.height=(turn?boxWidth:boxHeight)+'px';
     let W=width/w,L=height/h;
     for(let node of v.querySelectorAll('.cmpStack'))Object.assign(node.style,{width:W+'px',height:L+'px',left:((turn?boxHeight:boxWidth)*.5-(x+w*.5)*W)+'px',top:((turn?boxWidth:boxHeight)*.5-(y+h*.5)*L)+'px',transformOrigin:((x+w*.5)*W)+'px '+((y+h*.5)*L)+'px',transform:turn?'rotate(-90deg)':'none'});
     b.style.transform='matrix3d('+[H[0],H[3]*L/W,0,H[6]/W,H[1]*W/L,H[4],0,H[7]/L,0,0,1,0,H[2]*W,H[5]*L,0,H[8]].join(',')+')'
   }
   function draw(idx){
     i=(idx+list.length)%list.length;
     const q=list[i],seq=++count;
     $('cmpCount').textContent='Before & after  ·  '+(i+1)+' / '+list.length;
     $('cmpTitle').textContent=q.m.title;
     $('cmpDateA').textContent=fmt(q.a);$('cmpDateB').textContent=fmt(q.b);
     $('cmpReference').textContent='Aligned to '+q.m.reference+' · Approximate'+([q.a,q.b].some(p=>p.shootDate)?' · Shoot log dates':'');
     v.style.visibility='hidden';$('cmpNote').hidden=false;$('cmpNote').textContent='Loading photographs…';
     a.src=q.a.image;b.src=q.b.image;bar.value=50;move();
     Promise.all([a.decode(),b.decode()]).then(()=>{
       if(count!==seq||!d.open)return;
       $('cmpNote').hidden=true;layout();v.style.visibility='visible'
     }).catch(()=>{if(count===seq&&d.open)$('cmpNote').textContent='Photograph unavailable'});
     for(let m of $('cmpList').children)m.setAttribute('aria-pressed',String(+m.dataset.which===i));
     const selected=$('cmpList').children[i];$('cmpList').scrollLeft=selected.offsetLeft-$('cmpList').clientWidth/2+selected.clientWidth/2;
   }
   $('cmpList').innerHTML=list.map((q,j)=>'<button data-which="'+j+'" aria-label="'+rbText(q.m.title)+'"><img alt="" src="'+rbText(q.a.thumb||q.a.image)+'"><img alt="" src="'+rbText(q.b.thumb||q.b.image)+'"></button>').join('');
   $('cmpGrow').onclick=()=>{grow=!grow;$('cmpGrow').setAttribute('aria-pressed',String(grow));layout()};
   for(let m of $('cmpList').children)m.onclick=()=>draw(+m.dataset.which);
   $('cmpBack').onclick=()=>draw(i-1);$('cmpNext').onclick=()=>draw(i+1);
   $('cmpClose').onclick=()=>d.close();$('cmpLocate').onclick=()=>{d.close();locate([list[i].a,list[i].b])};
   d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close()}});
   d.onclose=()=>{obs.disconnect();d.remove();if(location.hash==='#compare')history.replaceState(null,'','#photos')};
   bar.oninput=move;
   d.showModal();obs=new ResizeObserver(layout);obs.observe(stage);draw(i)
 }
 return {valid,pairs,show}
})();
