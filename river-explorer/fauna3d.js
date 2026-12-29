/* Volumetric native-river field models for Three r128.
 * Hand lofted cross-sections, fin rays, articulated feet and joints.
 * Reuse pigments from wildlife.js for UV textures on both flanks.
 * One normalized length unit. Positive X is the nose and Y is up. */
(()=>{
'use strict';
const T=window.THREE,{sin,cos,sqrt,PI,abs,max,min,pow}=Math,TAU=2*PI;
const anatomy={
 // eye x/y/r/iris, paired fin root, peduncle height, fork depth, tail radius,
 // x, dorsal elevation, ventral depth, breadth.
 steelhead:[[450,12,10.4,0xe5bf65],[394,-18],21,18,58,[
 [73,17,18,5],[106,18,19,9],[159,27,26,16],[235,45,43,26],[296,54,50,32],[349,52,49,33],[395,45,42,31],[423,36,35,27],[450,29,29,23],[476,18,22,15],[493,6,14,8],[499,2,5,0]]],
 chinook:[[439,10,10,0xc7b160],[374,-22],20,31,67,[
 [74,18,20,5],[123,22,22,11],[188,39,36,21],[256,59,51,32],[307,65,58,39],[349,59,58,38],[398,44,50,33],[440,32,38,28],[464,25,30,18],[487,13,20,12],[498,2,10,0]]],
 smallmouth:[[431,18,13.5,0xe16a30],[352,-16],29,16,70,[
 [69,25,28,6],[119,29,33,11],[195,58,57,25],[250,73,69,34],[287,76,73,37],[330,73,71,40],[380,63,64,37],[431,45,46,31],[455,34,35,24],[480,15,21,17],[495,10,12,10],[499,0,7,0]]],
 walleye:[[437,19,15.3,0xfade8e],[362,-14],22,39,70,[
 [72,19,21,5],[116,23,24,9],[166,33,32,18],[248,52,47,29],[316,59,54,37],[375,54,50,37],[426,41,38,31],[450,34,29,24],[477,16,18,14],[494,8,11,9],[499,-1,4,0]]],
 sucker:[[454,14,8.7,0xdbb977],[404,-23],17,42,63,[
 [76,15,17,6],[139,19,19,12],[193,31,29,20],[262,46,39,28],[325,48,45,34],[383,43,43,33],[433,35,37,27],[463,25,32,21],[482,15,25,15],[495,5,19,10],[499,-8,13,0]]],
 bluegill:[[442,25,15.6,0xcead62],[326,-21],24,30,72,[
 [68,21,25,6],[111,28,31,10],[172,62,57,19],[229,86,82,29],[301,99,94,33],[354,91,90,33],[401,76,75,31],[441,54,55,25],[465,36,35,16],[486,14,16,9],[498,4,8,0]]],
 sturgeon:[[433,2,5.6,0xaf9567],[389,-14],12,20,47,[
 [55,10,11,6],[109,14,13,11],[166,19,19,17],[237,32,28,27],[305,38,30,32],[351,36,26,30],[398,27,21,25],[433,19,18,20],[463,10,16,13],[487,0,14,8],[499,-7,10,0]]]
};
const atlas=new Map();
function fishMap(id){
 if(atlas.has(id))return atlas.get(id);
 // The field drawing stores separate layers. Extract static body and caudal
 // pigments, leaving pectorals out because they pivot on their own joints.
 const layers=[],pass=()=>{},receiver={save:pass,restore:pass,translate:pass,rotate:pass,transform:pass,scale:pass,drawImage(...args){layers.push(args)}};
 window.paintAnimal(receiver,id,0,0,500,1,0,0);
 const img=document.createElement('canvas');img.width=1024;img.height=512;
 const ctx=img.getContext('2d');ctx.setTransform(2,0,0,1.65,10,256);
 ctx.drawImage(...layers[0]);ctx.drawImage(...layers[1]);
 let tex=new T.CanvasTexture(img);tex.anisotropy=2;
 atlas.set(id,tex);return tex
}
function group(parent,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function surface(parent,m,n,sample,options={}){
 let pts=[],uv=[],ix=[],cols=[];
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
   let [x,y,z,u,v,col]=sample(i/m,j/n,i,j);
   pts.push(x,y,z);uv.push(u===undefined?(x*2+10)/1024:u,v===undefined?.5+y*1.65/512:v);
   if(col!==undefined)cols.push(col.r,col.g,col.b);
   const a=(n+1)*i+j,b=a+n+1;
   if(i<m&&j<n)ix.push(a,b,a+1,a+1,b,b+1)
 }
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(cols.length)geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 geo.setIndex(ix);geo.computeVertexNormals();
 const obj=new T.Mesh(geo,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:!!cols.length,specular:0x373e37,shininess:22,...options}));
 parent.add(obj);return obj
}
// Combine rigid elements with one lit draw per moving joint.
function studio(parent){
 let pos=[],norm=[],rgb=[],ix=[];
 function add(g,color,rotation,x,y,z,scale){
   let p=g.attributes.position,n=g.attributes.normal,tmp=new T.Vector3(),off=pos.length/3;
   let mat=new T.Matrix4().compose(new T.Vector3(x,y,z),rotation,scale),nor=new T.Matrix3().getNormalMatrix(mat);
   let tone=new T.Color(color);
   for(let i=0;i<p.count;i++){
     tmp.fromBufferAttribute(p,i).applyMatrix4(mat);pos.push(tmp.x,tmp.y,tmp.z);
     tmp.fromBufferAttribute(n,i).applyNormalMatrix(nor);norm.push(tmp.x,tmp.y,tmp.z);
     rgb.push(tone.r,tone.g,tone.b)
   }
   if(g.index)for(let q of g.index.array)ix.push(q+off);else for(let i=0;i<p.count;i++)ix.push(i+off)
 }
 function oval(x,y,z,w,h,d,col,a=0,b=0,n=14){
   add(sphere(n),col,new T.Quaternion().setFromEuler(new T.Euler(0,b,a)),x,y,z,new T.Vector3(w,h,d))
 }
 function rod(from,to,r,s,col){
   let a=new T.Vector3(...from),b=new T.Vector3(...to),vec=b.clone().sub(a);
   if(vec.length()<.01)return;
   let q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.clone().normalize()),c=a.lerp(b,.5);
   add(new T.CylinderGeometry(s,r,vec.length(),7,1),col,q,c.x,c.y,c.z,new T.Vector3(1,1,1))
 }
 function wire(points,r,col){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,r,col)}
 function build(){
   let g=new T.BufferGeometry();
   for(let [k,a] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
   g.setIndex(ix);
   let o=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x333632}));
   parent.add(o);return o
 }
 return {oval,rod,wire,build}
}
const shapes={};
function sphere(n){return shapes[n]||(shapes[n]=new T.SphereGeometry(1,n,Math.ceil(n*.67)))}
const blend=(a,b,t)=>a+(b-a)*t;
function interpolate(arr,t){
 let i=min(arr.length-2,Math.floor(t*(arr.length-1))),s=t*(arr.length-1)-i;
 return [blend(arr[i][0],arr[i+1][0],s),blend(arr[i][1],arr[i+1][1],s)]
}
function fish(root,id){
 const [eye,shoulder,stem,notch,height,stations]=anatomy[id];
 const [ex,ey,er,iris]=eye,[px,py]=shoulder;
 const salmon=id==='steelhead'||id==='chinook',blue=id==='bluegill',bass=id==='smallmouth',st=id==='sturgeon',sucker=id==='sucker';
 const skin=fishMap(id),swim=[],flippers=[],accents=studio(root);
 const profile=new T.CatmullRomCurve3(stations.map(p=>new T.Vector3(p[0],p[1],p[2])));
 const widthCurve=new T.CatmullRomCurve3(stations.map(p=>new T.Vector3(p[0],p[3],0)));
 function section(t){
  let a=profile.getPoint(t);return [a.x,(a.y-a.z)/2,(a.y+a.z)/2,max(0,widthCurve.getPoint(t).y)]
 }
 function widthAt(x,y=0){
   let a=0,b=1;for(let i=0;i<12;i++){let t=(a+b)/2;if(section(t)[0]<x)a=t;else b=t}
   let [,center,h,w]=section((a+b)/2);
   return w*sqrt(max(0,1-((y-center)/max(.01,h))**2))
 }
 function flex(o){
   const g=o.geometry,att=g.attributes.position,source=att.array.slice(),normal=g.attributes.normal.array.slice();
   g.computeBoundingSphere();g.boundingSphere.radius+=60;
   const phase=new Float32Array(att.count),amp=new Float32Array(att.count);
   for(let i=0;i<att.count;i++){
     let p=max(0,(395-source[i*3])/395);
     phase[i]=p*5.22;amp[i]=(st?60:blue?48:66)*p**2
   }
   swim.push({g,att,source,normal,phase,amp})
 }
 const body=surface(root,48,24,(u,v)=>{
   let [x,cy,h,w]=section(u),angle=TAU*v;
   let y=cy+h*cos(angle),z=w*sin(angle);
   if(u===0||u===1){y=cy;z=0}
   let uvX=min(492,max(st?58:77,x)),uvY=cy+(y-cy)*.94;
   return [x,y,z,(10+2*uvX)/1024,.5+uvY*1.65/512]
 },{map:skin,emissive:0x090b07});
 flex(body);
 // Curved rays between basal and distal edge. Texture alpha trims membranes.
 function membrane(a,b,tips,flip=1){
   let m=surface(root,(tips.length-1)*3,5,(u,v,i)=>{
     let [tx,ty]=interpolate(tips,u),x=blend(blend(a[0],b[0],u),tx,v),y=blend(blend(a[1],b[1],u),ty,v);
     return [x,y,flip*(sin(v*PI)*2+(i%3===0?1:0))]
   },{map:skin,alphaTest:.18,shininess:11});
   flex(m)
 }
 function fan(a,b,c,d,e,n=12){
   const pts=Array.from({length:n+1},(_,j)=>{let s=j/n;return [0,1].map(k=>blend(blend(c[k],e[k],s),blend(e[k],d[k],s),s))});membrane(a,b,pts)
 }
 if(st){
   membrane([91,5],[92,-7],[[0,55],[12,40],[17,35],[24,29],[32,22],[38,15],[44,7],[47,0],[46,-6],[43,-11],[36,-20],[34,-23],[28,-29],[20,-36]]);
   fan([176,12],[107,4],[132,52],[91,17],[95,41]);fan([146,-8],[104,-6],[116,-37],[84,-23],[90,-33]);
   fan([248,-21],[212,-18],[206,-44],[182,-39],[196,-43]);
   for(let j=0;j<4;j++){let z=(j-1.5)*5.5;accents.rod([454,-13,z],[449,-34+abs(z)*.28,z*1.26],1.65,.48,0xd1b77b)}
   accents.oval(429,-18,0,11,4,10,0x927959);accents.oval(428,-21,0,8,2,6,0x362e24);
   // Three exposed rows of raised scutes and two lower rows.
   const plates=studio(root);
   for(let j=0;j<5;j++){
     let n=j===0?14:j<3?26:18;
     for(let i=0;i<n;i++){
       let t=blend(.18,.665,i/(n-1)),[x,y,h,w]=section(t);
       let a=[0,1.36,-1.36,2.46,-2.46][j],z=w*sin(a),Y=y+h*cos(a);
       plates.rod([x+1,Y-.8*cos(a),z-.8*sin(a)],[x-4,Y+4*cos(a),z+4*sin(a)],4.9,.15,j<3?0xcabb8d:0x9e987c)
     }
   }
   flex(plates.build())
 }else{
   membrane([95,stem*.53],[95,-stem*.57],Array.from({length:23},(_,j)=>{
     let t=(j-11)/11;return [4+notch*(1-abs(t)**1.65)+(abs(t)>.94?2:0),-t*height]}));
   if(salmon){
    let h=id==='chinook'?10:0;
    fan([304,44+h],[222,36+h],[294,92+h],[199,62+h],[250,84+h]);
    membrane([162,24],[133,18],[[147,42],[130,44],[128,41],[135,27]]);
    fan([196,-27],[135,-19],[146,-67],[119,-45],[129,-64]);
    fan([293,-37],[267,-36],[237,-78],[222,-71],[229,-76]);
   }else if(sucker){
    fan([321,42],[222,32],[288,91],[195,52],[225,65]);
    fan([181,-21],[158,-16],[139,-53],[105,-51],[114,-52]);fan([291,-32],[260,-31],[241,-65],[221,-63],[231,-66]);
    accents.oval(484,-22,0,14,6,12,0xc89766,.31);accents.oval(483,-25,0,10,4,8,0x473526,.31)
   }else{
    let tips=blue?[[366,103],[349,117],[332,126],[312,134],[293,139],[275,140],[258,137],[240,131],[226,124],[216,117],[207,104]]:bass?[[343,74],[326,87],[306,98],[287,105],[269,108],[253,107],[237,101],[224,93],[212,81],[201,75],[193,64]]:[[375,61],[359,84],[341,95],[324,108],[308,113],[292,117],[277,116],[264,110],[252,104],[239,98],[228,90],[215,84],[206,72],[199,66]];
    membrane(blue?[372,72]:bass?[344,61]:[375,45],blue?[217,71]:bass?[206,54]:[217,41],tips);
    if(blue){fan([241,78],[120,38],[206,109],[90,54],[93,135]);fan([284,-78],[132,-37],[211,-127],[99,-57],[109,-119])}
    else if(bass){fan([217,55],[113,26],[176,94],[89,54],[94,97]);fan([220,-58],[125,-36],[171,-95],[95,-57],[105,-99])}
    else{fan([196,31],[102,15],[166,78],[74,40],[90,73]);fan([216,-31],[134,-20],[157,-70],[110,-42],[129,-66])}
    let x=blue?351:bass?357:362,y=blue?80:bass?61:42;
    fan([x,9-y],[x-25,5-y],[x-46,-31-y],[x-93,-20-y],[x-69,-28-y])
   }
 }
 for(let side of [-1,1]){
   const ez=widthAt(ex,ey);
   accents.oval(ex,ey,side*(ez-1),er*1.09,er*1.07,er*.54,0x23231a,0,side*.14);
   accents.oval(ex,ey,side*(ez+er*.22),er*.91,er*.92,er*.34,iris);
   accents.oval(ex,ey,side*(ez+er*.45),er*.68,er*.69,er*.27,id==='walleye'?0x3e6961:0x081512);
   accents.oval(ex+er*.2,ey+er*.25,side*(ez+er*.69),er*.21,er*.16,er*.13,0xf1fff8);
   if(!st&&!sucker){
     const end=blue?460:bass?438:id==='chinook'?415:423;
     let points=Array.from({length:9},(_,i)=>{let x=498-(498-end)*i/8,y=-(9*sin(i*.23)+i*.29);return [x,y,side*(widthAt(x,y)+.38)]});
     accents.wire(points,id==='chinook'?2.9:1.55,0x231e16)
   }
   const fl=group(root,px,py,side*(widthAt(px,py)-1.2)),len=blue?121:st?88:81;
   surface(fl,28,6,(u,v,i)=>{
     let tipX=blue?-len+54*u:-len-6*sin(u*PI)+22*u,tipY=blue?-12-26*u:-27-17*u;
     let x=blend(-3*u,tipX,v),y=blend(3-11*u,tipY,v);
     return [x,y,side*(v*15+5*sin(PI*v)+(i%2)*1.6),u,v,new T.Color(i%2?0xd5b174:0x71573a).multiplyScalar(.64+.34*v)]
   },{shininess:14});
   flippers.push([fl,side])
 }
 accents.build();
 return t=>{
   const time=({sturgeon:3.5,bluegill:7.4,sucker:4.8}[id]||5.4)*t,amp=.75+.22*sin(time*.31);
   for(let [f,side] of flippers){
     f.rotation.y=side*(.25+.27*sin(time*.82+side*.16));f.rotation.z=.18*sin(time*.82+.45)
   }
   for(let {g,att,source,normal,phase,amp:amplitude} of swim){
     let v=att.array,n=g.attributes.normal.array;
     for(let j=0,i=0;j<att.count;j++,i+=3){
       if(amplitude[j]===0)continue;
       let w=time-phase[j],s=sin(w),k=cos(w),z=amplitude[j]*amp*s;
       let slope=amp*(amplitude[j]*5.22*k-.51*phase[j]*25*s)/395;
       let C=1/sqrt(1+slope*slope),S=slope*C;
       v[i]=source[i]-source[i+2]*S+.08*amplitude[j]*(1-k*.5);
       v[i+2]=source[i+2]*C+z;n[i]=normal[i]*C-normal[i+2]*S;n[i+2]=normal[i]*S+normal[i+2]*C
     }
     att.needsUpdate=true;g.attributes.normal.needsUpdate=true
   }
 }
}

