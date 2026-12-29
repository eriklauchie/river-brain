/* US-131 and the Gerald R. Ford Freeway.
   Centerlines follow the OpenStreetMap road fragments in city.js and blocks.js.
   Transitions at tile edges have been interpolated. The crossings are based on the supplied
   aerial and MDOT SPR-1704, pp. 140, 142, 143 and 153. Heights, pier intervals,
   vehicles and lane treatments are visual estimates for this miniature. */
(function(){
'use strict';
const min=Math.min,max=Math.max,dist=Math.hypot,mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a,b)=>max(a,min(x,b));
window.elevatedRoad=r=>r.w===26;
let routes,allSegments,grid;
const nearby=(x,z)=>grid.get((Math.floor(x/42)+20)*100+Math.floor(z/42))||[];
function level(v,table){
  for(let j=1;j<table.length;j++){
    let [a,h]=table[j-1],[b,k]=table[j];
    if(v<=b)return mix(h,k,clamp((v-a)/(b-a),0,1));
  }
  return table[table.length-1][1]
}
function build(){
  let roads=window.cityData.roads;
  const NW=[[-100,22],[-13,22],[92,24],[152,24],[243,22],[368,20.8],[421,22.1],[516,24.7],[652,26],[878,25.7],[1100,26],[1236,27],[1350,29]];
  const SW=[[-100,25],[-28,32.3],[18,31],[106,25.1],[175,24.5],[246,26],[330,31.7],[383,32.6],[451,28.6],[550,25.5],[706,26],[878,25.7],[1100,26],[1236,27],[1350,29]];
  const EW=[[-564,21],[-420,19],[-335,16.2],[-183,16],[-151,16.3],[-106,20],[-39,25.7],[100,26],[223,24],[300,21.5],[406,18.4],[505,17.7],[564,17]];
  const WE=[[-564,21],[-430,24],[-366,28.5],[-291,34.1],[-158,34.1],[-71,29.4],[-20,26],[103,26],[220,24.5],[316,21.5],[405,18.4],[500,17.7],[564,17]];
  routes=[];allSegments=[];
  const road=(name,width,lanes,plan,profile,offset=0)=>{
    let nodes=[];
    for(let part of plan){
      const list=Array.isArray(part)?[part]:roads[part]?.p||[];
      for(let [x,z] of list){
        if(!nodes.length||dist(x-nodes.at(-1)[0],z-nodes.at(-1)[1])>.08)nodes.push([x,z]);
      }
    }
    // Match the river model's bank offset without breaking the deck across the channel.
    let raw=[];
    nodes.forEach(([x,z],j)=>{
      if(j&&name.startsWith('I-196')){
        const [u,v]=nodes[j-1],n=Math.ceil(dist(x-u,z-v)/24);
        for(let l=1;l<n;l++){
          let X=mix(u,x,l/n),Z=mix(v,z,l/n);
          raw.push([X+clamp((X-37)*.45,-36,36),profile(X,Z)+offset,Z]);
        }
      }
      raw.push([x+clamp((x-37)*.45,-36,36),profile(x,z)+offset,z]);
    });
    // Insert stations in long straight spans and round the short corners at ramp entries.
    let dense=[raw[0]];
    for(let j=1;j<raw.length;j++){
      let a=raw[j-1],b=raw[j],n=Math.ceil(dist(a[0]-b[0],a[2]-b[2])/13.5);
      for(let i=1;i<=n;i++)dense.push(a.map((v,k)=>mix(v,b[k],i/n)))
    }
    let smooth=[dense[0]];
    for(let j=1;j<dense.length-1;j++){
      const a=dense[j-1],b=dense[j],c=dense[j+1];
      const la=dist(a[0]-b[0],a[2]-b[2]),lc=dist(c[0]-b[0],c[2]-b[2]);
      const t=min(la,lc)*.25;
      let start=b.map((v,k)=>mix(v,a[k],t/la)),end=b.map((v,k)=>mix(v,c[k],t/lc));
      const bend=Math.abs((b[0]-a[0])*(c[2]-b[2])-(b[2]-a[2])*(c[0]-b[0]))/(la*lc);
      if(bend>.075)smooth.push(start);
      smooth.push(b.map((v,k)=>(2*v+start[k]+end[k])*.25));
      if(bend>.075)smooth.push(end);
    }
    smooth.push(dense.at(-1));
    const points=smooth,stations=[0];
    let length=0;
    for(let j=1;j<points.length;j++){
      let [x,y,z]=points[j-1],[X,Y,Z]=points[j],dx=X-x,dz=Z-z,sq=dx*dx+dz*dz;
      length+=Math.sqrt(sq);stations.push(length);
      allSegments.push({name,x,y,z,dx,dz,dy:Y-y,sq,r:width*.5});
    }
    routes.push({name,width,lanes,points,stations,length});
  };
  // Both directions move independently through the two crossovers.
  road('US-131 south',15.9,3,[[-232,-98],[-231,-88],[-225,-61],[-219,-40],[-216,-32],[-202,4],[-192,31],[-181,62],[-175,81],[-172,94],[-169,110],[-166,125],81,80,227,219,6,134,95,96,132,104,99,114,234,158,236,[-284,1237],[-271,1277],[-253,1317],[-239,1344]],(x,z)=>level(z,SW));
  road('US-131 north',15.9,3,[160,237,233,159,196,111,112,225,221,103,209,226,82,222,75,71,[-236,92],[-232,64],[-222,18],[-200,-98]],(x,z)=>level(z,NW));
  road('I-196 east',16.8,3,[[-561,130],[-535,131],[-510,131],[-496,132],[-482,132],[-471,132],[-435,134],[-416,135],[-409,136],[-383,139],73,199,69,211,213,198,214,62,205,[512,314],[560,318]],(x,z)=>level(x,EW));
  road('I-196 west',16.8,3,[[560,299],[466,289],[444.3,285.5],206,65,183,184,224,208,223,63,[-374,120],[-406,116],[-416,115],[-464,112],[-519,110],[-561,109]],(x,z)=>level(x,WE));
  // Stack at the west end of the river bridge.
  road('North to west',7.55,1,[72,78,84],(x,z)=>level(z,[[119,28.5],[159,29.3],[196,30.9],[252,30.6],[324,27.5],[373,24.1],[400,23.6],[452,22.9],[475,23.5]]),.07);
  road('West to south',7.35,1,[5,216,11,200,215],(x,z)=>level(x,[[-268,29.5],[-242,33.1],[-224,35.6],[-176,35.6],[-108,33.8],[-60,29.7],[-5,26]]),.11);
  road('South to east',7.25,1,[[-221,-98],[-219,-85],[-208,-45],197,201,228],(x,z)=>level(x,[[-221,28],[-206,31.5],[-169,26.7],[-136,19.4],[-104,18.7],[-85,20.5],[-39,25.7]]),.08);
  road('North to east',7.35,1,[[-246.2,561.5],[-236.8,545],136,77,202,204],(x,z)=>level(z,[[208,25.7],[220,22.5],[240,19.5],[303,16.4],[361,15.1],[416,16.4],[488,21.5],[550,25.4]]),.12);
  road('East to south',7.55,1,[[-409,136],[-390,142],[-380,145],[-363,149],131,135],(x,z)=>level(z,[[135,18.8],[151,16.5],[234,16],[302,19],[344,22],[393,26.1],[439,29.3]]),.15);
  road('West to north',7.3,1,[220,7,[-138,100],[-142,92],[-148,78],[-173,17],[-184,-9],[-187,-18],[-190,-30],[-192,-42],[-193,-52],[-193,-64],[-192,-84],[-191,-98]],(x,z)=>level(z,[[-92,22],[-23,21.7],[89,21.5],[158,23.4],[197,26]]),.12);
  road('South to west',7.2,1,[[-249,-98],[-250,-80],[-255,-2],[-257,32],[-259,41],[-260,50],[-263,58],[-265,65],[-269,72],[-274,80],[-278,85],[-284,91],[-292,98],[-299,103],[-314,110],[-329,115],[-337,116],[-345,116],[-361,116],[-375,115],[-389,114],[-402,114],[-416,115]],(x,z)=>level(x,[[-428,24],[-375,27.5],[-335,26.6],[-307,23],[-268,24.7],[-251,28.2]]),.05);
  road('East to north',7.2,1,[[-409,136],[-391,135],[-383,135],[-376,135],[-354,137],[-344,137],[-335,138],[-323,137],[-316,136],[-308,134],[-297,130],[-285,122],[-275,115],[-266,106],[-262,101],[-257,94],[-252,85],[-248,71],[-245,57],[-241,41],[-229,-21],[-215,-98]],(x,z)=>level(x,[[-427,19.4],[-365,18],[-312,16.5],[-270,18.5],[-213,22]]),.07);
  // Pearl Street ramps return to street grade.
  road('Pearl south exit',7.5,1,[3],(x,z)=>level(z,[[530,26],[618,23],[725,14],[785,9.4],[816,8.13]]),.06);
  road('Pearl north entry',7.5,1,[4,10],(x,z)=>level(z,[[575,25],[657,21],[772,12.6],[810,9.6],[839,8.11]]),.06);
  road('Pearl south entry',7.5,1,[12,235,116],(x,z)=>level(z,[[862,8.12],[931,10.8],[1077,22.1],[1165,26.5]]),.09);
  road('Pearl north exit',7.5,1,[232,9,117],(x,z)=>level(z,[[869,8.13],[922,10.9],[1028,19.8],[1075,24.2],[1103,26]]),.07);
  // Downtown exits at the east edge. Lower ramps meet the cross streets under I-196.
  road('East exit',7.4,1,[212,8,147,127],(x,z)=>level(x,[[189,24.5],[246,20.1],[320,13.2],[386,8.8],[414,8.18]]),.06);
  road('Ottawa slip',6.8,1,[88],(x,z)=>level(x,[[316,13.7],[365,10.9],[401,8.36]]),.12);
  road('Division north',6.9,1,[[414,375],[418,347],[421,310],[420,278],[420,212],[424,193],[430,180],[444,165],[463,155],[481,151],[500,154],[517,161],[531,173],[541,187],[554,220],[561,238]],(x,z)=>max(8.18,8.18+(x-420)*.049),.04);
  road('Division entry',7.2,1,[2,83],(x,z)=>level(z,[[314,17.65],[331,16.3],[379,12.2],[416,9.3],[443,8.14]]),.07);
  road('West exit',7.2,1,[67,64,0],(x,z)=>level(x,[[318,21.5],[379,18.9],[429,16.8],[491,8.08]]),.06);
  grid=new Map();
  for(let seg of allSegments){
    const x1=Math.floor((seg.x+min(0,seg.dx)-26)/42),x2=Math.floor((seg.x+max(0,seg.dx)+26)/42);
    const z1=Math.floor((seg.z+min(0,seg.dz)-26)/42),z2=Math.floor((seg.z+max(0,seg.dz)+26)/42);
    for(let i=x1;i<=x2;i++)for(let j=z1;j<=z2;j++){
      const key=(i+20)*100+j;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(seg)
    }
  }
}
window.viaductPaths=()=>{if(!routes)build();return routes};
function distanceAlong(s,x,z,r){
  let dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)/s.sq,0,1);
  return (dx-t*s.dx)**2+(dz-t*s.dz)**2<=(s.r+r)**2?t:-1;
}
window.nearViaduct=(x,z,r=0)=>{
  if(!routes)build();
  if(z>401&&(x> -200||x< -403))return false;
  return (r>16?allSegments:nearby(x,z)).some(s=>distanceAlong(s,x,z,r)>=0)
};
window.makeViaduct=function({box,beam,ball,glow,river,scene}){
  const list=window.viaductPaths(),T=window.THREE,solid=!!(T&&scene),vertices=[],colors=[],shades=new Map();
  let seed=47;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  const color=['#ebe6dc','#252f3c','#778590','#3e536c','#b34733','#e5d19a','#a9b3bc','#f9f4e6','#464b51'];
  function quad(a,b,c,d,k){
    if(!solid)return;
    if(!shades.has(k))shades.set(k,new T.Color(k).toArray());
    const clr=shades.get(k);
    vertices.push(...a,...b,...c,...c,...d,...a);
    colors.push(...clr,...clr,...clr,...clr,...clr,...clr);
  }
  function blocked(rd,x,y,z){
    if(rd.lanes>1&&rd.name.startsWith('US-131')&&[431,535,867,1235].some(a=>Math.abs(a-z)<17))return true;
    if(rd.lanes>1&&rd.name.startsWith('I-196')&&[-552,-421,-337,-108,268,446,555].some(a=>Math.abs(a-x)<10))return true;
    return nearby(x,z).some(seg=>{
      if(seg.name===rd.name)return false;
      let t=distanceAlong(seg,x,z,4.1);
      return t>=0&&seg.y+seg.dy*t<y-2
    });
  }
  function car(a,side,truck){
    const rot=-Math.atan2(a.tz,a.tx),w=truck?2.9:2.28,l=truck?12.4:5.2;
    const body=color[Math.floor(random()*color.length)];
    const put=(u,v,h,x,y,z,c)=>box(a.x+a.tx*u-a.tz*v,a.y+h,a.z+a.tz*u+a.tx*v,x,y,z,c,rot);
    put(0,side,.45,l*.85,.79,w*.96,'#283039');
    if(truck){
      put(-1.9,side,2.36,8.65,3.1,w,'#e1dfd9');
      put(4.6,side,1.65,3.2,2,w,body);
      put(4.75,side,2.6,2.03,1,w*.94,'#354a58');
      put(4.57,side,3.05,2.29,.3,w*.95,body);
    }else{
      put(0,side,1,l,1.01,w,body);
      put(-.27,side,1.7,l*.57,.79,w*.9,'#263c4a');
      put(-.28,side,2.07,l*.41,.21,w*.84,body);
    }
    put(l*.5,side,.84,.18,.33,w*.86,'#fff2c1');
    put(-l*.5,side,1.02,.17,.35,w*.78,'#c94132');
    if(random()>.55)glow(a.x+a.tx*l*.52-a.tz*side,a.y+1,a.z+a.tz*l*.52+a.tx*side,5.7,'#ffecaf')
  }
  for(const rd of list){
    const {width,points,stations,lanes,length,name}=rd,main=lanes>1,half=width*.5;
    const frames=points.map(([x,y,z],i)=>{
      const A=points[max(0,i-1)],B=points[min(i+1,points.length-1)];
      let x1=x-A[0],z1=z-A[2],x2=B[0]-x,z2=B[2]-z,l1=dist(x1,z1)||1,l2=dist(x2,z2)||1;
      const u=x1/l1+x2/l2,v=z1/l1+z2/l2,n=dist(u,v)||1;
      return {x,y,z,tx:u/n,tz:v/n,d:stations[i]}
    });
    const P=(a,side,h=0)=>[a.x-a.tz*side,a.y+h,a.z+a.tx*side];
    function at(d){
      let k=1;while(k<frames.length-1&&frames[k].d<d)k++;
      const a=frames[k-1],b=frames[k],t=clamp((d-a.d)/(b.d-a.d),0,1);
      const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t),tx=mix(a.tx,b.tx,t),tz=mix(a.tz,b.tz,t),n=dist(tx,tz)||1;
      return {x,y,z,tx:tx/n,tz:tz/n,d}
    }
    function stripe(a,b,start,end,dy,c){
      quad(P(a,start,dy),P(a,end,dy),P(b,end,dy),P(b,start,dy),c)
    }
    function sidewall(a,b,dd,low,high,c){
      quad(P(a,dd,low),P(b,dd,low),P(b,dd,high),P(a,dd,high),c)
    }
    function merging(a,s){
      const p=P(a,s*(half-.3));
      return nearby(p[0],p[2]).some(seg=>{
        if(seg.name===name)return false;
        let t=distanceAlong(seg,p[0],p[2],.66);
        return t>=0&&Math.abs(seg.y+seg.dy*t-a.y)<2.42
      })
    }
    const surface=main?'#a5a299':'#97958d',beamC='#565f61',line='#f8f6e9',kerb='#cfcbbd';
    for(let j=1;j<frames.length;j++){
      const a=frames[j-1],b=frames[j],len=b.d-a.d;
      if(solid){
        stripe(a,b,-half,half,0,surface);
        stripe(a,b,-half,half,-1.52,'#62666a');
        if(main)stripe(a,b,-half*.76,half*.76,.023,'#96958e');
        for(let s of [-1,1]){
          const edge=s*half,offset=s*(half-1.33),girder=edge-s*1.23;
          sidewall(a,b,edge,-1.52,0,'#b3af9f');
          if(min(a.y,b.y)>11){
            sidewall(a,b,girder,-3.33,-1.5,beamC);
            stripe(a,b,girder-.54,girder+.54,-3.3,beamC);
          }
          if(min(a.y,b.y)>9.7&&!merging(a,s)&&!merging(b,s)){
            sidewall(a,b,edge,-.1,1.35,'#aba897');
            sidewall(a,b,edge-s*.62,0,1.35,'#aaa897');
            stripe(a,b,edge-s*.62,edge,1.35,kerb);
            stripe(a,b,offset-.2,offset+.2,.073,s<0?'#e9be59':line)
          }
        }
      }else{
        let ang=-Math.atan2(b.z-a.z,b.x-a.x);
        box((a.x+b.x)*.5,(a.y+b.y)*.5-.86,(a.z+b.z)*.5,len+.35,1.72,width,surface,ang);
        for(let s of [-1,1])beam(P(a,s*(half-.35),.64),P(b,s*(half-.35),.64),.77,kerb)
      }
    }
    if(main)for(let d=4.2;d<length-2;d+=10.5){
        let a=at(d),b=at(d+3.87);
        for(let side of [-2.02,2.02]){
          if(solid)stripe(a,b,side-.155,side+.155,.088,line);
          else beam(P(a,side,.15),P(b,side,.15),.28,line);
        }
    }
    // Hammerhead caps, bearings and twin stems over the river. Keep piers
    // clear of crossing decks and the east/west city streets below US-131.
    const period=main?47:41;
    for(let d=main?21:34;d<length-9;d+=period){
      let a=at(d);
      if(a.y<13.8)continue;
      if(blocked(rd,a.x,a.y,a.z)){
         const q=[d+9,d-10,d+16,d-16].map(at).find(p=>p.y>14&&!blocked(rd,p.x,p.y,p.z));
         if(!q)continue;
         a=q
      }
      const {x,y,z,tx,tz}=a,rot=-Math.atan2(tz,tx);
      const r=river(z),water=Math.abs(x-r.x)<r.w*.5;
      const floor=water?-.8:7.85;
      const girder=y-3.2;
      box(x,girder-1.18,z,3.33,2.54,width*.96,'#aea998',rot);
      for(let n of (main?[-1,1]:[0])){
        const off=n*width*.251,[u,_,v]=P(a,off);
        const h=girder-2.26-floor;
        if(h<.12)continue;
        box(u,floor+h*.5,v,3.45,h,main?3.36:3.01,'#a19c8d',rot);
        box(u,girder-2.8,v,3.59,1.82,main?5.28:4.24,'#aba99e',rot);
        box(u,floor+.81,v,4.73,1.9,main?4.56:4.15,'#85867d',rot);
      }
    }
    if(main){
      // Lane-direction gantries and cantilever luminaires.
      for(let d=55;d<length-14;d+=89){
        const a=at(d),p=P(a,half-.45,.33),q=P(a,half-.45,10),tip=P(a,half-3.65,10.9);
        if(merging(a,1)||nearby(p[0],p[2]).some(seg=>{
          if(seg.name===name)return false;let t=distanceAlong(seg,p[0],p[2],4);
          return t>=0&&seg.y+seg.dy*t>a.y+1&&seg.y+seg.dy*t<a.y+15
        }))continue;
        beam(p,q,.35,beamC);beam(q,tip,.35,beamC);
        box(tip[0],tip[1],tip[2],1.1,.4,1.9,'#fff0d0',-Math.atan2(a.tz,a.tx));
        glow(tip[0],tip[1]-.27,tip[2],10,'#ffcb74')
      }
      for(let d of (name.startsWith('US-131')?[length*.53,length*.8]:[length*.64])){
        let a=at(d),ang=-Math.atan2(a.tz,a.tx);
        for(let s of [-1,1])beam(P(a,s*(half-.4),.4),P(a,s*(half-.4),8.6),.49,beamC);
        beam(P(a,half,8.6),P(a,-half,8.6),.74,'#858e8c');
        for(let s of [-1,1]){
          let [x,y,z]=P(a,s*3.7,8.52);
          box(x,y,z,.54,3.4,6.88,'#195c55',ang);
          box(x-.3*a.tx,y+.35,z-.3*a.tz,.09,.26,4.56,'#cfebe0',ang);
          box(x-.3*a.tx,y-.43,z-.3*a.tz,.09,.3,2.72,'#cfebe0',ang)
        }
      }
    }
    for(let d=19+random()*27;d<length-21;d+=(main?23:80)+random()*(main?48:84)){
      let a=at(d),s=main?(Math.floor(random()*3)-1)*4.04:0;
      if(main||!merging(a,1)&&!merging(a,-1))car(a,s,main&&random()<.1);
    }
  }
  if(solid){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    m.name='Downtown freeway decks';m.castShadow=m.receiveShadow=true;scene.add(m)
  }
};
})();
