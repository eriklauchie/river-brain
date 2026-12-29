window.shotMap=(()=>{
 const atlas=riverAtlas,api=riverContent,area=$('mediaPins'),bar=$('mediaBar'),toggle=$('mediaToggle');
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const action=(key,label,art='')=>'<button data-shoot="'+key+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(art?icon(art):'')+'<span>'+esc(label)+'</span></button>';
 const pin=(p)=>p.thumb?'<img alt="" src="'+esc(p.thumb)+'" decoding="async" loading="lazy">':icon('Camera');
 const date=p=>{const s=p.capturedAt?.slice(0,10);return /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))?new Date(s+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}):''};
 const coord=p=>p.lat.toFixed(5)+', '+p.lng.toFixed(5);
 let nextCenter=null;let local=[],hosted=[],active=false,loaded=false,groups=[],chosen='',pending=[],status='',unavailable=false,view={},idb,cacheKey='',filter='';
 const rows=()=>Array.from(new Map([...hosted,...local].map(p=>[p.id,p])).values());
 const pairs=()=>riverCompare.pairs(rows());
 const compare=(id)=>riverCompare.show(pairs(),id,both=>{if(section)closePanel();filter='';updateBar();fit(both)});
 const selected=()=>rows().filter(r=>!filter||r.capturedAt.startsWith(filter));
 const db=()=>idb??=new Promise((ok,no)=>{
    const r=indexedDB.open('riverbrain-shots-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('pins',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
 });
 async function persistence(method,key){
   const store=await db();return new Promise((ok,no)=>{
     const t=store.transaction('pins','readwrite'),request=t.objectStore('pins')[method](...(key===undefined?[]:[key]));
     t.oncomplete=()=>ok(request.result);t.onabort=t.onerror=()=>no(t.error)
   })
 }
 async function load(){
   if(loaded)return;
   loaded=true;
   await Promise.all([
    persistence('getAll').then(records=>local=records).catch(()=>unavailable=true),
    fetch(api.feed,{credentials:'same-origin',cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>hosted=api.parse(data)).catch(()=>status='Photo feed unavailable. You can still add your own images.')
   ])
 }
 function updateBar(){
   let placing=pending.length>0;
   $('targetPoint').innerHTML=placing&&pending[0].thumb?'<img alt="" src="'+esc(pending[0].thumb)+'">':'';
   $('targetPoint').hidden=!placing;document.body.classList.toggle('placing',placing);
   bar.innerHTML=placing?'<span class="placeHint">Move map under the pin</span>'+action('save','Place photo','MapPin')+action('skip','Skip','X'):
   action('all',selected().length+' photos','Grid2x2')+(pairs().length?action('compare','Compare','MoveHorizontal'):'')+action('add','Add','Plus')+action('close','Close photos','X');
   cacheKey='';draw()
 }
 function draw(){
   if(!active)return;
   const top=view.top||$('readings').getBoundingClientRect().bottom,bottom=view.bottom||$('atFoot').getBoundingClientRect().top;
   area.style.clipPath='inset('+Math.ceil(top)+'px 0 '+Math.ceil(innerHeight-bottom)+'px 0)';
   if(pending.length){area.replaceChildren();cacheKey='';let v=$('targetPoint');v.style.left=(view.cx??innerWidth/2)+'px';v.style.top=(view.cy??(top+bottom)/2)+'px';return}
   groups=[];
   for(let p of selected()){
     const [x,y]=atlas.project([p.lng,p.lat]);
     if(x<0||x>innerWidth||y<top-5||y>bottom+5)continue;
     const g=groups.find(o=>Math.hypot(o.x-x,o.y-y)<(mobile()?52:64));
     if(g)g.items.push(p);else groups.push({x,y,items:[p]})
   }
   const key=JSON.stringify(groups.map(g=>g.items.map(p=>p.id)));
   if(cacheKey!==key){
     area.innerHTML=groups.map(({items},i)=>'<button class="framePin" data-cluster="'+i+'" aria-label="'+esc(items.length===1?items[0].title:items.length+' photos at this location')+'">'+pin(items[0])+(items.length>1?'<b>'+items.length+'</b>':'')+'</button>').join('');
     cacheKey=key
   }
   groups.forEach(({x,y,items},i)=>{
     const n=area.children[i];if(!n)return;
     n.style.left=x+'px';n.style.top=y+'px';n.classList.toggle('active',items.some(p=>p.id===chosen))
   })
 }
 addEventListener('atlaschange',e=>{view=e.detail;draw()});
 function fit(items=selected()){
   if(!items.length)return;
   let xs=items.map(p=>p.lng),ys=items.map(p=>p.lat);
   let a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
   const h=$('atFoot').getBoundingClientRect().top-$('readings').getBoundingClientRect().bottom;
   let k=Math.min(1.55, Math.max(100,innerWidth-150)/Math.max((b-a)*81500,1),Math.max(60,h-188)/Math.max(1,(d-c)*111000));
   atlas.goto([(a+b)/2,(c+d)/2+5/(111000*k)],k)
 }
 async function show(openPairs=false){
   if(!document.body.classList.contains('atlas')){riverUI.go('photos');return}
   active=true;bar.hidden=false;toggle.setAttribute('aria-pressed','true');document.body.classList.add('photosOn');
   bar.innerHTML='<span>Opening photos…</span>';
   history.replaceState(null,'','#photos');await load();
   if(!active)return;
   updateBar();
   if(nextCenter&&rows().length){
      const dist=p=>Math.hypot((p.lng-nextCenter[0])*81500,(p.lat-nextCenter[1])*111000);
      let close=rows().sort((a,b)=>dist(a)-dist(b)).slice(0,8).filter((p,i)=>!i||dist(p)<2500);
      fit(close);nextCenter=null
   }else {nextCenter=null;let center=selected().filter(p=>p.lat>42.958&&p.lat<42.984&&Math.abs(p.lng+85.675)<.006);if(!filter&&center.length>12)fit(center);else fit()}
   if(!rows().length)add();else if(openPairs&&pairs().length){history.replaceState(null,'','#compare');compare()}
 }
 function hide(){
   active=false;pending=[];chosen='';cacheKey='';filter='';
   document.body.classList.remove('photosOn','placing');
   toggle.setAttribute('aria-pressed','false');area.replaceChildren();bar.hidden=$('targetPoint').hidden=true;
   if(location.hash==='#photos'||location.hash==='#compare')history.replaceState(null,'','#map/return')
 }
 function header(title,markup){
   panel('photo','<span class="kicker">Content map</span><h2>'+esc(title)+'</h2>'+markup);
   drawer.setAttribute('aria-label',title)
 }
 function notices(){return (unavailable?'<p class="meta">Browser storage is unavailable. Export your pins before closing.</p>':'')+(status?'<p role="status" class="meta">'+esc(status)+'</p>':'')}
 function gallery(items=selected(),cluster=false){
   const dates=Array.from(new Set(rows().map(r=>r.capturedAt.slice(0,10)).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)))).sort().reverse();
   header(cluster?'Nearby photos':'Photo map',notices()+
   (pairs().length?'<div class="filmActions">'+action('compare','Before & after','MoveHorizontal')+'</div>':'')+
   '<div class="filmActions">'+action('add','Add','Plus')+action('fit','Fit map','Scan')+action('export','Export','Download')+'</div>'+
   (dates.length>1?'<select id="shootDate" aria-label="Shoot date"><option value="">All dates</option>'+dates.map(d=>'<option '+(filter===d?'selected':'')+'>'+d+'</option>').join('')+'</select>':'')+
   '<div class="contactSheet">'+items.map((p,i)=>'<button data-shot="'+i+'">'+pin(p)+'<strong>'+esc(p.title)+'</strong><small>'+esc(date(p))+(p.local?' · Local':'')+'</small></button>').join('')+'</div>'+
   '<p class="meta">Pins show camera positions. Additions stay in this browser. GeoJSON exports include coordinates and image previews. Share only approved locations.</p>');
   for(const b of content.querySelectorAll('[data-shot]'))b.onclick=()=>detail(items[+b.dataset.shot]);
   if($('shootDate'))$('shootDate').onchange=e=>{filter=e.target.value;updateBar();fit();gallery()};
   content.querySelector('[data-shoot="fit"]').onclick=()=>{closePanel();fit(items)}
 }
 function detail(p){
   chosen=p.id;draw();const list=selected(),n=list.findIndex(r=>r.id===p.id);
   header(p.title,(p.image?'<button id="fullFrame" aria-label="Enlarge photograph"><img class="frameImage" src="'+esc(p.image)+'" alt="'+esc(p.title)+'"></button>':'')+
   '<p class="meta">'+esc([date(p),p.collection,p.source].filter(Boolean).join(' · '))+'<br>'+coord(p)+'</p>'+
   (pairs().some(q=>q.a.id===p.id||q.b.id===p.id)?'<div class="filmActions">'+action('compare','Before & after','MoveHorizontal')+'</div>':'')+
   '<div class="filmActions">'+action('locate','Center pin','Crosshair')+action('all','Gallery','Grid2x2')+'</div>'+
   (p.link?'<div class="sources"><a href="'+esc(p.link)+'" target="_blank" rel="noopener">Open original '+icon('ExternalLink')+'</a></div>':'')+
   '<div class="contactSheet strip">'+list.map((r,i)=>'<button data-index="'+i+'" aria-pressed="'+(i===n)+'" aria-label="'+esc(r.title)+'">'+pin(r)+'</button>').join('')+'</div>'+
   (p.local?'<div class="filmActions">'+action('move','Move pin','MapPin')+action('remove','Remove local pin')+'</div>':''));
   const full=$('fullFrame');
   if(full)full.onclick=()=>{
     const d=document.createElement('dialog');d.className='lightbox';d.innerHTML='<img src="'+esc(p.image)+'" alt="'+esc(p.title)+'"><button autofocus aria-label="Close photograph">'+icon('X')+'</button>';
     document.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
   };
   content.querySelector('[data-shoot="locate"]').onclick=()=>{closePanel();atlas.goto([p.lng,p.lat],Math.max(1.6,atlas.cam.k))};
   for(const b of content.querySelectorAll('[data-index]'))b.onclick=()=>detail(list[+b.dataset.index]);
   const active=content.querySelector('.strip [aria-pressed=true]');if(active)active.parentNode.scrollLeft=active.offsetLeft-120;
   if(p.local){
     content.querySelector('[data-shoot="move"]').onclick=()=>{closePanel();pending=[{...p}];updateBar()};
     const remove=content.querySelector('[data-shoot="remove"]');
     remove.onclick=async()=>{
       if(!remove.dataset.ready){remove.dataset.ready='yes';remove.textContent='Confirm removal';return}
       try{await persistence('delete',p.id)}catch{unavailable=true}
       local=local.filter(r=>r.id!==p.id);filter='';chosen='';updateBar();gallery()
     }
   }
 }
 async function save(p){
    p.local=true;local=local.filter(r=>r.id!==p.id);local.push(p);
    try{await persistence('put',p)}catch{unavailable=true}
 }
 function add(){
   header('Add photographs',notices()+'<label class="importBtn">'+icon('Import')+'Choose photos or a map file<input type="file" id="photoFiles" accept="image/jpeg,image/png,image/webp,.dng,.geojson,.json" multiple></label>'+
   '<p class="meta">JPEG, PNG, WebP, DJI DNG or GeoJSON. Camera GPS places pins automatically. For other images, move the map to set the pin.</p>'+
   '<p class="meta">Only a preview and the location stay in this browser. No uploads.</p><div class="filmActions">'+action('all','Gallery','Grid2x2')+'</div><p role="status" id="fileNote"></p>');
   $('photoFiles').onchange=async e=>{
     let files=[...e.target.files];if(!files.length)return;
     e.target.disabled=true;let placed=[],skipped=0,missing=[],note=$('fileNote');filter='';
     for(let [i,f] of files.entries()){
       note.textContent='Reading '+(i+1)+' of '+files.length;
       try{
         if(/\.((geo)?json)$/i.test(f.name)){
           const input=api.parse(JSON.parse(await f.text()));if(!input.length)skipped++;
           for(let item of input){if(!rows().some(p=>p.id===item.id))await save(item);placed.push(item)}
         }else{
           const p=await api.photo(f);
           if(api.valid(p.lng,p.lat)){await save(p);placed.push(p)}
           else missing.push(p)
         }
       }catch{skipped++}
     }
     status=skipped?skipped+' file(s) could not be read. Try a JPEG or a Michigan GeoJSON file.':'';
     if(!active||!note.isConnected)return;
     closePanel();pending=missing;updateBar();
     if(placed.length)fit(placed);
     if(!pending.length&&(skipped||unavailable||!placed.length))gallery()
   }
 }
 async function exportList(button){
   button.disabled=true;
   const output=api.geo(selected());
   // Make our same-origin camera previews portable across sites. No external downloads.
   for(const {properties:p} of output.features){
     if(!p.image||!p.image.startsWith(location.origin+'/'))continue;
     try{
       const response=await fetch(p.image,{credentials:'same-origin'});
       if(!response.ok)throw Error();
       const file=await response.blob();
       if(!/^image\/(jpeg|webp|png)$/i.test(file.type)||file.size>2990000)continue;
       p.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})
     }catch{}
   }
   button.disabled=false;
   const f=new Blob([JSON.stringify(output,null,1)],{type:'application/geo+json'});
   const u=URL.createObjectURL(f),a=document.createElement('a');a.download='River-Brain-photos.geojson';a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),20000)
 }
 async function handle(e){
   let cmd=e.target.closest('[data-shoot]')?.dataset.shoot;
   if(!cmd||!active)return;
   if(cmd==='compare')compare(chosen);
   if(cmd==='all')gallery();
   if(cmd==='export')exportList(e.target.closest('[data-shoot]'));
   if(cmd==='add')add();
   if(cmd==='close')hide();
   if((cmd==='save'||cmd==='skip')&&pending.length){
     const p=pending.shift();
     if(cmd==='save'){
       const target=$('targetPoint');
       [p.lng,p.lat]=atlas.unproject([parseFloat(target.style.left),parseFloat(target.style.top)]);
       if(!api.valid(p.lng,p.lat)){pending.unshift(p);bar.querySelector('.placeHint').textContent='Move pin into Michigan';return}
       p.source='Placed by hand';chosen=p.id;await save(p)
     }
     updateBar();if(!pending.length&&(status||unavailable))gallery()
   }
 }
 bar.onclick=handle;content.addEventListener('click',handle);
 toggle.onclick=()=>active?hide():show();
 area.onclick=e=>{const b=e.target.closest('[data-cluster]');if(!b)return;const a=groups[+b.dataset.cluster]?.items;if(a)a.length===1?detail(a[0]):gallery(a,true)};
 return {show,hide,near(p){nextCenter=p},get visible(){return active},get size(){return rows().length}}
})();