function turtle(root){
 const armor=studio(root),limbs=[],neck=group(root,312,4,0),head=studio(neck);
 // Broad elliptical carapace with raised polygonal scutes, marginal red bars.
 surface(root,24,84,(u,v,i,j)=>{
   let a=TAU*v,b=u*PI*.5,r=sin(b),x=206+177*cos(a)*r,z=128*sin(a)*r;
   const ridge=min(abs(7-i),abs(16-i),abs(21-i))===0||j%(i<8?28:i<17?12:6)===0;
   const y=(99*cos(b)-7)+(ridge?-1:2);
   let color=new T.Color(i>20&&j%6<4?0xda5d2c:ridge?0x26291d:0x4e5937).multiplyScalar(.9+.14*sin(i*2.6)+.09*sin(j*4));
   return [x,y,z,u,v,color]
 });
 armor.oval(205,-8,0,172,34,125,0x8b5b2d,0,0,26);
 armor.oval(210,-18,0,155,28,110,0xd3a34e);
 armor.rod([90,-5,0],[1,3,3],17,.75,0x43462d);
 head.rod([0,-6,0],[116,19,0],28,20,0x3e4726);head.oval(136,21,0,51,24,30,0x4d512d,.06);
 head.oval(142,11,0,42,12,27,0xaea561);
 for(let d of [-1,1]){
   head.oval(146,27,d*27,8,8,5,0xdab341);head.oval(147,27,d*31,5,6,2,0x091912);head.oval(149,30,d*33,1.8,1.8,.8,0xf7f6de);
   head.oval(116,26,d*28,13,7,4,0xffcf50,.24);
   head.wire([[164,14,d*24],[182,15,d*13],[187,15,0]],1.8,0x25271a);
   head.wire([[16,-2,d*25],[90,13,d*22],[107,20,d*27]],3.6,0xe5c351);
   head.wire([[22,-13,d*24],[90,3,d*22],[115,12,d*28],[140,13,d*29]],3.3,0xde7538);
   for(let fore of [0,1]){
     const p=group(root,fore?321:101,-10,d*67),o=studio(p);
     o.rod([0,0,0],[-21,-24,d*43],20,15,0x333a26);
     o.rod([-20,-24,d*42],[-53,-27,d*74],15,12,0x53552a);
     o.oval(-58,-30,76*d,27,10,18,0x42452a,0,d*.51);
     for(let j=0;j<4;j++){
       let z=d*(67+j*8);o.rod([-64,-32,z],[-91,-37,z+d*(5+j)],3,1,0xe0bf7b)
     }
     for(let j of [-1,1])o.wire([[j*10,-11,d*28],[-14+j*10,-28,d*53],[-49+j*7,-31,d*82],[-73,-34,d*(84+j*9)]],3.1,j===1?0xc9582a:0xf2c658);
     o.build();limbs.push([p,d,fore])
   }
 }
 armor.build();head.build();
 return t=>{
   neck.rotation.z=.08*sin(t*1.1);neck.rotation.y=.11*cos(t*.83);
   for(let [p,d,f] of limbs){let a=t*2.2+(f?PI:0)+(d>0?PI:0);p.rotation.y=d*(.17+.77*sin(a));p.rotation.x=d*.46*cos(a)}
 }
}
function crayfish(root){
 let shell=studio(root),legs=[],claws=[],antennae=[];
 shell.oval(252,17,0,82,44,49,0x8c6942,.03,0,22);
 shell.oval(287,20,0,47,42,46,0x755937);
 shell.rod([307,44,0],[360,48,0],19,1,0xb68b52);
 for(let i=0;i<7;i++){
   let x=72+i*20,y=4+sin((i-2)*.39)*13;
   shell.oval(x,y,0,23,24+i*2,25+i*3,i%2?0xa27d4d:0x846340,.09);
   for(let d of [-1,1])shell.oval(x,y-7,d*(24+i*3),5,6,2,0x4b3925)
 }
 for(let j=-2;j<3;j++)shell.oval(45,-10,15*j,43,7,15,0x8b683f,.29,j*.25);
 for(let d of [-1,1]){
   shell.oval(313,46,d*33,10,11,10,0x221f14);
   shell.oval(317,51,d*40,3,3,2,0xffffbc);
   for(let n=0;n<4;n++){
     let leg=group(root,210+n*23,-6,d*32),l=studio(leg),x=(n-1.6)*27;
     l.rod([0,0,0],[x*.5,-8,38*d],8,5,0xa16f39);l.rod([x*.5,-8,38*d],[x,-34,58*d],5,4,0x885832);
     l.rod([x,-34,58*d],[1.6*x,-66,74*d],4,.9,0xce9650);
     l.oval(x*.5,-9,d*38,6,6,6,0xce984f);l.build();legs.push([leg,n,d])
   }
   const arm=group(root,283,3,d*38),a=studio(arm);
   a.rod([0,0,0],[40,-16,d*52],13,11,0xb77c3b);a.rod([40,-16,d*52],[101,0,d*56],11,16,0x8b5f36);
   a.oval(130,4,58*d,46,23,24,0xb6793f);
   a.rod([148,14,d*57],[209,24,d*47],14,2,0xb37d3e);a.rod([194,22,d*49],[212,22,d*46],5,.6,0x362617);
   a.build();
   let pincer=group(arm,142,0,57*d),b=studio(pincer);
   b.rod([0,0,0],[65,-9,-11*d],11,2,0xaf6f35);b.rod([53,-8,-9*d],[67,-7,-11*d],4,.8,0x352617);
   b.build();claws.push([arm,pincer,d]);
   let feel=group(root,313,31,23*d),f=studio(feel);
   for(let j=0;j<2;j++){
     let p=[0,0,0];
     for(let i=1;i<=8;i++){
       let v=i/8,q=[v*(181-j*55),42*sin(2*v)-j*v*25,d*(42+j*54)*v];
       f.rod(p,q,2.4-v*1.7,2.25-v*1.7,0xc69056);p=q
     }
   }
   f.build();antennae.push([feel,d])
 }
 shell.build();
 return t=>{
   for(let [p,i,d] of legs){let a=t*7+i*2+d;p.rotation.y=d*.21*sin(a);p.rotation.x=d*.1*cos(a)}
   for(let [p,b,d] of claws){p.rotation.y=d*.115*sin(t*1.3+d);p.rotation.z=.14*cos(t*1.5+d);b.rotation.z=.21*sin(t*2+d)}
   for(let [p,d] of antennae){p.rotation.y=.16*sin(t*2+d);p.rotation.z=.19*cos(t*2.4+d)}
 }
}
function mussel(root){
 let valves=[];
 for(let d of [-1,1]){
   let valve=group(root,330,106,0);valves.push([valve,d]);
   surface(valve,48,48,(u,v,i,j)=>{
     let a=TAU*v,b=u*PI/2,r=sin(b),x=r*cos(a),y=r*sin(a);
     let X=250+248*x+41*(1-r),Y=133*y+17*x+6*x*x+38*(1-r);
     let q=Math.hypot((X-335)*.47,Y-100),groove=sin(q*.89+sin(q*.16));
     let Z=(89*cos(b)+groove*1.7)*(1+.11*x);
     let color=new T.Color(0xa38b4b).lerp(new T.Color(0x322e1e),min(1,q/244));
     color.multiplyScalar(1+.21*groove+.12*sin(a*13+q*.03)+.1*cos(j*4));
     return [X-330,Y-106,d*Z,u,v,color]
   },{specular:0x55523e,shininess:38})
 }
 let dark=studio(root);dark.oval(249,0,0,241,127,36,0x1b211b,0,0,24);dark.build();
 return t=>{for(let [p,d] of valves)p.rotation.x=-d*(.023+.017*sin(t*.5))}
}
const special={mussel,crayfish,turtle};
window.fauna3d=id=>{
 const animal=new T.Group(),unit=group(animal);
 animal.name=id;unit.scale.setScalar(1/500);unit.position.x=-.5;
 if(!anatomy[id]&&!special[id])throw Error('Unknown river animal '+id);
 animal.userData.tick=special[id]?special[id](unit):fish(unit,id);
 return animal
};
})();

