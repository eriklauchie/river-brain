/* Continuous river atlas. Equirectangular local metre grid shared with the
   construction model. All layers are in the package, with no tile requests. */
window.riverAtlas=(()=>{
'use strict';
const M=window.michigan,G=window.corridorData,RS=window.riverStretch,xy=toRiverXY;
const surface=$('groundMap'),c=surface.getContext('2d',{willReadFrequently:true}),pad=$('panMap'),root=$('atlasMarks');
const stateMap={x:0,z:660,a:-.58,k:.8,t:.82};
let preset='',local,hidden=true,straight=false,lastCity,cache={},epoch=0,frame=0,goalMap,showCity=false;
let top=0,bottom=0,w=0,h=0,cy=0,cx=0;
const rect=()=>{w=innerWidth;h=innerHeight;top=$('readings').getBoundingClientRect().bottom;bottom=$('atFoot').getBoundingClientRect().top;cx=w/2;cy=(top+bottom)*.5};
function settings(v){
 const room=Math.max(134,bottom-top-15),n=mobile();
 const [X,Z]=xy([-86.28,45.05]);
 const scale=Math.max(.0001,Math.min((w-38)/708000,room/777000));
 if(v==='michigan')return {x:X,z:Z,k:scale,a:0,t:Math.PI/2};
 if(v==='greenway')return {x:-9050,z:-3420,k:Math.min((w-72)/76700,room/24600),a:0,t:Math.PI/2};
 if(v==='parks')return {x:-3130,z:650,k:Math.min((w-62)/11100,room/13000),a:0,t:1.44};
 return {x:3,z:690,k:Math.min(w/(n?774:1530),room/(n?1190:968)),a:n?-.25:-.625,t:n?1.04:.81}
}
const project=(cam,X,Z,Y=0)=>{
 const {x,z,t,k,a}=cam,si=Math.sin(a),cs=Math.cos(a);
 return [cx+((X-x)*cs-(Z-z)*si)*k,cy+(((X-x)*si+(Z-z)*cs)*Math.sin(t)-Y*Math.cos(t))*k]
};
function offset(cam,dx,dy){
 dy/=Math.sin(cam.t);let co=Math.cos(cam.a),si=Math.sin(cam.a);
 return [(co*dx+si*dy)/cam.k,(-si*dx+co*dy)/cam.k]
}
function shape(lines,fill){
 let out=new Path2D();
 for(let p of lines){if(!p?.length)continue;let a=xy(p[0]);out.moveTo(...a);
 for(let j=1;j<p.length;j++)out.lineTo(...xy(p[j]));if(fill)out.closePath()}
 return out
}
function geometry(id,lines,closed=false){
 if(!cache[id]){
   const bins=new Map();
   for(let p of lines||[]){
     if(!p?.length)continue;
     let a=Infinity,b=Infinity,e=-Infinity,d=-Infinity;
     for(let v of p){let x=(v[0]+85.6752)*81500,z=(42.97444-v[1])*111000;a=Math.min(a,x);b=Math.min(b,z);e=Math.max(e,x);d=Math.max(d,z)}
     let tile=Math.floor(a/4500)+','+Math.floor(b/4500);
     if(!bins.has(tile))bins.set(tile,{a,b,e,d,lines:[]});
     let el=bins.get(tile);el.a=Math.min(el.a,a);el.b=Math.min(el.b,b);el.e=Math.max(el.e,e);el.d=Math.max(el.d,d);el.lines.push(p)
   }
   cache[id]=[...bins.values()].map(o=>({a:o.a,b:o.b,e:o.e,d:o.d,p:shape(o.lines,closed)}))
 }return cache[id]
}
const townList=[
 ['Grand Rapids',-85.675,42.968,0],['Lansing',-84.555,42.735,0],['Detroit',-83.046,42.33,0],['Traverse City',-85.62,44.76,0],['Marquette',-87.4,46.54,0],['Houghton',-88.57,47.12,0],['Mackinaw City',-84.73,45.78,0],['Sault Ste. Marie',-84.35,46.49,0],['Alpena',-83.43,45.06,0],['Kalamazoo',-85.59,42.29,0],['Muskegon',-86.25,43.23,0],['Saginaw',-83.95,43.42,0],['Flint',-83.69,43.01,0],['Ironwood',-90.17,46.45,0],['Escanaba',-87.062,45.746,0],['Jackson',-84.4,42.24,0],['Grand Haven',-86.23,43.066,1],['Holland',-86.11,42.79,1],['Ionia',-85.071,42.987,1],['Big Rapids',-85.486,43.698,1],['Cadillac',-85.402,44.25,1],['Battle Creek',-85.18,42.32,1],['Portland',-84.9,42.87,1],['Grand Ledge',-84.74,42.75,1],['Rockford',-85.56,43.12,1],['Hudsonville',-85.87,42.87,1],['East Grand Rapids',-85.607,42.946,2],['Walker',-85.768,43.001,2],['Wyoming',-85.691,42.913,2],['Grandville',-85.763,42.91,2],['Kentwood',-85.589,42.87,2],['Cedar Springs',-85.55,43.22,2],['Jenison',-85.79,42.91,2],['Forest Hills',-85.51,42.957,2],['Coopersville',-85.935,43.06,2],['Allendale',-85.95,42.97,2],['Sparta',-85.71,43.16,2],['Zeeland',-86.02,42.81,2],['Greenville',-85.25,43.18,2],['Belding',-85.23,43.10,2],['Byron Center',-85.72,42.81,2],['Caledonia',-85.515,42.79,2],
 ['WEST GRAND',-85.692,42.989,3],['BELKNAP LOOKOUT',-85.657,42.978,3],['MIDTOWN',-85.645,42.97,3],['HERITAGE HILL',-85.657,42.957,3],['BLACK HILLS',-85.69,42.948,3],['ROOSEVELT PARK',-85.68,42.94,3],['WEST SIDE',-85.69,42.97,3],['CRESTON',-85.661,43.003,3],['EASTOWN',-85.63,42.955,3],['JOHN BALL PARK',-85.708,42.962,3]
];
// Colors follow the scene clock. Light positions are artistic, sampled from
// mapped urban footprints and roads, not observations of nighttime brightness.
const climate=()=>window.riverClimate||{dark:0,hour:14.5,month:7,season:'summer'};
const climateKey=()=>{let d=climate();return [d.month,d.hour,d.dark,d.snow].join('/')};
function blend(a,b,f){
 if(f<=0)return a;if(f>=1)return b;
 let u=+('0x'+a.slice(1,7)),v=+('0x'+b.slice(1,7));
 let c=shift=>Math.round(mix(u>>shift&255,v>>shift&255,f))<<shift;
 return '#'+(0x1000000+c(16)+c(8)+c(0)).toString(16).slice(1)
}
function palette(){
 const {hour,dark=0,season,month,snow}=climate();
 const autumn=season==='fall',cold=season==='winter'||month===3||month===11,leaf=season==='spring';
 const dusk=4*dark*(1-dark);
 const sky=(day,night,twilight)=>twilight?(dark<.5?blend(day,twilight,2*dark):blend(twilight,night,2*dark-1)):blend(day,night,dark);
 let forest=snow?'#cad6db':cold?'#b7aa9a':autumn?'#d6ae75':leaf?'#b4c68b':'#aac998';
 let ground=snow?'#edf3f6':cold?'#e8e2d8':autumn?'#f0e6d6':'#eaf0e6';
 return {dark,dusk,sky,season,month,snow,autumn,cold,leaf,
  outer:sky(ground,snow?'#172a43':'#111f37','#576083'),
  land:sky(snow?'#fcfdff':cold?'#f5f1ea':'#f8f7ef',snow?'#263e59':'#21364f','#7e7893'),
  basin:sky(snow?'#c2e0e4':cold?'#d8d1ba':'#c6e1c6','#184e65','#427991'),
  block:sky(snow?'#e0e5e6':'#d6d4c7',snow?'#33445c':'#28384c','#796e82'),
  urban:sky(snow?'#d3d9dd':'#cdd5d2',snow?'#3c4d61':'#30394d','#7e6e79'),
  forest:sky(forest,snow?'#20344d':'#142e40','#57607b'),
  lake:sky(snow?'#99c4da':'#9fcee0','#04132d','#283f6a'),
  lakeEdge:sky('#6daec2','#497d9d','#799fd1'),
  stream:sky('#67b4c7','#477391','#6d9dc3'),
  roadEdge:sky('#c6c7b8','#322f3b','#675569'),
  road:sky('#fffef6','#816149','#ebc7ac'),
  highway:sky('#eae7dc','#c69868','#edd4b9'),
  streets:sky('#f6f6ef','#455271','#b7afbf'),
  avenue:sky('#fafbf6','#66595a','#daa897'),
  river:sky('#4385ae','#44c1ed','#6be3fb'),
  highlight:sky('#164a9e','#a4f6ff','#c1faff'),
  ink:dark<.34?'#253e4e':'#fdf0db',
  halo:dark<.34?'#fbf8ee':'#13223b',
  lakeText:dark<.21?'#1b425d':'#b5dff8',
  lakeHalo:dark<.21?'#c6e6f0':'#081937',
  sunset:hour>=12
 }
}
let nightBlocks,nightRoads,sprites;
function bloom(color){
 const el=document.createElement('canvas');el.width=el.height=80;
 const g=el.getContext('2d'),a=g.createRadialGradient(40,40,0,40,40,40);
 for(let [at,alpha] of [[0,'ff'],[.045,'f4'],[.13,'9c'],[.25,'57'],[.45,'2e'],[.8,'0b'],[1,'00']])a.addColorStop(at,color+alpha);
 g.fillStyle=a;g.fillRect(0,0,80,80);return el
}
function buildLights(){
 if(nightBlocks)return;
 sprites=[bloom('#ff8d39'),bloom('#ffcc72'),bloom('#d5eeff')];
 nightBlocks=[];nightRoads=[];
 let seed=49713;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // Scanline samples inside the same urban polygons that appear by day.
 for(let poly of M.urban){
   let pts=poly.map(xy),lo=Math.min(...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1])),
       west=Math.min(...pts.map(p=>p[0])),east=Math.max(...pts.map(p=>p[0]));
   let fine=[],med=[],main=[];
   for(let z=lo+230;z<hi;z+=580){
     let edges=[];
     for(let i=0,j=pts.length-1;i<pts.length;j=i++){
       const [x1,y1]=pts[i],[x2,y2]=pts[j];
       if((y1>z)!==(y2>z))edges.push(x1+(x2-x1)*(z-y1)/(y2-y1))
     }
     edges.sort((a,b)=>a-b);
     for(let i=1;i<edges.length;i+=2)for(let x=edges[i-1]+rand()*580;x<edges[i];x+=580){
       let intensity=rand(),p=[x+rand()*170,z+rand()*150,rand()];
       if(intensity<.066)main.push(p);else if(intensity<.296)med.push(p);else fine.push(p)
     }
   }
   nightBlocks.push({lo,hi,west,east,main,med,fine})
 }
 for(let poly of M.roads){
   let pts=poly.map(xy),dots=[];
   for(let i=1;i<pts.length;i++){
     let [u,v]=pts[i-1],[x,z]=pts[i],distance=Math.hypot(u-x,v-z);
     for(let j=rand()*2900;j<distance;j+=900+rand()*3800)dots.push([mix(u,x,j/distance),mix(v,z,j/distance),rand()])
   }
   if(dots.length)nightRoads.push({lo:Math.min(...pts.map(p=>p[1])),hi:Math.max(...pts.map(p=>p[1])),west:Math.min(...pts.map(p=>p[0])),east:Math.max(...pts.map(p=>p[0])),dots})
 }
}
function nightLights(cam,env,extent,draft,roadOnly){
 const {k,x,z}=cam,alpha=clamp((env.dark-.1)*1.35,0,1)*clamp(1.5-k/.011,0,1);
 if(alpha<.01)return;
 buildLights();
 // Cull symbols in map coordinates rather than asking canvas to clip offscreen lights.
 const cos=Math.abs(Math.cos(cam.a)),sin=Math.abs(Math.sin(cam.a)),rise=Math.sin(cam.t);
 const rx=(w*.5*cos+h*.5*sin/rise+36)/k,rz=(w*.5*sin+h*.5*cos/rise+36)/k;
 const range=Math.max(rx,rz);
 const visible=o=>o.hi>z-rz&&o.lo<z+rz&&o.east>x-rx&&o.west<x+rx;
 c.save();
 c.globalCompositeOperation='lighter';
 const point=(p,r,style)=>{
   const [u,v]=p;
   if(Math.abs(u-x)>rx||Math.abs(v-z)>rz)return;
   c.drawImage(sprites[style],u-r,v-r,r*2,r*2)
 };
 if(roadOnly){
   c.globalAlpha=alpha*.58;
   for(let o of nightRoads)if(visible(o))for(let p of o.dots){
     if(p[2]>(draft?.91:.8)||(!draft&&k>.002))point(p,(.72+p[2]*1.5)/k,p[2]>.82?1:0)
   }
   c.restore();return
 }
 c.globalAlpha=alpha*.39;
 for(let o of nightBlocks)if(visible(o)){
   const band=points=>{for(let p of points)point(p,(1.3+p[2]*3)/k,p[2]>.95?2:p[2]>.78?1:0)};
   band(o.main);
   if(!draft&&k>.00125)band(o.med);
   if(!draft&&k>.0031)band(o.fine);
 }
 // Resolve civic centers, including small coastal towns absent in the urban layer.
 for(let [name,lon,lat,rank] of townList){
   if(rank>2||rank===2&&k<.001)continue;
   const p=xy([lon,lat]);
   if(Math.abs(p[0]-x)>range||Math.abs(p[1]-z)>range)continue;
   const size=name==='Detroit'?29:name==='Grand Rapids'?22:rank?7:11;
   c.globalAlpha=alpha*.55;
   point(p,size/k,0);
   c.globalAlpha=alpha*.96;
   point(p,(rank?3.7:6.5)/k,1);
   point(p,2.1/k,2);
 }
 c.restore()
}
let coast;
function coastLight(env,k,draft){
 if(k>.009||draft)return;
 if(!coast)coast=shape(M.lakes.filter(p=>p.length>210),true);
 c.save();c.clip(coast,'evenodd');c.strokeStyle=env.lakeEdge;
 for(let [size,alpha] of [[45,.047],[23,.06],[13,.082],[7,.10],[3,.18],[1.4,.22]]){
   c.lineWidth=size/k;c.globalAlpha=alpha*(.51+env.dark*.61);c.stroke(coast)
 }
 c.restore()
}
function air(env,k,W,H){
 let a=clamp((.023-k)*70,0,1);if(a<=0)return;
 const r=Math.max(1,Math.min(H,W)*.63),v=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(r,W*.63));
 c.save();
 if(env.dusk>.015){
   const g=c.createLinearGradient(env.sunset?0:W,cy,env.sunset?W:0,cy);
   g.addColorStop(0,'#ffc58d');g.addColorStop(.27,'#ef864d8c');g.addColorStop(.72,'#ab779020');g.addColorStop(1,'#92c5ef00');
   c.globalAlpha=a*env.dusk*.39;c.fillStyle=g;c.fillRect(0,0,W,H)
 }
 v.addColorStop(0,'#91cdff12');v.addColorStop(.38,'#13244800');v.addColorStop(.74,'#0815304f');v.addColorStop(1,'#050d20cd');
 c.globalAlpha=a*env.dark;c.fillStyle=v;c.fillRect(0,0,W,H);
 c.restore()
}

