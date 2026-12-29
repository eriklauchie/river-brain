/* Preview only. Answers /api/river-photos/* the way the Carbon server will, from this browser's own storage,
   so the whole photo flow can be tried on a static host. Registered by mock.html. Never part of the site. */
const API='/api/river-photos/',STORE='river-photo-preview',here=new URL('./',self.location.href);
const LOGIN='https://team.carbonstories.us/login?next='+encodeURIComponent('/api/river-photos/go');
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const no=(status,error,more)=>json({error,...more},status);
const keyOf=name=>new Request(new URL('mock-store/'+name,here));
const put=async(name,body,type)=>(await caches.open(STORE)).put(keyOf(name),new Response(body,{headers:{'Content-Type':type}}));
const get=async name=>(await caches.open(STORE)).match(keyOf(name));

const sample=(id,file,title,capturedAt,lat,lng,w,h,more={})=>({id,rev:1,title,capturedAt,lat,lng,placed:'gps',heading:null,file:{original:file+'-view.jpg',view:file+'-view.jpg',thumb:file+'-thumb.jpg'},w,h,show:true,...more});
const START=()=>({team:true,drop:0,slow:false,expired:false,away:false,next:1,photos:[
  sample('test-a1','a1','TEST pair one','2026-07-03T14:05:00',42.96600,-85.67650,1600,1200,{heading:118}),
  sample('test-a2','a2','TEST pair one','2026-11-20T10:20:00',42.96612,-85.67662,1600,1067),
  sample('test-b1','b1','TEST pair two','2026-05-18T09:00:00',42.97160,-85.67420,1000,1500),
  sample('test-b2','b2','TEST pair two','2026-12-02T15:40:00',42.97163,-85.67430,1500,1000),
  sample('test-c1','c1','TEST single','2026-08-14T18:30:00',42.95560,-85.67990,1600,900)],
 pairs:[{id:'test-pair-one',rev:1,title:'TEST pair one',before:'test-a1',after:'test-a2',fit:{x:.02,y:-.01,s:1.05,r:1.5}},
  {id:'test-pair-two',rev:1,title:'TEST pair two',before:'test-b1',after:'test-b2',fit:{x:0,y:0,s:1,r:0}}]});
const read=async()=>{const r=await get('state');return r?r.json():START()};
const write=s=>put('state',JSON.stringify(s),'application/json');
let line=Promise.resolve(); // One change at a time, so two quick requests never lose each other's work.
const inTurn=run=>{const p=line.then(run,run);line=p.catch(()=>{});return p};

const shown=(p,team)=>({id:p.id,rev:p.rev,title:p.title,capturedAt:p.capturedAt,lat:p.lat,lng:p.lng,placed:p.placed,heading:p.heading,
  thumb:API+'thumb/'+p.file.thumb,image:API+'view/'+p.file.view,w:p.w,h:p.h,show:p.show,...(team?{original:API+'original/'+p.file.original}:{})});
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const RULES={
  title:v=>typeof v==='string'&&v.length<=120,capturedAt:v=>v===''||/^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d)?$/.test(v)&&v>='1800'&&Date.parse(v.slice(0,10))<=Date.now()+864e5,
  lat:v=>num(v,41.55,48.4),lng:v=>num(v,-90.6,-82.05),
  placed:v=>v==='gps'||v==='pin',heading:v=>v===null||num(v,0,360),show:v=>typeof v==='boolean'};
const badField=(body,all)=>Object.keys(RULES).find(k=>(all||k in body)&&!RULES[k](body[k]));
const goodFit=f=>f&&num(f.x,-1,1)&&num(f.y,-1,1)&&num(f.s,.5,4)&&num(f.r,-45,45);
const kindOf=b=>{
  const s=String.fromCharCode(...b.subarray(0,12));
  return b[0]===255&&b[1]===216?'jpg':s.startsWith('\x89PNG')?'png':s.startsWith('RIFF')&&s.endsWith('WEBP')?'webp':s.slice(4,8)==='ftyp'?'heic':s.startsWith('II*')||s.startsWith('MM\0*')?'dng':''
};

