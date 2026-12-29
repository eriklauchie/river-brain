/* Photos on the map: pins, the photo panel, and changes by the signed in team.
   Shared photos come from riverPhotos. photos.json can add a published list beside them. */
window.shotMap=(()=>{
 const atlas=riverAtlas,R=riverPhotos,area=$('mediaPins'),bar=$('mediaBar'),toggle=$('mediaToggle'),body=document.body;
 const esc=v=>rbText(v),FAR=150,HERE=250,day=v=>(v||'').slice(0,10);
 let listed=[],asked=null,active=false,run=0,groups=[],chosen='',cacheKey='',filter='',view={},nextCenter=null,nextFit=null,nextNote='',wanted=null,draft=null;
 const team=()=>R.state.team;
 const rows=()=>[...listed,...R.state.photos];
 const latest=(a,b)=>b.capturedAt.localeCompare(a.capturedAt);
 function pairs(){
   const ours=R.state.pairs.map(p=>({...p,a:R.photo(p.before),b:R.photo(p.after)})).sort((p,q)=>latest(p.b,q.b));
   return [...ours,...riverCompare.pairs(listed)]
 }
 const has=(q,p)=>q.a.id===p.id||q.b.id===p.id;
 const fits=p=>!filter||p.capturedAt.startsWith(filter);
 const picks=()=>pairs().filter(q=>fits(q.a)||fits(q.b));
 const loose=()=>{const used=new Set(pairs().flatMap(q=>[q.a.id,q.b.id]));return rows().filter(p=>!used.has(p.id)&&fits(p)).sort(latest)};
 /* What gets a pin: each pair at its before spot, each photo without a pair, and an after photo taken well away from its before. */
 function marks(){
   const twins=picks(),away=new Map(twins.filter(q=>R.metres(q.a,q.b)>FAR).map(q=>[q.b.id,q.b]));
   return [...twins.map(q=>({q,p:q.a,key:'pair/'+q.a.id+'/'+q.b.id})),...[...away.values(),...loose()].map(p=>({p,key:p.id}))]
 }
 const photosOf=list=>[...new Map(list.flatMap(m=>m.q?[m.q.a,m.q.b]:[m.p]).map(p=>[p.id,p])).values()];
 const count=n=>n+(n===1?' photo':' photos');
 const thumb=p=>p.thumb?'<img alt="" src="'+esc(p.thumb)+'" decoding="async" loading="lazy">':icon('Camera');
 const twin=q=>'<span class="twin">'+thumb(q.a)+thumb(q.b)+'</span>';
 const pill=(name,label,art,kind='')=>'<button type="button" data-act="'+name+'"'+(kind?' class="'+kind+'"':'')+'>'+(art?icon(art):'')+'<span>'+esc(label)+'</span></button>';
 const hidden=p=>p.shared&&!p.show?' · Team only':'';
 const setHash=h=>history.replaceState(null,'','#'+h);

 function load(fresh){
   asked??=fetch(riverContent.feed,{credentials:'same-origin',cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{listed=riverContent.parse(data)}).catch(()=>{});
   return Promise.all([asked,R.load(fresh)])
 }

 /* Pins and the bar */
 function updateBar(){
   const n=photosOf(marks()).length;
   bar.innerHTML=(rows().length?pill('all',count(n),'Grid2x2'):'<span class="placeHint">No photos yet</span>')+
     (picks().length?pill('compare','Compare','MoveHorizontal'):'')+(team()?pill('add','Add','Plus'):'')+
     '<button type="button" data-act="close" aria-label="Close photos" title="Close photos">'+icon('X')+'</button>';
   cacheKey='';draw()
 }
 function draw(){
   if(!active)return;
   if(window.photoAdd?.placing){area.replaceChildren();cacheKey='';return}
   const top=view.top||$('readings').getBoundingClientRect().bottom,bottom=view.bottom||$('atFoot').getBoundingClientRect().top;
   area.style.clipPath='inset('+Math.ceil(top)+'px 0 '+Math.ceil(innerHeight-bottom)+'px 0)';
   groups=[];
   for(const m of marks()){
     const [x,y]=atlas.project([m.p.lng,m.p.lat]);
     if(x<0||x>innerWidth||y<top-5||y>bottom+5)continue;
     const g=groups.find(o=>Math.hypot(o.x-x,o.y-y)<(mobile()?56:68));
     if(g)g.items.push(m);else groups.push({x,y,items:[m]})
   }
   const key=JSON.stringify(groups.map(g=>g.items.map(m=>m.key+(m.p.rev||''))));
   if(cacheKey!==key){
     area.innerHTML=groups.map(({items},i)=>{
       const m=items[0],n=photosOf(items).length,one=items.length===1;
       return '<button type="button" class="framePin'+(m.q?' pairPin':'')+'" data-cluster="'+i+'" aria-label="'+esc(!one?n+' photos at this location':m.q?'Before and after, '+m.q.title:m.p.title)+'">'+(m.q?twin(m.q):thumb(m.p))+
         (one?m.q?'<b>'+icon('MoveHorizontal')+'</b>':'':'<b>'+n+'</b>')+'</button>'
     }).join('');
     cacheKey=key
   }
   groups.forEach(({x,y,items},i)=>{
     const n=area.children[i];if(!n)return;
     n.style.left=x+'px';n.style.top=y+'px';n.classList.toggle('active',photosOf(items).some(p=>p.id===chosen))
   })
 }
 addEventListener('atlaschange',e=>{view=e.detail;draw()});
 addEventListener('riverphotos',()=>{if(active)updateBar()});
 function fit(items=photosOf(marks())){
   if(!items.length)return;
   const xs=items.map(p=>p.lng),ys=items.map(p=>p.lat),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
   const h=$('atFoot').getBoundingClientRect().top-$('readings').getBoundingClientRect().bottom;
   const k=Math.min(1.55,Math.max(100,innerWidth-150)/Math.max((b-a)*81500,1),Math.max(60,h-188)/Math.max(1,(d-c)*111000));
   atlas.goto([(a+b)/2,(c+d)/2+5/(111000*k)],k)
 }

 /* Opening. id opens one photo, or one pair when openPairs is true. */
 async function show(openPairs=false,id=''){
   id=/^[A-Za-z0-9_-]{1,80}$/.test(id)?id:'';
   if(!body.classList.contains('atlas')){wanted={openPairs,id,until:Date.now()+4000};riverUI.go('photos');return}
   if(!id&&!openPairs&&wanted&&wanted.until>Date.now())({openPairs,id}=wanted);
   wanted=null;
   const mine=++run;
   active=true;bar.hidden=false;toggle.setAttribute('aria-pressed','true');body.classList.add('photosOn');
   if(!bar.children.length||!rows().length)bar.innerHTML='<span class="placeHint">Opening photos</span>';
   setHash((openPairs?'compare':'photos')+(id?'/'+id:''));
   await load(true);
   if(!active||mine!==run)return;
   filter='';updateBar();
   const near=nextCenter,some=nextFit,note=nextNote;nextCenter=nextFit=null;nextNote='';
   const list=pairs(),pair=openPairs&&(id?list.find(q=>q.id===id):list[0]),photo=!openPairs&&id&&rows().find(p=>p.id===id);
   if(some)fit(some);
   else if(pair)fit([pair.a,pair.b]);
   else if(photo)fit([photo]);
   else if(near&&rows().length){
     const from={lng:near[0],lat:near[1]};
     fit(rows().sort((a,b)=>R.metres(from,a)-R.metres(from,b)).slice(0,8).filter((p,i)=>!i||R.metres(from,p)<2500))
   }else{const center=rows().filter(p=>p.lat>42.958&&p.lat<42.984&&Math.abs(p.lng+85.675)<.006);fit(center.length>12?center:undefined)}
   if(pair)compare(pair,list);
   else if(photo)detail(photo);
   else if(note)gallery(some.map(p=>({p})),note);
   else if(id||openPairs||!rows().length)gallery(undefined,'',id?(openPairs?'That comparison':'That photo')+' was removed or is not shared.':'')
 }
 function hide(){
   window.photoAdd?.cancelPin();
   run++;active=false;chosen='';cacheKey='';filter='';draft=null;
   body.classList.remove('photosOn');
   toggle.setAttribute('aria-pressed','false');area.replaceChildren();bar.hidden=true;bar.innerHTML='';
   if(/^#(photos|compare)(\/|$)/.test(location.hash))setHash('map/return')
 }
 function compare(pair,list=pairs()){
   riverCompare.show(list,list.find(q=>q.id?q.id===pair.id:q.a.id===pair.a?.id&&q.b.id===pair.b?.id),{team:team(),locate:q=>locate([q.a,q.b]),edit:q=>pairPanel(q.id)})
 }
 function locate(items){
   if(section)closePanel();
   if(active&&body.classList.contains('atlas')){filter='';updateBar();fit(items);setHash('photos')}
   else{nextFit=items;show()}
 }
 /* After a save: open the comparison, the photo, or the photos that were added. */
 function added(ids,pair){
   const items=ids.map(R.photo).filter(Boolean);
   if(pair)return show(true,pair);
   if(items.length===1)return show(false,items[0].id);
   nextFit=items;nextNote=count(items.length)+' saved';return show()
 }
 const add=opts=>photoAdd.open(opts);

 /* The photo panel */
 const act=(name,run)=>{for(const b of content.querySelectorAll('[data-act="'+name+'"]'))b.onclick=()=>run(b)};
 function header(title,markup){panel('photo','<h2>'+esc(title)+'</h2><div class="photoPanel">'+markup+'</div>');drawer.setAttribute('aria-label',title)}
 const signIn=()=>!team()&&R.state.login?'<p class="signIn"><a href="'+esc(R.state.login)+'" target="_top" data-sign>Team sign in</a></p>':'';
 function wireSign(){for(const a of content.querySelectorAll('[data-sign]'))a.onclick=e=>{if(window.riverTop){e.preventDefault();riverTop(R.state.login)}}}
 const pairCard=(q,i)=>'<button type="button" data-pair="'+i+'">'+twin(q)+'<strong>'+esc(q.title)+'</strong><small>'+esc(R.when(q.a.capturedAt)||'No date')+' to '+esc(R.when(q.b.capturedAt)||'no date')+(q.a.show===false||q.b.show===false?' · Team only':'')+'</small></button>';
 const photoCard=(p,i)=>'<button type="button" data-photo="'+i+'">'+thumb(p)+'<strong>'+esc(p.title)+'</strong><small>'+esc(R.when(p.capturedAt)||'No date')+hidden(p)+'</small></button>';
 function wireCards(root,twins,singles){
   for(const b of root.querySelectorAll('[data-pair]'))b.onclick=()=>compare(twins[+b.dataset.pair]);
   for(const b of root.querySelectorAll('[data-photo]'))b.onclick=()=>detail(singles[+b.dataset.photo])
 }
 /* items: some pins only, or everything when left out */
 function gallery(items,title='',note=''){
   draft=null;
   const twins=items?items.filter(m=>m.q).map(m=>m.q):picks(),singles=items?items.filter(m=>!m.q).map(m=>m.p):loose();
   const dates=[...new Set(rows().map(p=>day(p.capturedAt)).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)))].sort().reverse(),none=!rows().length;
   if(active)setHash('photos');
   header(title||(items?'Photos here':'Photos'),(note?'<p role="status">'+esc(note)+'</p>':'')+(none?'<p>No photos yet.</p>':'')+
   '<div class="filmActions">'+(team()?pill('add','Add before and after','Plus','main'):'')+(none?R.state.offline?pill('again','Try again','RotateCcw'):'':pill('fit','Show on map','Scan'))+(items&&!none?pill('all','All photos','Grid2x2'):'')+'</div>'+
   (!items&&dates.length>1?'<select id="shootDate" aria-label="Date"><option value="">All dates</option>'+dates.map(d=>'<option value="'+d+'"'+(filter===d?' selected':'')+'>'+esc(R.when(d))+'</option>').join('')+'</select>':'')+
   (twins.length?'<div class="contactSheet twins">'+twins.map(pairCard).join('')+'</div>':'')+
   (singles.length?'<div class="contactSheet">'+singles.map(photoCard).join('')+'</div>':'')+signIn());
   wireCards(content,twins,singles);wireSign();
   if($('shootDate'))$('shootDate').onchange=e=>{filter=e.target.value;updateBar();fit();gallery()};
   act('fit',()=>{const all=[...twins.flatMap(q=>[q.a,q.b]),...singles];if(filter){closePanel();fit(all)}else locate(all)});
   act('all',()=>gallery());act('add',()=>add());
   act('again',async b=>{b.disabled=true;await R.load('now');if(!b.isConnected)return;if(rows().length)show();else gallery()})
 }
 const enlarge=p=>{
   const d=document.createElement('dialog');d.className='lightbox';d.innerHTML='<img src="'+esc(p.image)+'" alt="'+esc(p.title)+'"><button autofocus aria-label="Close photo">'+icon('X')+'</button>';
   body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
 };
 function detail(p,note=''){
   p=p.shared?R.photo(p.id)||p:p;
   if(draft?.id!==p.id)draft=null;
   chosen=p.id;draw();if(active&&p.shared)setHash('photos/'+p.id);
   const twins=pairs().filter(q=>has(q,p)),can=team()&&p.shared,list=photosOf(marks()),at=list.findIndex(r=>r.id===p.id),strip=list.slice(Math.max(0,at-20),at+21);
   const mates=can?R.mates(p,p.capturedAt,twins.flatMap(q=>[q.a.id,q.b.id])):[];
   header(p.title,(p.image?'<button type="button" id="fullFrame" aria-label="Enlarge photo"><img class="frameImage" src="'+esc(p.image)+'" alt="'+esc(p.title)+'"'+(p.w&&p.h?' width="'+p.w+'" height="'+p.h+'"':'')+'></button>':'')+
   '<p class="meta"><b>'+esc([R.when(p.capturedAt,true)||'No date',p.collection].filter(Boolean).join(' · '))+esc(hidden(p))+'</b><br>'+esc(R.near(p))+'<br>'+R.coords(p)+'</p>'+
   '<div class="filmActions">'+twins.map((q,i)=>'<button type="button" class="main" data-twin="'+i+'">'+icon('MoveHorizontal')+'<span>'+(twins.length>1?'Compare with '+esc(R.when((q.a.id===p.id?q.b:q.a).capturedAt)||'the other photo'):'Before and after')+'</span></button>').join('')+
   (can?pill('after','Add the after','Plus',twins.length?'':'main')+pill('before','Add the before','Plus',twins.length?'':'main'):'')+
   pill('map','Show on map','Crosshair')+(p.shared?pill('link','Copy link','Link2'):'')+
   (p.original||p.link?'<a class="pillLink" href="'+esc(p.original||p.link)+'" target="_blank" rel="noopener">'+icon('ExternalLink')+'<span>Open original</span></a>':'')+
   (can&&!draft?pill('edit','Edit','SlidersHorizontal'):'')+pill('all','All photos','Grid2x2')+'</div>'+
   mates.map((m,i)=>'<button type="button" class="psMate" data-mate="'+i+'"><img src="'+esc(m.thumb)+'" alt=""><span><b>Pair with this photo</b><small>'+esc(R.when(m.capturedAt))+'</small></span></button>').join('')+
   (can&&draft?form(p,note):'')+
   (strip.length>1?'<div class="contactSheet strip">'+strip.map((r,i)=>'<button type="button" data-photo="'+i+'" aria-pressed="'+(r.id===p.id)+'" aria-label="'+esc(r.title)+'">'+thumb(r)+'</button>').join('')+'</div>':''));
   if($('fullFrame'))$('fullFrame').onclick=()=>enlarge(p);
   for(const b of content.querySelectorAll('[data-twin]'))b.onclick=()=>compare(twins[+b.dataset.twin]);
   for(const b of content.querySelectorAll('[data-mate]'))b.onclick=()=>{const m=mates[+b.dataset.mate],older=day(m.capturedAt)<day(p.capturedAt);add({before:older?m:p,after:older?p:m})};
   wireCards(content,[],strip);
   act('after',()=>add({before:p}));act('before',()=>add({after:p}));
   act('map',()=>locate([p]));act('link',b=>riverCompare.copy(b,'photos/'+p.id));act('all',()=>gallery());
   act('edit',()=>{draft=start(p);detail(p);$('editTitle').focus()});
   if(can&&draft)wireForm(p);
   const on=content.querySelector('.strip [aria-pressed=true]');if(on)on.parentNode.scrollLeft=on.offsetLeft-120
 }

 /* Editing one photo. The draft outlives the trip to the pin screen and a failed save. */
 const start=p=>({id:p.id,title:p.title,date:day(p.capturedAt),spot:null,show:p.show});
 function form(p,note){
   return '<form id="photoEdit" class="editBox"><label class="psField"><span>Title</span><input type="text" id="editTitle" maxlength="120" autocomplete="off" value="'+esc(draft.title)+'"></label>'+
    '<label class="psField"><span>Date</span><input type="date" id="editDate" min="'+R.FIRST+'" max="'+R.lastDay()+'" value="'+esc(draft.date)+'"></label>'+
    '<div class="editSpot"><span>'+(draft.spot?'<b>New spot</b> ':'')+esc(R.near(draft.spot||p))+'</span>'+pill('move','Move pin','MapPin')+'</div>'+
    '<label class="psSwitch"><span><b>Show to everyone</b><small>Visitors can see this photo and where it was taken.</small></span><input type="checkbox" role="switch" id="editShow"'+(draft.show?' checked':'')+'><i aria-hidden="true"></i></label>'+
    '<p class="editNote" role="status">'+esc(note)+'</p><div class="filmActions"><button type="submit" class="main"><span>Save</span></button>'+pill('cancel','Cancel')+pill('remove','Remove','','quiet')+'</div></form>'
 }
 /* One question on the page, then the act. */
 function sure(form,ask,text,yes,run){
   act(ask,button=>{
     if(form.querySelector('.sure'))return;
     const el=document.createElement('div');el.className='sure';el.setAttribute('role','alertdialog');el.setAttribute('aria-label',text);
     el.innerHTML='<p>'+esc(text)+'</p><button type="button" class="danger">'+yes+'</button><button type="button">Keep</button>';
     form.append(el);const [go,keep]=el.querySelectorAll('button');
     go.onclick=run;keep.onclick=()=>{el.remove();button.focus()};
     el.scrollIntoView({block:'nearest'});keep.focus()
   })
 }
 const trouble=(e,what)=>e.newer?'Someone else changed this '+what+'. Your changes are still here. Save again to keep them.':e.status===undefined?'That did not work. Try again.':e.message;
 function failed(e,what,again){
   again(trouble(e,what));
   const box=content.querySelector('.editNote'),login=e.login||e.status===401&&R.state.login;
   if(box&&login)box.insertAdjacentHTML('beforeend',' <a href="'+esc(login)+'" target="_blank" rel="noopener">Sign in</a>')
 }
 const busy=(form,on)=>{for(const b of form.querySelectorAll('button,input'))b.disabled=on};
 function wireForm(p){
   const el=$('photoEdit');
   $('editTitle').oninput=e=>draft.title=e.target.value;$('editDate').onchange=e=>draft.date=e.target.value;$('editShow').onchange=e=>draft.show=e.target.checked;
   act('cancel',()=>{draft=null;detail(p)});
   act('move',()=>{
     const keep=draft,back=()=>{draft=keep;detail(p);content.querySelector('[data-act=move]')?.focus()};
     closePanel();photoAdd.pin({at:keep.spot||p,pic:p.thumb,done:at=>{keep.spot=at;back()},cancel:back}).catch(back)
   });
   el.onsubmit=async e=>{
     e.preventDefault();
     const changes={},title=draft.title.trim();
     if(title&&title!==p.title)changes.title=title;
     if(draft.date!==day(p.capturedAt))changes.capturedAt=draft.date;
     if(draft.spot)Object.assign(changes,draft.spot,{placed:'pin'});
     if(draft.show!==p.show)changes.show=draft.show;
     if(!Object.keys(changes).length){draft=null;return detail(p)}
     busy(el,true);el.querySelector('.editNote').textContent='Saving';
     try{const now=await R.editPhoto(p,changes);if(!el.isConnected)return;draft=null;detail(now)}
     catch(error){if(el.isConnected)failed(error,'photo',text=>detail(p,text))}
   };
   const n=R.pairsOf(p.id).length;
   sure(el,'remove',n?'Remove this photo? It is also in '+(n>1?n+' comparisons, which go':'a comparison, which goes')+' with it.':'Remove this photo?','Remove photo',async()=>{
     busy(el,true);el.querySelector('.editNote').textContent='Removing';
     try{await R.removePhoto(p);chosen='';draft=null;if(el.isConnected)gallery()}
     catch(error){if(el.isConnected)failed(error,'photo',text=>detail(p,text))}
   })
 }
 function pairPanel(id,note='',kept){
   const p=R.pair(id);if(!p)return gallery(undefined,'','That comparison was removed or is not shared.');
   const q={...p,a:R.photo(p.before),b:R.photo(p.after)},now=kept||{title:p.title,fit:p.fit};
   header(p.title,'<button type="button" class="bigTwin" data-act="open" aria-label="Open the comparison">'+twin(q)+'</button>'+
    '<div class="contactSheet two">'+[q.a,q.b].map((x,i)=>'<button type="button" data-photo="'+i+'">'+thumb(x)+'<strong>'+(i?'After':'Before')+'</strong><small>'+esc(R.when(x.capturedAt)||'No date')+hidden(x)+'</small></button>').join('')+'</div>'+
    '<form id="pairEdit" class="editBox"><label class="psField"><span>Title</span><input type="text" id="editTitle" maxlength="120" autocomplete="off" value="'+esc(now.title)+'"></label>'+
    '<p class="editNote" role="status">'+esc(note)+'</p><div class="filmActions"><button type="submit" class="main"><span>Save</span></button>'+pill('line','Line up','Layers2')+pill('all','All photos','Grid2x2')+pill('unpair','Unpair','','quiet')+'</div></form>');
   const el=$('pairEdit');
   wireCards(content,[],[q.a,q.b]);act('open',()=>compare(q));act('all',()=>gallery());
   $('editTitle').oninput=e=>now.title=e.target.value;
   const save=async()=>{
     const changes={},title=now.title.trim();if(title&&title!==p.title)changes.title=title;
     if(Object.keys(now.fit).some(k=>now.fit[k]!==p.fit[k]))changes.fit=now.fit;
     if(!Object.keys(changes).length)return compare(q);
     busy(el,true);el.querySelector('.editNote').textContent='Saving';
     try{await R.editPair(p,changes);if(el.isConnected){pairPanel(id);compare({id})}}
     catch(error){if(el.isConnected)failed(error,'comparison',text=>pairPanel(id,text,now))}
   };
   el.onsubmit=e=>{e.preventDefault();save()};
   act('line',()=>photoAdd.lineUp({a:q.a.image,b:q.b.image,fit:now.fit},fit=>{now.fit=fit;save()}));
   sure(el,'unpair','Unpair these? Both photos stay.','Unpair',async()=>{
     busy(el,true);el.querySelector('.editNote').textContent='Unpairing';
     try{await R.removePair(p);if(el.isConnected)gallery()}
     catch(error){if(el.isConnected)failed(error,'comparison',text=>pairPanel(id,text,now))}
   })
 }

 /* Photos and pairs within 250 m of a place, for its panel. Left empty when there is nothing to show. */
 async function placePhotos(el,lat,lng,title){
   if(!el||!riverContent.valid(lng,lat)||/mound/i.test(title||''))return;
   await load();
   const fill=()=>{
     if(!el.isConnected)return removeEventListener('riverphotos',fill);
     const at={lat,lng},close=p=>R.metres(at,p)<=HERE;
     const twins=pairs().filter(q=>close(q.a)||close(q.b)),used=new Set(twins.flatMap(q=>[q.a.id,q.b.id]));
     const singles=rows().filter(p=>close(p)&&!used.has(p.id)).sort(latest).slice(0,6);
     el.innerHTML=(twins.length?'<div class="contactSheet twins">'+twins.slice(0,4).map(pairCard).join('')+'</div>':'')+(singles.length?'<div class="contactSheet">'+singles.map(photoCard).join('')+'</div>':'')+
       (team()?'<div class="filmActions">'+pill('add','Add before and after','Camera','main')+'</div>':'');
     for(const b of el.querySelectorAll('[data-pair]'))b.onclick=()=>compare(twins[+b.dataset.pair]);
     for(const b of el.querySelectorAll('[data-photo]'))b.onclick=()=>{const p=singles[+b.dataset.photo];closePanel();if(p.shared)show(false,p.id);else{nextFit=[p];show()}};
     const b=el.querySelector('[data-act=add]');if(b)b.onclick=()=>add({place:{lat,lng,title:String(title||'').slice(0,80)}})
   };
   if(!el.isConnected)return;
   fill();addEventListener('riverphotos',fill)
 }

 bar.onclick=e=>{
   const cmd=e.target.closest('[data-act]')?.dataset.act;
   if(cmd==='compare')compare(picks()[0],picks());
   if(cmd==='all')gallery();
   if(cmd==='add')add();
   if(cmd==='close')hide()
 };
 toggle.onclick=()=>active?hide():show();
 area.onclick=e=>{
   const items=groups[+e.target.closest('[data-cluster]')?.dataset.cluster]?.items;
   if(!items)return;
   if(items.length>1)gallery(items);else if(items[0].q)compare(items[0].q);else detail(items[0].p)
 };
 return {show,hide,placePhotos,added,near(p){nextCenter=p},get visible(){return active},get size(){return rows().length}}
})();
