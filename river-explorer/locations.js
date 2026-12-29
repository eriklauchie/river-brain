/* Photo feed integration. The source can be replaced on the host with a read-only Content Map export. */
window.riverContent={
 feed:'./photos.json',
 mediaOrigins:[], // Exact, publisher-approved https origins only. Same-origin works by default.
 valid(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&x>=-90.6&&x<=-82.05&&y>=41.55&&y<=48.4},
 media(v){
   if(typeof v!=='string'||!v.trim())return '';
   if(/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/i.test(v)&&v.length<4000000)return v;
   try{const u=new URL(v,document.baseURI);return u.origin===location.origin||u.protocol==='https:'&&this.mediaOrigins.includes(u.origin)?u.href:''}catch{return ''}
 },
 parse(raw){
   const items=Array.isArray(raw)?raw:raw?.features||raw?.photos||raw?.items;
   if(!Array.isArray(items))throw Error('Choose a photo list or a GeoJSON point collection.');
   const result=[];
   for(const item of items){
     if(!item||item.geometry&&item.geometry.type!=='Point')continue;
     const p=item.properties||item,[x,y]=item.geometry?.coordinates||[p.lng??p.longitude??p.lon,p.lat??p.latitude];
     if(!this.valid(+x,+y))continue;
     const image=this.media(p.image||p.src||p.photoUrl||p.thumbnail||p.thumb);
     const thumb=this.media(p.thumb||p.thumbnail)||image;
     let link='';try{const u=new URL(p.link||p.url);if(u.protocol==='https:'&&!u.username&&!u.password)link=u.href}catch{}
     const capturedAt=String(p.capturedAt||p.date||p.taken_at||'').slice(0,35);
     const title=String(p.title||p.name||p.caption||'River photograph').slice(0,120);
     const id=String(p.id||item.id||[x,y,title,capturedAt].join('/')).slice(0,200);
     result.push({matches:(Array.isArray(p.matches)?p.matches:[p.match]).slice(0,30).map(x=>window.riverCompare?.valid(x)).filter(Boolean),shootDate:p.shootDate===true,lng:+x,lat:+y,title,id,capturedAt,thumb,image,link,collection:String(p.collection||'').slice(0,60),source:String(p.source||'Content map').slice(0,50)})
   }
   return result
 },
 geo(rows){
   return {type:'FeatureCollection',features:rows.map(({lng,lat,thumb,local,...properties})=>({type:'Feature',properties,geometry:{type:'Point',coordinates:[lng,lat]}}))}
 },
 // Parse camera metadata in memory. No original camera file leaves the browser.
 camera(buffer){
   let view=new DataView(buffer),bytes=new Uint8Array(buffer),base=0;
   const ascii=(i,n)=>new TextDecoder('latin1').decode(bytes.subarray(i,i+n));
   const header=ascii(0,Math.min(bytes.length,210000));
   const read=k=>header.match(new RegExp(':'+k+'="([^"]+)"'))?.[1];
   const entry={lng:+read('GpsLongitude'),lat:+read('GpsLatitude'),capturedAt:read('CreateDate')||''};
   try{
     if(view.getUint16(0)===0xffd8){base=header.indexOf('Exif\x00\x00');if(base<0)return entry;base+=6}
     const le=ascii(base,2)==='II',u16=i=>view.getUint16(i,le),u32=i=>view.getUint32(i,le);
     if(u16(base+2)!==42)return entry;
     function dir(i){
       let map={};if(!i)return map;
       const n=Math.min(u16(base+i),600);
       for(let j=0,p=base+i+2;j<n;j++,p+=12){
         let type=u16(p+2),len=u32(p+4),size=[0,1,1,2,4,8,1,1,2,4,8][type]||0;
         let pos=len*size<=4?p+8:base+u32(p+8);
         const id=u16(p);
         if(type===2&&len<70)map[id]=ascii(pos,len).split('\x00')[0];
         if(type===4&&len===1)map[id]=u32(pos);
         if(type===5&&len===3)map[id]=[0,8,16].map(d=>u32(pos+d)/u32(pos+d+4))
       }return map
     }
     const ifd=dir(u32(base+4)),gps=dir(ifd[34853]),exif=dir(ifd[34665]);
     const deg=([a,b,c],ref)=>(a+b/60+c/3600)*(['S','W'].includes(ref)?-1:1);
     if(gps[2]&&gps[4]&&!Number.isFinite(entry.lng)){entry.lat=deg(gps[2],gps[1]);entry.lng=deg(gps[4],gps[3])}
     let dt=exif[36867]||ifd[306];if(dt&&!entry.capturedAt)entry.capturedAt=dt.replace(/^(\d{4}):(\d{2}):(\d{2}) /,'$1-$2-$3T')
   }catch{}
   return entry
 },
 async photo(f){
   const buffer=await f.slice(0,5*1024*1024).arrayBuffer(),geo=this.camera(buffer);
   let file=f;
   if(/\.dng$/i.test(f.name)){
     const bytes=new Uint8Array(buffer);let longest=0;
     for(let i=0;i<bytes.length-3;i++){
       if(bytes[i]!==255||bytes[i+1]!==216||bytes[i+2]!==255)continue;
       let end=i+3;while(end<bytes.length-1&&(bytes[end]!==255||bytes[end+1]!==217))end++;
       if(end<bytes.length-1&&end-i>longest){longest=end-i;file=new Blob([bytes.slice(i,end+2)],{type:'image/jpeg'})}
       i=end+1
     }
   }
   const img=new Image(),url=URL.createObjectURL(file);let src;
   try{
     img.src=url;await img.decode();
     const c=document.createElement('canvas'),ratio=Math.min(1,1100/Math.max(img.naturalWidth,img.naturalHeight));
     c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));
     c.getContext('2d').drawImage(img,0,0,c.width,c.height);src=c.toDataURL('image/jpeg',.83)
   }finally{URL.revokeObjectURL(url)}
   return {...geo,id:'local/'+f.name+'/'+f.size+'/'+f.lastModified,title:f.name.replace(/\.[^.]+$/,''),source:'Camera GPS',image:src,thumb:src,local:true}
 }
};
