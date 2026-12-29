/* Expanded Grand Rapids relief · OSM road and footprint coordinates in blocks.js.
   Height, facade, roof, venue and landscape treatments are interpretive.
   One geometry source serves both the GPU renderer and the illustrated fallback. */
window.riverDistricts=(()=>{
'use strict';
const W=960,N=-1392,S=2172,clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const outer=(x,z)=>Math.abs(x)>=598||z<=-100||z>=1348;
const valid=(x,z,r=0)=>Math.abs(x)<W-r&&z>N+r&&z<S-r;
const R=Math.hypot;
const stations=[[-1600,161,152],[-1392,172,165],[-1142,186,178],[-920,159,166],[-710,132,176],[-571,110,169],[-430,88,170],[-249,72,182],[-101,64,211],[0,55,219],[1255,-77,222],[1351,-139,204],[1468,-215,181],[1600,-305,176],[1770,-416,179],[1940,-535,164],[2035,-594,160],[2077,-622,167],[2150,-701,175],[2223,-792,166],[2400,-1134,198]];
function channel(z){
 let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
 let [a,x,w]=stations[i-1],[b,y,v]=stations[i],t=clamp((z-a)/(b-a),0,1);
 return {x:x+t*(y-x),w:w+t*(v-w)}
}
function coord([x,z]){
 // Taper the historic center model's bank offset into the street grid.
 const amt=Math.max(0,Math.min(1,(960-Math.abs(x))/396,(z+1050)/950,(2160-z)/812));
 const center=river(z).x;
 return [x+36*amt*clamp((x-center)/61,-1,1),z]
}
const bank=(z,sign,dx=0)=>{const b=river(z);return b.x+sign*(b.w*.5+dx)};
const distance=(x,z)=>Math.abs(x-river(z).x)-river(z).w*.5;
const span=(v,i,k)=>v+(i-v)*k;
const grid=()=>{const buckets=new Map(),idx=(x,z)=>Math.floor(x/48)*256+Math.floor(z/48);
 return {add(a,b,c,d,v){for(let i=Math.floor(a/48);i<=Math.floor(c/48);i++)for(let j=Math.floor(b/48);j<=Math.floor(d/48);j++){let k=i*256+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(v)}},
 at:(x,z)=>buckets.get(idx(x,z))||[]}
};
const streetGrid=grid(),plots=grid();
function indexLine(p,w){
 for(let i=1;i<p.length;i++){
  let [x,z]=p[i-1],[u,v]=p[i],a=u-x,b=v-z,r=w/2+9;
  streetGrid.add(Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r,[x,z,a,b,a*a+b*b||1,w*.5])
 }
}
function free(x,z,r){
 return !plots.at(x,z).some(([a,b,c,d])=>x>a-r&&x<c+r&&z>b-r&&z<d+r)&&!streetGrid.at(x,z).some(([u,v,a,b,l,w])=>{
   let k=clamp(((x-u)*a+(z-v)*b)/l,0,1);
   return (x-u-k*a)**2+(z-v-k*b)**2<(r+w)**2
 })
}
// Join the low-resolution US-131 and I-196 centerlines to the existing high-resolution ramps.
const base=window.viaductPaths;
let routes;
function extensions(){
 if(routes)return routes;
 routes=base().slice();
 function route(name,raw,reverse=false,lanes=3){
   const points=[],stations=[0];
   let width=lanes===1?7.45:16.15;
   if(reverse)raw.reverse();
   for(let i=1;i<raw.length;i++){
     let [x,z,h]=raw[i-1],[u,v,t]=raw[i],n=Math.ceil(R(u-x,v-z)/19);
     for(let j=i===1?0:1;j<=n;j++){
       let q=j/n,X=span(x,u,q),Z=span(z,v,q),prev=points.at(-1);
       points.push([X,span(h,t,q),Z]);
       if(prev)stations.push(stations.at(-1)+R(X-prev[0],Z-prev[2]))
     }
   }
   routes.push({name,points,stations,width,lanes,length:stations.at(-1)});
   indexLine(points.map(([x,,z])=>[x,z]),width+7)
 }
 route('US-131 SB north',[[-161,-1392,16],[-162,-1146,20],[-166,-1014,19],[-184,-813,20],[-206,-633,20],[-245,-310,23],[-260,-231,24],[-267,-144,24],[-268,-98,24.5]]);
 route('US-131 NB north',[[-143,-1392,16],[-144,-1146,20],[-146,-1014,19],[-163,-813,20],[-181,-633,20],[-214,-310,22],[-224,-231,22],[-236,-98,22]],true);
 route('I-196 east side',[[596,318,17],[637,322,17],[768,325,16],[960,324,16]]);
 route('I-196 westbound east',[[596,299,17],[632,303,17],[768,305,16],[960,301,16]],true);
 route('I-196 west side',[[-597,109,21],[-675,106,21],[-764,104,21],[-814,102,20],[-892,111,20],[-960,130,19]]);
 route('I-196 eastbound west',[[-597,130,21],[-675,128,21],[-764,125,21],[-814,124,20],[-892,132,20],[-960,151,19]],true);
 route('Medical Mile ramp',[[597,238,15],[610,266,16],[634,285,17],[680,304,17]],false,1);
 route('US-131 collector north',[[-285,-98,28],[-276,-168,27],[-259,-225,24]],true,1);
 route('US-131 collector east',[[-257,-98,28],[-264,-167,25],[-260,-231,24]],true,1);
 route('US-131 collector west',[[-227,-98,22],[-224,-231,22]],false,1);
 route('US-131 collector south',[[-251,-98,22],[-242,-168,22],[-224,-231,22]],false,1);
 route('US-131 SB south',[[-275,1344,29],[-254,1373,29],[-222,1412,29],[-186,1439,28],[-149,1461,27],[-98,1487,25],[-19,1513,23],[145,1565,20],[191,1583,19],[236,1614,18.5],[266,1652,18],[292,1709,17],[301,1790,17],[296,1915,18],[275,2070,20],[265,2172,20]]);
 route('US-131 NB south',[[-253,1344,29],[-224,1376,29],[-193,1408,29],[-156,1439,28],[-123,1456,27],[-83,1473,25],[-9,1498,23],[152,1548,20],[200,1567,19],[249,1602,18.5],[282,1644,18],[309,1703,17],[319,1788,17],[314,1915,18],[293,2070,20],[283,2172,20]],true);
 route('Market ramp',[[-222,1412,29],[-180,1476,25],[-146,1530,17],[-121,1590,11],[-95,1617,9],[-61,1632,8.2]],false,1);
 return routes
}
window.viaductPaths=extensions;
let cache;
function generate(){
 if(cache)return cache;
 extensions();
 let seed=2627;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const blocks=[],trees=[],lamps=[],cars=[],details=[],walks=[],beds=[],roads=[];
 const material=['#a86645','#c8b9a8','#94877e','#a05439','#d4ae87','#b98464','#ddc7ae','#b58d7c','#a67463'];
 const cottage=['#c8c9bf','#dad6c5','#bbbaaf','#95a9b2','#dfcbad','#a1ae98','#899b9c','#b4a08a'];
 const pit=['#504f4f','#515763','#635956','#716861','#5e6566','#685b53','#4d4d50'];
 const pick=a=>a[Math.floor(rand()*a.length)];
 const roofs=[];
 // Dedupe the high precision OSM landmarks before adding the larger context layer.
 const addresses=new Map();
 for(const b of cityData.buildings){
   const [a,c,bz,d]=b.bounds,key=[Math.round((a+c)*.5),Math.round((bz+d)*.5)].join(',');
   addresses.set(key,b)
 }
 const seen=new Set();
 for(let [h,src] of riverBlocks.buildings){
   if(src.length<3||!src.some(([x,z])=>Math.abs(x)>554||z< -95||z>1340))continue;
   const p=src.map(coord).filter(([x,z],i,ps)=>{const q=ps[(i+1)%ps.length];return R(q[0]-x,q[1]-z)>.23});
   if(p.length<3||!p.some(([x,z])=>outer(x,z))||p.some(([x,z])=>!valid(x,z,2)))continue;
   let xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
   const a=Math.min(...xs),b=Math.min(...zs),c=Math.max(...xs),d=Math.max(...zs),w=c-a,e=d-b,x=(a+c)*.5,z=(b+d)*.5;
   if(w<2||e<2||distance(x,z)<3||p.some(([X,Z])=>distance(X,Z)<-2))continue;
   let key=[Math.round(x),Math.round(z),Math.round(w),Math.round(e)].join(',');
   if(seen.has(key))continue;
   seen.add(key);
   const sourceX=src.map(v=>v[0]),cx=Math.round((Math.min(...sourceX)+Math.max(...sourceX))*.5);
   let n='';
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)n=n||addresses.get((cx+j)+','+(Math.round(z)+k))?.n;
   // Former service yard buildings removed within the venue.
   if(z>1540&&z<1750&&x< -20&&x> -228)continue;
   plots.add(a-9,b-9,c+9,d+9,[a,b,c,d]);
   const len=Math.max(w,e),small=len<25&&Math.min(w,e)<16&&h<=8,house=small&&p.length===4;
   const flat=/Parking/.test(n),glass=/Seidman|Secchia|Institute|38 Commerce|Arena Place/.test(n)||h>20&&z<650;
   let kind=flat?9:glass?1:h>17?2:small?0:len>38&&z<0?7:12;
   let color=glass?'#6595a6':small?pick(cottage):pick(material);
   let height=Math.min(83,h*1.72);
   if(house)height=len<9?5.2:rand()<.33?6.1:10.3;
   else if(h===8&&len>28&&z< -55&&z> -900&&distance(x,z)<200)height=22+(len>65?6:0);
   else if(glass)height=Math.max(32,height);
   else if(n==='Van Andel Arena'){height=31;color='#b39174';kind=7}
   else if(n==='Grand Rapids Police Department')height=30;
   else if(n==='Fountain Street Church')height=36;
   const bld={p,x,z,w,e,h:height,c:color,kind,n,small,ridge:null};
   blocks.push(bld);
   if(house){
     let [A,B,C,D]=p;
     const mid=(q,r)=>[(q[0]+r[0])*.5,(q[1]+r[1])*.5];
     if(R(A[0]-B[0],A[1]-B[1])>R(A[0]-D[0],A[1]-D[1]))[A,B,C,D]=[B,C,D,A];
     const M=mid(A,B),P=mid(D,C),y=8.2+height,k=Math.min(4.75,Math.hypot(A[0]-B[0],A[1]-B[1])*.4);
     const ridge=(m,q)=>[span(m[0],q[0],.11),y+k,span(m[1],q[1],.11)];
     bld.ridge={eave:[A,B,C,D].map(([x,z])=>[x,y,z]),peak:[ridge(M,P),ridge(M,P),ridge(P,M),ridge(P,M)],color:pick(pit)}
   }
 }
 for(const [w,p] of riverBlocks.roads){
   if(w===26||!p.some(([x,z])=>valid(x,z,-240)))continue;
   let pts=p.map(coord);indexLine(pts,w);roads.push({p:pts,w});
   for(let i=1;i<pts.length;i++){
    let [x,z]=pts[i-1],[u,v]=pts[i],d=R(u-x,v-z);if(!d)continue;
    let dx=(u-x)/d,dz=(v-z)/d;
    for(let q=10+rand()*6;q<d-8;q+=17+rand()*18){
      let X=x+dx*q,Z=z+dz*q;
      if(!valid(X,Z,12)||!outer(X,Z)||distance(X,Z)<20)continue;
      const side=rand()<.5?-1:1;
      if(rand()<.61)cars.push([X+side*dz*w*.245,Z-side*dx*w*.245,-Math.atan2(dz,dx),pick(['#c8c0b2','#954734','#efd89b','#23282f','#aabaca','#ebedeb','#384756'])]);
      if(rand()<.55)lamps.push([X-side*dz*(w*.5+1.6),Z+side*dx*(w*.5+1.6)])
    }
   }
 }
 function canopy(x,z,d){
   if(!outer(x,z)||!valid(x,z,9)||distance(x,z)<5||!free(x,z,3))return;
   if(z>1470&&z<1760&&x> -240&&x< -10)return;
   trees.push([x,z,d,rand()])
 }
 for(const {p,w} of roads){
   for(let i=1;i<p.length;i++){
    let [x,z]=p[i-1],[u,v]=p[i],d=R(u-x,v-z);
    for(let q=8;q<d-7;q+=11+rand()*12){
      const off=(w*.5+5+rand()*4)*(rand()<.5?-1:1);
      canopy(x+(q*(u-x)+(v-z)*off)/d,z+(q*(v-z)-(u-x)*off)/d,8+rand()*7)
    }
   }
 }
 for(const side of [-1,1])for(let z=N+10;z<S-8;z+=10+rand()*9){
   if(!outer(0,z)||[-1142,-249,1772,2035].some(v=>Math.abs(z-v)<19))continue;
   canopy(bank(z,side,13+rand()*7),z,9+rand()*10);
   if(side<0&&z>1490||z< -1000)canopy(bank(z,side,17+rand()*30),z,9+rand()*11);
   if(z< -90&&side>0&&rand()<.73)lamps.push([bank(z,side,5),z])
 }
 for(const [name,p] of riverBlocks.parks){
   if(!p.some(v=>valid(...v,-40)&&outer(...v)))continue;
   beds.push([p.map(coord),/Plaza/.test(name)?'#b7b3a5':'#8ba564']);
   if(/Park|Commons/.test(name))for(let [x,z] of p)if(rand()<.75)canopy(...coord([x,z]),8+rand()*6)
 }
 if(window.moreParks)moreParks({
    grass(p,c){if(p.some(q=>{let [x,z]=toRiverXY(q);return z< -100&&z>N-50}))beds.push([p.map(q=>coord(toRiverXY(q))),c])},
    grove(q,w,d,n){const [x,z]=coord(toRiverXY(q));if(z< -100)for(let i=0;i<n;i++){const a=rand()*Math.PI*2,k=Math.sqrt(rand());canopy(x+Math.sin(a)*k*w,z+Math.cos(a)*k*d,6+rand()*7)}},
    pier(p,w){if(toRiverXY(p[0])[1]< -100)walks.push([p.map(q=>coord(toRiverXY(q))),w])},
    building(){},road(){}
 });
 return cache={blocks,trees,lamps,cars,beds,walks,roads}
}

function terrain(c,day=true){
 const {beds,walks,blocks,roads,cars}=generate();
 c.save();
 // Draw the adjoining street atlas outside the high-detail central district.
 c.beginPath();c.rect(-W,N,2*W,S-N);c.rect(-598,-100,1196,1448);c.clip('evenodd');
 c.fillStyle=day?'#ada998':'#68727b';c.fillRect(-W,N,2*W,S-N);
 const poly=(p,color,width)=>{c.beginPath();p.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}};
 for(let side of [-1,1]){
   let path=[];
   for(let z=N;z<=S;z+=6)path.push([bank(z,side,0),z]);
   poly(path,day?'#8c9f6c':'#52665d',49);
   if(side===1)poly(path.filter(p=>p[1]<0).map(([x,z])=>[x+7,z]),'#e5d2a7',4)
 }
 for(let [p,col] of beds)poly(p,col);
 for(let [p,w] of walks)poly(p,'#dbceae',w);
 for(let {p,small,z,x,w,e} of blocks){
   if(small){
     c.fillStyle=day?(Math.sin(x+z)>0?'#98a16a':'#8c9868'):'#617061';
     c.fillRect(x-w/2-1,z-e/2-2,w+2,e+5);
   }else poly(p,'#c0b9aa',6);
   poly(p,day?'#5f5e57':'#3c424b');
 }
 for(const rd of extensions())poly(rd.points.map(([x,,z])=>[x,z]),'#84885f',rd.width+15);
 c.lineCap='round';c.lineJoin='round';
 for(const [dw,col] of [[5.2,'#d7d1bd'],[1.8,'#88877d'],[0,day?'#656768':'#4a535f']])for(const {w,p} of roads)poly(p,col,w+dw);
 c.setLineDash([5,6]);for(const {w,p} of roads)if(w>=11)poly(p,'#e4cb92',.92);c.setLineDash([]);
 for(const [x,z,a,col] of cars){c.save();c.translate(x,z);c.rotate(-a);c.fillStyle=col;c.fillRect(-2.7,-1.2,5.4,2.4);c.fillStyle='#394652';c.fillRect(-1.2,-1,2.4,2);c.restore()}
 if(!day){c.fillStyle='#10234159';c.fillRect(-W,N,2*W,S-N)}
 c.restore()
}
// Major crossings. Endpoints follow source roads. Widths and heights estimated.
function riverfront({add,beam,box,glow,meshRoof,light}){
 const axis=(a,b)=>{
   const [x,z]=a,dx=b[0]-x,dz=b[1]-z,d=R(dx,dz);
   const q=(u,v,h)=>[x+(u*dx-v*dz)/d,h,z+(u*dz+v*dx)/d];
   const plate=(u,v,w,l,y,t,c)=>add([[u,v],[u+w,v],[u+w,v+l],[u,v+l]].map(([a,b])=>{let [x,,z]=q(a,b,y);return [x,z]}),t,c,8,y-t,false);
   return [d,q,plate]
 };
 const girder='#783c30',truss='#914431',stone='#ad9f89',rail='#d9d4c4';
 function bridge(a,b,w,n,kind){
   let [d,q,plate]=axis(a,b),s=d/n,road=kind!=='rail',sixth=kind==='sixth',y=sixth?13:road?12:14;
   plate(0,-w/2,d,w,y-1.2,2.6,road?'#636564':'#5e4438');
   plate(0,-w/2,d,w,y,1.3,road?'#565b60':'#8c7260');
   for(const side of [-1,1]){
     if(road){
       plate(0,side*w/2-(side===1?2.9:0),d,2.9,y+.31,.61,rail);
       beam(q(0,side*w/2,y+1.65),q(d,side*w/2,y+1.65),.46,sixth?truss:stone);
       for(let u=0;u<d;u+=light?12:4)beam(q(u,side*w/2,y),q(u,side*w/2,y+1.65),.47,sixth?truss:stone);
     }else beam(q(0,side*1.05,y+.5),q(d,side*1.05,y+.5),.54,'#383c44');
     for(let j=0;j<n;j++){
       let u=j*s,v=side*(w/2-2.7);
       if(sixth){
         const pt=k=>q(u+k*s/8,v,y+(k===0||k===8?.4:10.6+1.35*Math.sin(k*Math.PI/8)));
         for(let k=0;k<8;k++){
          beam(pt(k),pt(k+1),.89,truss);
          if(k)beam(q(u+k*s/8,v,y),pt(k),.58,girder);
          if(k>0&&k<7){
            beam(pt(k+(k>3?1:0)),q(u+(k+(k>3?0:1))*s/8,v,y),.43,girder);
            if(!light)beam(pt(k),q(u+(k+1)*s/8,-v,pt(k+1)[1]),.39,girder);
          }
          if(k&&side===1)beam(pt(k),q(u+k*s/8,-v,pt(k)[1]),.66,truss)
         }
       }
       if(road){
         const t=u+s*.5;
         beam(q(t,side*(w/2-1.55),y),q(t,side*(w/2-1.55),y+7.3),.45,'#39404a');
         glow(...q(t,side*(w/2-1.55),y+7.3),13,'#ffd695')
       }
     }
   }
   if(road){
     for(let i=0;i<d-7;i+=12)beam(q(i,0,y+.1),q(i+6,0,y+.1),.34,'#e1c887');
     for(let k=15;k<d-8;k+=26.2){
       let m=Math.sin(k*1.5)<0?1:-1;
       plate(k,m*w*.13-1.12,5.6,2.24,y+1.3,1.3,Math.cos(k)<0?'#c4d0da':'#8f5443');
       plate(k+1.4,m*w*.13-.97,2.8,1.94,y+2,1,'#303d4a')
     }
   }else if(!light)for(let i=0;i<d-1;i+=2.7)beam(q(i,-2.24,y+.12),q(i,2.24,y+.12),.54,'#554239');
   for(let j=0;j<=n;j++){
      const u=j*s;
      plate(u-2.65,-w*.51,5.3,w*1.02,y-3.5,y-2.9,stone);
      plate(u-3.13,-w*.52,6.26,w*1.04,y-2.7,1.7,'#d1c4ab');
   }
 }
 bridge([56,-1148],[315,-1137],22,5,'leonard');
 bridge([-42,-257],[184,-242],17,4,'sixth');
 bridge([-318,1864],[-509,1675],7.5,6,'rail');
 bridge([-703,2032],[-469,2035],23,5,'wealthy');
 // Canal Park shelters, water access fingers and a small timber deck.
 const px=bank(-568,1,3);
 for(let n=0;n<7;n++)box(px-1.76*n,7.45-.89*n,-568,2.42,1.1,17,'#cac0aa');
 box(px-13,1.8,-568,3.6,.95,19,'#ac906a');box(px-18,1.8,-575,12,.95,3.6,'#ac906a');
 for(let z of [-576,-569,-560])box(px-14,2.38,z,.7,6,.7,'#655744');
 for(let [x,z] of [coord([194,-375]),coord([151,-121])]){
    for(let u of [-4,4])for(let v of [-7,7])box(x+u,11.8,z+v,.8,7.6,.8,'#806349');
    const v=(u,t,h)=>[x+u,h,z+t];
    for(let a of [-6,6])meshRoof([v(a,-9,15),v(a,9,15)],[v(0,-9,18),v(0,9,18)],'#795844');
 }
 // Market Avenue amphitheater. Curved bowl, overhead trusses, stage and canopy.
 const P=(u,v,h)=>[-146+.63*u+.777*v,h,1655-.777*u+.63*v];
 const A=(r,t,h)=>P(-49+r*Math.cos(t),r*Math.sin(t),h);
 const Q=(a,b,c,d,color)=>meshRoof([a,b],[d,c],color);
 const at=(j,n)=>-1.065+2.13*j/n;
 for(let j=0;j<20;j++){
   const a=at(j,20),b=at(j+1,20);
   for(let i=0;i<10;i++){
      let r=15+i*5,h=10+i*1.17;
      Q(A(r,a,h),A(r,b,h),A(r+5,b,h+1.18),A(r+5,a,h+1.18),j%5===0?'#cfb997':i%2?'#495f65':'#7b8f8f')
   }
   Q(A(65,a,21.7),A(65,b,21.7),A(65,b,8),A(65,a,8),'#8e8b78');
   const y=t=>43+7*Math.cos(1.3*t);
   Q(A(6,a,37),A(6,b,37),A(61,b,y(b)),A(61,a,y(a)),j%4===0?'#bdc7c4':'#e4e0d1');
   if(j%4===0||j===19){
     const t=j===19?b:a;
     beam(A(7,t,38),A(61,t,y(t)+1),1.1,'#8f9996');
     beam(A(61,t,8),A(61,t,y(t)),1.8,'#435154');
     glow(...A(61,t,y(t)-2),14,'#fce7b2')
   }
 }
 add([P(-59,-21,0),P(-41,-21,0),P(-41,21,0),P(-59,21,0)].map(([x,,z])=>[x,z]),31,'#3f484d',8,8,false);
}
function decorate(api){
 const {blocks,trees,lamps,cars}=generate(),{add,box,glow,tree,beam,meshRoof,light}=api;
 for(const b of (api.blocks||blocks)){
   const {p,h,c,kind,ridge,x,z,w,e,n}=b;
   let top=add(p,h,c,kind,7.86,false,h<7?1:0,b.small?4.1:3.3);
   if(ridge)meshRoof(ridge.eave,ridge.peak,ridge.color);
   else if(n==='Van Andel Arena'){
     const arc=t=>[x+46*Math.sin(t),top+2+16*Math.cos(t)];
     for(let i=0;i<15;i++){
       let [u,H]=arc((i/15-.5)*Math.PI),[v,K]=arc(((i+1)/15-.5)*Math.PI);
       meshRoof([[u,H,z-54],[u,H,z+52]],[[v,K,z-54],[v,K,z+52]],i%3===0?'#a1b7bf':'#c3ced0');
       beam([u,H+.28,z-54],[u,H+.28,z+52],.61,'#d6ded7')
     }
     for(let i=-4;i<=4;i++)box(x+8*i,top-6,z-59,7,10,7,'#324359');
   }else if(w>21&&e>19&&!light){
      let ok=false;for(let j=0,k=p.length-1;j<p.length;k=j++){
        let [u,v]=p[j],[a,t]=p[k];if((v>z)!=(t>z)&&x<(a-u)*(z-v)/(t-v)+u)ok=!ok
      }
      if(ok){
        box(x,top+1.7,z,8.4,3.4,5.8,'#828384');
        box(x,top+3.38,z,8.6,.36,6,'#d1cfbe');
        for(let i of [-2,2])box(x+i,top+3.83,z,2.58,.63,2.8,'#48575b');
      }
   }
 }
 if(api.blocks&&!api.furnish)return;
 for(const [x,z,d,v] of trees)tree(x,z,d,v);
 for(const [x,z] of lamps){
   if(!light)box(x,12,z,.51,8,.51,'#47433c');
   glow(x,16.5,z,13,'#ffc37a')
 }
 if(!light)for(const [x,z,a,c] of cars){
    box(x,8.84,z,5.25,1.7,2.32,c,a);box(x,9.94,z,2.74,.89,2.1,'#364349',a);
    glow(x+Math.cos(a)*2.65,9,z-Math.sin(a)*2.65,5.1,'#ffebb4')
 }
 riverfront(api)
}
return {W,N,S,coord,channel,terrain,generate,decorate,extensions}
})();
