/* Regional view. Projection uses local equirectangular metres. Trail widths,
   landmarks and tree canopies are deliberately enlarged for the overview. */
(function(){
'use strict';
const {rivers,trails,routes,areas,stops}=corridorData;
const alpha={anchor:'#e7eddf',completed:'#5cd9a0',construction:'#ffad42',upcoming:'#ffdf52',future:'#ccb6ff'};
const names={anchor:'Place',completed:'Completed',construction:'Under construction',upcoming:'Upcoming',future:'Planned or studied'};
let stretch=false,local=null;
const RS=window.riverStretch;
const regions=[['all','Entire corridor'],['lowell','Lowell'],['ada','Ada'],['pettis','Knapp & Pettis'],['north','Belmont'],['northend','Riverside'],['downtown','Grand Rapids'],['south','Southside'],['west','Millennium'],['ottawa','Ottawa County'],['lake','Grand Haven']];
let views=regions;
Object.assign(stops[91],{lat:42.9178,lon:-85.7691});
const W=1830,H=696,center=[-85.788,43.01];
const coord=([lon,lat])=>[(lon-center[0])*1800,(center[1]-lat)*2458];
const loc=s=>stretch?RS.locate(stops.indexOf(s)):coord([s.lon,s.lat]);
const numbers=stops.map((s,i)=>i);
const primary=[113,104,67,36,20,4,90,49,31,79], labelsAt=['Grand Haven','Eastmanville','Grand Rapids','Belmont','Ada','Lowell','Millennium Park','Riverside Park','Knapp Street','Amphitheater'];
const localTargets={65:'rapids',66:'park',67:'rapids',69:'rapids',70:'pearl',71:'hooks',72:'blue',73:'blue',74:'rapids'};
const mapTouch=$('mapTouch'),controls=$('mapUI'),pins=$('areaPins');
const format=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let atlas=null,area='all',selection=-1,showing=null,filter='all',query='',fit,cam,aim,frame,stamp,pan,flat=false,windowTag='',redraw=false;
let bitmap=null,regionalFallback;


// A downstream tour uses the same map and camera as manual exploration.
const stopsLocal=[
 ['riverside',470,-4030,1470,-.34,'Riverside Park','Follow the narrow lagoon and ballfields along the east bank.'],
 ['ann',127,-2370,1120,.24,'Ann Street','Indian Mill Creek meets the Grand near the Ann Street crossing.'],
 ['leonard',171,-1030,1100,-.54,'Canal Park','Look for the play area and river landing near Leonard Street.'],
 ['sixth',37,-106,782,.44,'Sixth Street','The fish ladder sits on the west bank of the dam.'],
 ['core',5,702,1050,-.91,'Downtown','Follow the rapids from Ah-Nab-Awen Park to the Blue Bridge.'],
 ['market',-340,1725,1080,-.84,'Market Avenue','Terraces and a launch illustrate the riverfront plan.'],
 ['oxford',-905,2345,593,.86,'Oxford Trail Bridge','The former railway bridge spans the Grand and Market Avenue.'],
 ['oxford',-810,2992,893,-.35,'Oxford Street','Follow the blue trail into Black Hills. Dashes show project extensions.'],
 ['oxford',-1892,2480,1320,.24,'Butterworth Park','Look west to see how the trail system reaches Kent Trails.'],
 ['millennium',-5680,4000,2310,.61,'Millennium Park','The beach faces a lake just north of the main channel.'],
 ['johnson',-7475,5940,1600,-.42,'Johnson Park','Woodland trails meet picnic grounds beside a broad bend.']
];
const stopsWide=[
 ['lowell',4,258,.08,'Lowell','The Flat River joins the Grand at the eastern end of the Greenway.'],
 ['ada',20,263,-.31,'Ada','The Thornapple River meets the Grand near the covered bridge.'],
 ['north',36,347,.34,'Belmont','The Rogue joins the Grand upstream of Riverside Park.'],
 ['downtown',67,295,-.92,'Grand Rapids','The downtown rapids are one reach of a much longer river.'],
 ['west',90,245,-.36,'Millennium to Johnson','The river bends west into a chain of lakes and wetlands.'],
 ['ottawa',104,356,.34,'Ottawa County','Bayous and floodplain parks line the approach to the coast.'],
 ['lake',113,246,-.23,'Grand Haven','The Grand River flows into Lake Michigan at the piers.']
].map(([code,i,...rest])=>[code,...coord([stops[i].lon,stops[i].lat]),...rest]);
let tourIndex=-1;
function tourExit(){
  tourIndex=-1;$('tourBar').hidden=true;document.body.classList.remove('touring');$('tour').setAttribute('aria-pressed','false')
}
function tourAt(n){
 if(section)closePanel();
 let list=stretch?stopsLocal:stopsWide;
 if(n>=list.length){navigate(stretch?'parks':'greenway');return}
 tourIndex=(n+list.length)%list.length;
 const [id,x,z,span,a,title,caption]=list[tourIndex];
 area=id;selection=-1;filter='all';query='';flat=false;control('style','Switch to overhead map','Layers');
 document.body.classList.add('touring');$('tourBar').hidden=false;$('tour').setAttribute('aria-pressed','true');
 $('tourNumber').textContent=(tourIndex+1)+' / '+list.length+'   ·   '+(stretch?'Park to park':'Lowell to Lake Michigan');
 $('tourTitle').textContent=title;$('tourDetail').textContent=caption;
 $('tourNext').setAttribute('aria-label',tourIndex===list.length-1?'Finish tour':'Next stop');
 $('tourNext').innerHTML=icon(tourIndex===list.length-1?'Check':'ChevronRight');
 updateBar();fit=size();fit.fit=stretch?RS.overall(fit,narrow(),false).k:fit.fit;
 let t=stretch?.52:.63,k=Math.min(fit.w/(span*(narrow()?.89:1.31)),(fit.end-fit.start)/(span*.71));
 aim={x,z,k:Math.max(fit.fit,k),a,t};
 if(!cam)cam={...aim};
 history.replaceState(null,'',stretch?'#parks/tour/'+(tourIndex+1):'#greenway/tour/'+(tourIndex+1));
 invalidate()
}
function finishTour(){navigate(stretch?'parks/'+area:'greenway')}
$('tour').onclick=()=>{if(tourIndex>=0)return finishTour();const stops=stretch?stopsLocal:stopsWide;tourAt(Math.max(0,stops.findIndex(r=>r[0]===area)))};
$('tourPrev').onclick=()=>tourAt(tourIndex-1);
$('tourNext').onclick=()=>tourAt(tourIndex+1);
$('tourEnd').onclick=finishTour;
function contextMap(){
 const on=area!=='all'||cam.k>fit.fit*1.19;
 $('locator').hidden=!on;
 let units=stretch?1:45.27,px=1609.344*cam.k/units;
 const possibilities=[.015625,.03125,.0625,.125,.25,.5,1,2,5,10,20,40,60,80];
 let mi=possibilities.filter(n=>n*px<90).at(-1)||.015625;
 $('distance').style.width=mi*px+'px';$('distance').textContent=mi<.125?Math.round(mi*5280)+' ft':mi+' mi';
 if(!on)return;
 let c=$('where').getContext('2d'),ps=rivers[0].lines[0].filter(([lon])=>lon<=-85.335);
 let xy=([lon,lat])=>[10+(lon+86.267)*330,80-(lat-42.902)*389];
 c.clearRect(0,0,330,88);c.lineJoin='round';c.lineCap='round';
 function route(points,color,w){c.beginPath();for(let p of points)c.lineTo(...xy(p));c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 route(ps,'#91c4f7',5);route(ps.filter(([x,y])=>x> -85.779&&x< -85.655&&y<43.027),'#81f6da',7);
 let loc=stretch?riverLL([cam.x,cam.z]).reverse():[cam.x/1800+center[0],center[1]-cam.z/2458];
 let [x,y]=xy(loc);
 c.beginPath();c.arc(clamp(x,10,320),clamp(y,10,78),8,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.strokeStyle='#233b88';c.lineWidth=3;c.stroke()
}

function makeGround(){
 const image=document.createElement('canvas');image.width=4096;image.height=1558;
 const c=image.getContext('2d',{willReadFrequently:true});c.scale(image.width/W,image.height/H);c.translate(W/2,H/2);c.lineJoin='round';c.lineCap='round';
 let seed=412;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const draw=(line,col,width,dash=[])=>{
  if(line.length<2)return;
  c.beginPath();line.forEach((p,j)=>j?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
 };
 function patch(x,z,rx,rz,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,z,rx,rz,0,0,Math.PI*2);c.fill()
 }
 const main=rivers[0].lines[0].map(coord);
 c.fillStyle='#e7e1ca';c.fillRect(-W/2,-H/2,W,H);
 for(let i=0;i<5200;i++){
   let x=rnd()*W-W/2,z=rnd()*H-H/2;
   patch(x,z,6+22*rnd(),4+17*rnd(),rnd()<.4?'#acba8318':'#fefde625')
 }
 const treeSpots=[];
 for(let v of rivers){
   for(let line of v.lines){
    let ps=line.map(coord),w=v===rivers[0]?20:6;
    draw(ps,'#b9c790',w*3.7);draw(ps,'#9fbd81',w*2.0);
    for(let j=0;j<ps.length-1;j++){
     let [x,z]=ps[j],[X,Z]=ps[j+1],len=Math.hypot(X-x,Z-z);
     for(let p=0;p<len;p+=rnd()*10+4){
       let d=(rnd()>.5?1:-1)*w*(.6+rnd()*1.76);
       let a=x+(X-x)*p/len-(Z-z)*d/len,b=z+(Z-z)*p/len+(X-x)*d/len;
       if(Math.abs(a)<W/2-8&&Math.abs(b)<H/2-8){patch(a,b,w*.58,w*.53,rnd()>.45?'#8fb6718c':'#799f6052');if(w>10||rnd()<.21)treeSpots.push([a,b])}
     }
    }
   }
 }
 for(let j of [2,7,12,15,17,27,36,45,46,49,58,90,91,98,99,100,104,107,109,110]){
   let [x,z]=loc(stops[j]);patch(x,z,23,19,'#88ab67');
   for(let k=0;k<17;k++)treeSpots.push([x+rnd()*41-20,z+rnd()*32-16])
 }
 for(let j of [4,15,34,67,79,94,112]){
   const [x,z]=loc(stops[j]);
   patch(x,z,j===67?41:23,j===67?53:20,'#d5ccb0')
 }
 for(let v of rivers){
   for(let line of v.lines){
     let w=v===rivers[0]?12:['Rogue River','Thornapple River','Flat River'].includes(v.name)?4:2;
     if(v===rivers[0]&&line.length<30)w=3;
     draw(line.map(coord),'#f6f0cf',w+2.2);draw(line.map(coord),'#357e9f',w);draw(line.map(coord),'#58acc2',w*.65);
   }
 }
 const coast=[[-86.22,43.16],[-86.235,43.113],[-86.245,43.071],[-86.249,43.063],[-86.249,43.048],[-86.239,43.023],[-86.232,42.995],[-86.225,42.916],[-86.217,42.855],[-86.33,42.85],[-86.33,43.16]].map(coord);
 draw(coast,'#f9efcd',9);c.closePath();c.fillStyle='#68b1c6';c.fill();
 draw(main.slice(-3),'#489bb7',11);
 for(let i=0;i<1120;i++){
    let x=-W/2+rnd()*155,z=rnd()*H-H/2;
    if(c.isPointInPath((x+W/2)*image.width/W,(z+H/2)*image.height/H))continue;
    if(x< -866)patch(x,z,rnd()*7+.25,.39,'#ffffff44');
 }
 for(let t of trails)if(!t.name?.startsWith("Oxford"))for(let line of t.lines){let ps=line.map(coord);draw(ps,'#f5f1d6',3.8);draw(ps,'#317659',2.2)}
 for(let [lines,color,dash] of [[oxfordTrail.lines,'#19398d',[]],[oxfordTrail.extensions,'#bd6624',[3,2]]])for(let line of lines){
    let ps=line.map(p=>coord(riverLL(p).reverse()));draw(ps,'#fffae8',5);draw(ps,color,3,dash)
 }
 for(let t of routes)if(t.id!=='oxford')for(let line of t.lines){
   const points=line.map(coord);
   draw(points,'#f4f3da',4.5);
   const completed=t.status==='completed';
   draw(points,completed?'#218061':'#bd6624',2.85,completed?[]:[4,3])
 }
 // Ottawa connections shown as separate diagrammatic segments, never as navigation.
 const sections=[
 [1,[[-86.25,43.057],[-86.243,43.057],[-86.233,43.061]]],
 [0,[[-86.233,43.061],[-86.216,43.057],[-86.204,43.057],[-86.199,43.052]]],
 [1,[[-86.199,43.052],[-86.165,43.032],[-86.151,43.025],[-86.143,43.026],[-86.128,43.032],[-86.110,43.032],[-86.110,43.035],[-86.085,43.035],[-86.062,43.036],[-86.0404,43.0275]]],
 [0,[[-86.0404,43.0275],[-86.032,43.022],[-86.017,43.009],[-86.002,42.999],[-85.993,43.001],[-85.979,43.006],[-85.975,43.012],[-85.9584,43.0139],[-85.943,43.008],[-85.938,42.997],[-85.938,42.951],[-85.918,42.951]]],
 [1,[[-85.918,42.951],[-85.895,42.951],[-85.895,42.942],[-85.8813,42.9449],[-85.869,42.938],[-85.858,42.942]]],
 [0,[[-85.858,42.942],[-85.842,42.934],[-85.823,42.935],[-85.819,42.931],[-85.812,42.926]]],
 [1,[[-85.812,42.926],[-85.81,42.915],[-85.799,42.911],[-85.795,42.915],[-85.7825,42.9145]]]
 ];
 for(let [exists,line] of sections){draw(line.map(coord),'#fff4db',4.2);draw(line.map(coord),exists?'#317659':'#bd6624',2.6,exists?[]:[5,3])}
 // Thin geographic graticule.
 for(let x=-86.3;x<=-85.25;x+=.05)draw([coord([x,42.8]),coord([x,43.2])],'#14384717',.6);
 for(let y=42.85;y<=43.2;y+=.05)draw([coord([-86.4,y]),coord([-85.1,y])],'#14384717',.6);
 const pixels=c.getImageData(0,0,image.width,image.height).data;
 const trees=treeSpots.filter(([x,z])=>{
   const i=(Math.floor((z/H+.5)*image.height)*image.width+Math.floor((x/W+.5)*image.width))*4;
   return pixels[i+1]>pixels[i]&&pixels[i+1]>pixels[i+2]&&pixels[i+1]>120;
 });
 return {image,trees,rnd};
}
function placeLandmarks({box,beam,ball}){
 const props=[[113,'light',1.6],[20,'ada',1.23],[2,'falls',.72],[4,'lowell',1.2],[67,'rapids',1.55,17,2],[79,'stage',.63,-14,15],[95,'arch',.92],[90,'park',.8],[36,'park',.9],[49,'park',.88],[99,'park',1.1],[110,'park',.96],[104,'park',.8]];
 for(let [i,name,f,dx=0,dz=0] of props){
   let [x,z]=loc(stops[i]);x+=dx;z+=dz;
   const p=(a,b,c)=>[x+f*a,f*b,z+c*f];
   miniature(name,{box:(a,b,c,w,h,d,k,rot)=>box(...p(a,b,c),w*f,h*f,d*f,k,rot),beam:(a,b,r,k)=>beam(p(...a),p(...b),r*f,k),ball:(a,b,c,w,h,d,k)=>ball(...p(a,b,c),w*f,h*f,d*f,k)})
 }

}
function buildAtlas(){
 const {image,trees,rnd}=makeGround();
 bitmap=image;
 if(!model?.render){
   regionalFallback=document.createElement('canvas');regionalFallback.className='plain-region';$('region').prepend(regionalFallback);return {simple:true,draw:makeRelief(trees,rnd,placeLandmarks)}
 }
 const {render,batches,plane,tx}=model,T=THREE;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,5,6000);
 const plinth=batches(scene),relief=new T.Group();scene.add(relief);
 const B=batches(relief),{box,beam,ball}=B;
 let m=tx(image.getContext('2d'));m.anisotropy=8;
 let ground=plane(scene,new T.PlaneGeometry(W,H),new T.MeshLambertMaterial({map:m}),false,true);ground.rotation.x=-Math.PI/2;
 for(let [y,h,col] of [[-2,3.85,'#975f43'],[-6.7,5.6,'#bb9666'],[-13,7,'#9b714f'],[-20.5,8,'#6f5946'],[-27,5.2,'#413e39'],[-31,3,'#b2915e'],[-36.5,8,'#2c3842']])plinth.box(0,y,0,W,h,H,col);plinth.finish();
 const sun=new T.DirectionalLight(0xffe8b8,.66);sun.position.set(-880,1050,-410);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-1120,right:1120,top:880,bottom:-880,near:5,far:3000});sun.shadow.bias=-.0002;sun.shadow.normalBias=.8;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);
 scene.add(sun,new T.HemisphereLight(0xfffcff,0xaaa596,.67));
 const leaf=['#2d6c4a','#457e42','#5f923c','#779937','#819d4c','#749558','#43815c'];
 for(let [x,z] of trees){
   let r=2.4+rnd()*4.4;
   box(x,r*.45,z,.73,r*.92,.74,'#7b5844');ball(x,r*.9,z,r,r*1.45,r,leaf[Math.floor(rnd()*leaf.length)]);
 }
 placeLandmarks(B); B.finish();
 return {render,scene,camera,ground,relief,shadow:true};
}
const narrow=()=>innerWidth<700&&innerHeight>innerWidth;
const radius=()=>narrow()?19:16;
const topDown=()=>flat?Math.PI/2-.001:narrow()?.96:.855;
function size(){
 const top=$('mapMode').getBoundingClientRect().bottom+12;
 const end=controls.getBoundingClientRect().top-10;
 const start=tourIndex>=0?Math.max(top+12,$('tourBar').getBoundingClientRect().bottom+10):narrow()?Math.max(top,document.querySelector('h1').getBoundingClientRect().bottom+62):Math.max(top+10,innerHeight*.21),room=Math.max(140,end-start);
 let theta=narrow()?1.49:-.132;
 let a=Math.abs(Math.cos(theta)),b=Math.abs(Math.sin(theta));
 let fit=Math.min((innerWidth-28)/(W*a+H*b),room/((W*b+H*a)*Math.sin(topDown())+38));
 return {w:innerWidth,h:innerHeight,fit,start,end,y:start+room*.515,theta}
}
function isValid(i){
 let s=stops[i];return (stretch?(area==='all'?!!RS.nameAt(i):RS.parts.find(p=>p[0]===area)?.slice(6).includes(i)):(!s.localOnly&&(area==='all'||s.area===area)))&&(filter==='all'||s.status===filter)&&(!query||[s.name,s.place,s.lead,s.blurb].join(' ').toLowerCase().includes(query.toLowerCase()))
}
function project([X,Z],y=0){
 const {a,x,z,k,t}=cam;let dx=X-x,dz=Z-z;
 return [fit.w*.5+(Math.cos(a)*dx-Math.sin(a)*dz)*k,fit.y+((Math.sin(a)*dx+Math.cos(a)*dz)*Math.sin(t)-y*Math.cos(t))*k];
}
function orient(around,instant=false){
 fit=size();
 if(stretch){
   aim=RS.overall(fit,narrow(),flat);
   fit.fit=aim.k;
   if(around>=0||area!=='all'){
     const part=RS.parts.find(p=>p[0]===area)||RS.parts[0];
     const [x,z]=around>=0?RS.locate(around):area==='oxford'&&narrow()?[-1100,2790]:part.slice(3,5);
     const size=around>=0?485:part[5];
     const t=flat?Math.PI/2-.001:.88;
     aim={x,z,k:Math.min((fit.w-30)/(size*(narrow()?.77:1.25)),(fit.end-fit.start-24)/(size*Math.sin(t))),a:flat?0:area==='oxford'?.05:-.31,t}
   }
   if(instant||!cam)cam={...aim};
   invalidate();return
 }
 let x=0,z=0,k=fit.fit,a=fit.theta,t=topDown();
 if(around>=0){
   [x,z]=loc(stops[around]);k=Math.min(innerWidth/130,(fit.end-fit.start)/92,14);a=0;t=flat?Math.PI/2-.001:1.07;
 }else if(area!=='all'){
   let list=stops.filter(p=>!p.localOnly&&p.area===area).map(loc),xvals=list.map(p=>p[0]),zvals=list.map(p=>p[1]),x1=Math.min(...xvals),x2=Math.max(...xvals),z1=Math.min(...zvals),z2=Math.max(...zvals);
   x=(x1+x2)/2;z=(z1+z2)/2;a=0;t=flat?Math.PI/2-.001:1.02;
   k=Math.min((innerWidth-44)/(x2-x1+98),(fit.end-fit.start-40)/((z2-z1+82)*Math.sin(t)),8)
 }
 aim={x,z,k:Math.max(fit.fit,k),a,t};
 if(instant||!cam)cam={...aim};
 invalidate()
}
function renderPlane(){
 let ctx=regionalFallback.getContext('2d'),r=Math.min(devicePixelRatio,2);
 regionalFallback.width=fit.w*r;regionalFallback.height=fit.h*r;
 let [x,y]=project([0,0]),{a,t,k}=cam;ctx.scale(r,r);ctx.translate(x,y);ctx.scale(k,k*Math.sin(t));ctx.rotate(a);ctx.save();ctx.shadowColor='#0a21386b';ctx.shadowBlur=22;ctx.shadowOffsetY=18;ctx.fillStyle='#584534';ctx.fillRect(-W/2,-H/2,W,H);ctx.restore();
 ctx.setTransform(r,0,0,r,0,0);
 const corners=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]];
 for(let [depth,c] of [[-40,'#263448'],[-34,'#967351'],[-30,'#423937'],[-25,'#82614a'],[-18,'#947755'],[-10,'#ac956e'],[-5,'#6a5240']]){
    ctx.fillStyle=c;ctx.beginPath();for(let p of corners)ctx.lineTo(...project(p,depth));ctx.closePath();ctx.fill()
 }
 ctx.save();ctx.translate(x,y);ctx.scale(k,k*Math.sin(t));ctx.rotate(a);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,-W/2,-H/2,W,H);ctx.restore();
 if(!flat)atlas.draw(ctx,cam,project,fit)
}
function paint(){
 if(!wideView)return;
 const {w,h,y}=fit,{x,z,a,t,k}=cam;
 if(stretch){
   if(!local)local=RS.create();
   local.canvas.hidden=false;
   local.draw(cam,project,fit,flat);
   $('satellite').href=mapsAt([cam.x,cam.z],Math.max(12,Math.min(19,Math.round(Math.log2(114900*cam.k)))));
 }else{
 if(!atlas)atlas=buildAtlas();
 if(atlas.simple)renderPlane();
 else{
  const {render,scene,camera:c}=atlas;
  if(stamp!==w+'x'+h){
    render.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(2900000/w/h)));render.setSize(w,h,false);stamp=w+'x'+h
  }
  c.left=-w*.5/k;c.right=w*.5/k;c.top=y/k;c.bottom=-(h-y)/k;
  c.position.set(x+Math.sin(a)*Math.cos(t)*2700,Math.sin(t)*2700,z+Math.cos(a)*Math.cos(t)*2700);
  c.lookAt(x,0,z);c.updateProjectionMatrix();c.updateMatrixWorld();
  if(atlas.relief.visible===flat){atlas.relief.visible=!flat;atlas.shadow=true}
  if(atlas.shadow){render.shadowMap.needsUpdate=true;atlas.shadow=false}
  render.render(scene,c)
 }
 }
 const title=document.querySelector('h1');
 $('region').classList.toggle('closer',k>fit.fit*1.175||area!=='all');
 title.style.opacity=clamp(1.15-(k/fit.fit-1)*1.8,0,1);
 contextMap();drawPins()
}
function invalidate(){
 redraw=true;if(frame||!wideView)return;
 frame=requestAnimationFrame(function tween(){
    frame=0;if(!wideView)return;
    let active=false;
    for(let key in aim){let delta=aim[key]-cam[key];if(Math.abs(delta)>(['x','z'].includes(key)?.023:.0008)&&!reduce&&!slow){cam[key]+=delta*.215;active=true}else cam[key]=aim[key]}
    if(redraw||active)paint();
    redraw=active;if(active)frame=requestAnimationFrame(tween)
 })
}
function limit(v){if(stretch){v.x=clamp(v.x,-8390,1410);v.z=clamp(v.z,-5050,6780);v.k=clamp(v.k,fit.fit*.82,3.8);return v}v.x=clamp(v.x,-W/2,W/2);v.z=clamp(v.z,-H/2,H/2);v.k=clamp(v.k,fit.fit*.82,28);return v}
function viewScale(factor,X=fit.w/2,Y=fit.y){
 const a=aim.a,before=aim.k,after=clamp(before*factor,fit.fit*.82,stretch?3.8:28),dx=(X-fit.w/2)*(1/before-1/after),dy=(Y-fit.y)*(1/before-1/after)/Math.sin(aim.t);
 aim.x+=Math.cos(a)*dx+Math.sin(a)*dy;aim.z+=-Math.sin(a)*dx+Math.cos(a)*dy;aim.k=after;limit(aim);invalidate()
}
function move(dx,dy){
 let {t,a,k}=aim;dy/=Math.sin(t);
 aim.x-=(Math.cos(a)*dx+Math.sin(a)*dy)/k;
 aim.z-=(-Math.sin(a)*dx+Math.cos(a)*dy)/k;limit(aim);invalidate()
}
const touches=new Map();
const distance=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
mapTouch.onpointerdown=e=>{mapTouch.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY})};
mapTouch.onpointermove=e=>{
 let p=touches.get(e.pointerId);if(!p)return;
 let prev=touches.size===2?distance():0;
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.size===1){if(e.shiftKey){aim.a-=(e.clientX-p.x)*.005;invalidate()}else move(e.clientX-p.x,e.clientY-p.y)}
 if(touches.size===2&&prev>12){let [a,b]=touches.values();viewScale(distance()/prev,(a.x+b.x)*.5,(a.y+b.y)*.5)}
};
for(let ev of ['pointercancel','pointerup','lostpointercapture'])mapTouch.addEventListener(ev,e=>touches.delete(e.pointerId));
mapTouch.onwheel=e=>{e.preventDefault();viewScale(Math.exp(-clamp(e.deltaY,-110,110)*.0035),e.clientX,e.clientY)};
mapTouch.ondblclick=e=>viewScale(1.8,e.clientX,e.clientY);
mapTouch.onkeydown=e=>{const s=e.key;if(s==='+'||s==='=')viewScale(1.35);else if(s==='-')viewScale(.72);else if(s==='Home')fly('all');else if(s.startsWith('Arrow'))move((s==='ArrowLeft'?1:s==='ArrowRight'?-1:0)*65,(s==='ArrowUp'?1:s==='ArrowDown'?-1:0)*65);else return;e.preventDefault()};

