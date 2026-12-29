/* Adding photos: one sheet with a Before and an After, and single photos below them.
   Also the pin screen and Line up, which the photo panel uses too. */
window.photoAdd=(()=>{
 const R=riverPhotos,body=document.body,esc=v=>rbText(v);
 /* What the file picker is told to offer, chosen to keep the original file and its location:
    - iPhone and iPad change a HEIC into a JPEG when only JPEG is asked for, so HEIC and HEIF are named.
    - Android opens its photo picker for a list made of images alone, and that picker removes the location.
      One type that is not an image (application/octet-stream) makes it open the file chooser, which keeps it.
    - The endings are there for computers that do not know the type of a HEIC or DNG file.
    There is no capture attribute, because that would skip the library. A photo taken from this page
    often has no location: the camera app writes it, a web page does not get it. Hence the pin.
    This follows how the browsers are documented to behave. It has not been tried on every phone. */
 const ACCEPT='image/jpeg,image/png,image/webp,image/heic,image/heif,image/x-adobe-dng,image/tiff,.heic,.heif,.dng,application/octet-stream';
 const FAR=150,MAX=100*1024*1024,SIDES=['before','after'],NAME={before:'Before',after:'After'};
 const day=v=>(v||'').slice(0,10),today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
 let S=null,sheet,serial=0,chain=Promise.resolve(),last=null;

 /* Pictures */
 const say=text=>Object.assign(Error(text),{say:text});
 async function picture(blob){
   const url=URL.createObjectURL(blob),img=new Image();img.src=url;
   try{await img.decode()}catch{} // Safari can refuse to decode a very large photo that it still draws.
   if(!img.naturalWidth){URL.revokeObjectURL(url);return null}
   img.done=()=>URL.revokeObjectURL(url);return img
 }
 function canvasOf(img,w,h,scale,turn=1){
   const c=document.createElement('canvas'),x=c.getContext('2d'),dw=Math.max(1,Math.round(w*scale)),dh=Math.max(1,Math.round(h*scale)),side=turn>4;
   c.width=side?dh:dw;c.height=side?dw:dh;
   x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
   /* The eight ways a camera can be held, as canvas moves. */
   x.setTransform(...({2:[-1,0,0,1,dw,0],3:[-1,0,0,-1,dw,dh],4:[1,0,0,-1,0,dh],5:[0,1,1,0,0,0],6:[0,1,-1,0,dh,0],7:[0,-1,-1,0,dh,dw],8:[0,-1,1,0,0,dw]}[turn]||[1,0,0,1,0,0]));
   x.drawImage(img,0,0,dw,dh);return c
 }
 const jpeg=(c,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(say('This device ran short of memory. Add fewer photos at once.')),'image/jpeg',q));
 const KINDS={heic:'HEIC',tiff:'DNG',webp:'WebP',png:'PNG',jpeg:'JPEG'};
 /* The browser draws the photo the right way up. When it cannot open the file, the largest JPEG inside it is used. */
 async function draw({file,meta}){
   let img=await picture(file),turn=1,inner=false;
   if(!img)for(const p of meta.previews.slice(0,4)){
     const part=p.bytes?new Blob([p.bytes],{type:'image/jpeg'}):file.slice(p.at,p.at+p.size,'image/jpeg');
     const got=await picture(part);if(!got)continue;
     if(Math.max(got.naturalWidth,got.naturalHeight)<640){got.done();continue}
     const own=await photoMeta.read(part),wide=got.naturalWidth>got.naturalHeight,right=meta.width&&wide===meta.width>meta.height;
     img=got;inner=true;turn=own.orientation>1||meta.orientation>4&&right?1:meta.orientation||1;break
   }
   if(!img)throw say(meta.type==='heic'?"This browser can't open HEIC. Add it from Safari on an iPhone or Mac.":meta.type==='tiff'?"This browser can't open this DNG. Add it as a JPEG.":'This photo is damaged and will not open.');
   try{
     const w=img.naturalWidth,h=img.naturalHeight,big=canvasOf(img,w,h,Math.min(1,2560/Math.max(w,h)),turn);
     let view=await jpeg(big,.9);
     for(const q of [.8,.65])if(view.size>12e6)view=await jpeg(big,q);
     /* Halving steps keep the small one crisp. */
     let small=big;
     while(Math.max(small.width,small.height)>960)small=canvasOf(small,small.width,small.height,.5);
     small=canvasOf(small,small.width,small.height,Math.min(1,480/Math.max(small.width,small.height)));
     const thumb=await jpeg(small,.8),side=turn>4;
     const size=inner&&meta.width?[meta.width,meta.height]:side?[h,w]:[w,h];
     big.width=small.width=0;
     return {view,thumb,w:size[0],h:size[1]}
   }finally{img.done()}
 }

 /* One photo in the sheet. Either a new file, or `old`: one that is already shared. */
 function fresh(file){
   const it={key:++serial,file,name:file.name||'photo.jpg',state:'reading',date:'',up:{}};
   it.read=photoMeta.read(file).then(meta=>{
     it.meta=meta;it.taken=meta.capturedAt||'';it.date=day(it.taken);
     if(meta.lat!=null&&meta.lng!=null){if(riverContent.valid(meta.lng,meta.lat))it.gps={lat:meta.lat,lng:meta.lng};else it.outside=true}
     if(!KINDS[meta.type])throw say('Pick a JPEG, HEIC, PNG, WebP or DNG photo.');
     if(meta.type==='tiff'&&!/\.(dng|tiff?)$/i.test(it.name))throw say('Pick a JPEG, HEIC, PNG, WebP or DNG photo.'); // Other raw files start the same way.
     if(file.size>MAX)throw say('This file is over 100 MB.')
   }).catch(e=>{it.state='bad';it.error=e.say||'This file could not be read.'}).then(paint);
   chain=chain.then(async()=>{
     await it.read;if(it.gone||it.state==='bad')return;
     try{
       Object.assign(it,await draw(it));if(it.gone)return;
       it.pic=URL.createObjectURL(it.thumb);it.big=URL.createObjectURL(it.view);it.state='ready'
     }catch(e){it.state='bad';it.error=e.say||'This photo would not open.'}
     paint()
   });
   return it
 }
 const shared=p=>({key:++serial,old:p,state:'ready',date:day(p.capturedAt),pic:p.thumb,big:p.image});
 function release(it){if(!it||it.old)return;it.gone=true;for(const u of [it.pic,it.big])if(u)URL.revokeObjectURL(u)}
 const good=it=>it&&it.state!=='bad'?it:null;
 const fileKey=it=>it?.file&&[it.file.name,it.file.size,it.file.lastModified].join('/');

 /* Where a photo goes on the map */
 const sideOf=it=>SIDES.find(k=>S[k]===it);
 const base=it=>!good(it)?null:it.old?{lat:it.old.lat,lng:it.old.lng}:it.pin||it.gps||null;
 function apart(){const a=base(S.before),b=base(S.after);return a&&b?R.metres(a,b):0}
 function spot(it){
   const side=sideOf(it),mine=base(it),from=side==='before'?'after':'before',theirs=side&&base(S[from]);
   if(mine&&!it.old&&theirs&&S.use===from&&apart()>FAR)return {...theirs,placed:'pin',from};
   if(mine)return {...mine,placed:it.pin?'pin':'gps'};
   return theirs?{...theirs,placed:'pin',from}:null
 }
 /* Shared photos taken close by on another day */
 function mates(it){
   const at=base(it);
   return at?R.mates(at,dated(it),[...SIDES.map(k=>S[k]?.old?.id),...(it.old?R.pairsOf(it.old.id).flatMap(p=>[p.before,p.after]):[])]):[]
 }
 const news=()=>[S.before,S.after,...S.singles].filter(it=>it&&!it.old);
 const ready=()=>news().filter(it=>it.state==='ready');
 const lost=()=>ready().filter(it=>!spot(it));
 const both=()=>good(S.before)&&good(S.after);
 const dirty=()=>!!S&&news().some(it=>it.state!=='bad');
 const dated=it=>R.okDay(it.date)?it.date:'';
 const nameAt=p=>p?R.nearest(p)?.name||'':'';
 function autoTitle(){
   const old=S.before?.old||S.after?.old;
   return old?old.title:nameAt(S.before&&spot(S.before)||S.after&&spot(S.after))||S.place?.title||''
 }

 /* The sheet */
 const face=()=>'<div class="psFacts" hidden><label class="psDate"><span>Date</span><input type="date" min="'+R.FIRST+'"></label><button type="button" class="psToday" hidden>Today</button><p class="psWhere"></p><button type="button" class="psPin">'+icon('MapPin')+'<span></span></button></div>';
 const slot=side=>'<section class="psSlot" data-side="'+side+'" aria-label="'+NAME[side]+' photo"><div class="psTile"><div class="psArt"></div><b class="psTag">'+NAME[side]+'</b><input type="file" accept="'+ACCEPT+'" aria-label="Take or pick the '+side+' photo"><button type="button" class="psClear" aria-label="Clear the '+side+' photo" hidden>'+icon('X')+'</button></div>'+face()+'</section>';
 function build(){
   sheet=document.createElement('dialog');sheet.id='photoSheet';sheet.setAttribute('aria-label','Add photos');
   sheet.innerHTML='<div class="psTop"><b>Add photos</b><button type="button" id="psClose" aria-label="Close">'+icon('X')+'</button></div>'+
    '<div id="psScroll"><fieldset id="psBody"><div class="psMain"><div class="psSlots">'+slot('before')+slot('after')+'</div><div id="psNotes" aria-live="polite"></div></div>'+
    '<div class="psRest"><label class="psField" id="psTitleRow"><span>Title</span><input type="text" id="psTitle" maxlength="120" autocomplete="off" enterkeyhint="done"></label>'+
    '<label class="psSwitch" id="psShowRow"><span><b>Show to everyone</b><small id="psShowNote"></small></span><input type="checkbox" role="switch" id="psShow"><i aria-hidden="true"></i></label>'+
    '<div id="psSingles"></div><div class="psMore">'+icon('Plus')+'<span>Add single photos</span><input type="file" multiple accept="'+ACCEPT+'" id="psMany" aria-label="Add single photos"></div></div></fieldset></div>'+
    '<div id="psFoot"><div id="psBar" hidden><i></i></div><p id="psSay" role="status"></p><button type="button" id="psSign" hidden>Sign in</button><button type="button" id="psSave">Save</button></div>'+
    '<div id="psAsk" role="alertdialog" aria-labelledby="psAskText" hidden><div><b id="psAskText"></b><button type="button" id="psStay">Keep editing</button><button type="button" id="psLeave">Leave</button></div></div>';
   body.append(sheet);
   sheet.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.type==='text')e.target.blur();if(e.key==='Escape'){e.preventDefault();$('psAsk').hidden?leave():stay()}});
   sheet.addEventListener('cancel',e=>{if(e.target===sheet){e.preventDefault();leave()}});
   sheet.addEventListener('close',()=>{if(S&&!S.away&&!sheet.open){sheet.showModal();leave()}}); // Some browsers close on a second Escape whatever the page says.
   $('psClose').onclick=leave;$('psStay').onclick=stay;$('psLeave').onclick=()=>finish();
   $('psSave').onclick=()=>lost().length?dropPin(lost()):save();
   $('psSign').onclick=()=>{window.open(S.problem?.login||R.state.login,'_blank','noopener');$('psSign').hidden=true;$('psSay').textContent='Signed in? Come back here and try again.'};
   $('psTitle').oninput=e=>{S.title=e.target.value;S.titled=!!S.title.trim()};
   $('psTitle').onchange=()=>paint();
   $('psShow').onchange=e=>{S.show=e.target.checked;paint()};
   $('psMany').onchange=e=>{const files=[...e.target.files];e.target.value='';many(files)};
   for(const el of sheet.querySelectorAll('.psSlot')){
     const side=el.dataset.side;
     el.querySelector('[type=file]').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)put(side,f)};
     el.querySelector('.psClear').onclick=()=>{clear(side);el.querySelector('[type=file]').focus()};
     wire(el,()=>S[side])
   }
   $('psNotes').onclick=e=>{const b=e.target.closest('[data-do]');if(b)act(...b.dataset.do.split(':'))};
   /* Dropping files on a computer. The page must never open a dropped photo by itself. */
   const over=e=>{if(!e.dataTransfer?.types?.includes('Files'))return null;e.preventDefault();return S&&!S.saving?e.target.closest?.('.psSlot'):null};
   const mark=el=>{for(const s of sheet.querySelectorAll('.psSlot'))s.classList.toggle('over',s===el)};
   sheet.addEventListener('dragover',e=>mark(over(e)));
   sheet.addEventListener('dragleave',e=>{if(!sheet.contains(e.relatedTarget))mark(null)});
   sheet.addEventListener('drop',e=>{const el=over(e),files=[...e.dataTransfer.files];mark(null);if(S&&!S.saving&&files.length)drop(files,el?.dataset.side)})
 }
 /* The date, today and pin controls are the same for a slot and a single photo. */
 function wire(el,item){
   const input=el.querySelector('.psDate input');
   input.onchange=()=>{const it=item();if(it){it.date=input.value;paint()}};
   el.querySelector('.psToday').onclick=()=>{const it=item();if(it){it.date=today();paint()}};
   el.querySelector('.psPin').onclick=()=>dropPin([item()])
 }
 const image=(src,alt='')=>'<img src="'+esc(src)+'" alt="'+esc(alt)+'" draggable="false">';
 function facts(el,it){
   const at=spot(it),box=el.querySelector('.psFacts'),input=el.querySelector('.psDate input'),where=el.querySelector('.psWhere'),pin=el.querySelector('.psPin');
   box.hidden=it.state==='bad'||it.state==='reading'&&!it.meta;if(box.hidden)return;
   if(input.value!==it.date)input.value=it.date;
   input.disabled=!!it.old;input.max=R.lastDay();
   el.querySelector('.psDate').classList.toggle('need',!dated(it));
   el.querySelector('.psDate span').textContent=dated(it)?'Date':it.date?'Check this date':'No date in this photo';
   el.querySelector('.psToday').hidden=!!dated(it)||!!it.old;
   const why=it.outside?'This location is outside Michigan.':'No location in this photo.',borrowed=at?.from;
   where.classList.toggle('need',!at);
   where.innerHTML=!at?esc(why):borrowed?(base(it)?'':esc(why)+' ')+'Using the '+NAME[borrowed]+' spot.':'<b>'+R.coords(at)+'</b> <span>'+esc(R.near(at))+'</span>';
   pin.hidden=!!it.old;pin.classList.toggle('need',!at);
   pin.lastChild.textContent=at&&!borrowed?'Move pin':'Drop a pin'
 }
 function paint(){
   if(!S||!sheet)return;
   for(const el of sheet.querySelectorAll('.psSlot')){
     const side=el.dataset.side,it=S[side],art=el.querySelector('.psArt');
     const html=!it?icon('Camera')+'<span>Take or pick</span>':it.state==='bad'?'<span class="psBad">'+esc(it.error)+'</span>':it.pic?image(it.pic,NAME[side]+' photo'):'<span class="psWait">Reading</span>';
     if(art.dataset.html!==html){art.innerHTML=html;art.dataset.html=html}
     el.classList.toggle('full',!!it?.pic);el.querySelector('.psClear').hidden=!it;
     if(it)facts(el,it);else el.querySelector('.psFacts').hidden=true
   }
   const auto=autoTitle();$('psTitle').placeholder=auto||'Title';
   if(!S.titled){S.title=auto;if(document.activeElement!==$('psTitle'))$('psTitle').value=auto}
   $('psTitleRow').hidden=!good(S.before)&&!good(S.after);
   $('psShowRow').hidden=!news().some(good); // Photos already here keep their own setting.
   $('psShow').checked=S.show;
   const hidden=both()&&S.show&&[S.before,S.after].some(it=>it.old&&!it.old.show);
   $('psShowNote').textContent=!S.show?'Only the team can see these.':hidden?'The photo already here is team only, so visitors will not see the pair.':'Visitors can see the photos and where they were taken.';
   notes();singles();footer()
 }
 const choice=(what,label,on)=>'<button type="button" data-do="'+what+'"'+(on===undefined?'':' aria-pressed="'+on+'"')+'>'+label+'</button>';
 function notes(){
   const rows=[],a=good(S.before),b=good(S.after);
   if(S.note)rows.push('<p>'+esc(S.note)+'</p>');
   if(a&&b){
     const gap=apart(),x=dated(a),y=dated(b),A=a.taken&&day(a.taken)===a.date?a.taken:a.old?.capturedAt||a.date,B=b.taken&&day(b.taken)===b.date?b.taken:b.old?.capturedAt||b.date;
     if(x&&y&&(x>y||x===y&&A.length>10&&B.length>10&&A>B))rows.push('<p>The After photo is older.</p>'+choice('swap',icon('MoveHorizontal')+'Swap'));
     if(gap>FAR)rows.push('<p>These were taken '+R.far(gap)+' apart.</p><div class="psPick" role="group" aria-label="Which spot to use">'+choice('use:both','Keep both spots',S.use==='both')+(b.old?'':choice('use:before','Use the Before spot',S.use==='before'))+(a.old?'':choice('use:after','Use the After spot',S.use==='after'))+'</div>');
     if(a.state==='ready'&&b.state==='ready')rows.push(choice('line',icon(lined()?'Check':'Layers2')+(lined()?'Lined up':'Line up')))
   }else if(a||b){
     const it=a||b;
     for(const p of mates(it))rows.push('<button type="button" class="psMate" data-do="mate:'+p.id+'">'+image(p.thumb)+'<span><b>Pair with this photo</b><small>'+esc(R.when(p.capturedAt))+'</small></span></button>')
   }
   const empty=[a,b].filter(it=>it&&!it.old&&it.meta&&!spot(it));
   if(empty.length&&S.place)rows.push(choice('place',icon('MapPin')+'Use '+esc(S.place.title)));
   const html=rows.map(r=>'<div class="psNote">'+r+'</div>').join('');
   if($('psNotes').dataset.html!==html){$('psNotes').innerHTML=html;$('psNotes').dataset.html=html}
 }
 const lined=()=>{const f=S.fit;return f.x||f.y||f.r||f.s!==1};
 function singles(){
   const box=$('psSingles'),have=new Set(S.singles.map(it=>it.el));
   for(const el of [...box.children])if(!have.has(el))el.remove();
   for(const it of S.singles){
     if(!it.el){
       const el=it.el=document.createElement('section');el.className='psOne';el.setAttribute('aria-label','Single photo');
       el.innerHTML='<div class="psArt"></div><div class="psWords"><input type="text" class="psName" maxlength="120" aria-label="Title" placeholder="Title" autocomplete="off" enterkeyhint="done">'+face()+'<div class="psMates"></div></div><button type="button" class="psClear" aria-label="Clear this photo">'+icon('X')+'</button>';
       const name=el.querySelector('.psName');
       name.oninput=()=>{it.title=name.value;it.titled=!!it.title.trim()};name.onchange=()=>paint();
       el.querySelector('.psClear').onclick=()=>{release(it);S.singles=S.singles.filter(x=>x!==it);paint();$('psMany').focus()};
       el.querySelector('.psMates').onclick=e=>{const b=e.target.closest('button');if(b){it.mate=it.mate===b.dataset.id?'':b.dataset.id;paint()}};
       wire(el,()=>it);box.append(el)
     }
     const el=it.el,art=el.querySelector('.psArt'),name=el.querySelector('.psName'),html=it.pic?image(it.pic):it.state==='bad'?icon('X'):'<span class="psWait">Reading</span>';
     if(art.dataset.html!==html){art.innerHTML=html;art.dataset.html=html}
     const auto=nameAt(spot(it))||S.place?.title||'';name.placeholder=auto||'Title';
     if(!it.titled){it.title=auto;if(document.activeElement!==name)name.value=auto}
     name.hidden=it.state==='bad';facts(el,it);
     let list='';
     if(it.state==='bad')list='<p class="psBad">'+esc(it.error)+'</p>';
     else for(const p of mates(it))list+='<button type="button" class="psMate" data-id="'+p.id+'" aria-pressed="'+(it.mate===p.id)+'">'+image(p.thumb)+'<span><b>'+(it.mate===p.id?'Paired with':'Pair with')+'</b><small>'+esc(R.when(p.capturedAt))+'</small></span></button>';
     const m=el.querySelector('.psMates');if(m.dataset.html!==list){m.innerHTML=list;m.dataset.html=list}
   }
 }
 function footer(){
   const save=$('psSave'),n=ready().length,wait=news().filter(it=>it.state==='reading').length,miss=lost().length,pair=both();
   $('psBody').disabled=S.saving;sheet.classList.toggle('saving',S.saving);$('psBar').hidden=!S.saving;
   if(S.saving)return save.disabled=true;
   $('psSign').hidden=S.problem?.status!==401||!(S.problem.login||R.state.login);
   save.disabled=!!wait||!(n||pair);
   save.textContent=wait?'Reading':miss>1?'Drop '+miss+' pins':miss?'Drop a pin':S.problem?'Try again':n>2||n>1&&!pair?'Save '+n+' photos':n===1&&!pair?'Save this photo':'Save';
   $('psSay').textContent=S.problem?S.problem.message:wait?'Reading '+wait+(wait>1?' photos':' photo'):miss>1?'One pin can place them all.':n===1&&!pair&&!S.singles.length?'Add the '+(S.before?'after':'before')+' photo, or save this one alone.':'';
 }

 /* Filling it */
 function put(side,file){
   const other=side==='before'?'after':'before',it={file};
   S.note='';S.problem=null;
   if(S[other]?.file&&fileKey(it)===fileKey(S[other])){S.note='That photo is already in '+NAME[other]+'.';paint();return}
   release(S[side]);S[side]=fresh(file);S.fit={...riverCompare.START};S.use='both';paint()
 }
 function clear(side){release(S[side]);S[side]=null;S.fit={...riverCompare.START};S.use='both';S.note='';S.problem=null;paint()}
 function many(files){
   const have=new Set(news().map(fileKey));
   for(const file of files)if(!have.has(fileKey({file})))S.singles.push(fresh(file));
   S.problem=null;paint();$('psSingles').lastChild?.scrollIntoView({block:'nearest'})
 }
 /* Two photos dropped on empty slots go in by date. */
 async function drop(files,side){
   const free=!S.before&&!S.after;
   if(files.length===2&&free){
     const mine=S,items=files.map(fresh);S.before=items[0];S.after=items[1];paint();
     await Promise.all(items.map(it=>it.read));
     if(S===mine&&S.before===items[0]&&S.after===items[1]&&items[0].taken&&items[1].taken&&items[0].taken>items[1].taken)act('swap')
   }else if(side){put(side,files[0]);const other=side==='before'?'after':'before';if(files[1]&&!S[other]){put(other,files[1]);files.splice(1,1)}if(files.length>1)many(files.slice(1))}
   else many(files)
 }
 function act(what,value){
   if(what==='swap'){[S.before,S.after]=[S.after,S.before];S.fit={...riverCompare.START};S.use=S.use==='both'?'both':S.use==='before'?'after':'before'}
   if(what==='use')S.use=value;
   if(what==='place')for(const k of SIDES)if(good(S[k])&&!S[k].old&&!base(S[k])&&!(base(S.before)||base(S.after)))S[k].pin={lat:S.place.lat,lng:S.place.lng};
   if(what==='mate'){
     const p=R.photo(value),it=S.before||S.after;
     if(p&&it){const older=day(p.capturedAt)<it.date;S.before=older?shared(p):it;S.after=older?it:shared(p);S.fit={...riverCompare.START}}
   }
   if(what==='line'){lineUp({a:S.before.big,b:S.after.big,fit:S.fit},fit=>{S.fit=fit;paint()});return}
   paint();if(document.activeElement===body||document.activeElement===sheet)$('psSave').focus({preventScroll:true})
 }

 /* Saving. What is already up is remembered on each photo, so Try again carries on from there. */
 const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
 const STOP={};
 async function again(run,mine,check){
   for(let n=0;;n++){
     try{return await run()}catch(e){
       if(S!==mine)throw STOP;
       if(e.status!==0)throw e;
       $('psSay').textContent='Connection dropped. Trying again';
       const found=await(check||R.signedIn)();if(found)return found;
       if(n===2)throw e;
       await pause(n?5000:1800);
       if(S!==mine)throw STOP
     }
   }
 }
 function record(it){
   const at=spot(it),slot=sideOf(it),title=((slot?S.title:it.title)||'').trim()||nameAt(at)||'Grand River';
   return {title,capturedAt:dated(it)&&it.date===day(it.taken)?it.taken:dated(it),lat:+at.lat.toFixed(6),lng:+at.lng.toFixed(6),placed:at.placed,heading:it.meta.heading??null,show:S.show}
 }
 async function send(it,i,n,mine){
   const files={original:it.file,view:it.view,thumb:it.thumb},total=it.file.size+it.view.size+it.thumb.size;let done=0;
   const progress=sent=>{const f=Math.min(1,(done+sent)/total);$('psSay').textContent='Photo '+(i+1)+' of '+n+' · '+Math.round(f*100)+'%';$('psBar').firstChild.style.width=(i+f)/n*100+'%'};
   for(const kind of ['original','view','thumb']){
     progress(0);
     if(!it.up[kind])it.up[kind]=await again(()=>R.upload(kind,files[kind],kind==='original'?it.name:kind+'.jpg',kind==='original'?it.meta.type:'jpeg',sent=>{if(S===mine)progress(sent)},mine.stop.signal),mine).catch(async e=>{
       if(e.status===0)await files[kind].slice(0,1).arrayBuffer().catch(()=>{throw say('"'+it.name+'" can no longer be read. Pick it again.')});
       throw e
     });
     if(S!==mine)throw STOP;
     done+=files[kind].size
   }
   const now=record(it);
   if(!it.saved){
     /* The answer can get lost after the photo was kept. Then it is already in the list. */
     const mineIs=async()=>{await R.signedIn();return R.state.photos.find(p=>p.original.endsWith('/'+it.up.original)&&p.title===now.title&&p.capturedAt===now.capturedAt&&R.metres(p,now)<1)};
     try{it.saved=await again(()=>R.addPhoto({...it.up,...now,w:it.w,h:it.h}),mine,mineIs)}catch(e){if(e.status===400||e.status===404)it.up={};throw e} // A file went missing there: send them all again.
   }else{
     const changes=Object.fromEntries(Object.entries(now).filter(([k,v])=>it.sent[k]!==v));
     if(Object.keys(changes).length)it.saved=await again(()=>R.editPhoto(R.photo(it.saved.id)||it.saved,changes),mine)
   }
   it.sent=now
 }
 async function save(){
   if(S.saving)return;
   const mine=S;S.saving=true;S.problem=null;S.note='';
   for(const it of [S.before,S.after,...S.singles])if(it?.state==='bad'){if(sideOf(it))S[sideOf(it)]=null;else S.singles=S.singles.filter(x=>x!==it)}
   paint();
   let awake;try{awake=await navigator.wakeLock?.request('screen')}catch{}
   try{
     if(!R.state.team)await R.signedIn();
     const items=ready();let pair=null;
     for(const [i,it] of items.entries()){await send(it,i,items.length,mine);if(S!==mine)throw STOP}
     const id=it=>it.old?.id||it.saved.id;
     if(both()){
       $('psSay').textContent='Pairing';
       const title=(S.title||'').trim()||'Grand River',want={before:id(S.before),after:id(S.after),title,fit:S.fit};
       pair=await again(()=>R.addPair(want),mine);
       /* The same two photos give back the pair they already have. Bring it up to date. */
       if(pair.title!==title||Object.keys(want.fit).some(k=>Math.abs(pair.fit[k]-want.fit[k])>1e-4))pair=await again(()=>R.editPair(pair,{title,fit:want.fit}),mine)
     }
     for(const it of S.singles){
       const p=it.mate&&!it.mated&&R.photo(it.mate);if(!p)continue;
       const older=day(p.capturedAt)<it.date;
       const made=await again(()=>R.addPair({before:older?p.id:it.saved.id,after:older?it.saved.id:p.id,title:it.sent.title,fit:{...riverCompare.START}}),mine);
       it.mated=true;if(items.length===1)pair=made
     }
     if(S!==mine)throw STOP;
     finish();shotMap.added(items.map(it=>it.saved.id),pair?.id)
   }catch(e){
     if(e===STOP||S!==mine)return;
     S.problem=e.status===undefined?{message:e.say||'That did not work. Try again.'}:e;S.saving=false;paint();$('psSave').focus({preventScroll:true})
   }finally{awake?.release?.().catch(()=>{})}
 }

 /* Opening and leaving */
 const warn=e=>{if(dirty()){e.preventDefault();e.returnValue=''}};
 /* opts: { before, after: shared photos to start with, place: { lat, lng, title } } */
 function open(opts={}){
   if(!R.state.team)return false;
   if(!sheet)build();
   if(S){if(!sheet.open&&!placing)raise();return true}
   S={before:opts.before?shared(opts.before):null,after:opts.after?shared(opts.after):null,singles:[],place:opts.place||null,title:'',titled:false,show:true,use:'both',fit:{...riverCompare.START},note:'',problem:null,saving:false,away:false,stop:new AbortController()};
   asking(false);$('psTitle').value='';
   addEventListener('beforeunload',warn);
   if(section)closePanel();
   raise();$('psScroll').scrollTop=0;
   sheet.querySelector('.psSlot[data-side="'+(S.before?'after':'before')+'"] [type=file]').focus({preventScroll:true});
   return true
 }
 function raise(){const top=S.scroll||0;S.away=false;sheet.showModal();paint();$('psScroll').scrollTop=top}
 function park(){S.scroll=$('psScroll').scrollTop;S.away=true;sheet.close()}
 function leave(){
   if(!S)return;
   if(!dirty())return finish();
   const up=news().filter(it=>it.saved).length,n=news().length;
   $('psAskText').textContent=S.saving?'Stop saving?':up?up+' of '+n+' photos are saved. Leave the rest?':'Leave without saving?';
   $('psStay').textContent=S.saving?'Keep saving':'Keep editing';asking(true);$('psStay').focus()
 }
 const asking=on=>{for(const el of sheet.children)el.inert=on&&el!==$('psAsk');$('psAsk').hidden=!on};
 function stay(){asking(false);$('psClose').focus()}
 function finish(){
   if(!S)return;
   const was=S;S=null;was.stop.abort();for(const it of [was.before,was.after,...was.singles])release(it);
   removeEventListener('beforeunload',warn);$('psSingles').replaceChildren();sheet.classList.remove('saving');$('psBody').disabled=false;if(sheet.open)sheet.close()
 }

 /* The pin screen: the pin stays in the middle and the map moves under it. */
 let placing=null,view=null;
 const bars=()=>{
   if($('pinTop'))return;
   const top=document.createElement('div'),foot=document.createElement('div');top.id='pinTop';foot.id='pinFoot';top.hidden=foot.hidden=true;
   top.innerHTML='<button type="button" id="pinBack" aria-label="Cancel">'+icon('X')+'</button><div><b>Move the map under the pin</b><span id="pinWhere"></span></div>';
   foot.innerHTML='<p id="pinSay" role="status" hidden></p><button type="button" id="pinMine">'+icon('LocateFixed')+'Use my location</button><button type="button" id="pinSet">'+icon('MapPin')+'Place here</button>';
   $('app').append(top,foot);
   $('pinBack').onclick=()=>cancelPin();$('pinSet').onclick=place;$('pinMine').onclick=mine
 };
 const tell=text=>{$('pinSay').hidden=!text;$('pinSay').textContent=text};
 function follow(e){
   if(e?.detail)view=e.detail;
   if(!placing||!view)return;
   const [lng,lat]=riverAtlas.unproject([view.cx,view.cy]),at={lat,lng},t=$('targetPoint');
   t.style.left=view.cx+'px';t.style.top=view.cy+'px';
   placing.at=at;placing.ok=riverContent.valid(lng,lat);
   $('pinWhere').textContent=placing.ok?R.coords(at)+' · '+R.near(at):'Outside the map area';$('pinSet').disabled=!placing.ok
 }
 addEventListener('atlaschange',follow);
 const until=async test=>{for(let i=0;i<60&&!test();i++)await pause(50);return test()};
 /* o: { at: where it is now, near: where to start looking, pic, count, done(spot), cancel() } */
 async function pin(o){
   if(placing)return;
   bars();
   if(!body.classList.contains('atlas')){riverUI.go('map/return');if(!await until(()=>body.classList.contains('atlas'))){o.cancel();return}}
   if(section)closePanel();
   placing=o;tell('');
   const from=o.at||o.near||last,start=from||{lat:42.9665,lng:-85.6755};
   $('targetPoint').innerHTML=o.pic?image(o.pic):'';$('targetPoint').hidden=$('pinTop').hidden=$('pinFoot').hidden=false;
   body.classList.add('placing');
   addEventListener('keydown',keys,true);
   riverAtlas.goto([start.lng,start.lat],o.at?3.2:from?2.2:.7,true);follow();
   $('pinSet').focus({preventScroll:true})
 }
 function endPin(){
   placing=null;body.classList.remove('placing');$('targetPoint').hidden=$('pinTop').hidden=$('pinFoot').hidden=true;$('targetPoint').innerHTML='';
   removeEventListener('keydown',keys,true);riverAtlas.refresh?.()
 }
 function place(){
   follow();if(!placing?.ok)return;
   const o=placing,at={lat:+placing.at.lat.toFixed(6),lng:+placing.at.lng.toFixed(6)};last=at;endPin();o.done(at)
 }
 function cancelPin(){if(!placing)return;const o=placing;endPin();o.cancel?.()}
 function mine(){
   if(!navigator.geolocation)return tell('This browser does not share your location.');
   const o=placing;tell('Finding you');
   navigator.geolocation.getCurrentPosition(({coords:c})=>{
     if(placing!==o)return;
     if(!riverContent.valid(c.longitude,c.latitude))return tell('You are outside the map area.');
     tell('Within '+R.far(c.accuracy||5)+'. Move the map to adjust.');
     riverAtlas.goto([c.longitude,c.latitude],c.accuracy>200?1.4:3.6)
   },e=>{if(placing===o)tell(e.code===1?'Location is turned off for this page.':'Your location did not come through.')},{enableHighAccuracy:true,timeout:15000,maximumAge:0})
 }
 function keys(e){
   if(e.key==='Escape'){cancelPin();e.preventDefault();e.stopImmediatePropagation()}
   else if(e.key==='Enter'&&e.target===$('panMap')){place();e.preventDefault();e.stopImmediatePropagation()}
   else if(e.key.startsWith('Arrow')&&e.target!==$('panMap')){$('panMap').focus({preventScroll:true});$('panMap').onkeydown?.(e);e.stopImmediatePropagation()}
 }
 function dropPin(items){
   const it=items[0];if(!it)return;
   const near=base(S.before)||base(S.after)||S.singles.map(base).find(Boolean)||S.place;
   park();
   pin({at:it.pin||it.gps&&base(it),near,pic:it.pic,done(at){for(const x of items)x.pin=at;if(items.some(x=>sideOf(x)))S.use='both';raise()},cancel:raise}).catch(raise)
 }

 /* Line up: the after photo lies over the before one at half strength. */
 function lineUp({a,b,fit},done){
   const d=document.createElement('dialog');d.id='lineUp';d.setAttribute('aria-label','Line up');
   d.innerHTML='<div class="luTop"><button type="button" id="luBack">Cancel</button><b>Line up</b><button type="button" id="luDone" disabled>Done</button></div>'+
    '<div id="luStage" tabindex="0" role="application" aria-label="After photo over the before photo. Drag or use the arrow keys to move it."><div id="luFrame"><img id="luA" alt="" draggable="false"><img id="luB" alt="" draggable="false"></div><p id="luSay" role="status">Loading photos</p></div>'+
    '<div class="luFoot"><label><span>Size</span><input type="range" id="luSize" min="-1" max="2" step="0.01"></label><label><span>Turn</span><input type="range" id="luTurn" min="-45" max="45" step="0.1"></label><button type="button" id="luReset">'+icon('RotateCcw')+'Reset</button></div>';
   body.append(d);
   const stage=$('luStage'),frame=$('luFrame'),A=$('luA'),B=$('luB'),down=new Map();
   let f=riverCompare.fitted(fit),W=0,H=0,on=false;
   const put=next=>{
     f=riverCompare.fitted(next);if(!on)return;
     riverCompare.lay(B,W,H,B.naturalWidth/B.naturalHeight,f);
     $('luSize').value=Math.log2(f.s);$('luTurn').value=f.r;
     $('luSize').setAttribute('aria-valuetext',Math.round(f.s*100)+' percent');$('luTurn').setAttribute('aria-valuetext',f.r.toFixed(1)+' degrees')
   };
   const layout=()=>{
     if(!on||!d.open)return;
     const shape=A.naturalWidth/A.naturalHeight;W=Math.min(stage.clientWidth,stage.clientHeight*shape);H=W/shape;
     frame.style.width=W+'px';frame.style.height=H+'px';put(f)
   };
   /* Fingers at (px,py) from the middle of the frame, moved by (dx,dy), spread by ds and turned by dr degrees. */
   const grab=(px,py,dx,dy,ds,dr)=>{
     const s=clamp(f.s*ds,.5,4),r=clamp(f.r+dr,-45,45),k=s/f.s,t=(r-f.r)*Math.PI/180,u=f.x*W-px,v=f.y*H-py,c=Math.cos(t),n=Math.sin(t);
     put({x:(px+dx+k*(u*c-v*n))/W,y:(py+dy+k*(u*n+v*c))/H,s,r})
   };
   const from=(x,y)=>{const r=stage.getBoundingClientRect();return [x-r.left-r.width/2,y-r.top-r.height/2]};
   const two=()=>{const [p,q]=[...down.values()];return {x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,d:Math.hypot(p[0]-q[0],p[1]-q[1]),a:Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI}};
   stage.onpointerdown=e=>{if(!on||e.button>0)return;stage.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY])};
   stage.onpointermove=e=>{
     const old=down.get(e.pointerId);if(!old||down.size>2){if(old)down.set(e.pointerId,[e.clientX,e.clientY]);return}
     if(down.size===1){down.set(e.pointerId,[e.clientX,e.clientY]);grab(0,0,e.clientX-old[0],e.clientY-old[1],1,0);return}
     const p=two();down.set(e.pointerId,[e.clientX,e.clientY]);const q=two();
     let turn=q.a-p.a;if(turn>180)turn-=360;if(turn<-180)turn+=360;
     grab(...from(p.x,p.y),q.x-p.x,q.y-p.y,p.d>4?q.d/p.d:1,turn)
   };
   for(const k of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(k,e=>down.delete(e.pointerId));
   stage.onwheel=e=>{e.preventDefault();if(on)grab(...from(e.clientX,e.clientY),0,0,Math.exp(-clamp(e.deltaY,-120,120)*.0015),0)};
   $('luSize').oninput=e=>put({...f,s:2**e.target.value});$('luTurn').oninput=e=>put({...f,r:+e.target.value});
   $('luReset').onclick=()=>put(riverCompare.START);
   $('luBack').onclick=()=>d.close();
   $('luDone').onclick=()=>{const round=n=>+n.toFixed(5);d.close();done({x:round(f.x),y:round(f.y),s:round(f.s),r:round(f.r)})};
   d.addEventListener('keydown',e=>{
     e.stopPropagation();
     if(e.key==='Escape'){e.preventDefault();d.close();return}
     const step=e.shiftKey?.025:.004,move={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
     if(move&&e.target===stage){e.preventDefault();put({...f,x:f.x+move[0],y:f.y+move[1]})}
   });
   const watch=new ResizeObserver(layout);watch.observe(stage);
   d.onclose=()=>{watch.disconnect();d.remove()};
   d.showModal();A.src=a;B.src=b;
   Promise.all([A,B].map(i=>i.decode().catch(e=>{if(!i.naturalWidth)throw e}))).then(()=>{on=true;$('luSay').hidden=true;$('luDone').disabled=false;layout();stage.focus({preventScroll:true})}).catch(()=>{$('luSay').textContent='The photos did not load. Close this and try again.'})
 }
 return {open,lineUp,pin,cancelPin,get placing(){return !!placing},get busy(){return !!S}}
})();
