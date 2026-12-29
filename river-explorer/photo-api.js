/* The shared photo collection: reads it for everyone, changes it for the signed in team.
   One place for addresses, checks on what comes back, and the words for what went wrong. */
window.riverPhotos=(()=>{
 const HOME='https://riverbrain.carbonstories.us';
 const away=location.hostname==='eriklauchie.github.io'; // The copy on GitHub Pages can read, never add.
 const root=(away?HOME:'')+'/api/river-photos';
 const state={team:false,login:'',photos:[],pairs:[],offline:false};
 let loading=null,loadedAt=0;

 /* Distance and names */
 const metres=(a,b)=>Math.hypot((a.lng-b.lng)*111320*Math.cos((a.lat+b.lat)*Math.PI/360),(a.lat-b.lat)*111000);
 let spots;
 function stops(){
   if(spots)return spots;
   const all=window.corridorData?.stops||[],count=window.riverStretch?.extraIndex||all.length;
   /* The study area by the mounds is left out, so no photo is ever named after or measured from it. */
   return spots=all.slice(0,count).flatMap((s,i)=>{
     if(/mound/i.test(s.id+' '+s.name))return [];
     const at=window.riverStretch?.locate(i),[lat,lng]=at?riverLL(at):[s.lat,s.lon];
     return Number.isFinite(lat)&&Number.isFinite(lng)?[{name:s.name,lat,lng}]:[]
   })
 }
 function nearest(p){
   let best=null;
   for(const s of stops()){const m=metres(p,s);if(!best||m<best.metres)best={name:s.name,metres:m}}
   return best&&best.metres<8000?best:null
 }
 const far=m=>{const ft=m*3.28084,mi=ft/5280;return ft<995?Math.max(10,Math.round(ft/10)*10)+' ft':mi.toFixed(mi<9.95?1:0)+(mi.toFixed(1)==='1.0'?' mile':' miles')};
 const near=p=>{const n=nearest(p);return n?'Near '+n.name+', '+far(n.metres):'Grand River'};
 const coords=p=>p.lat.toFixed(5)+', '+p.lng.toFixed(5);

 /* Shared photos within 60 m from another day: likely the same view, so worth pairing. */
 const mates=(at,date,skip=[])=>!date?[]:state.photos.filter(p=>p.capturedAt&&p.capturedAt.slice(0,10)!==date.slice(0,10)&&!skip.includes(p.id))
   .map(p=>({p,m:metres(at,p)})).filter(o=>o.m<=60).sort((a,b)=>a.m-b.m).slice(0,2).map(o=>o.p);

 /* A day a photo can have. The server takes nothing that is still to come. */
 const FIRST='1840-01-01',lastDay=()=>new Date(Date.now()+864e5).toISOString().slice(0,10);
 const okDay=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&v>=FIRST&&v<=lastDay();

 /* Dates stay in the camera's own local time. No zone is ever added. */
 function when(value,clock){
   const p=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(value||'');if(!p)return '';
   const d=new Date(2000,0,1,+(p[4]||12),+(p[5]||0));d.setFullYear(+p[1],p[2]-1,+p[3]);
   return d.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})+(clock&&p[4]?', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'')
 }

 /* What the feed says is checked before it reaches the page. */
 const ID=/^[A-Za-z0-9_-]{1,80}$/,FILE=/^\/api\/river-photos\/(thumb|view|original)\/[A-Za-z0-9_.-]{1,200}$/;
 const address=v=>typeof v==='string'&&FILE.test(v)&&!v.includes('..')?(away?HOME:'')+v:'';
 const number=(v,a,b,other)=>typeof v==='number'&&v>=a&&v<=b?v:other;
 function photo(p){
   if(!p||!ID.test(p.id)||!riverContent.valid(p.lng,p.lat))return null;
   const image=address(p.image),thumb=address(p.thumb)||image;if(!image)return null;
   return {id:p.id,rev:p.rev,title:String(p.title||'Grand River').slice(0,160),capturedAt:/^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d)?)?$/.test(p.capturedAt)?p.capturedAt:'',
     lat:p.lat,lng:p.lng,placed:p.placed==='pin'?'pin':'gps',heading:number(p.heading,0,360,null),w:number(p.w,1,1e6,0),h:number(p.h,1,1e6,0),
     image,thumb,original:address(p.original),show:p.show!==false,shared:true}
 }
 const fit=f=>({x:number(f?.x,-1,1,0),y:number(f?.y,-1,1,0),s:number(f?.s,.5,4,1),r:number(f?.r,-45,45,0)});
 function pair(p){
   return p&&ID.test(p.id)&&ID.test(p.before)&&ID.test(p.after)&&p.before!==p.after?{id:p.id,rev:p.rev,title:String(p.title||'Grand River').slice(0,160),before:p.before,after:p.after,fit:fit(p.fit)}:null
 }
 const photoOf=id=>state.photos.find(p=>p.id===id);
 const told=()=>dispatchEvent(new Event('riverphotos'));
 /* Reading is quiet. With no server behind the page there are simply no photos. */
 function load(fresh=false){
   if(loading)return loading;
   if(loadedAt&&(!fresh||fresh!=='now'&&Date.now()-loadedAt<30000))return Promise.resolve(state);
   return loading=(async()=>{
     try{
       const r=await fetch(root+'/feed',{credentials:away?'omit':'same-origin',cache:'no-cache',signal:AbortSignal.timeout?.(15000)});
       if(!r.ok){state.offline=r.status>=500;throw Error()}
       const feed=await r.json();
       if(!Array.isArray(feed.photos))throw Error();
       state.photos=feed.photos.map(photo).filter(Boolean);
       state.pairs=(Array.isArray(feed.pairs)?feed.pairs:[]).map(pair).filter(p=>p&&photoOf(p.before)&&photoOf(p.after));
       state.team=feed.team===true&&!away;state.login='';state.offline=false;
       try{const u=new URL(feed.login);if(u.protocol==='https:'&&/(^|\.)carbonstories\.us$/.test(u.hostname)&&!away)state.login=u.href}catch{}
       told()
     }catch(error){if(/^(TypeError|TimeoutError|AbortError)$/.test(error.name))state.offline=!away}
     loadedAt=Date.now();loading=null;return state
   })()
 }

 /* Changing. A Problem carries one plain sentence, and the sign in address when that is what is missing. */
 class Problem extends Error{constructor(status,body){super(body?.error&&typeof body.error==='string'?body.error.slice(0,220):WORDS[status]||'That did not work. Try again.');this.status=status;this.body=body||{};
   try{const u=new URL(body?.login);if(status===401&&u.protocol==='https:'&&/(^|\.)carbonstories\.us$/.test(u.hostname))this.login=u.href}catch{}}}
 const WORDS={0:'The connection dropped. Nothing is lost.',401:'Sign in again to keep going. Your photos stay here.',403:'Your sign in cannot change photos.',404:'That is already gone.',413:'This file is too large.',507:'The photo storage is full.'};
 const parse=s=>{try{return JSON.parse(s)}catch{return null}};
 async function send(method,path,body){
   let r;
   try{r=await fetch(root+path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body),signal:AbortSignal.timeout?.(30000)})}catch{throw new Problem(0)}
   const answer=parse(await r.text().catch(()=>''));
   if(!r.ok||!answer)throw new Problem(r.ok?500:r.status,answer);
   return answer
 }
 /* The server hangs up on a large upload from anyone not signed in, which looks like a dropped connection. This tells the two apart. */
 async function signedIn(){
   await load('now');
   if(!state.team&&!state.offline)throw new Problem(401,{login:state.login})
 }
 const TYPES={jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',tiff:'image/tiff'};
 /* XHR, because fetch cannot say how much has gone up. A stall of a minute counts as a dropped connection. */
 function upload(kind,file,name,type,progress,signal){
   return new Promise((ok,no)=>{
     const x=new XMLHttpRequest();let clock;
     const wait=ms=>{clearTimeout(clock);clock=setTimeout(()=>x.abort(),ms)};
     x.open('POST',root+'/file?kind='+kind+'&name='+encodeURIComponent(name.slice(-120).replace(/^[\udc00-\udfff]/,'')));
     x.setRequestHeader('Content-Type',TYPES[type]||'application/octet-stream');
     x.upload.onprogress=e=>{wait(60000);progress(e.loaded)};x.upload.onload=()=>wait(180000);
     x.onload=()=>{clearTimeout(clock);const a=parse(x.responseText);x.status>=200&&x.status<300&&typeof a?.file==='string'?ok(a.file):no(new Problem(x.status<300?500:x.status,a))};
     x.onerror=x.onabort=()=>{clearTimeout(clock);no(new Problem(0))};
     signal?.addEventListener('abort',()=>x.abort(),{once:true});
     wait(60000);x.send(file)
   })
 }
 function keep(list,check,item){
   const good=check(item);if(!good)throw new Problem(500);
   const i=list.findIndex(x=>x.id===good.id);if(i<0)list.push(good);else list[i]=good;
   told();return good
 }
 const keepPhoto=p=>keep(state.photos,photo,p),keepPair=p=>keep(state.pairs,pair,p);
 const gone=error=>{if(error.status!==404)throw error};
 return {
   state,load,signedIn,upload,okDay,lastDay,FIRST,metres,nearest,near,far,coords,when,mates,photo:photoOf,
   pair:id=>state.pairs.find(p=>p.id===id),
   pairsOf:id=>state.pairs.filter(p=>p.before===id||p.after===id),
   addPhoto:async body=>keepPhoto((await send('POST','/photos',body)).photo),
   addPair:async body=>keepPair((await send('POST','/pairs',body)).pair),
   /* On a 409 the newer record is kept, so saving once more goes through. */
   async editPhoto(p,changes){try{return keepPhoto((await send('PATCH','/photos/'+p.id,{rev:p.rev,...changes})).photo)}catch(e){if(e.status===409&&e.body.photo)e.newer=keepPhoto(e.body.photo);throw e}},
   async editPair(p,changes){try{return keepPair((await send('PATCH','/pairs/'+p.id,{rev:p.rev,...changes})).pair)}catch(e){if(e.status===409&&e.body.pair)e.newer=keepPair(e.body.pair);throw e}},
   async removePhoto(p){await send('DELETE','/photos/'+p.id).catch(gone);state.photos=state.photos.filter(x=>x.id!==p.id);state.pairs=state.pairs.filter(x=>x.before!==p.id&&x.after!==p.id);told()},
   async removePair(p){await send('DELETE','/pairs/'+p.id).catch(gone);state.pairs=state.pairs.filter(x=>x.id!==p.id);told()}
 }
})();