function nearbyLabels(cam,boxes){
 const {k}=cam;if(k>.56||hidden)return;
 let names=townList.slice(),env=palette();
 if(k<.007)names=names.concat([['Lake Michigan',-87.14,44.2,4],['Lake Huron',-82.29,44.8,4],['Lake Superior',-87.2,47.65,4],['Lake Erie',-82.5,41.82,4],['WISCONSIN',-89,44.5,5],['ONTARIO',-81.79,46.9,5]]);
 c.save();c.textAlign='center';c.lineJoin='round';c.textBaseline='middle';
 for(let [label,lng,lat,rank] of names){
   if(rank===0&&k>.03||rank===1&&k<.0016||rank===2&&k<.006||rank===3&&k<.045||rank===3&&k>.4||rank===5&&mobile())continue;
   let [x,y]=project(cam,...xy([lng,lat]));
   let size=rank===0?14:rank===3?12:rank===4?15:13;
   c.font=(rank===4?'italic ':rank===3||rank===5?'700 ':'500 ')+size+'px Roboto, sans-serif';
   let bw=c.measureText(label).width;
   if(x<bw/2+4||x>w-bw/2-3||y<top+20||y>bottom-18||boxes.some(([X,Y,W,H])=>Math.abs(X-x)<(W+bw)/2+12&&Math.abs(Y-y)<H*.5+16))continue;
   boxes.push([x,y,bw,22]);
   c.strokeStyle=rank===4?env.lakeHalo:env.halo;c.lineWidth=3.25;
   c.strokeText(label,x,y);c.fillStyle=rank===4?env.lakeText:env.ink;c.fillText(label,x,y);
   if(rank<3){c.beginPath();c.arc(x,y-11,2.1,0,6.29);c.fill()}
 }
 c.restore()
}
// Blend the downtown detail into the same projected streets on all four sides.
function cityEdges(cam,width,height){
 const s=Math.sin(cam.a),c=Math.cos(cam.a),t=Math.sin(cam.t);
 function gradient(x,y,lower,upper,focus,fade){
   let length=Math.hypot(x,y),angle=Math.atan2(x,-y)*180/Math.PI;
   const edge=v=>'calc(50% + '+(((cx-width*.5)*x+(cy-height*.5)*y+(v-focus)*cam.k)/length).toFixed(2)+'px)';
   return 'linear-gradient('+angle+'deg, transparent '+edge(lower)+', black '+edge(lower+fade)+', black '+edge(upper-fade)+', transparent '+edge(upper)+')'
 }
 const mask=gradient(c,s/t,-958,958,cam.x,110)+','+gradient(-s,c/t,-1390,2170,cam.z,90);
 for(let card of document.querySelectorAll('#scene,#relief,#cityFallback')){
    card.style.maskImage=mask;card.style.maskComposite='intersect'
 }
}
function background(cam,city,fit){
 const {k,a,t,x,z}=cam,{w:W,h:H}=fit;
 if(city)cityEdges(cam,W,H);
 let pix=Math.min(devicePixelRatio||1,2,Math.sqrt(3100000/W/H));
 let width=Math.round(W*pix),height=Math.round(H*pix);
 if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
 let extent=Math.hypot(W,H)/(k*Math.sin(t)),low=k<.012;
 const env=palette(),{dark,sky}=env;
 c.setTransform(pix,0,0,pix,0,0);c.fillStyle=low?env.outer:k>.16?sky(env.snow?'#e0e4e7':'#cecbbc','#27374b'):env.block;c.fillRect(0,0,W,H);
 c.save();c.translate(cx,cy);c.scale(k,k*Math.sin(t));c.rotate(a);c.translate(-x,-z);
 c.lineCap=c.lineJoin='round';
 const layer=(id,data,col,stroke=0,evenodd=false)=>{
   if(stroke){c.strokeStyle=col;c.lineWidth=stroke/k}else c.fillStyle=col;
   let group=geometry(id,data,!stroke),joint=evenodd?new Path2D():null;
   for(let tile of group){
     if(tile.e<x-extent||tile.a>x+extent||tile.b>z+extent||tile.d<z-extent)continue;
     if(stroke)c.stroke(tile.p);else if(joint)joint.addPath(tile.p);else c.fill(tile.p)
   }if(joint)c.fill(joint,'evenodd')
 };
 const central=k>.076&&Math.abs(x)<4600&&Math.abs(z)<4650;
 if(low){
   layer('state',M.state,env.land,0,true);
   layer('basin',M.basin,env.basin,0,true);
   if(dark>.1)layer('basinLine',M.basin,'#9adffb4c',.8)
 }
 layer('urban',M.urban,low?env.urban:env.block);
 layer('woods',M.woods,env.forest);
 if(k>.017)layer('streets',M.streets,env.streets,clamp(k*9,.72,19));
 if(dark>.1)nightLights(cam,env,extent,fit.draft,false);
 if(!central){
   layer('lakes',M.lakes,env.lake,0,true);
   coastLight(env,k,fit.draft);
   if(k>.009||dark>.32)layer('lakes2',M.lakes,env.lakeEdge,k>.009?1:.5);
   layer('rivers',M.rivers,env.stream,clamp(18*k,low?.54:.75,7));
   if(k>.003)layer('creeks',G.rivers.slice(1).flatMap(o=>o.lines),sky('#5bafbf','#346486'),clamp(19*k,1.4,14))
 }
 if(k<.04){
   c.setLineDash([5/k,5/k]);layer('borders',M.borders,sky('#92a79d','#495a74'),.8);c.setLineDash([])
 }
 if(k>.0017)layer('arteries',M.arteries,env.avenue,clamp(14*k,1.1,20));
 layer('road',M.roads,k>.06?sky('#a29e8c','#212e48'):env.roadEdge,clamp(21*k,low?1.18:2.4,28));
 layer('road',M.roads,k>.06?env.highway:env.road,clamp(17*k,low?.8:1.7,24));
 if(dark>.1)nightLights(cam,env,extent,fit.draft,true);
 if(k<.018){
  let tw=clamp(k*700,1.5,3);
  if(dark>.15){
    layer('grand',M.grand,'#0cceff22',tw*4);
    layer('grand',M.grand,'#00d5ff33',tw*2.2)
  }
  layer('grand',M.grand,sky('#ffffff','#0b3857'),tw+1.6);
  layer('grand',M.grand,env.river,tw);
  layer('way',[G.rivers[0].lines[0]],env.highlight,tw+1.2)
 }else if(!central){
   layer('grand',M.grand,sky('#519cab','#206490'),Math.min(19,Math.max(2.6,48*k)));
   layer('channels',M.channels,sky('#549ca8','#104669'),0,true)
 }
 if(k>.004&&k<.043){
   layer('trails',G.trails.flatMap(o=>o.lines),sky('#267d5d','#49d4b1'),1.55);
   c.setLineDash([5/k,4/k]);layer('routes',G.routes.filter(o=>o.status!=='completed').flatMap(o=>o.lines),sky('#c06935','#efac71'),1.6);c.setLineDash([])
 }
 if(low){
   // Feather the generalized data into neighboring geography at the outer extent.
   const [west,north]=xy([-96,52]),[east,south]=xy([-76,38]);
   for(const [x1,z1,x2,z2] of [[west,0,west+190000,0],[east,0,east-190000,0],[0,north,0,north+155000],[0,south,0,south-155000]]){
     const fade=c.createLinearGradient(x1,z1,x2,z2);
     fade.addColorStop(0,env.outer);fade.addColorStop(1,env.outer+'00');c.fillStyle=fade;
     c.fillRect(west-10000,north-10000,east-west+20000,south-north+20000)
   }
 }
 c.restore();
 air(env,k,W,H);
 if((k>.022||preset==='parks'&&k>.012)&&Math.abs(x+3000)<extent+5400&&Math.abs(z)<extent+7570){
  if(!local)local=RS.create(surface);
  local.draw(cam,(p,y=0)=>project(cam,p[0],p[1],y),{...fit,city,env},!!fit.draft,true)
 }
 if(k<.0034&&hidden&&!city){
   // A single, unobtrusive river locator remains when text labels are hidden.
   const [px,py]=project(cam,0,642);
   c.save();
   c.fillStyle=dark>.52?'#73f3ff40':'#26479532';c.beginPath();c.arc(px,py,11,0,6.29);c.fill();
   c.fillStyle=dark>.52?'#aff7ff':'#233e8a';c.lineWidth=1.75;c.strokeStyle=dark>.52?'#103254':'#fff';
   c.beginPath();c.arc(px,py,4.2,0,6.29);c.fill();c.stroke();c.restore()
 }
}