function makePin(){
 const btn=document.createElement('button');btn.className='gPin';btn.hidden=true;pins.append(btn);
 btn.onclick=()=>{
   if(btn.dataset.area){fly(btn.dataset.area);return}
   const cluster=btn.dataset.cluster.split(',').map(Number);
   if(cluster.length>1){
     if(cam.k>(stretch?1.85:15)){showList(cluster);return}
     let pts=cluster.map(i=>loc(stops[i]));
     aim.x=pts.reduce((v,p)=>v+p[0],0)/pts.length;aim.z=pts.reduce((v,p)=>v+p[1],0)/pts.length;
     aim.k=Math.min(cam.k*2.7,stretch?3.8:27);invalidate()
   }else showPlace(cluster[0])
 };
 return btn
}
const pool=[];
function drawPins(){
 let used=0;const {w,start,end}=fit;
 if(tourIndex>=0){for(let btn of pool)btn.hidden=true;return}
 const main=area==='all'&&cam.k<fit.fit*1.85&&filter==='all'&&!query;
 function pin(x,y,title,ids,code,offset,side=0){
   let btn=pool[used]||(pool[used]=makePin());used++;
   let key=[title,ids.join(','),code,offset].join('|');
   if(btn.dataset.key!==key){
     btn.dataset.key=key;btn.dataset.area=code||'';btn.dataset.cluster=ids.join(',');
     btn.setAttribute('aria-label',(code?title:'')|| (ids.length>1?ids.length+' places. Zoom in':stops[ids[0]].name));
     btn.title=btn.getAttribute('aria-label');
     btn.className='gPin '+(title?'named':ids.length===1?'single':'grouped');
     btn.style.setProperty('--kind',alpha[stops[ids[0]].status]);
     btn.innerHTML=title?'<span>'+format(title)+icon('Plus')+'</span><em></em>':ids.length===1?'<em></em>':ids.length;
   }
   btn.hidden=false;
   btn.style.left=x+'px';btn.style.top=y+'px';
   if(title){
     const width=btn.firstChild.offsetWidth;
     let shift=clamp(x,width*.5+7,w-width*.5-7)-x;
     let py=clamp(y+offset,start+19,end-20)-y;
     if(!code&&Math.abs(py)<30)py=y+41<end?41:-41;
     if(narrow()&&code){
       const right=stretch?['Riverside Park','Downtown','Millennium Park'].includes(title):['Grand Haven','Grand Rapids','Belmont','Lowell'].includes(title);
       shift=(right?w-width*.5-10:width*.5+10)-x;
       if(Math.abs(shift)<width*.5+8)shift=(right?width*.5+10:w-width*.5-10)-x;
       py=clamp(y+offset,start+15,end-13)-y;
     }
     if(side){shift=clamp(x+side*(width*.5+29),width*.5+7,w-width*.5-7)-x;py=clamp(y+offset,start+18,end-20)-y}
     btn.style.setProperty('--spin',Math.atan2(-shift,py)+'rad');
     btn.style.setProperty('--dx',shift+'px');btn.style.setProperty('--dy',py+'px');
     btn.style.setProperty('--stick',Math.max(2,Math.hypot(shift,py))+'px');
     btn.classList.toggle('south',py>0);
   }
 }
 if(main&&stretch){
   const labels=[[49,'Riverside Park','riverside',-59],[58,'Canal Park','leonard',58],[67,'Downtown','core',-77],[84,'Oxford Trail','oxford',64],[90,'Millennium Park','millennium',-66],[91,'Johnson Park','johnson',49]];
   for(let [i,title,code,offset] of labels){
      let [x,z]=project(RS.locate(i));
      if(x<0||x>w||z<start-2||z>end+2)continue;
      pin(x,z,title,[i],code,narrow()?0:offset)
   }
 }else if(main){
   const offsets=narrow()?[6,-7,-15,30,-18,0]:[-64,67,-100,-63,-63,64,80];
   offsets.forEach((y,i)=>{
    const n=primary[i],s=stops[n],[x,z]=project(loc(s));
    if(x<0||x>w||z<start-7||z>end+7)return;
    pin(x,z,labelsAt[i],[n],s.area,y)
   })
 }else{
   let groups=[];
   for(let i of numbers.filter(isValid)){
     let [x,y]=project(loc(stops[i]));if(x<6||x>w-6||y<start+8||y>end-9)continue;
     let a=groups.find(g=>Math.hypot(g.x-x,g.y-y)<radius()*(stretch&&area==='oxford'?1.17:1.85));
     if(a){let k=a.ids.length;a.x=(a.x*k+x)/(k+1);a.y=(a.y*k+y)/(k+1);a.ids.push(i)}
     else groups.push({x,y,ids:[i]})
   }
   const placed=[];
   const ox=stretch&&area==='oxford';
   if(ox)groups.sort((a,b)=>Number(stops[b.ids[0]].name==='Oxford Trail Bridge')-Number(stops[a.ids[0]].name==='Oxford Trail Bridge'));
   for(let g of groups){
     if(ox&&g.ids.length===1&&stops[g.ids[0]].name==='Oxford Trail Bridge'){
       let side=g.x>w*.46?-1:1;
       if(g.x<175)side=1;
       let dy=8;
       placed.push({x:g.x+side*110,y:g.y+dy+48});
       pin(g.x,g.y,'Oxford Trail Bridge',g.ids,null,dy,side);continue
     }
     let t=g.ids.length===1&&(g.ids[0]===selection||groups.length===1||(
       groups.length<15&&!groups.some(o=>o!==g&&Math.abs(o.x-g.x)<135&&Math.abs(o.y-g.y+48)<44)&&
       !placed.some(o=>Math.abs(o.x-g.x)<229&&Math.abs(o.y-g.y)<44)));
     if(t)placed.push(g);
     if(t&&(g.y<start+45||g.y>end-30))t=false;
     let id=g.ids[0],label=(stretch&&({
       84:'Oxford Trail',48:'North river trail',50:'Accessible kayak launch',51:'Westside Park',52:'Scribner Avenue',54:'Leonard to Ann trail',55:'Adventure Park',56:'Upper Reach',57:'River North',64:'Post office site',65:'Downtown loop',67:'Lower Reach rapids',71:'Public Museum',72:'Blue Bridge trail',74:'Boulder arches',75:'Fulton & Market',76:'US-131 underpass',78:'East Riverfront Park',80:'Market riverfront trail',81:'Market Avenue housing',83:'Oxford Trail connector',84:'Oxford Trail',88:'Proposed boat ramp',89:'Kent Trails trailhead',93:'Adaptive bike trails'
     })[id])||stops[id].name;
     pin(g.x,g.y,t?(label.length>28?label.slice(0,26)+'…':label):'',g.ids,null,-48)
   }
 }
 for(let i=used;i<pool.length;i++)pool[i].hidden=true;
 $('mapMore').disabled=cam.k>=(stretch?3.795:27.99);$('mapLess').disabled=cam.k<=fit.fit*.821;
}
function updateBar(){
 for(let b of $('areaNav').children)b.setAttribute('aria-pressed',b.dataset.area===area);
 const n=numbers.filter(isValid).length;
 $('projectLegend').textContent=stretch&&area==='oxford'?'Extension':'Project area';
 $('region').classList.toggle('oxford',stretch&&area==='oxford');
 $('mapKicker').textContent=area==='all'?'79 river miles  ·  48 riverfront parks':'Grand River Greenway  /  '+(area==='lake'||area==='ottawa'?'West':'Kent');
 if(stretch){
  $('mapKicker').textContent=area==='all'?'Grand Rapids  /  9 sections':area==='oxford'?'Black Hills  /  West to south bank':area==='market'?'Grand Rapids  /  Riverfront plans':'Grand Rapids  /  Park to park';
  $('mapArea').textContent=RS.parts.find(p=>p[0]===area)[2];
 }else $('mapArea').textContent=area==='all'?'Lowell to Lake Michigan':areas.find(a=>a.id===area).name;
 $('listCount').textContent=n+(n===1?' place':' places');
 $('mapList').classList.toggle('isFiltered',filter!=='all'||!!query);
}
function fly(id,instant=false){
 if(tourIndex>=0)tourExit();
 if(!stretch&&!instant&&location.hash.startsWith('#greenway/tour/'))history.replaceState(null,'','#greenway');
 if(stretch&&!instant)history.replaceState(null,"",id==="all"?"#parks":"#parks/"+id);
 if(section)closePanel();
 area=id;selection=-1;filter='all';query='';updateBar();orient(-1,instant);
 const act=$('areaNav').querySelector('[aria-pressed="true"]');
 if(act){let nav=$('areaNav');nav.scrollTo({left:Math.max(0,act.offsetLeft-nav.offsetLeft+act.offsetWidth/2-nav.clientWidth/2),behavior:reduce?'auto':'smooth'})}
}
const cssSel=document.querySelector('h1 text');
let priorLight=19;
function switchView(toMap,parks=false){
 tourExit();if(riverIndex<0)setPhase(2,true);
 stretch=parks;views=stretch?RS.parts:regions;
 document.body.classList.toggle('stretch',stretch);
 $('areaNav').innerHTML=views.map(([id,n])=>'<button data-area="'+id+'">'+format(n)+'</button>').join('');
 $('satellite').hidden=!stretch;
 if(regionalFallback)regionalFallback.hidden=stretch;
 if(local)local.canvas.hidden=!stretch;
 if(section)closePanel();
 if(vista>=0)setVista(-1);
 timePanel(false);playing(false);spinSet(false);
 canvas.style.maskImage='';wideView=toMap;document.body.classList.toggle('wideView',toMap);
 $('region').hidden=!toMap;$('cityMode').setAttribute('aria-pressed',!toMap);$('regionMode').setAttribute('aria-pressed',toMap&&!stretch);$('parkMode').setAttribute('aria-pressed',stretch);
 canvas.setAttribute('aria-hidden',String(toMap));canvas.tabIndex=toMap?-1:0;canvas.style.visibility=stretch?'hidden':'visible';
 cssSel.textContent=stretch?'GRAND RIVER':toMap?'GREENWAY':'RIVER BRAIN';document.querySelector('h1').setAttribute('aria-label',stretch?'Riverside Park to Johnson Park':toMap?'Grand River Greenway':'River Brain');
 if(toMap){
   priorLight=lighting;document.body.classList.remove('bright');stamp=null;
   if(atlas)atlas.shadow=true;
   fly('all',true)
 }else{
   light(priorLight);model?.refresh?.();adjust()
 }
}
function navigate(mode){
 if(location.hash==='#'+mode)route();
 else location.hash=mode
}
function route(){
 if(window.riverUI?.applyHash())return;
 const id=location.hash.slice(1);
 if(/^((parks|greenway)\/tour(\/\d+)?)$/.test(id)){
   switchView(true,id.startsWith('parks/'));tourAt(Math.max(0,(parseInt(id.split('/')[2],10)||1)-1))
 }else if(id==='parks'||id.startsWith('parks/')){
   switchView(true,true);let sub=id.slice(6);
   if(sub&&RS.parts.some(p=>p[0]===sub))fly(sub,true)
 }else if(id==='greenway'||id.startsWith('place/')){
   switchView(true);
   if(id.startsWith('place/')){
     let i=stops.findIndex(p=>p.id===id.slice(6));if(i>=0)showPlace(i)
   }
 }else{
   if(wideView)switchView(false);
   if(section)closePanel();
   if(id==='history'||id.startsWith('history/')||id.startsWith('timeline/')){
     if(vista>=0)setVista(-1);
     const q=timeRow.findIndex(row=>row.id===id.split('/')[1]);
     recenter();setPhase(firstEra+Math.max(0,q),true);paused=true
   }else if(id==='skyline')setVista(1);
   else if(id==='freeway')setVista(0);
   else if(id==='rocks')setVista(4);
   else {if(vista>=0)setVista(-1);if(riverIndex<0||id==='downtown')setPhase(2,true)}
 }
}
function showPanel(name,ht){
 panel('corridor',ht);drawer.setAttribute('aria-label',name);$('previous').hidden=true;
 content.scrollTop=0;
}
let lastListArea=null;
function showList(subset=null){
 showing=subset;
 lastListArea=area;
 showPanel('Find a place','<span class="kicker">Grand River Greenway</span><h2>'+(subset?'Nearby places':'Find a place')+'</h2>'+
 '<div class="filters"><label class="query">'+icon('Search')+'<input id="searchWay" type="search" aria-label="Search the Greenway" placeholder="Park, project or community" value="'+format(query)+'"></label>'+
 '<div class="drop"><select aria-label="Area" id="searchArea">'+views.map(([k,v])=>'<option value="'+k+'" '+(k===area?'selected':'')+'>'+v+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div>'+
 '<div class="drop"><select aria-label="Project status" id="searchType">'+[['all','All statuses'],...Object.entries(names)].map(([k,v])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+v+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div></div>'+
 '<div class="resultLine"><b id="resultN" aria-live="polite"></b><button id="clearWay">Clear filters</button></div><div id="results"></div>');
 function search(){
   const newArea=$('searchArea').value;
   lastListArea=newArea;
   if(area!==newArea){area=newArea;selection=-1;showing=null;orient(-1)}
   filter=$('searchType').value;query=$('searchWay').value.trim();
   updateBar();invalidate();
   let rows=(showing||numbers).filter(isValid);
   $('resultN').textContent=rows.length+(rows.length===1?' location':' locations');
   $('results').innerHTML=rows.map(i=>{
     let s=stops[i];
     return '<button class="record" data-location="'+i+'"><div><small>'+format(s.place)+' · '+format(names[s.status])+'</small><strong>'+format(s.name)+'</strong></div>'+icon('ChevronRight')+'</button>'
   }).join('')||'<p>No matches in this view. Try all areas or another project status.</p>';
 }
 $('searchWay').oninput=search;$('searchArea').onchange=search;$('searchType').onchange=search;
 $('clearWay').onclick=()=>{showing=null;$('searchArea').value='all';$('searchType').value='all';$('searchWay').value='';search()};
 $('results').onclick=e=>{let btn=e.target.closest('[data-location]');if(btn)showPlace(+btn.dataset.location,true)};
 search()
}
function sourceLink(url,label){
 if(!url||!url.startsWith('https://'))return '';
 const a=new URL(url);return '<a href="'+format(a.href)+'" target="_blank" rel="noopener">'+format(label||a.hostname.replace('www.',''))+icon('ExternalLink')+'</a>'
}
function showPlace(i,fromList=false){
 const s=stops[i];if(!s)return;
 selection=i;area=stretch?RS.nameAt(i):s.area;
 if(!fromList){lastListArea=null;showing=null;query='';filter='all'}
 updateBar();orient(i);
 const special=i===33,focus=localTargets[i];
 let badge=special?'Possible connection':i===67?'Winter pause':i===66?'Park improvements planned':names[s.status];
 const body='<span class="kicker">'+format(s.place)+'</span><h2>'+format(s.name)+'</h2><div class="projectFlag"><b style="background:'+alpha[s.status]+'"></b>'+badge+'</div>'+
 '<p>'+format(special?'This is a possible link from the Knapp Street path to a future rail corridor trail. The connection point has not been confirmed.':s.blurb)+'</p>'+
 (i===84?'<button id="walkOxford" class="action">'+icon("Route")+'Explore Oxford Trail</button>':'')+
 (s.goal&&s.status!=='anchor'?'<p class="meta">'+(s.status==='completed'?'Project record':'Original target')+' · '+format(s.goal)+'</p>':'')+
 (s.lead?'<p class="meta">Lead · '+format(s.lead)+'</p>':'')+
 '<div class="controls">'+(focus?'<button class="action" id="downtownDetail">'+icon('Building2')+'Open in 3D</button>':'')+'<button id="locate" class="action">'+icon('LocateFixed')+'Show on map</button></div>'+
 '<p class="meta">'+(s.localOnly?'Park and trail illustration':i>=98?'Regional context · Ottawa County records, 2026':(i===66||i===67||i===74)?'Lower Reach record · December 2026':i===54?'Grand River Network · December 2026':'Project inventory · November 2026')+'. '+(s.precision==='site'?'Site marker.':'Approximate location.')+' Check the latest notice for access.</p>'+
 '<div class="sources">'+(s.sources.slice(0,2).map(x=>sourceLink(x)).join('')||sourceLink('https://grandriver.network/projects/','Project directory'))+'</div>';
 showPanel(s.name,body);
 $('previous').hidden=false;$('previous').innerHTML=icon('ChevronLeft')+'Browse places';
 if(i===84)$('walkOxford').onclick=()=>{closePanel();if(!stretch)switchView(true,true);fly('oxford');tourAt(6)};
 $('locate').onclick=()=>{closePanel();orient(i)};
 if(focus)$('downtownDetail').onclick=()=>{history.replaceState(null,'','#downtown');switchView(false);recenter();openDetails(focus,2)};
}
function notes(){
 if(stretch){
  showPanel('Park to park','<span class="kicker">Downtown corridor</span><h2>Riverside to Johnson Park</h2>'+
   '<p>Choose a stretch along the bottom or tap a name on the map. Drag to pan and pinch to zoom. Use the layers button to look straight down. Google Maps opens a satellite view centered on the same place. Switch to Downtown for the close-ups and the construction timeline.</p>'+
   '<button id="seeInterchange" class="action">See the freeway in 3D</button>'+
   '<h3>Oxford Trail</h3><p>The dark blue line crosses the Grand on the former railway bridge toward Oxford Street. Orange dashes show project work, including the Hall and Godfrey extensions. Amenities near Oxford and Market illustrate published plans. Check the City’s access notices before visiting.</p><div class="sources">'+sourceLink('https://grandriver.network/projects/oxford-trail/','Oxford Trail')+sourceLink('https://grandriver.network/wp-content/uploads/2023/09/East-Riverfront-Phase-1_Plan.pdf','East Riverfront plan')+'</div>'+
   '<h3>What the map shows</h3><p>OpenStreetMap provides the river line, trail segments, street plans and building footprints through central Grand Rapids. Beyond the city blocks, park maps guide the illustrated lakes, paths and facilities. Bridge heights, trees, roofs and the shape of the banks are approximate. Some markers represent whole project areas.</p>'+
   '<p class="notice">The river connects these places. A continuous land trail is still in development. Dashed sections indicate projects. Check local notices for access.</p>'+
   '<div class="sources">'+sourceLink('https://www.kentcountymi.gov/DocumentCenter/View/846/Trail-Map-PDF','Millennium Park trail map')+sourceLink('https://www.kentcountymi.gov/Facilities/Facility/Details/Johnson-Park-14','Johnson Park')+sourceLink('https://grandriver.network/projects/','Grand River Network')+'</div>'+
   '<p class="meta">Illustration based on the November and December 2026 project inventory. Map data © OpenStreetMap contributors, ODbL. <a href="blocks.js" download>Buildings and streets</a> · <a href="region-data.js" download>Rivers and trails</a></p>');
  $('seeInterchange').onclick=()=>navigate('freeway');return
 }
 showPanel('Greenway map notes','<span class="kicker">Reading the map</span><h2>One river, many projects</h2>'+
 '<p>The 2025 Greenway framework counts 79 river miles and 48 riverfront parks between Lowell and the lakeshore. Those miles measure the waterway. The full trail is still being connected. Take the tour to see how the Grand Rapids stretch fits in.</p>'+
 '<p class="notice"><b>Separate trail sections</b>The river connects these places. A continuous land trail is still in development. Dashed lines show project areas, including planned connections. This overview cannot confirm access.</p>'+
 '<p>Tap an area name to move closer. Select a number to separate nearby places. Drag to pan, pinch or scroll to zoom, and use the layers button for an overhead view.</p>'+
 '<h3>What’s included</h3><p>98 places from the River Brain inventory and 17 additional Ottawa County locations. A place can be a landmark, a trail section or a construction project.</p>'+
 '<p>The regional water trail continues beyond the map toward Portland. The public art plan covers multiple downtown sites.</p>'+
 '<div class="sources">'+sourceLink('https://grandriver.network/wp-content/uploads/2025/07/GRG-Vision-and-Framework.pdf#page=6','Greenway framework')+sourceLink('https://grandriver.network/projects/','Grand River Network projects')+sourceLink('https://grandrivergreenway.org/explore/by-land/','Idema Explorers Trail sections')+sourceLink('https://miottawa.org/wp-content/uploads/Idema-Explorers-Trail.pdf','Ottawa County trail map')+sourceLink('https://grandriver.network/projects/lower-grand-river-water-trail/','Lower Grand River Water Trail')+sourceLink('https://grandriver.network/projects/grand-river-public-art-plan/','Grand River Public Art Plan')+'</div>'+
 '<p class="meta">Project snapshot from November and December 2026. The western river beyond Riverside Park in Ottawa County, the lakeshore and Idema route are approximate. Trees and miniature landmarks are illustrations. Locations and trails are generalized for scale.</p>'+
 '<p class="footnote">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. <a href="region-data.js" download>Regional map data</a></p>')
}
$('areaNav').innerHTML=views.map(([id,n])=>'<button data-area="'+id+'">'+format(n)+'</button>').join('');
$('areaNav').onclick=e=>{const b=e.target.closest('[data-area]');if(b)fly(b.dataset.area)};
$('homeMap').onclick=()=>fly('all');$('mapMore').onclick=()=>viewScale(1.6);$('mapLess').onclick=()=>viewScale(1/1.6);
$('style').onclick=()=>{flat=!flat;control('style',flat?'Switch to relief map':'Switch to overhead map',flat?'Orbit':'Layers');orient(selection)};
$('exploreAll').onclick=()=>{fly('all');showList()};
$('mapList').onclick=()=>showList();$('mapNotes').onclick=notes;
$('cityMode').onclick=()=>{if(!wideView){recenter();if(riverIndex<=0)setPhase(2);return}navigate('downtown')};
$('regionMode').onclick=()=>wideView&&!stretch?fly('all'):navigate('greenway');
$('parkMode').onclick=()=>wideView&&stretch?fly('all'):navigate('parks');
const oldPrev=$('previous').onclick;
$('previous').onclick=()=>{if(!wideView)return oldPrev();area=lastListArea||area;selection=-1;orient(-1);showList(showing)};
$('info').onclick=()=>wideView?notes():about();
window.addEventListener('resize',()=>{if(wideView)orient(selection,true)});
window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{
 if(!wideView)return;
 if(tourIndex>=0&&!section&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.closest('#mapTouch')){tourAt(tourIndex+(e.key==='ArrowRight'?1:-1));e.preventDefault();return}
 if(e.key==='Escape'){if(section)closePanel();else if(tourIndex>=0)finishTour();else if(area!=='all'||query||filter!=='all')fly('all');else navigate('downtown')}
 if(section&&e.key==='Tab'){
   let list=[...drawer.querySelectorAll('select,button:not([hidden]),input,a')];
   if(!drawer.contains(document.activeElement)||e.shiftKey&&document.activeElement===list[0]){list.at(-1).focus();e.preventDefault()}
   else if(!e.shiftKey&&document.activeElement===list.at(-1)){list[0].focus();e.preventDefault()}
 }
});
window.classic={route,switchView,notes,showPlace};
})();
