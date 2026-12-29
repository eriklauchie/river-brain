/* Park-to-park river atlas. All distances use the same local metre grid as
   the Lower Reach. This canvas projection lets the whole corridor work offline. */
(()=>{
'use strict';
const {rivers,trails,routes,stops}=corridorData;
const xy=toRiverXY,pi=Math.PI;
const parts=[
 ['all','Entire stretch','Riverside to Johnson Park',0,0,0],
 ['riverside','Riverside','Riverside Park',417,-4010,2190,48,49,50,51],
 ['ann','Ann St','Ann Street & Indian Mill Creek',98,-2485,1760,52,53,51,48],
 ['leonard','Leonard','Leonard Street & Canal Park',157,-1050,1740,54,55,56,57,58,59],
 ['sixth','Sixth St','Sixth Street & the fish ladder',44,-97,1070,60,61,62,63,64],
 ['core','Downtown','Downtown Grand Rapids',0,645,1710,65,66,67,68,69,70,71,72,73,74],
 ['market','Market','Market Avenue & Wealthy Street',-382,1815,1450,75,76,77,78,79,80,81,82,83],
 ['oxford','Oxford Trail','Oxford Trail & Butterworth',-1470,2770,2340,84,87,88,89],
 ['millennium','Millennium','Millennium Park',-4910,3560,3750,89,90],
 ['johnson','Johnson','Johnson Park',-7420,5710,2400,91,93]
];
const ox=window.oxfordTrail;
const extraIndex=stops.length;
const extras=parkLandmarks.concat(ox.labels.filter((_,n)=>n!==6&&n!==7).map(({name,p:[x,z],note,source})=>({name,x,z,note,source,area:'oxford'})));
const johnson='https://www.kentcountymi.gov/Facilities/Facility/Details/Johnson-Park-14',mill='https://www.kentcountymi.gov/DocumentCenter/View/846/Trail-Map-PDF';
for(let [name,x,z,area,note,source] of [
 ['North boat launch',1000,-4970,'riverside','A drive off Monroe reaches the upper end of the park and the north river landing.','https://outdoormichigan.org/feature/1843'],
 ['Riverside lagoon',387,-3830,'riverside','Look between the trail and the main river for the long lagoon and the wooded strip that separates it from the Grand.','https://outdoormichigan.org/feature/14464'],
 ['Ball diamonds',432,-3480,'riverside','Two ballfields sit between the lagoon and the eastern park drive.','https://www.grandrapidsmi.gov/'],
 ['Beach house',-6020,4287,'millennium','The circle drive leads to the beach and the shoreline of the recreation lake. The beach is on the inland lake, separate from the river.',mill],
 ['Maynard Avenue',-5640,3910,'millennium','Maynard Avenue crosses the park between the recreation area and the eastern trail network.',mill],
 ['Johnson Park ballfields',-7480,6160,'johnson','On the south side of Butterworth Drive, the ballfields share a meadow with picnic areas.',johnson],
 ['Johnson Park shelter',-7743,6180,'johnson','The shelter stands near the wooded hillside and the picnic grounds.',johnson],
 ['Johnson Park landing',-6622,4880,'johnson','The northern edge of the park follows the bend of the Grand. Check Kent County’s park map for the water access point.',johnson]
])extras.push({name,x,z,area,note,source});
for(let [i,o] of extras.entries()){
  let [lat,lon]=riverLL([o.x,o.z]),p=parts.find(p=>p[0]===o.area);
  p.push(stops.length);
  stops.push({id:'site-'+i,name:o.name,area:o.area==='oxford'?'south':['millennium','johnson'].includes(o.area)?'west':['riverside','leonard'].includes(o.area)?'northend':'downtown',place:p[2],lat,lon,blurb:o.note,sources:[o.source],status:/[Pp]lanned|terraces/.test(o.name)?'future':['Godfrey Avenue','Hall Street'].includes(o.name)?'construction':'anchor',precision:'area',localOnly:true})
}
Object.assign(stops[84],{name:'Oxford Trail',blurb:'The original trail runs from Wealthy Street over the former railway bridge into Black Hills at Oxford Street. The project adds new paths toward Godfrey Avenue and Hall Street. The map distinguishes these extensions because their public opening has not been confirmed.',goal:'Fall 2026, opening unverified'});
for(let [i,p] of [[84,[-816,3028]],[87,[-1764,2584]],[89,[-2498,2146]]]){
  let [lat,lon]=riverLL(p);Object.assign(stops[i],{lat,lon})
}
const nameAt=i=>parts.find(p=>p.slice(6).includes(i))?.[0];
const positions={90:[-85.74971,42.93622],91:[-85.7691,42.9178],62:[-85.674525,42.974439],63:[-85.67599,42.97454],64:[-85.6732,42.97346],67:[-85.67523,42.96815],74:[-85.67521,42.96849],66:[-85.67646,42.96858],69:[-85.67526,42.96753],70:[-85.67427,42.96726],73:[-85.6755,42.9646]};
const locate=i=>xy(positions[i]||[stops[i].lon,stops[i].lat]);
const outline=[[1190,-5370],[1530,-4920],[1350,-3030],[1135,-2700],[1110,2250],[480,2770],[-520,3160],[-470,3750],[-1170,3830],[-2270,3500],[-3330,4640],[-4480,5140],[-5100,5630],[-6100,5740],[-6590,6110],[-6630,6840],[-7610,7120],[-8530,6930],[-8600,5350],[-8110,4510],[-7170,3870],[-7080,3130],[-5910,2410],[-4110,2130],[-3400,1830],[-2220,1580],[-1260,1290],[-1100,640],[-1100,-2940],[-690,-4530],[180,-5140]];
const channel=rivers[0].lines[0].map(xy).filter(([x,z])=>z>-5300&&z<7300&&x<1450&&x> -8770);
channel.unshift([1440,-5660]);channel.push([-8970,7370]);
// Interpolate the simplified river line between the Butterworth path and
// Market Avenue. Taper the banks under Oxford so the road stays on land.
const bend=channel.findIndex(([x,z])=>Math.abs(x+657)<4&&Math.abs(z-2142)<4);
if(bend>0)channel.splice(bend,3,[-535,1940,64],[-622,2077,55],[-701,2150,51],[-792,2223,53],[-921,2311,55],[-1039,2372,59],[-1134,2415,62],[-1322,2511,65],[-1524,2609,66],[-1625,2647,66]);
function ribbon(inset){
 const sides=[[],[]];
 for(let i=0;i<channel.length;i++){
   let [x,z,r=74]=channel[i],a=channel[Math.max(i-1,0)],b=channel[Math.min(i+1,channel.length-1)];
   let dx=b[0]-a[0],dz=b[1]-a[1],m=(r-inset)/(Math.hypot(dx,dz)||1);
   sides[0].push([x-dz*m,z+dx*m]);sides[1].push([x+dz*m,z-dx*m])
 }
 return shape(sides[0].concat(sides[1].reverse()),true)
}
const north=channel.findIndex(p=>p[1]>-190);
const south=channel.findIndex(p=>p[1]>1460);
if(north>=0&&south>north)channel.splice(north,south-north,...Array.from({length:16},(_,j)=>{const z=-145+j*105,r=river(z);return [r.x,z,.5*r.w]}));
function overall(fit,portrait,flat){
 const a=flat?0:portrait?-.59:.91,t=flat?1.5707:portrait?.97:.824;
 const co=Math.cos(a),si=Math.sin(a);
 const us=outline.map(([x,z])=>x*co-z*si),vs=outline.map(([x,z])=>x*si+z*co);
 const u=(Math.max(...us)+Math.min(...us))*.5,v=(Math.max(...vs)+Math.min(...vs))*.5;
 const k=Math.min((fit.w-22)/(Math.max(...us)-Math.min(...us)),(fit.end-fit.start-14)/((Math.max(...vs)-Math.min(...vs))*Math.sin(t)+120));
 return {x:u*co+v*si,z:-u*si+v*co,k,a,t}
}
function shape(points,close=false){
 const p=new Path2D();points.forEach(([x,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z));if(close)p.closePath();return p
}
function create(target){
 const canvas=target||document.createElement('canvas');if(!target){canvas.className='plain-region';canvas.setAttribute('aria-hidden','true');document.getElementById('region').prepend(canvas)}
 const ctx=canvas.getContext('2d');
 const paper=shape(outline,true),banks=ribbon(-4),water=ribbon(0),shallow=ribbon(6),current=ribbon(23);
 const ripples=[];let flowSeed=312;
 const noise=()=>((flowSeed=flowSeed*16807%2147483647)/2147483647);
 for(let i=1;i<channel.length;i++){
   let [x,z,r=74]=channel[i-1],[u,v,h=74]=channel[i],d=Math.hypot(u-x,v-z),a=(u-x)/d,b=(v-z)/d;
   if(!d)continue;
   for(let n=0;n<d*.38;n++){
     const along=noise()*d,off=(noise()-.5)*1.72*Math.min(h,r),length=1+noise()*5;
     let X=x+a*along-b*off,Z=z+b*along+a*off;
     ripples.push([X,Z,a*length,b*length])
   }
 }
 const parks=[],lakes=[],detail=[],greens=[],blocks=[],features=[],high=[],roads=[],boundaries=[],woods=[],bridges=[],piers=[];
 let seed=41923;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const fieldColors=['#5b7f43','#679542','#829c51','#629460','#6f8543','#476e48'];
 const area=(p,c)=>parks.push([shape(p,true),c]);
 const grass=(p,c)=>area(p.map(xy),c);
 function tree(x,z,s){woods.push([x,z,s,Math.floor(rand()*fieldColors.length)])}
 function cloud(x,z,rx,rz,n){
   for(let i=0;i<n;i++){let a=2*pi*rand(),r=Math.sqrt(rand());tree(x+Math.sin(a)*rx*r,z+Math.cos(a)*rz*r,5+rand()*10)}
 }
 function lawn(x,z,w,h,angle,kind){
   detail.push([x,z,w,h,angle,kind])
 }
 function block(p,h,c,i=0){
   const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
   let r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))*.75;
   if(r<1)return;
   let sign=p.reduce((v,[x,z],i)=>{let q=p[(i+1)%p.length];return v+x*q[1]-z*q[0]},0);
   if(sign<0)p=p.slice().reverse();
   blocks.push({p,h,c,x,z,r,i,foot:shape(p,true)})
 }
 function house(x,z,w,d,h,c,a=0){
   let p=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]);
   block(p,h,c)
 }
 const parkAPI={
   pond:p=>lakes.push(shape(p.map(xy),true)),field:(p,w,d,a=0)=>lawn(...xy(p),w,d,a,'field'),
   grove:(p,w,d,n)=>cloud(...xy(p),w,d,n),building:(p,...a)=>house(...xy(p),...a),
   diamond:(p,r,a=0)=>lawn(...xy(p),r,r,a,'diamond'),grass,
   pier:(p,w)=>piers.push([shape(p.map(xy)),w]),road:(p,w)=>roads.push([shape(p.map(xy)),w])
 };
 for(let [label,p] of riverBlocks.parks)area(p,label.includes('Plaza')?'#bbb5a6':'#94ac66');
 // Riparian woodland and the broad floodplain west of the city.
 for(let j=1;j<channel.length;j++){
   let [x,z]=channel[j-1],[X,Z]=channel[j],dx=X-x,dz=Z-z,l=Math.hypot(dx,dz)||1;
   for(let q=0;q<l;q+=7+rand()*9){
     let a=x+dx*q/l,b=z+dz*q/l;
     if(b>-95&&b<1335)continue;
     if(b>-1890&&b<2040){
       if(Math.abs(b+1145)>28&&Math.abs(b+249)>23&&Math.abs(b-2035)>30&&Math.abs(b-1864)>26){
         for(let side of [-1,1]){
           let r=(channel[j-1][2]||74)+9+rand()*8;
           if(b>1350&&side<0&&b<1690&&rand()>.3)continue;
           tree(a+dz/l*side*r,b-dx/l*side*r,5+rand()*8)
         }
       }
       continue
     }
     for(let d of [-1,1]){let R=(98+rand()*28)*d;tree(a+dz/l*R,b-dx/l*R,7+rand()*9)}
   }
 }
 for(let i=0;i<86;i++){
   let x=rand()*8100-8190,z=rand()*4760+1980;
   if(z<2620&&x> -2700||x< -3630&&x> -7100&&z<4800)continue;
   cloud(x,z,175+rand()*320,118+rand()*210,65)
 }
 if(window.westParks)westParks(parkAPI);
 // Riverside lagoon and athletic fields inside the mapped park outline.
 parkAPI.pond([[-85.6708,43.0128],[-85.67026,43.0116],[-85.67054,43.00961],[-85.67036,43.00895],[-85.67055,43.00775],[-85.67007,43.00669],[-85.67032,43.0055],[-85.67067,43.00586],[-85.67108,43.007],[-85.67135,43.00834],[-85.67115,43.00975],[-85.67133,43.0116]]);
 for(let [x,z,w,d] of [[380,-4450,70,178],[563,-4680,136,100],[336,-3270,19,80],[-271,-3500,350,790],[-590,-4400,476,750],[-420,-2785,168,215]])cloud(x,z,w,d,Math.round(w*.43+50));
 for(let j=0;j<3;j++)lawn(540+j*74,-4190-j*133,60,95,.315,'field');
 for(let [x,z] of [[360,-3010],[370,-3160],[546,-4100]])lawn(x,z,60,60,1.1,'diamond');
 riversideDetails(parkAPI);moreParks(parkAPI);ox.details(parkAPI);
 const lines=ox.lines.flatMap((p,n)=>n?[shape(p)]:[shape(p.slice(0,4)),shape(p.slice(8))]),extension=ox.extensions.map(p=>shape(p)),gap=ox.proposed.map(p=>shape(p));ox.connections.forEach(p=>greens.push(shape(p)));
 high.push([shape([[-310,-2830],[-290,-3220],[-334,-3810],[-345,-4630],[-356,-5290]]),22]);
 // Bridges and rail crossings downstream of the restoration.
 bridges.push([[-318,1864],[-509,1675],9,'#675b50'],[...ox.bridge,4,'#775e47'],[[-3732,3965],[-3666,4235],9,'#76654e']);
 for(let [w,p] of riverBlocks.roads){
   if(w===26){
     if(p.every(([x,z])=>Math.abs(x)<570&&z>=-106&&z<=1355))continue;
     high.push([shape(p),14])
   }else roads.push([shape(p),w])
 }
 // Points along mapped roads are used for traffic and street lighting.
 const streetPoints=[];
 for(const [w,p] of riverBlocks.roads){
   if(w<6)continue;
   for(let i=1;i<p.length;i++){
     const [a,b]=p[i-1],[x,z]=p[i],l=Math.hypot(a-x,b-z);
     if(Math.abs(x)>2100||z< -2650||z>2900||l<5)continue;
     for(let u=rand()*32;u<l;u+=15+rand()*37){
       let k=u/l,r=rand(),dx=x-a,dz=z-b,lateral=(r>.5?1:-1)*(w*.28);
       streetPoints.push([a+dx*k+dz/l*lateral,b+dz*k-dx/l*lateral,w,r,dx/l,dz/l])
     }
   }
 }
 for(let [n,[h,p]] of riverBlocks.buildings.entries()){
   let [a,b]=p[0];if(a>1420||a< -1510||b>2880||b< -3220)continue;
   block(p,h,['#d1cabe','#c4c7c3','#a69e95','#bbb1a4','#999894','#ebe7da'][n%6],n)
 }
 for(let [x,z] of [[130,-2350],[181,-1145],[66,-249],[20,446],[-4,770],[-12,884],[-24,1096],[-86,1255],[-552,2035]]){
   let w=z===1096?9:z===770?7:17;
   let endpoints=z===-2350?[[48,-2343],[283,-2352]]:z===-1145?[[78,-1146],[296,-1138]]:z===2035?[[-695,2035],[-438,2035]]:[[x-118,z+4],[x+118,z-4]];
   bridges.push([...endpoints,w,z===1096?'#137ed6':z===-249?'#93422c':'#c6c1ad'])
 }
 for(let t of trails)if(!t.name?.startsWith('Oxford'))for(let l of t.lines)if(![-85.6852,-85.6849873].includes(l[0][0]))greens.push(shape(l.map(xy)));
 for(let r of routes)if(r.id!=="oxford")for(let l of r.lines)(r.status==='completed'?greens:boundaries).push(shape(l.map(xy)));
 for(let v of [2,8])for(let l of rivers[v].lines)features.push(shape(l.map(xy)));
 let detailed;
 function draw(cam,project,fit,flat,combined=false){
   const {w,h}=fit,{k,a,t}=cam,cs=Math.cos(a),si=Math.sin(a),st=Math.sin(t),ct=Math.cos(t);
   const pix=Math.min(devicePixelRatio||1,2,Math.sqrt(3100000/w/h));
   if(!combined&&(canvas.width!==Math.round(w*pix)||canvas.height!==Math.round(h*pix))){canvas.width=Math.round(w*pix);canvas.height=Math.round(h*pix)}
   const c=ctx;c.setTransform(pix,0,0,pix,0,0);if(!combined)c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';
   const [u,v]=project([0,0]),extent=Math.hypot(w,h/st)*.65/k;
   const visible=(x,z,r)=>Math.abs(x-cam.x)<extent+r&&Math.abs(z-cam.z)<extent+r;
   // Dormant floodplain trees switch from colored summer crowns to a visible
   // armature. Reuse each tree's position, trunk size and species index.
   const env=fit.env||riverAtlas.palette(),{dark,sky,snow,autumn,cold,leaf,month}=env;
   const tone=new Map();
   const named={
     '#1a714c':'#4cbea7','#19398d':'#6eceff','#ba5c21':'#f8af76','#d3531d':'#fba868','#823116':'#c38f74',
     '#245c75':'#163756','#465955':'#132c42','#304748':'#0a2036','#3986a0':'#113657','#4294ac':'#0e2847',
     '#dfd5ad':'#556e85','#5796a7':'#1c4263','#e3dfd2':'#23344b','#8b8c86':'#465268','#f4dfad':'#ffb65c',
     '#51545a':'#1f2b3b','#bab8ae':'#716465','#fcf2cb':'#c1bdad','#f9edc7':'#fbbd77',
     '#8c8a81':'#9d7655','#494942':'#222938','#137ed6':'#33aeff','#4c575c':'#1c263a',
     '#e7f1e5':'#a5bed3','#fcfbf4':'#2f4c68','#f7f2da':'#102d39','#fff8de':'#333f53'
   };
   const tint=hex=>{
     if(!hex||hex.length!==7||hex[0]!=='#')return hex;
     let cached=tone.get(hex);if(cached)return cached;
     const rgb=parseInt(hex.slice(1),16),r=rgb>>16&255,g=rgb>>8&255,b=rgb&255;
     const lawn=g>r+4&&g>b+12&&g>85&&!named[hex];
     let day=hex;
     if(lawn){
       day=snow?g>149?'#e2ebef':'#d7e0e6':cold?g>146?'#b8aa89':'#a99a7e':autumn?g>140?'#b2a066':'#a59758':leaf?g>140?'#b0bc79':'#a3b572':hex
     }else if(snow&&r>145&&!named[hex])day=blendSnow(hex);
     const night=named[hex]||(lawn?snow?'#30465e':'#192f3c':b>r+14?'#245473':r>=206?'#4f6072':r>165?'#3d5066':r>134?'#35465f':r>81?'#29364b':'#152339');
     let value=sky(day,night);tone.set(hex,value);return value
   };
   const blendSnow=col=>{
     const n=parseInt(col.slice(1),16);
     return '#'+[16,8,0].map(shift=>Math.round(((n>>shift)&255)*.6+100).toString(16).padStart(2,'0')).join('')
   };
   const paint=(p,color)=>{c.fillStyle=tint(color);if(p)c.fill(p);else c.fill()};
   const stroke=(p,color,width)=>{c.strokeStyle=tint(color);c.lineWidth=width;c.stroke(p)};
   const field=autumn?(month===9?['#829335','#95a241','#a7ac37','#737d28','#b79329','#6b842d']:['#c8752a','#d29525','#963b26','#8f6b26','#e6ac3b','#95543b']):leaf?['#9ea954','#8aa240','#92b255','#9cb577','#a8ae5b','#79903d']:fieldColors;
   const treeColors=field.map((col,i)=>sky(col,['#18303c','#1e3740','#183443','#203e4d','#1b3443','#172937'][i]));


   const foot=shape(outline.map(p=>project(p)),true);
   if(!flat&&!combined){
     c.save();c.translate(4,12);c.shadowColor='#06132788';c.shadowBlur=23;paint(foot,'#162b40');c.restore();
     for(let [y,col] of [[11,'#1c3343'],[9,'#715446'],[6,'#b58e64'],[3,'#7b634c']]){
       c.save();c.translate(0,y);paint(foot,col);c.restore()
     }
   }
   c.save();if(!combined)c.clip(foot);
   c.save();c.translate(u,v);c.scale(k,k*st);c.rotate(a);
   if(!combined)paint(paper,'#a8b382');
   // Surface, city parcels, waterways, street plans.
   c.fillStyle=tint('#c7c3b7');if(!combined)c.fillRect(-1150,-2850,2310,5480);
   for(let [p,col] of parks)paint(p,col);
   if(!fit.draft){
     const bare=snow||cold,limbs=bare&&k>.19,branches=limbs?new Path2D():null;
     const winter=snow?sky('#53616b','#9dabb6'):sky('#554339','#718194');
     const crownShade=sky('#eade94','#7ba1b8')+'43';
     for(let [x,z,r,i] of woods){
       if(!visible(x,z,25)||k<.12&&i>2)continue;
       if(bare){
         const size=r*.74;
         c.fillStyle=winter+(limbs?'1b':snow?'6d':'67');
         c.beginPath();c.arc(x,z,Math.max(size,.48/k),0,2*pi);c.fill();
         if(limbs){
           // Small branches spread horizontally, and the crown rises above
           // its trunk as the user tilts the camera.
           const up=r*.82*ct/st,X=x-si*up,Z=z-cs*up;
           branches.moveTo(x,z);branches.lineTo(X,Z);
           for(let j=0;j<5;j++){
             let a=i*1.937+j*1.257,dx=Math.cos(a)*size,dz=Math.sin(a)*size;
             branches.moveTo(X,Z);branches.lineTo(X+dx*.54,Z+dz*.54);
             branches.lineTo(X+dx-dz*.15,Z+dz+dx*.15);
             if(k>.42){
               branches.moveTo(X+dx*.53,Z+dz*.53);
               branches.lineTo(X+dx*.79+dz*.31,Z+dz*.79-dx*.31)
             }
           }
         }
         continue
       }
       c.beginPath();c.arc(x,z,Math.max(r,.64/k),0,2*pi);
       c.fillStyle=treeColors[i];c.fill();
       if(k>.26){c.beginPath();c.arc(x-r*.21,z-r*.26,r*.64,0,2*pi);c.fillStyle=crownShade;c.fill()}
     }
     if(limbs){c.strokeStyle=winter+'b0';c.lineWidth=Math.max(.56,.64/k);c.stroke(branches)}
   }


   for(let [p,width] of roads){stroke(p,'#e3dfd2',width+5);stroke(p,'#8b8c86',width)}
   for(let p of features){stroke(p,'#91a96d',38);stroke(p,'#42849a',17)}
   for(let p of lakes){stroke(p,'#dfd5ad',9);paint(p,'#5796a7')}
   for(let [x,z,w,d,angle,type] of detail){
     if(!visible(x,z,160))continue;
     c.save();c.translate(x,z);c.rotate(angle);
     if(type==='diamond'){
        c.beginPath();c.moveTo(0,0);c.arc(0,0,w,-pi*.75,-pi*.25);c.closePath();paint(undefined,'#8ea664');
        c.beginPath();c.moveTo(0,0);c.arc(0,0,w*.57,-pi*.75,-pi*.25);c.closePath();paint(undefined,'#d2a170');
        c.rotate(-pi*.25);c.strokeStyle=tint('#fff1c4');c.lineWidth=1.55;c.strokeRect(0,-w*.31,w*.31,w*.31)
     }else{
        c.fillStyle=tint('#75984b');c.fillRect(-w*.5,-d*.5,w,d);
        c.strokeStyle=tint('#e7edc6');c.lineWidth=1.1;c.strokeRect(-w*.5,-d*.5,w,d);
        c.strokeRect(-w*.5,0,w,d*.5);c.beginPath();c.arc(0,0,9,0,2*pi);c.stroke()
     }
     c.restore()
   }
   // Continuous channel, drawn at mapped scale on close-up.
   paint(banks,'#ede2be');paint(water,'#245c75');paint(shallow,combined&&k>.15?'#465955':'#3986a0');paint(current,combined&&k>.15?'#304748':'#4294ac');
   if(!fit.draft&&k>.13){
     c.save();c.clip(shallow);c.beginPath();
     for(let [x,z,dx,dz] of ripples)if(visible(x,z,10)){c.moveTo(x,z);c.lineTo(x+dx,z+dz)}
     c.strokeStyle=dark>.5?'#c0f3ff78':'#ccffff91';c.lineWidth=Math.max(.7,.84/k);c.stroke();
     c.beginPath();
     for(let [x,z,dx,dz] of ripples){
       if(!visible(x,z,10)||z< -2700||z>2900)continue;
       for(let i=1;i<=3;i++){
          let sx=x+Math.sin(22*i*z)*28,sz=z+Math.cos(i*x)*9;
          c.moveTo(sx,sz);c.lineTo(sx+3.3+i,sz+dz*.28)
       }
     }
     c.strokeStyle=dark>.5?'#ccf6ff47':'#d6ffff5d';c.lineWidth=Math.max(.35,.52/k);c.stroke();c.restore()
   }
   for(let [p,width] of piers)stroke(p,'#d2bb91',width);
   let line=Math.max(4,1.3/k);
   for(let p of greens){stroke(p,'#f7f2da',line*1.72);stroke(p,'#1a714c',line)}
   c.setLineDash([Math.max(12,4/k),Math.max(9,3/k)]);
   for(let p of boundaries)stroke(p,'#ba5c21',line*1.4);c.setLineDash([]);
   for(let [p,width] of high){stroke(p,'#51545a',width+2.6);stroke(p,'#bab8ae',width);stroke(p,'#f4dfad',1.5)}
   for(let p of lines){stroke(p,'#fcfbf4',Math.max(11,6/k));stroke(p,'#19398d',Math.max(7,3.7/k))}
   for(let p of extension){stroke(p,'#fff8de',Math.max(9,4.55/k));c.setLineDash([Math.max(12,5/k),Math.max(7,3/k)]);stroke(p,'#d3531d',Math.max(6,3/k));c.setLineDash([])}
   for(let p of gap){c.setLineDash([2,5]);stroke(p,'#823116',Math.max(3,2/k));c.setLineDash([])}
   if(!fit.draft&&k>.11){
     c.save();const shade=dark>.4;
     const lamps=new Path2D(),glow=new Path2D(),red=new Path2D(),white=new Path2D();
     for(let [x,z,width,p,dx,dz] of streetPoints){
       if(!visible(x,z,10)||p<.33)continue;
       let size=(width>22?1.3:1)*Math.max(1,.64/k);
       if(shade){
         let X=x+dz*width*.28,Y=z-dx*width*.28;
         glow.moveTo(X+size*3.5,Y);glow.arc(X,Y,size*3.5,0,2*pi);
         lamps.moveTo(X+size,Y);lamps.arc(X,Y,size,0,2*pi);
       }
       if(width>20||p<.68){
         const cars=p>.43&&p<.53||width>20&&p>.68?red:white;
         cars.moveTo(x,z);cars.lineTo(x+dx*3.5,z+dz*3.5)
       }
     }
     c.fillStyle='#ffd99a26';c.fill(glow);c.fillStyle='#ffde97ed';c.fill(lamps);
     c.lineWidth=Math.max(.88/k,1.87);c.strokeStyle=shade?'#ff8b67cc':'#8d3d2bcd';c.stroke(red);
     c.strokeStyle=shade?'#ffffd077':'#faf9e0bf';c.stroke(white);
     c.restore()
   }
   const near=combined?fit.city:k>.236&&!flat;
   if(!fit.draft)for(let obj of blocks){
     if(!visible(obj.x,obj.z,obj.r))continue;
     if(obj.r*k<.86)continue;
     c.save();c.translate(3+obj.h*.51,2+obj.h*.29);paint(obj.foot,'#24344245');c.restore();paint(obj.foot,k>.12?obj.c:'#928e84');
   }
   if(dark>.22&&!fit.draft){
     // Small pools of light at building fronts follow the block geometry.
     const intensity=clamp((dark-.22)/.7,0,1),d=Math.max(.65/k,1.1);
     c.save();c.globalCompositeOperation='lighter';c.globalAlpha=intensity;
     for(let b of blocks){
       if(b.i%7===1||!visible(b.x,b.z,b.r)||b.r*k<.94)continue;
       const [x,z]=b.p[(b.i*29)%b.p.length];
       c.fillStyle='#ffab401a';c.beginPath();c.arc(x,z,3.4*d,0,2*pi);c.fill();
       c.fillStyle=b.i%11?'#f9b270ce':'#d2eafeaf';c.fillRect(x-d*.66,z-d*.66,d*1.32,d*1.32)
     }
     c.restore()
   }


   c.restore();
   const line3=(ps,color,width)=>{
      let l=shape(ps.map(p=>project([p[0],p[2]],p[1])));
      stroke(l,color,Math.max(.45,width*k))
   };
   for(let [a,b,width,col] of bridges){
      if(combined&&a[1]>-100&&a[1]<1350&&fit.city)continue;
      if(a===ox.bridge[0]){
        const deck=(y,dx=0,dz=0)=>[a,b].map(([x,z])=>[x+dx,y,z+dz]);
        line3(deck(0,6,5),'#13212f6a',12);
        for(let [p,q] of [[ox.lines[0][3],a],[ox.lines[0][8],b]]){
          let ramp=[[p[0],0,p[1]],[q[0],16,q[1]]];
          line3(ramp,'#fff5df',Math.max(8,5/k));line3(ramp,'#19398d',Math.max(4,2.75/k))
        }
        for(let p of ox.piers)line3([[p[0],0,p[1]],[p[0],14,p[1]]],'#494846',p===ox.pivot?9:4);
        line3(deck(12),'#553e35',8);line3(deck(15),'#fcf2cb',6);
        line3(deck(16),'#19398d',Math.max(3.7,2.75/k));
        if(k>.46)for(let d of [-1,1]){line3(deck(18,d*2.9),'#614335',1);for(let j=0;j<=42;j++){
          let x=a[0]+d*2.9+j*(b[0]-a[0])/42,z=a[1]+j*(b[1]-a[1])/42;line3([[x,15,z],[x,18,z]],'#513b2e',.56)
        }}continue
      }
      const connect=(y,off=0)=>[[a[0],y,a[1]+off],[b[0],y,b[1]+off]];
      line3(connect(0,7),'#1d344776',width+4);line3(connect(8),'#494942',width+4);line3(connect(11),col,width);
      if(k>.27)line3(connect(11.5),'#f9edc7',1.05)
   }
   if(!near)for(let z of [0,402,496]){let x=river(z).x;line3([[x-81,2,z],[x+81,2,z]],'#717469',7);line3([[x-81,2.3,z+4],[x+81,2.3,z+4]],'#f5fcf1',5)}
   const F=(x,y,z)=>project([x,z],y);
   const poly=(ps,col,width)=>{let p=shape(ps,!width);if(width)stroke(p,col,width*k);else paint(p,col)};
   if(visible(0,620,940)&&!near){
     if(!flat&&k>.15)paintHighways(c,F,poly,{scale:k},si,cs,dark>.48,true);
     else for(let r of viaductPaths())line3(r.points.map(([x,y,z])=>[x-36*Math.max(-1,Math.min(1,(x-river(z).x)/(river(z).w*.5))),y,z]),'#8c8a81',r.width);
   }
   if(!flat&&k>.085){
     const items=blocks.filter(o=>visible(o.x,o.z,o.r)&&o.r*k>.91&&!(near&&Math.abs(o.x)<550&&o.z>-98&&o.z<1345));
     items.sort((a,b)=>si*(a.x-b.x)+cs*(a.z-b.z));
     for(let b of items){
       let roof=b.p.map(p=>project(p,b.h));
       for(let j=0;j<roof.length;j++){
         let i=(j+1)%roof.length;if(roof[i][0]>=roof[j][0])continue;
         let p=[roof[i],roof[j],project(b.p[j]),project(b.p[i])];
         poly(p,j%2?'#767671':'#979389');
         if(k>.22&&b.h>7){
           for(let z=2.2;z<b.h-1;z+=3.6)poly([project(b.p[i],z),project(b.p[j],z)],dark>.47&&(j+Math.floor(z/3.6)+b.i)%3===0?'rgba(255,200,119,.72)':'#4c575c',1.32)
         }
       }
       poly(roof,b.c); if(b.r>11&&b.p.length>2&&k>.18){const [x,y]=project([b.x,b.z],b.h);c.fillStyle=dark>.4?"#17263eae":"#55544e82";c.fillRect(x-k*3,y-k*2,k*6,k*4);c.fillStyle=dark>.4?"#8995a879":"#ffffffab";c.fillRect(x-k*3,y-k*2,k*5,k*2)}
     }
   }
   if(!combined&&k>.145&&visible(0,625,850)){
     rockLayout(2,(z,t,r)=>{let [a,b]=project([river(z).x+76*t,z]);c.fillStyle=tint('#e7f1e5');c.fillRect(a,b,r*k,2.2*k)});
     if(near)(detailed??=makeDrawing())(c,{w,h,light:window.riverClimate?.solar??window.riverClimate?.hour??14,scale:k},si,cs,(x,y,z)=>project([x-36*Math.sign(x-river(z).x),z],y/1.72),poly)
   }
   c.restore();
 }
 return {draw,canvas}
}
window.riverStretch={extraIndex,create,parts,nameAt,locate,overall};
})();
