/* Reads where, when and which way up from the original photo file, in the browser.
   No page code in here, so node can test it: see scripts/test-photo-meta.mjs.

   photoMeta.read(file) never throws. It answers
   { type, lat, lng, heading, capturedAt, dateFrom, orientation, width, height, previews, bytesRead }
     type         'jpeg' 'heic' 'png' 'webp' 'tiff' (DNG too) 'avif' or '' for anything else
     lat, lng     numbers, or null when the file has none or they are broken
     heading      degrees the camera faced, or null
     capturedAt   camera local time "2026-07-03T14:05:00", a day "2026-07-03", or ''
     width,height the size once the picture is turned the right way up
     orientation  how an embedded preview has to be turned (EXIF 1 to 8)
     previews     JPEGs inside the file, largest first: { at, size } in the file, or { bytes }
   Every offset and length in a photo file can be wrong or hostile, so each walk moves
   forward, has a cap on its steps, and the file reader has a cap on its bytes. */
(root=>{
'use strict';
const STEP=32768,READ_CAP=48*1024*1024,BLOCK_CAP=8*1024*1024,TEXT_CAP=1024*1024;
const none=new Uint8Array(0);
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const text=(b,from=0,to=b.length)=>{let s='';for(let i=from;i<Math.min(to,b.length);i++)s+=String.fromCharCode(b[i]);return s};
const long=b=>new TextDecoder('latin1').decode(b);

/* A window onto the file. get() gives fewer bytes at the end of the file and none past it. */
function reader(file){
 let start=0,held=none,used=0;
 return {
  size:Number(file?.size)||0,
  get used(){return used},
  async get(at,length){
   if(!Number.isSafeInteger(at)||at<0||!(length>0)||at>=this.size)return none;
   length=Math.min(Math.floor(length),BLOCK_CAP,this.size-at);
   if(at<start||at+length>start+held.length){
    const want=Math.min(Math.max(length,STEP),this.size-at);
    if(used+want>READ_CAP)throw Error('Read enough');
    used+=want;
    held=new Uint8Array(await file.slice(at,at+want).arrayBuffer());start=at
   }
   return held.subarray(at-start,at-start+length)
  }
 }
}
/* The same get() over bytes already in memory. */
const block=bytes=>({size:bytes.length,async get(at,length){return at>=0&&length>0?bytes.subarray(at,at+length):none}});

/* Dates and coordinates */
function day(y,m,d){
 if(y<1800||y>2200||m<1||m>12||d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate())return '';
 return [String(y).padStart(4,'0'),String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
}
function moment(value){
 const p=/^\s*(\d{4})[:\-\/.](\d{1,2})[:\-\/.](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(String(value||''));
 if(!p)return '';
 const date=day(+p[1],+p[2],+p[3]);
 if(!date||p[4]===undefined||+p[4]>23||+p[5]>59||+(p[6]||0)>60)return date;
 return date+'T'+[p[4],p[5],String(Math.min(59,+(p[6]||0)))].map(v=>v.padStart(2,'0')).join(':')
}
/* GPS time is UTC. The river is in Michigan, so show it as the clock there. */
function fromUTC(date,clock){
 if(!date||!clock)return date;
 try{
  const at=new Date(date+'T00:00:00Z');at.setUTCSeconds(clock[0]*3600+clock[1]*60+Math.floor(clock[2]));
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(at).map(q=>[q.type,q.value]));
  return moment(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second)
 }catch{return date}
}
const ratio=(v,first)=>typeof v==='number'?v:!v?NaN:v[1]?v[0]/v[1]:v[0]===0&&!first?0:NaN;
function degrees(list,ref,limit){
 if(!Array.isArray(list)||!list.length)return NaN;
 const d=ratio(list[0],true),m=list.length>1?ratio(list[1]):0,s=list.length>2?ratio(list[2]):0;
 if(![d,m,s].every(Number.isFinite)||m<0||s<0||m>60||s>60)return NaN;
 const value=Math.abs(d)+m/60+s/3600,side=String(ref||'').trim().charAt(0).toUpperCase();
 return value>limit?NaN:side==='S'||side==='W'||!side&&d<0?-value:value
}
function place(out,lat,lng){
 if(out.lat!==null||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return;
 if(Math.abs(lat)<1e-6&&Math.abs(lng)<1e-6)return;
 out.lat=lat;out.lng=lng
}
function face(out,v){if(out.heading===null&&Number.isFinite(v)&&v>=0&&v<=360)out.heading=Math.round(v%360*10)/10}

/* TIFF: the inside of every EXIF block, and the whole of a DNG */
const SIZES=[0,1,1,2,4,8,1,1,2,4,8,4,8,4];
async function tiff(src,base,out,whole){
 const head=await src.get(base,8);
 if(head.length<8)return false;
 const le=head[0]===0x49&&head[1]===0x49;
 if(!le&&!(head[0]===0x4d&&head[1]===0x4d)||view(head).getUint16(2,le)!==42)return false;
 const seen=new Set();
 async function dir(at){
  if(!(at>=8)||seen.has(at)||seen.size>=40)return null;
  seen.add(at);
  const count=await src.get(base+at,2);if(count.length<2)return null;
  const n=Math.min(view(count).getUint16(0,le),1000),raw=await src.get(base+at+2,n*12+4),v=view(raw),tags=new Map();
  for(let i=0;(i+1)*12<=raw.length&&i<n;i++){
   const id=v.getUint16(i*12,le);
   if(!tags.has(id))tags.set(id,{type:v.getUint16(i*12+2,le),count:v.getUint32(i*12+4,le),at:base+at+2+i*12+8})
  }
  return {tags,next:raw.length>=n*12+4?v.getUint32(n*12,le):0}
 }
 async function bytes(entry,cap){
  const size=(SIZES[entry.type]||0)*entry.count;
  if(!size||size>cap)return none;
  if(size<=4)return src.get(entry.at,size);
  const where=await src.get(entry.at,4);
  return where.length<4?none:src.get(base+view(where).getUint32(0,le),size)
 }
 async function values(map,id,cap=65536){
  const entry=map?.tags.get(id);if(!entry)return null;
  const b=await bytes(entry,cap),size=SIZES[entry.type],v=view(b);
  if(!b.length)return null;
  if(entry.type===2)return text(b).split('\0')[0];
  if(b.length<size*entry.count)return null;
  if(entry.type===1||entry.type===6||entry.type===7)return b;
  return Array.from({length:entry.count},(_,i)=>{
   const p=i*size;
   switch(entry.type){
    case 3:return v.getUint16(p,le);case 8:return v.getInt16(p,le);
    case 4:case 13:return v.getUint32(p,le);case 9:return v.getInt32(p,le);
    case 5:return [v.getUint32(p,le),v.getUint32(p+4,le)];case 10:return [v.getInt32(p,le),v.getInt32(p+4,le)];
    case 11:return v.getFloat32(p,le);default:return v.getFloat64(p,le)
   }
  })
 }
 const one=async(map,id)=>{const v=await values(map,id);return v&&typeof v!=='string'?Number(v[0]):NaN};
 /* One damaged entry must not cost the others, so each part is read on its own. */
 const part=async work=>{try{await work()}catch(error){if(error.message==='Read enough')throw error}};

 const first=await dir(view(head).getUint32(4,le));if(!first)return true;
 await part(async()=>{const v=await one(first,0x0112);if(!out.orientation&&v>=1&&v<=8)out.orientation=v});
 await part(async()=>{out.dates.modified||=moment(await values(first,0x0132))});
 await part(async()=>{
  const exif=await dir(await one(first,0x8769));if(!exif)return;
  out.dates.original||=moment(await values(exif,0x9003));
  out.dates.digitized||=moment(await values(exif,0x9004))
 });
 await part(async()=>{
  const gps=await dir(await one(first,0x8825));if(!gps)return;
  place(out,degrees(await values(gps,2),await values(gps,1),90),degrees(await values(gps,4),await values(gps,3),180));
  const faced=await values(gps,17);face(out,faced?ratio(faced[0],true):NaN);
  const date=moment(await values(gps,29)).slice(0,10),clock=(await values(gps,7)||[]);
  const time=Array.from(clock,v=>ratio(v));
  out.dates.gps||=fromUTC(date,time.length===3&&time.every(Number.isFinite)&&time[0]<24&&time[1]<60&&time[2]<61?time:null)
 });
 await part(async()=>{const packet=await values(first,0x02bc,TEXT_CAP);if(packet)xmp(typeof packet==='string'?packet:long(packet),out)});

 /* Other pictures in the file: the previews a DNG carries, the small one behind an EXIF block. */
 const queue=[first];
 await part(async()=>{for(const at of (await values(first,0x014a))||[])if(queue.length<16){const d=await dir(at);if(d)queue.push(d)}});
 await part(async()=>{for(let next=first.next,i=0;next&&i<8;i++){const d=await dir(next);if(!d)break;queue.push(d);next=d.next}});
 for(const map of queue)await part(async()=>{
  const w=await one(map,0x0100),h=await one(map,0x0101),kind=await one(map,0x0106),packed=await one(map,0x0103);
  if(whole&&w>0&&h>0&&w*h>(out.width||0)*(out.height||0)){out.width=w;out.height=h}
  let at=await one(map,0x0201),size=await one(map,0x0202);
  if(!(size>0)&&(packed===6||packed===7)&&(kind===2||kind===6)){
   const starts=await values(map,0x0111),lengths=await values(map,0x0117);
   if(starts?.length===1&&lengths?.length===1){at=starts[0];size=lengths[0]}
  }
  if(!(at>0&&size>200)||base+at+size>src.size)return;
  const mark=await src.get(base+at,3);
  if(mark[0]===0xff&&mark[1]===0xd8&&mark[2]===0xff)out.previews.push(whole?{at:base+at,size}:{bytes:(await src.get(base+at,size)).slice(),size})
 });
 return true
}

/* XMP: DJI writes its own position here, Lightroom writes the EXIF one */
function xmp(packet,out){
 const find=name=>(new RegExp('[:\\s]'+name+'\\s*=\\s*["\']([^"\']{1,60})["\']').exec(packet)||new RegExp(':'+name+'>\\s*([^<]{1,60})<').exec(packet))?.[1].trim()||'';
 const number=v=>/^[+-]?\d{1,3}(\.\d+)?$/.test(v)?Number(v):NaN;
 place(out,number(find('GpsLatitude')),number(find('GpsLongitude')||find('GpsLongtitude')));
 const adobe=v=>{const p=/^(\d{1,3}),(\d{1,2}(?:\.\d+)?)(?:,(\d{1,2}(?:\.\d+)?))?([NSEW])$/i.exec(v);return p?degrees([+p[1],+p[2],+(p[3]||0)],p[4],180):NaN};
 place(out,adobe(find('GPSLatitude')),adobe(find('GPSLongitude')));
 const yaw=number(find('GimbalYawDegree'));if(Math.abs(yaw)<=180)face(out,(yaw+360)%360);
 out.dates.packet||=moment(find('DateTimeOriginal')||find('DateCreated')||find('CreateDate'))
}

const EXIF='Exif\0\0',XMP='http://ns.adobe.com/xap/1.0/\0';
const FRAME=m=>m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc;
async function jpeg(src,out){
 for(let at=2,i=0;i<3000;i++){
  let h=await src.get(at,4);
  if(h.length<4)return;
  if(h[0]!==0xff){at++;continue}
  const mark=h[1];
  if(mark===0xff){at++;continue}
  if(mark===0xda||mark===0xd9)return;
  if(mark===0x01||mark>=0xd0&&mark<=0xd8){at+=2;continue}
  const size=h[2]<<8|h[3];if(size<2)return;
  if(mark===0xe1){
   const body=(await src.get(at+4,size-2));
   if(text(body,0,6)===EXIF)await tiff(block(body.slice()),6,out,false);
   else if(text(body,0,29)===XMP)xmp(long(body.subarray(29)),out)
  }else if(FRAME(mark)&&!out.width){
   const f=await src.get(at+5,4);
   if(f.length===4){out.height=f[0]<<8|f[1];out.width=f[2]<<8|f[3]}
  }
  at+=2+size
 }
}

async function png(src,out){
 for(let at=8,i=0;i<200000;i++){
  const h=await src.get(at,8);if(h.length<8)return;
  const size=view(h).getUint32(0),type=text(h,4,8);
  if(type==='IEND'||size>0x7fffffff)return;
  if(type==='IHDR'){const d=await src.get(at+8,8);if(d.length===8){out.width=view(d).getUint32(0);out.height=view(d).getUint32(4)}}
  if(type==='eXIf'&&size<=TEXT_CAP){const body=(await src.get(at+8,size)).slice();await tiff(block(body),text(body,0,6)===EXIF?6:0,out,false)}
  if(type==='iTXt'&&size<=TEXT_CAP){const body=await src.get(at+8,size);if(text(body,0,17)==='XML:com.adobe.xmp')xmp(long(body),out)}
  at+=size+12
 }
}

async function webp(src,out){
 for(let at=12,i=0;i<2000;i++){
  const h=await src.get(at,8);if(h.length<8)return;
  const size=view(h).getUint32(4,true),type=text(h,0,4),body=()=>src.get(at+8,size);
  if(type==='VP8X'){const d=await src.get(at+8,10);if(d.length===10){out.width=1+(d[4]|d[5]<<8|d[6]<<16);out.height=1+(d[7]|d[8]<<8|d[9]<<16)}}
  else if(type==='VP8 '&&!out.width){const d=await src.get(at+8,10);if(d.length===10&&d[3]===0x9d){out.width=(d[6]|d[7]<<8)&0x3fff;out.height=(d[8]|d[9]<<8)&0x3fff}}
  else if(type==='VP8L'&&!out.width){const d=await src.get(at+8,5);if(d.length===5&&d[0]===0x2f){out.width=1+((d[2]&0x3f)<<8|d[1]);out.height=1+((d[4]&15)<<10|d[3]<<2|d[2]>>6)}}
  else if(type==='EXIF'&&size<=TEXT_CAP){const b=(await body()).slice();await tiff(block(b),text(b,0,6)===EXIF?6:0,out,false)}
  else if(type==='XMP '&&size<=TEXT_CAP)xmp(long(await body()),out);
  at+=8+size+(size&1)
 }
}

/* HEIC and HEIF: boxes inside boxes. iinf names the items, iloc says where their bytes are. */
function boxHead(b,at,end){
 if(at+8>end||at+8>b.length)return null;
 const v=view(b);let size=v.getUint32(at),head=8;
 if(size===1){if(at+16>end||at+16>b.length)return null;size=v.getUint32(at+8)*4294967296+v.getUint32(at+12);head=16}
 else if(size===0)size=end-at;
 return size<head?null:{type:text(b,at+4,at+8),start:at+head,end:Math.min(end,at+size),size}
}
function boxes(b,at,end){
 const list=[];
 while(list.length<4096){const box=boxHead(b,at,end);if(!box)break;list.push(box);at+=box.size}
 return list
}
async function heif(src,out){
 for(let at=0,i=0;i<512;i++){
  const head=await src.get(at,16),box=boxHead(head,0,src.size-at);if(!box)return;
  if(box.type==='meta'&&box.size<=BLOCK_CAP){
   const body=(await src.get(at+box.start,box.size-box.start)).slice();
   await items(src,body,out);
   if(out.dates.original||out.lat!==null||out.width)return
  }
  at+=box.size
 }
}
async function items(src,b,out){
 const v=view(b),top=boxes(b,4,b.length),box=(type,list=top)=>list.find(x=>x.type===type);
 const kinds=new Map(),wanted=new Map();
 const names=box('iinf');
 if(names)for(const e of boxes(b,names.start+(b[names.start]?8:6),names.end)){
  if(e.type!=='infe'||e.end-e.start<12)continue;
  const wide=b[e.start]>=3;if(b[e.start]<2)continue;
  const id=wide?v.getUint32(e.start+4):v.getUint16(e.start+4),kind=text(b,e.start+(wide?10:8),e.start+(wide?14:12));
  kinds.set(id,kind);if(kind==='Exif'||kind==='mime'||kind==='jpeg')wanted.set(id,{kind,parts:[]})
 }
 /* iloc: where each item sits. Reading past the box throws, which ends the walk. */
 const loc=box('iloc');
 try{
  if(loc){
   const version=b[loc.start],sizes=[b[loc.start+4]>>4,b[loc.start+4]&15,b[loc.start+5]>>4,version?b[loc.start+5]&15:0];
   let p=loc.start+6,steps=0;
   const read=n=>{if(p+n>loc.end)throw Error('Cut');let r=0;for(let k=0;k<n;k++)r=r*256+b[p+k];p+=n;return r};
   if(sizes.every(n=>n===0||n===4||n===8)){
    for(let n=read(version<2?2:4);n>0;n--){
     const id=read(version<2?2:4),method=version?read(2)&15:0,outside=read(2),base=read(sizes[2]),item=wanted.get(id);
     for(let e=read(2);e>0;e--){
      if(++steps>50000)throw Error('Cut');
      read(sizes[3]);const start=base+read(sizes[0]),length=read(sizes[1]);
      if(item&&!outside&&method<2&&item.parts.length<256)item.parts.push({method,start,length})
     }
    }
   }
  }
 }catch{}
 const idat=box('idat');
 async function data(item){
  const found=[];let total=0;
  for(const {method,start,length} of item.parts){
   let piece;
   if(method===1)piece=idat?b.subarray(idat.start+start,Math.min(idat.end,length?idat.start+start+length:idat.end)):none;
   else piece=(await src.get(start,Math.min(length||TEXT_CAP,TEXT_CAP))).slice();
   total+=piece.length;if(total>TEXT_CAP)break;
   found.push(piece)
  }
  const all=new Uint8Array(found.reduce((n,x)=>n+x.length,0));let p=0;
  for(const x of found){all.set(x,p);p+=x.length}
  return all
 }
 /* Size and turn of the main picture. The turn is a box here, not the EXIF number. */
 try{
  const main=box('pitm'),props=box('iprp'),inside=props?boxes(b,props.start,props.end):[],list=box('ipco',inside),links=box('ipma',inside);
  const id=main?(b[main.start]?v.getUint32(main.start+4):v.getUint16(main.start+4)):-1;
  if(list&&links){
   const all=boxes(b,list.start,list.end),wide=b[links.start]>0,big=b[links.start+3]&1;
   let p=links.start+8;
   for(let n=Math.min(v.getUint32(links.start+4),65536);n>0&&p<links.end;n--){
    const item=wide?v.getUint32(p):v.getUint16(p);p+=wide?4:2;
    const count=b[p++];
    for(let k=0;k<count;k++){
     const index=big?v.getUint16(p)&0x7fff:b[p]&0x7f;p+=big?2:1;
     const prop=item===id&&all[index-1];if(!prop)continue;
     if(prop.type==='ispe'){out.width=v.getUint32(prop.start+4);out.height=v.getUint32(prop.start+8)}
     if(prop.type==='irot')out.orientation=[1,8,3,6][b[prop.start]&3]
    }
   }
  }
 }catch{}
 const turn=out.orientation||1;
 for(const item of wanted.values()){
  try{
   if(item.kind==='jpeg'){
    if(item.parts.length===1&&item.parts[0].method===0&&item.parts[0].length>200)out.previews.push({at:item.parts[0].start,size:item.parts[0].length});
    continue
   }
   const body=await data(item);
   if(item.kind==='mime'){if(/adobe\.com|drone-dji|GPSLatitude/.test(long(body.subarray(0,4000))))xmp(long(body),out);continue}
   if(body.length<12)continue;
   let at=4+view(body).getUint32(0);
   if(!await tiff(block(body),at,out,false)){
    /* A few writers leave the offset wrong. The header itself is easy to spot. */
    for(at=0;at<Math.min(64,body.length-8);at++)if(body[at]===body[at+1]&&(body[at]===0x49&&body[at+2]===42||body[at]===0x4d&&body[at+3]===42)){await tiff(block(body),at,out,false);break}
   }
  }catch(error){if(error.message==='Read enough')throw error}
 }
 out.orientation=turn
}

/* Some drones keep the preview where the directories do not point. Look through the first 5 MB. */
async function scan(src,out){
 const b=(await src.get(0,5*1024*1024));
 for(let i=0;i<b.length-3;){
  if(b[i]!==0xff||b[i+1]!==0xd8||b[i+2]!==0xff){i++;continue}
  let p=i+2,drawn=false;
  for(let n=0;n<400&&p+4<b.length&&b[p]===0xff&&b[p+1]!==0xda;n++){if(b[p+1]>=0xc0&&b[p+1]<=0xc2)drawn=true;p+=2+(b[p+2]<<8|b[p+3])}
  let end=p;while(end<b.length-1&&(b[end]!==0xff||b[end+1]!==0xd9))end++;
  if(drawn&&end<b.length-1)out.previews.push({at:i,size:end+2-i});
  i=Math.max(end,i+3)
 }
}

const HEIF=/^(heic|heix|heim|heis|hevc|hevx|hevm|hevs|mif1|msf1)$/;
function kind(b){
 if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'jpeg';
 if(text(b,0,8)==='\x89PNG\r\n\x1a\n')return 'png';
 if(text(b,0,4)==='RIFF'&&text(b,8,12)==='WEBP')return 'webp';
 if(text(b,0,4)==='II*\0'||text(b,0,4)==='MM\0*')return 'tiff';
 if(text(b,4,8)==='ftyp'){
  const brands=[text(b,8,12)];for(let i=16;i+4<=Math.min(b.length,view(b).getUint32(0),64);i+=4)brands.push(text(b,i,i+4));
  if(brands.some(x=>/^hei[cx]$/.test(x)))return 'heic';
  if(brands.some(x=>/^avi[fs]$/.test(x)))return 'avif';
  if(HEIF.test(brands[0]))return 'heic'
 }
 return ''
}

async function read(file){
 const out={type:'',lat:null,lng:null,heading:null,orientation:0,width:0,height:0,previews:[],dates:{}},src=reader(file);
 try{
  out.type=kind(await src.get(0,64));
  if(out.type==='jpeg')await jpeg(src,out);
  else if(out.type==='png')await png(src,out);
  else if(out.type==='webp')await webp(src,out);
  else if(out.type==='heic'||out.type==='avif')await heif(src,out);
  else if(out.type==='tiff'){await tiff(src,0,out,true);if(!out.previews.length)await scan(src,out)}
 }catch{}
 const d=out.dates,from=['original','digitized','modified','gps','packet'].find(k=>d[k])||'';
 const orientation=out.orientation||1,turned=orientation>4;
 return {
  type:out.type,lat:out.lat,lng:out.lng,heading:out.heading,capturedAt:from?d[from]:'',dateFrom:from,orientation,
  width:turned?out.height:out.width,height:turned?out.width:out.height,
  previews:out.previews.sort((a,b)=>b.size-a.size).slice(0,6),bytesRead:src.used
 }
}
const api={read};
root.photoMeta=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis);
