/* The published photo list: photos.json, or a read-only list the host puts in its place.
   Photos the team adds come from riverPhotos in photo-api.js. */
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
     result.push({matches:(Array.isArray(p.matches)?p.matches:[p.match]).slice(0,30).map(x=>window.riverCompare?.valid(x)).filter(Boolean),shootDate:p.shootDate===true,lng:+x,lat:+y,title,id,capturedAt,thumb,image,link,collection:String(p.collection||'').slice(0,60)})
   }
   return result
 }
};
