/* Before and after. The photographs stay unaltered and are never stretched: the later
   one is laid over the earlier one, by the pair's fit from the shared collection, or by
   the perspective matrix a prepared pair in photos.json carries. */
window.riverCompare=(()=>{
 /* Prepared pairs */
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
     return a?.image&&b.image&&a.capturedAt.slice(0,10)<b.capturedAt.slice(0,10)?[{id:'',title:m.title,a,b,m}]:[]
   })).sort((a,b)=>a.m.order-b.m.order)
 }

 /* The fit. The frame is W by H, the earlier photo's shape. The later photo covers it,
    centered. Then it is sized by s and turned by r degrees about the frame's center, and
    moved by x and y, which are fractions of W and H. Line up and the viewer both use lay(). */
 const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
 const START={x:0,y:0,s:1,r:0};
 const fitted=f=>({x:limit(+f?.x||0,-1,1),y:limit(+f?.y||0,-1,1),s:limit(+f?.s||1,.5,4),r:limit(+f?.r||0,-45,45)});
 const cover=(W,H,shape)=>{const w=Math.max(W,H*shape);return [w,w/shape]};
 function lay(img,W,H,shape,fit){
   const [w,h]=cover(W,H,shape),f=fitted(fit);
   Object.assign(img.style,{left:(W-w)/2+'px',top:(H-h)/2+'px',width:w+'px',height:h+'px',transformOrigin:'50% 50%',transform:'translate('+f.x*W+'px,'+f.y*H+'px) rotate('+f.r+'deg) scale('+f.s+')'})
 }
 /* The part of the frame both photos fill, so a line up leaves no empty edge.
    Steps the sides in until all four corners are on the later photo. */
 function shared(shapeA,shapeB,fit){
   const W=1000,H=W/shapeA,[w,h]=cover(W,H,shapeB),f=fitted(fit),t=-f.r*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
   const out=(x,y)=>{const u=x*W-W/2-f.x*W,v=y*H-H/2-f.y*H;return Math.max(0,Math.abs(u*c-v*s)/f.s-w/2-.01)+Math.max(0,Math.abs(u*s+v*c)/f.s-h/2-.01)};
   const gap=b=>out(b[0],b[1])+out(b[2],b[1])+out(b[0],b[3])+out(b[2],b[3]);
   let box=[0,0,1,1],left=gap(box);
   while(left>0){
     let best=null;
     for(let i=0;i<4;i++){const b=[...box];b[i]+=i<2?.005:-.005;const g=gap(b);if(!best||g<best.g-1e-9)best={b,g}}
     box=best.b;left=best.g;
     if((box[2]-box[0])*(box[3]-box[1])<.4)return [0,0,1,1]
   }
   return [box[0],box[1],box[2]-box[0],box[3]-box[1]]
 }
 const share=route=>window.rbShare?.(route)||location.href.split('#')[0]+'#'+route;
 async function copy(button,route){
   const link=share(route),label=button.querySelector('span')||button,art=button.querySelector('i');
   try{
     await navigator.clipboard.writeText(link);
     if(button.classList.contains('copied'))return;
     const was=[label.textContent,art?.innerHTML];button.classList.add('copied');label.textContent='Link copied';if(art)art.innerHTML=icons.Check;
     setTimeout(()=>{button.classList.remove('copied');label.textContent=was[0];if(art)art.innerHTML=was[1]},2200)
   }
   catch{
     let box=button.parentNode.querySelector('.linkBox');
     if(!box){box=document.createElement('input');box.className='linkBox';box.readOnly=true;box.setAttribute('aria-label','Link to copy');button.after(box)}
     box.value=link;box.focus();box.select()
   }
 }

 /* list: { id, title, a: earlier photo, b: later photo, m: matrix, or fit }. initial: one of them, or its id.
    go: { locate(pair), edit(pair), team } */
 function show(list,initial,go={}){
   if(!list.length||$('riverCompare'))return;
   const text=rbText,d=document.createElement('dialog'),back=location.hash;d.id='riverCompare';d.setAttribute('aria-label','Before and after');
   const btn=(name,label,art,words)=>'<button id="cmp'+name+'" type="button" aria-label="'+label+'" title="'+label+'">'+icon(art)+(words?'<span>'+words+'</span>':'')+'</button>';
   d.innerHTML='<div class="compareTop"><div><small id="cmpCount"></small><h2 id="cmpTitle"></h2></div>'+btn('Close','Close','X')+'</div>'+
    '<div class="compareStage"><div id="cmpViewport"><div class="cmpStack"><img id="cmpA" alt="Before" draggable="false"></div><div class="cmpLater"><div class="cmpStack"><img id="cmpB" alt="After" draggable="false"></div></div><div id="cmpLine"><span>'+icon('MoveHorizontal')+'</span></div>'+
    '<div id="cmpDateA"></div><div id="cmpDateB"></div><input id="cmpRange" type="range" min="0" max="100" value="50" step="1" autofocus aria-label="Slide between before and after"></div>'+
    '<div id="cmpNote" role="status"><span></span><button type="button" id="cmpAgain" hidden>Try again</button></div></div>'+
    '<div id="cmpFoot"><div id="cmpReference" hidden></div><div class="cmpTools">'+btn('Grow','Zoom','Expand','Zoom')+btn('Locate','Show on map','MapPinned','Map')+btn('Link','Copy link','Link2','Copy link')+(go.team?btn('Edit','Edit','SlidersHorizontal','Edit'):'')+
    '<a id="cmpOpenA" target="_blank" rel="noopener" hidden>'+icon('ExternalLink')+'<span>Original before</span></a><a id="cmpOpenB" target="_blank" rel="noopener" hidden>'+icon('ExternalLink')+'<span>Original after</span></a></div>'+
    '<div class="cmpNav">'+btn('Back','Previous','ChevronLeft')+'<div id="cmpList"></div>'+btn('Next','Next','ChevronRight')+'</div></div>';
   document.body.append(d);
   const v=$('cmpViewport'),bar=$('cmpRange'),stage=v.parentElement,a=$('cmpA'),b=$('cmpB'),note=$('cmpNote'),[stackA,stackB]=v.querySelectorAll('.cmpStack');
   let i=Math.max(0,list.findIndex(s=>initial&&(s===initial||s.id===initial))),count=0,ready=false,size={},obs;
   const cam={z:1,x:0,y:0};
   const said=(words,again)=>{note.hidden=!words;note.firstChild.textContent=words;$('cmpAgain').hidden=!again};
   function split(value){
     bar.value=limit(value,0,100);
     v.style.setProperty('--split',bar.value+'%');bar.setAttribute('aria-valuetext',Math.round(bar.value)+' percent before');
     $('cmpDateA').style.opacity=bar.value<12?0:1;$('cmpDateB').style.opacity=bar.value>88?0:1
   }
   function layout(){
     if(!ready||!d.open)return;
     const q=list[i],shapeA=a.naturalWidth/a.naturalHeight,shapeB=b.naturalWidth/b.naturalHeight;
     const [x,y,w,h]=q.m?q.m.crop:shared(shapeA,shapeB,q.fit),shape=shapeA*w/h;
     const sw=stage.clientWidth,sh=stage.clientHeight,cw=Math.min(sw,sh*shape)*cam.z,ch=cw/shape;
     const vw=Math.min(sw,cw),vh=Math.min(sh,ch),W=cw/w,H=ch/h;
     cam.x=limit(cam.x,(vw-cw)/2,(cw-vw)/2);cam.y=limit(cam.y,(vh-ch)/2,(ch-vh)/2);size={vw,vh};
     v.style.width=vw+'px';v.style.height=vh+'px';
     for(const node of [stackA,stackB])Object.assign(node.style,{width:W+'px',height:H+'px',left:vw/2+cam.x-(x+w/2)*W+'px',top:vh/2+cam.y-(y+h/2)*H+'px'});
     if(q.m){
       const m=q.m.H;
       Object.assign(b.style,{left:0,top:0,width:'100%',height:'100%',transformOrigin:'0 0',transform:'matrix3d('+[m[0],m[3]*H/W,0,m[6]/W,m[1]*W/H,m[4],0,m[7]/H,0,0,1,0,m[2]*W,m[5]*H,0,m[8]].join(',')+')'})
     }else lay(b,W,H,shapeB,q.fit);
     $('cmpGrow').setAttribute('aria-pressed',String(cam.z>1.01))
   }
   /* fx, fy: the point that stays put, from the middle of the stage */
   function zoom(to,fx=0,fy=0){const z=limit(to,1,6),k=z/cam.z;cam.x=fx-(fx-cam.x)*k;cam.y=fy-(fy-cam.y)*k;cam.z=z;layout()}
   const picture=async src=>{const img=new Image();img.src=src;await img.decode();return src};
   function draw(idx){
     i=(idx+list.length)%list.length;
     const q=list[i],turn=++count,now=()=>turn===count&&d.open;
     Object.assign(cam,{z:1,x:0,y:0});ready=false;
     $('cmpCount').textContent=list.length>1?(i+1)+' of '+list.length:'Before and after';
     $('cmpTitle').textContent=q.title;
     for(const [el,word,p] of [[$('cmpDateA'),'Before',q.a],[$('cmpDateB'),'After',q.b]])el.innerHTML='<b>'+word+'</b> <span>'+text(riverPhotos.when(p.capturedAt))+'</span>';
     $('cmpReference').hidden=!q.m;$('cmpReference').textContent=q.m?'Aligned to '+q.m.reference+' · Approximate'+([q.a,q.b].some(p=>p.shootDate)?' · Shoot log dates':''):'';
     for(const [id,p] of [['cmpOpenA',q.a],['cmpOpenB',q.b]]){const el=$(id),to=p.original||p.link;el.hidden=!to;if(to)el.href=to;else el.removeAttribute('href')}
     $('cmpLink').hidden=!q.id;if($('cmpEdit'))$('cmpEdit').hidden=!q.id;
     history.replaceState(null,'',q.id?'#compare/'+q.id:'#compare');
     v.style.visibility='hidden';said('Loading photos');split(50);
     /* The small copies show first, then the sharp ones take their place. */
     const put=async(x,y)=>{await Promise.all([picture(x),picture(y)]);if(!now())return;a.src=x;b.src=y;await Promise.all([a.decode(),b.decode()]);if(!now())return;ready=true;layout();v.style.visibility='visible';said('')};
     const sharp=()=>put(q.a.image,q.b.image).catch(()=>{if(now())said(ready?'':'The photos did not load.',!ready)});
     (q.a.thumb&&q.b.thumb?put(q.a.thumb,q.b.thumb).catch(()=>{}):Promise.resolve()).then(()=>{if(now())sharp()});
     for(const m of $('cmpList').children)m.setAttribute('aria-pressed',String(+m.dataset.which===i));
     const on=$('cmpList').children[i];$('cmpList').scrollLeft=on.offsetLeft-$('cmpList').clientWidth/2+on.clientWidth/2
   }
   $('cmpList').innerHTML=list.map((q,j)=>'<button type="button" data-which="'+j+'" aria-label="'+text(q.title)+'"><img alt="" src="'+text(q.a.thumb||q.a.image)+'"><img alt="" src="'+text(q.b.thumb||q.b.image)+'"></button>').join('');
   d.querySelector('.cmpNav').hidden=list.length<2;

   /* One finger moves the line. Two fingers zoom and move. Once zoomed, a drag away from the line moves the photo. */
   const down=new Map();let mode='',was=50;
   const middle=()=>{const r=stage.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
   const slide=x=>split((x-middle()[0]+size.vw/2)/size.vw*100);
   const spread=()=>{const [p,q]=[...down.values()];return {d:Math.hypot(p[0]-q[0],p[1]-q[1]),x:(p[0]+q[0])/2,y:(p[1]+q[1])/2}};
   stage.onpointerdown=e=>{
     if(!ready||e.button>0||e.target.closest('button'))return;
     stage.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY]);
     if(down.size===1){
       const line=middle()[0]-size.vw/2+size.vw*bar.value/100;was=+bar.value;
       mode=cam.z>1.01&&Math.abs(e.clientX-line)>34?'move':'slide';
       if(mode==='slide')slide(e.clientX)
     }else{if(mode==='slide')split(was);mode='zoom'}
     bar.focus({preventScroll:true});e.preventDefault()
   };
   stage.onpointermove=e=>{
     const old=down.get(e.pointerId);if(!old)return;
     const before=down.size===2?spread():null;down.set(e.pointerId,[e.clientX,e.clientY]);
     if(before){
       const after=spread(),[mx,my]=middle();cam.x+=after.x-before.x;cam.y+=after.y-before.y;
       if(before.d>4)zoom(cam.z*after.d/before.d,after.x-mx,after.y-my)
     }else if(mode==='move'){cam.x+=e.clientX-old[0];cam.y+=e.clientY-old[1];layout()}
     else if(mode==='slide')slide(e.clientX)
   };
   for(const k of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(k,e=>{if(down.delete(e.pointerId)&&down.size===1)mode='move'});
   stage.onwheel=e=>{e.preventDefault();if(!ready)return;const [mx,my]=middle();zoom(cam.z*Math.exp(-limit(e.deltaY,-120,120)*.004),e.clientX-mx,e.clientY-my)};
   bar.oninput=()=>split(bar.value);
   $('cmpAgain').onclick=()=>draw(i);
   $('cmpGrow').onclick=()=>zoom(cam.z>1.01?1:2.2);
   for(const m of $('cmpList').children)m.onclick=()=>draw(+m.dataset.which);
   $('cmpBack').onclick=()=>draw(i-1);$('cmpNext').onclick=()=>draw(i+1);
   $('cmpClose').onclick=()=>d.close();
   $('cmpLocate').onclick=()=>{const q=list[i];d.close();go.locate?.(q)};
   $('cmpLink').onclick=e=>copy(e.currentTarget,'compare/'+list[i].id);
   if($('cmpEdit'))$('cmpEdit').onclick=()=>{const q=list[i];d.close();go.edit(q)};
   d.addEventListener('keydown',e=>{
     e.stopPropagation();
     if(e.key==='Escape'){e.preventDefault();d.close()}
     else if(e.target.classList?.contains('linkBox'))return;
     else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target!==bar){split(+bar.value+(e.key==='ArrowLeft'?-2:2));e.preventDefault()}
     else if(e.key==='+'||e.key==='=')zoom(cam.z*1.4);else if(e.key==='-')zoom(cam.z/1.4)
   });
   d.onclose=()=>{
     obs.disconnect();count++;d.remove();
     if(location.hash.startsWith('#compare'))history.replaceState(null,'',back&&!back.startsWith('#compare')?back:document.body.classList.contains('photosOn')?'#photos':'#map/return')
   };
   d.showModal();obs=new ResizeObserver(layout);obs.observe(stage);draw(i)
 }
 return {valid,pairs,show,lay,shared,fitted,copy,START}
})();