function underlay(s){
 if(document.body.classList.contains('pastRiver'))return;
 const old=[cx,cy];cx=s.cx;cy=s.cy+s.focusY*Math.cos(s.tilt)*s.scale;
 const cam={x:s.focusX,z:s.focusZ,a:s.angle,t:s.tilt,k:s.scale};
 const key=[s.w,s.h,cx,cy,cam.x,cam.z,cam.a,cam.t,cam.k].map(v=>Math.round(v*1000)).join()+'/'+climateKey();
 if(lastCity!==key||api.redraw){background(cam,true,s);lastCity=key;api.redraw=false}
 ;[cx,cy]=old
}
const icons={bridge:'HardHat',park:'Trees',rapids:'Waves',blue:'MapPin',pearl:'MapPin',hooks:'Landmark',fulton:'MapPin'};
const pool=[];
function markers(){
 const m=stateMap,{k}=m,boxes=[],n=mobile();let count=0;
 const add=(title,id,X,Z,type,dx=0,dy=-42,main=false)=>{
   let [x,y]=project(m,X,Z);
   if(x<4||y<top+7||x>w-5||y>bottom-8)return;
   let b=pool[count];
   if(!b){
     b=document.createElement('button');b.className='atlasPin';root.append(b);pool.push(b);
     b.onclick=()=>{let v=b.dataset.target;if(v==='home')return fly('downtown');if(v==='line')return fly('greenway');if(v.startsWith('local:')){riverUI.focusCity();openDetails(v.slice(6),nowStage);return}riverUI.place(+v)}
   }
   b.hidden=false;
   if(b.dataset.target!==String(id)||b.dataset.title!==title){b.dataset.target=id;b.dataset.title=title;b.innerHTML='<span>'+icon(type)+title+'</span><u></u><em></em>';b.classList.toggle('primary',main)}
   let bw=b.firstChild.offsetWidth,bh=b.firstChild.offsetHeight,X1,Y1;
   for(let [a,f] of [[dx,dy],[dx,-dy],[-dx,dy],[0,-55],[0,58],[-80,-43],[82,44]]){
    let u=clamp(x+a,9+bw/2,w-9-bw/2),v=clamp(y+f,top+24,bottom-25);
    if(Math.abs(u-x)<bw/2&&Math.abs(v-y)<bh*.5+8||u+bw/2>w-61&&v>top+8&&v<top+285||boxes.some(([q,r,j,l])=>Math.abs(q-u)<(bw+j)/2+9&&Math.abs(r-v)<(bh+l)/2+11))continue;
    X1=u;Y1=v;break
   }
   if(X1==null){b.hidden=true;return}
   count++;boxes.push([X1,Y1,bw,bh]);let ax=X1-x,ay=Y1-y;
   b.style.cssText='left:'+x+'px;top:'+y+'px;--px:'+ax+'px;--py:'+ay+'px;--lng:'+Math.hypot(ax,ay)+'px;--theta:'+Math.atan2(-ax,ay)+'rad'
 };
 if(!hidden){
 if(k<.0034)add('Grand Rapids','line',0,642,'MapPin',0,-30,true);
 else if(k<.021&&preset!=='parks'){
   add('Grand Rapids','home',0,642,'Building2',0,-42,true);
   for(let [i,title,dy] of [[113,'Grand Haven',41],[4,'Lowell',46],[20,'Ada',-42],[104,'Eastmanville',-36],[90,'Millennium Park',49],[36,'Belmont',-53],[99,'Grand Ravines',48]]){
    let [x,z]=RS.locate(i);add(title,i,x,z,'MapPin',0,dy)
   }
 }else{
   if(k>=.205){
    const locs=[['rapids','Boulder arches',-29,655,n?84:146,-67],['park','Ah-Nab-Awen Park',-151,548,n?-62:-134,n?68:58],['blue','Blue Bridge',-31,1096,n?50:116,58],['bridge','Dams 3 & 4',19,446,-78,-77],['hooks','Public Museum',-150,975,-99,67],['pearl','Pearl St',-15,884,102,-23]];
    for(let [id,label,x,z,dx,dy] of locs)if(count<(n?4:5))add(label,'local:'+id,x,z,icons[id],dx,dy,id==='rapids')
   }else add('Downtown','home',0,642,'Building2',n?43:65,-37,true);
   for(let i of [49,84,91,90,58,62,79,87,50,61,77,53,124,123,128,127,125,126,89,93,78,63,80,82,55,59,35,92,94,97,99]){
     if(count>=(k>=.205?(n?4:5):k<.09?(n?5:6):(n?6:8)))break;
     let [x,z]=RS.locate(i),label=({79:'Amphitheater',62:'Sixth Street Dam',89:'Kent Trails',50:'Kayak launch',53:'Indian Mill Creek',55:'Adventure Park',78:'East Riverfront',80:'Market Avenue',82:'Wealthy Street',92:'Indian Mounds',94:'Grandville'})[i]||G.stops[i].name;
     add(label,i,x,z,/Park|Millennium/.test(label)?'Trees':'MapPin',i%2===1?-38:45,i%3===0?42:-44)
   }
   if(k>.075&&k<.205&&count<=3)for(let i=0;i<G.stops.length&&count<(n?5:8);i++){
     const [x,z]=RS.locate(i),label=G.stops[i].name;
     if(pool.slice(0,count).some(b=>b.dataset.target===String(i)))continue;
     add(label.length>24?label.slice(0,21)+'…':label,i,x,z,'MapPin')
   }
 }
 }
 pool.slice(count).forEach(b=>b.hidden=true);
 nearbyLabels(m,boxes)
}
let lightCity;
function atlasModel(){
 if(model&&(!model.lightweight||!model.render)){document.body.classList.remove('illustrated');return model;}
 if(!lightCity){
  const pane=document.createElement('canvas');pane.id='relief';
  pane.setAttribute('aria-hidden','true');canvas.after(pane);
  lightCity=makePlan(pane);
 }
 document.body.classList.add('illustrated');
 return lightCity
}
let settleTimer,painted;
function draw(draft=false){
 if(!document.body.classList.contains('atlas'))return;
 const {x,z,k,a,t}=stateMap;
 const visible=Math.hypot(w,h)/(2*k*Math.sin(t));
 showCity=!draft&&k>.198&&Math.abs(x)<visible+960&&Math.abs(z-390)<visible+1782;
 if(showCity&&!model&&!window.softwareDisplay())init();
 document.body.classList.toggle('showModel',showCity);
 const stamp=[x,z,k,a,t,w,h,cx,cy,devicePixelRatio,draft,hidden,climateKey()].join(',');
 if(painted!==stamp||!api.redraw){
   const layer=showCity?atlasModel():null;
   background(stateMap,showCity,{w,h,draft});api.redraw=true;
   if(layer)layer.draw({w,h,scale:k,cx,cy,angle:a,tilt:t,focusX:x,focusY:0,focusZ:z,light:climate().solar??climate().hour,stage:2,time:0});
   painted=stamp
 }
 markers();
 window.dispatchEvent(new CustomEvent('atlaschange',{detail:{x,z,a,k,t,draft,cx,cy,top,bottom}}));
 $('compass').firstChild.style.transform='rotate('+a+'rad)';$('zoomOut').disabled=k<=settings('michigan').k*1.01;$('zoomIn').disabled=k>=4.99;
 let best=['downtown','parks','greenway','michigan'].sort((a,b)=>Math.abs(Math.log(k/settings(a).k))-Math.abs(Math.log(k/settings(b).k)))[0];
 for(let b of $('presets').children)b.setAttribute('aria-pressed',String(best===b.dataset.view));
 /* The bar reads in feet, then miles. k is pixels to a meter. */
 const gap=[50,100,200,500,1000,...[1,2,5,10,20,50,100].map(v=>v*5280)].find(v=>v*.3048*k>46)||528000;
 $('scaleBar').style.width=(gap*.3048*k)+'px';$('scaleBar').textContent=gap<5280?gap.toLocaleString('en-US')+' ft':gap/5280+' mi'
}
function bound(v){
 v.k=clamp(v.k,settings('michigan').k,5);
 v.x=clamp(v.x,-387000,302000);v.z=clamp(v.z,-600000,134000);
 if(v.k===settings('michigan').k)Object.assign(v,settings('michigan'));
 return v
}
function queue(gesture=false){
 if(gesture){clearTimeout(settleTimer);settleTimer=setTimeout(()=>draw(),145)}
 if(frame)return;
 frame=requestAnimationFrame(()=>{frame=0;draw(gesture)})
}
function move(next,instant=false){
 const serial=++epoch,prev={...stateMap};goalMap=bound(next);
 if(instant||reduce){Object.assign(stateMap,goalMap);if(down.size)queue(true);else draw();return}
 let start=performance.now(),duration=clamp(250+Math.abs(Math.log(prev.k/goalMap.k))*93,290,910);
 const animate=now=>{
 if(serial!==epoch||!document.body.classList.contains('atlas'))return;
 const f=clamp((now-start)/duration,0,1),a=f*f*(3-2*f),m=stateMap;
 for(let key of ['x','z','a','t'])m[key]=mix(prev[key],goalMap[key],a);
 m.k=Math.exp(mix(Math.log(prev.k),Math.log(goalMap.k),a));
 const ratio=prev.k/goalMap.k;
 if(Math.abs(1-ratio)>.01){let b=(1/m.k-1/prev.k)/(1/goalMap.k-1/prev.k);m.x=mix(prev.x,goalMap.x,b);m.z=mix(prev.z,goalMap.z,b)}
 if(f===1)Object.assign(m,goalMap);
 draw(f<1);if(f<1)requestAnimationFrame(animate)
 };requestAnimationFrame(animate)
}
function fly(which,fast=false){
 preset=which;straight=false;
 const p=RS.parts.find(o=>o[0]===which);
 let dest=settings(which);
 if(p&&p[0]!=='all')dest={x:p[3],z:p[4],k:Math.min(w/(p[5]*.99),(bottom-top)/(p[5]*.83)),t:1.16,a:-.16};
 move(dest,fast);address(which)
}
function address(v){
 const hash=({downtown:'map',greenway:'greenway',parks:'parks',michigan:'michigan'})[v]||'parks/'+v;
 history.replaceState(null,'','#'+hash)
}
function focus(i){const [x,z]=RS.locate(i);preset='';move({x,z,k:Math.min(w/980,.92),a:-.14,t:1.08});history.replaceState(null,'','#map/site/'+i)}
function adjustZoom(factor,X=cx,Y=cy,quick=false){
 preset='';let m=quick?stateMap:goalMap||stateMap,k=clamp(m.k*factor,settings('michigan').k,5);
 let ease=straight?0:clamp(Math.log(k/.034)/2.81,0,1);
 let next={x:m.x,z:m.z,k,a:straight?0:clamp(m.a,-ease*.625,ease*.625),t:Math.PI/2-.76*ease};
 let [a,b]=offset(m,X-cx,Y-cy),[u,v]=offset(next,X-cx,Y-cy);next.x+=a-u;next.z+=b-v;
 if(quick){epoch++;goalMap=bound(next);Object.assign(stateMap,goalMap);queue(true)}else move(next)
}
const down=new Map();
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY]);epoch++;goalMap={...stateMap}};
pad.onpointermove=e=>{
 if(!down.has(e.pointerId))return;
 const points=[...down.values()],old=down.get(e.pointerId),dx=e.clientX-old[0],dy=e.clientY-old[1];
 down.set(e.pointerId,[e.clientX,e.clientY]);preset='';
 if(down.size===2){
 const pair=[...down.values()],distance=([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 if(distance(points)>2)adjustZoom(distance(pair)/distance(points),(pair[0][0]+pair[1][0])/2,(pair[0][1]+pair[1][1])/2,true)
 }else if(e.shiftKey||e.buttons===2){stateMap.a-=dx*.006;stateMap.t=clamp(stateMap.t+dy*.005,.46,Math.PI/2)}
 else {const [a,b]=offset(stateMap,dx,dy);stateMap.x-=a;stateMap.z-=b}
 goalMap={...bound(stateMap)};queue(true)
};
pad.oncontextmenu=e=>e.preventDefault();
for(let e of ['pointercancel','pointerup','lostpointercapture'])pad.addEventListener(e,f=>down.delete(f.pointerId));
pad.onwheel=e=>{e.preventDefault();adjustZoom(Math.exp(-clamp(e.deltaY,-130,130)*(e.ctrlKey?.009:.0039)),e.clientX,e.clientY,true)};
pad.ondblclick=e=>adjustZoom(2.1,e.clientX,e.clientY);
pad.onkeydown=e=>{
 if(e.key==='+'||e.key==='=')adjustZoom(2);
 else if(e.key==='-')adjustZoom(.5);
 else if(e.key==='Home')fly('downtown');
 else if(e.key.startsWith('Arrow')){const [a,b]=offset(stateMap,e.key==='ArrowLeft'?-132:e.key==='ArrowRight'?132:0,e.key==='ArrowDown'?132:e.key==='ArrowUp'?-132:0);preset='';move({...stateMap,x:stateMap.x+a,z:stateMap.z+b})}
 else return;e.preventDefault()
};
$('zoomIn').onclick=()=>adjustZoom(2.12);$('zoomOut').onclick=()=>adjustZoom(1/2.12);
$('presets').onclick=e=>{let b=e.target.closest('[data-view]');if(b)fly(b.dataset.view)};
$('compass').onclick=()=>{preset='';move({...stateMap,a:0})};
$('pitch').onclick=()=>{straight=!straight;preset='';move({...stateMap,t:straight?Math.PI/2:.81,a:straight?0:-.55});control('pitch',straight?'Tilt map':'Overhead view',straight?'Orbit':'Layers')};
function setLabels(value){
 const changed=hidden===!!value;
 hidden=!value;
 control('marksToggle',hidden?'Show map labels':'Hide map labels',hidden?'MapPinOff':'MapPin');
 $('marksToggle').setAttribute('aria-pressed',String(!hidden));
 if(changed){
   window.dispatchEvent(new CustomEvent('atlaslabels',{detail:!hidden}));
   queue()
 }
}
$('marksToggle').onclick=()=>setLabels(hidden);
setLabels(false);
function refresh(){
 painted=null;lastCity=null;api.redraw=true;
 if(document.body.classList.contains('atlas')){rect();queue()}
}
function toScreen(ll){return project(stateMap,...xy(ll))}
function toLL([x,y]){
 const [a,b]=offset(stateMap,x-cx,y-cy),[lat,lon]=riverLL([stateMap.x+a,stateMap.z+b]);return [lon,lat]
}
function goTo(ll,k=.35,fast=false){
 const [x,z]=xy(ll);
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(k))return;
 preset='';straight=true;
 move({x,z,k,a:0,t:Math.PI/2},fast)
}

function open(v){rect();if(v==='resume'){if(!goalMap)fly('downtown',true);else {draw();if(preset)address(preset)}return}if(v?.startsWith('site/')){let i=+v.split('/')[1];if(G.stops[i]){focus(i);return}}fly(v||'downtown',true)}
addEventListener('resize',()=>{if(!document.body.classList.contains('atlas'))return;rect();if(preset)fly(preset,true);else queue()});
document.fonts.ready.then(()=>{if(document.body.classList.contains("atlas"))refresh()});
const api={open,focus,fly,move,underlay,redraw:true,cam:stateMap,palette,refresh,setLabels,get labels(){return !hidden},project:toScreen,unproject:toLL,goto:goTo};return api
})();