async function answer(request){
  const url=new URL(request.url),path=url.pathname.slice(url.pathname.indexOf(API)+API.length),[what,id]=path.split('/'),method=request.method;
  let s=await read();
  if(s.away)return Response.error();
  const team=s.team&&!s.expired;
  if(method==='GET'&&what==='feed'){
    const photos=s.photos.filter(p=>team||p.show),has=new Set(photos.map(p=>p.id));
    return json({version:1,team,login:LOGIN,photos:photos.map(p=>shown(p,team)),pairs:s.pairs.filter(p=>has.has(p.before)&&has.has(p.after))})
  }
  if(method==='GET'&&['thumb','view','original'].includes(what)){
    if(what==='original'&&!team)return Response.redirect(LOGIN);
    if(!team&&!s.photos.some(p=>p.show&&p.file[what]===id))return no(404,'That photo is not here.');
    return await get('file/'+id)||fetch(new URL('mock-samples/'+id,here))
  }
  if(!team&&what==='file'&&url.searchParams.get('kind')==='original')return Response.error(); // The server hangs up on a large upload from a stranger, so the page has to find out why.
  if(!team)return no(401,'Sign in to Carbon to change photos.',{login:LOGIN});
  if(method==='POST'&&what==='file'){
    const kind=url.searchParams.get('kind'),bytes=new Uint8Array(await request.arrayBuffer());
    if(s.slow)await new Promise(ok=>setTimeout(ok,2500));
    return inTurn(async()=>{
      s=await read();
      if(s.drop>0){s.drop--;await write(s);return Response.error()}
      const type=kindOf(bytes);
      if(!['original','view','thumb'].includes(kind)||!type)return no(415,'That file is not a photo we can keep.');
      if(kind!=='original'&&type!=='jpg')return no(415,'The preview has to be a JPEG.');
      if(bytes.length>{original:100,view:12,thumb:1}[kind]*1024*1024)return no(413,'That file is too large.');
      const file=kind[0]+s.next+++'-'+Date.now().toString(36)+'.'+type;
      await put('file/'+file,bytes,{jpg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',dng:'image/x-adobe-dng'}[type]);
      await write(s);return json({file,bytes:bytes.length})
    })
  }
  const body=method==='DELETE'?{}:await request.json().catch(()=>null);
  if(!body)return no(400,'That did not arrive in one piece. Try again.');
  return inTurn(async()=>{
    s=await read();
    const list=what==='photos'?s.photos:what==='pairs'?s.pairs:null;if(!list)return no(404,'Nothing here.');
    const one=list.find(p=>p.id===id),out=p=>what==='photos'?{photo:shown(p,true)}:{pair:p};
    if(method==='POST'&&!id){
      if(what==='photos'){
        for(const k of ['original','view','thumb'])if(!body[k]||!await get('file/'+body[k]))return no(400,'The photo did not finish uploading. Add it again.');
        const bad=badField(body,true);if(bad)return no(400,'Check the '+bad+' of this photo.');
        const p={id:'t'+s.next++,rev:1,title:body.title,capturedAt:body.capturedAt,lat:body.lat,lng:body.lng,placed:body.placed,heading:body.heading,file:{original:body.original,view:body.view,thumb:body.thumb},w:body.w,h:body.h,show:body.show};
        s.photos.push(p);await write(s);return json(out(p))
      }
      if(body.before===body.after||!s.photos.some(p=>p.id===body.before)||!s.photos.some(p=>p.id===body.after))return no(400,'Pick two photos that are here.');
      if(!goodFit(body.fit))return no(400,'The line up is out of range.');
      const same=s.pairs.find(p=>p.before===body.before&&p.after===body.after||p.before===body.after&&p.after===body.before);if(same)return json(out(same));
      const p={id:'t'+s.next++,rev:1,title:String(body.title),before:body.before,after:body.after,fit:body.fit};
      s.pairs.push(p);await write(s);return json(out(p))
    }
    if(!one)return no(404,'That is already gone.');
    if(method==='PATCH'){
      if(body.rev!==one.rev)return json({error:'Someone changed this first.',...out(one)},409);
      const {rev,...changes}=body,bad=what==='photos'?badField(changes):'fit' in changes&&!goodFit(changes.fit)?'line up':'';
      if(bad)return no(400,'Check the '+bad+'.');
      for(const k of what==='photos'?Object.keys(RULES):['title','fit'])if(k in changes)one[k]=changes[k];
      one.rev++;await write(s);return json(out(one))
    }
    if(method==='DELETE'){
      s[what]=list.filter(p=>p!==one);
      if(what==='photos')s.pairs=s.pairs.filter(p=>p.before!==id&&p.after!==id);
      await write(s);return json({ok:true})
    }
    return no(404,'Nothing here.')
  })
}
/* mock.html sends its switches here: mock-control?team=0&drop=3 and so on. fresh=1 starts over. */
const control=url=>inTurn(async()=>{
  const q=url.searchParams;if(q.get('fresh'))await caches.delete(STORE);
  const s=await read();
  for(const k of ['team','slow','expired','away'])if(q.has(k))s[k]=q.get(k)==='1';
  if(q.has('drop'))s.drop=Math.max(0,parseInt(q.get('drop'))||0);
  await write(s);return json({team:s.team,slow:s.slow,expired:s.expired,away:s.away,drop:s.drop,photos:s.photos.length,pairs:s.pairs.length})
});
/* On GitHub Pages the site can only read. For the preview that one check is switched off as the file is served. */
async function openUp(request){
  const r=await fetch(request);if(!r.ok)return r;
  return new Response((await r.text()).replace("location.hostname==='eriklauchie.github.io'",'false'),{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'}})
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(url.pathname.startsWith(API))e.respondWith(answer(e.request).catch(error=>no(500,'The preview stumbled: '+error.message)));
  else if(url.origin===here.origin&&url.pathname===here.pathname+'mock-control')e.respondWith(control(url));
  else if(url.origin===here.origin&&url.pathname.endsWith('/river-explorer/photo-api.js'))e.respondWith(openUp(e.request))
});
