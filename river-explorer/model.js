/* River Brain. All model coordinates use east, up, downstream in metres.
   Distances from the channel center and vertical scale are exaggerated for legibility. */
(function(){
'use strict';
const T=window.THREE, V=T?.Vector3, PI=Math.PI, W=600, N=-102,S=1350,C=(N+S)/2, data=window.cityData, bridgeZ=[0,205,446,770,884,1096,1255];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
const lines=Object.entries(data.lines).map(([k,l])=>[data.stations[k],...l.map(p=>81500*(p[0]+85.6752))]);
const districts=window.riverDistricts,{W:DW,N:DN,S:DS}=districts;
function river(z){
  if(z<0||z>1255)return districts.channel(z);
  const j=lines.findIndex(v=>v[0]>z),a=lines[j<0?lines.length-1:Math.max(0,j-1)],b=lines[j<0?lines.length-1:j];
  const t=(z-a[0])/((b[0]-a[0])||1),x=mix(a[1]+a[2],b[1]+b[2],t)/2;
  return {x,w:mix(a[2]-a[1],b[2]-b[1],t)+55};
}
window.river=river;
// Seasonal canopy and lawns for both 3D and illustrated downtown views.
const foliage=window.riverFoliage={
 get season(){return window.riverClimate?.season||'summer'},
 get dark(){return window.riverClimate?.dark},
 dim(hour){return this.dark!=null?this.dark>.52:hour>=18.4||hour<6.2},
 get snow(){return !!window.riverClimate?.snow},
 get key(){return this.season+(this.snow?'-snow':'')},
 get bare(){return this.season==='winter'},
 leaf(i){
   const a={winter:['#766f66','#665849','#655a50','#6c5c4d','#756657'],
    spring:['#97ac68','#91aa62','#839f5d','#a9bc76','#a7bd64'],
    summer:['#729341','#467144','#6e843e','#82973e','#416435','#5e8553','#779451'],
    fall:['#bb682a','#c68836','#bca450','#ad4625','#aa6938','#be9529','#9b5940']}[this.season];
   return a[Math.abs(i|0)%a.length]
 },
 // Only adjust vegetation pixels. Preserve pavement and architectural stone.
 surface(cv){
   const season=this.season;
   if(season==='summer')return cv;
   const d=document.createElement('canvas');d.width=cv.width;d.height=cv.height;
   const g=d.getContext('2d');g.drawImage(cv,0,0);
   const pixels=g.getImageData(0,0,d.width,d.height),a=pixels.data;
   const off=this.snow?[.25,179,184,190]:season==='winter'?[.38,101,100,98]:season==='fall'?[.75,42,24,6]:[.88,33,43,16];
   for(let i=0;i<a.length;i+=4){
     const y=a[i+1];
     if(y>a[i]+6&&y>a[i+2]+7){
       const k=(a[i]*.26+y*.64+a[i+2]*.10)*off[0],dim=y<118?.72:1;
       a[i]=k+off[1]*dim;a[i+1]=k+off[2]*dim;a[i+2]=k+off[3]*dim;
     }
   }
   g.putImageData(pixels,0,0);return d
 }
};
// Defer building the full city until a 3D view is requested on software devices.
let software;
window.softwareDisplay=()=>{
 if(software!==undefined)return software;
 try{
   const scratch=document.createElement('canvas');
   const ctx=scratch.getContext('webgl2')||scratch.getContext('webgl');
   if(!ctx)return software=true;
   const ext=ctx.getExtension('WEBGL_debug_renderer_info');
   software=!!(ext&&/swiftshader|llvmpipe|software/i.test(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
   ctx.getExtension('WEBGL_lose_context')?.loseContext();
   return software
 }catch{return false}
};
window.makeCity=(canvas)=>{
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,10,5600);
 const opts={alpha:true,antialias:true};
 const gl=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)||canvas.getContext('webgl2',{alpha:true})||canvas.getContext('webgl',{alpha:true});
 if(!gl)throw new Error('WebGL unavailable');
 const render=new T.WebGLRenderer({canvas,context:gl,...opts});
 const context=render.getContext();
 const capabilities=context.getExtension('WEBGL_debug_renderer_info');
 const lightweight=capabilities && /swiftshader|llvmpipe|software/i.test(context.getParameter(capabilities.UNMASKED_RENDERER_WEBGL));
 render.setClearColor(0x000000,0); render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 render.shadowMap.autoUpdate=false;
 const sun=new T.DirectionalLight(0xffddb1,1),sky=new T.HemisphereLight(0xe5eeff,0x998595,.92);
 sun.target.position.set(0,0,C);scene.add(sun,sun.target,sky);sun.castShadow=true;
 const sh=sun.shadow;sh.mapSize.set(2048,2048);Object.assign(sh.camera,{left:-956,right:956,top:956,bottom:-956,near:50,far:3300});
 sh.bias=-.00018;sh.normalBias=1.15;sh.radius=2.5;sh.camera.updateProjectionMatrix();
 const day={value:0},atmos={value:0},tick={value:0};
 let seed=33345;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const pick=a=>a[Math.floor(rand()*a.length)];
 function texture(w,h=w){const can=document.createElement('canvas');can.width=w;can.height=h;return can.getContext('2d')}
 const tx=ctx=>{const map=new T.CanvasTexture(ctx.canvas);map.anisotropy=4;return map};
 function plane(parent,geometry,material,cast=true,receive=true){
    const m=new T.Mesh(geometry,material);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m;
 }
 const plain=new T.MeshLambertMaterial({side:T.FrontSide}),unit=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(.5,0),oak=new T.IcosahedronGeometry(.5,1);
 const obj=new T.Object3D(),col=new T.Color(),up=new V(0,1,0),u=new V(),q=new V();
 const glows=[];
 function batches(parent){
   const cubes=[],pebbles=[],canopy=[],lights=[];
   function box(x,y,z,w,h,d,c,rot=0){obj.position.set(x,y,z);obj.rotation.set(0,rot,0);obj.scale.set(w,h,d);obj.updateMatrix();cubes.push([obj.matrix.clone(),c])}
   function beam(a,b,w,c){u.fromArray(a);q.fromArray(b);obj.position.lerpVectors(u,q,.5);q.sub(u);obj.scale.set(w,q.length(),w);obj.quaternion.setFromUnitVectors(up,q.normalize());obj.updateMatrix();cubes.push([obj.matrix.clone(),c])}
   function ball(x,y,z,w,h,d,c,hi=false){obj.position.set(x,y,z);obj.rotation.set(rand()*.5,rand()*6,rand()*.35);obj.scale.set(w,h,d);obj.updateMatrix();(hi?canopy:pebbles).push([obj.matrix.clone(),c])}
   function glow(x,y,z,size,c){lights.push([x,y,z,size,c])}
   function finish(){
     for(const [list,g] of [[cubes,unit],[pebbles,rock],[canopy,oak]]){
       if(!list.length)continue;
       const m=new T.InstancedMesh(g,plain,list.length);m.castShadow=m.receiveShadow=true;
       list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col.set(c))});parent.add(m)
     }
     if(lights.length){
       const g=new T.BufferGeometry(),p=[],s=[],c=[];
       for(const [x,y,z,t,l] of lights){p.push(x,y,z);s.push(t);c.push(...col.set(l).toArray())}
       g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tint',new T.Float32BufferAttribute(c,3));g.setAttribute('size',new T.Float32BufferAttribute(s,1));
       const mat=new T.ShaderMaterial({uniforms:{scale:{value:1},day},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
       vertexShader:'uniform float scale; attribute float size; attribute vec3 tint; varying vec3 vTint;void main(){vTint=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z-=0.001;gl_PointSize=clamp(size*scale,2.5,110.);}',
       fragmentShader:'varying vec3 vTint; uniform float day;void main(){float r=length(gl_PointCoord-.5)*2.;float mask=pow(max(0.,1.-r),3.4);float core=1.-smoothstep(.0,.22,r); if(r>.94)discard;gl_FragColor=vec4(vTint*1.42,min(.95,(1.-day)*(mask*.8+core)));}'});
       glows.push(mat);parent.add(new T.Points(g,mat));
     }
   }
   return {box,beam,ball,glow,finish,river}
 }
 const B=batches(scene),{box,beam,ball,glow}=B;
 const baseGroup=new T.Group();scene.add(baseGroup);const plinth=batches(baseGroup);
 const watercourse=[];
 for(let z=DN;z<=DS;z+=6){const r=river(z);watercourse.push([z,r.x,r.w/2]);}
 // The adjoining city map continues at street level.
 const sw=2048,shh=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?4096:2048;
 const street=texture(sw,shh),scale=sw/(2*DW);
 street.scale(scale,shh/(DS-DN));street.translate(DW,-DN);street.fillStyle='#9b9989';street.fillRect(-W,N,2*W,S-N);
 const path=(pts,ctx=street,loop=false)=>{ctx.beginPath();pts.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));if(loop)ctx.closePath()};
 const poly=(pts,c)=>{path(pts,street,true);street.fillStyle=c;street.fill()};
 const stroke=(pts,w,c)=>{path(pts);street.lineWidth=w;street.strokeStyle=c;street.stroke()};
 const coord=([x,z])=>[x+Math.sign(x-river(z).x)*36,z];
 const roads=data.streets.map(r=>({p:r.p.map(coord),w:r.w}));
 const inBounds=(x,z,pad=0)=>Math.abs(x)<W-pad&&z>N+pad&&z<S-pad;
 const wd=(x,z)=>{const r=river(z);return Math.abs(x-r.x)-r.w/2};
 const bank=(z,side=1,d=0)=>{let r=river(z);return r.x+side*(r.w*.5+d)};
 const sidePath=(side,d,a=N,b=S)=>watercourse.filter(([z])=>z>=a&&z<=b).map(([z,x,w])=>[x+(w+d)*side,z]);
 for(let i=0;i<3100;i++)street.fillStyle=pick(['#e4dcc819','#271d111a','#33392813']),street.fillRect(rand()*2*W-W,N+(S-N)*rand(),6+rand()*42,rand()*18+4);
 for(const p of data.parks)poly(p.p.map(coord),'#91a364');
 for(const [a,b,width] of [[N,S,24],[462,867,104],[530,775,160],[908,1082,75]])poly([...sidePath(-1,0,a,b),...sidePath(-1,width,a,b).reverse()],'#8fa85d');
 for(let d of [-1,1]){
   stroke(sidePath(d,5),10,'#d7c6a4');stroke(sidePath(d,14),3,'#e4d6bb');
   if(d<0){for(let z=485;z<858;z+=88)stroke([[bank(z,d,6),z],[bank(z+29,d,51),z+29],[bank(z,d,106),z]],4.5,'#ddc8a2');}
 }
 gradeDetails(street,roads,true,true);
 for(let [w,c] of [[7,'#cfc6b5'],[2,'#85807a'],[0,'#54565b']])for(let r of roads)stroke(r.p,r.w+w,c);
 for(let r of roads){
    if(r.w>=11){street.setLineDash([6,5]);stroke(r.p,1.05,'#ebd190');street.setLineDash([])}
    for(let i=1;i<r.p.length;i++){
      const [a,b]=r.p[i-1],[x,z]=r.p[i],l=Math.hypot(x-a,z-b),nx=(x-a)/l,nz=(z-b)/l;
      for(let t=6;t<l-4;t+=11+rand()*7){
        let side=rand()>.5?1:-1,X=a+t*nx,Z=b+t*nz;
        if(!inBounds(X,Z,16)||wd(X,Z)<17) continue;
        if(rand()>.40){
         const rot=-Math.atan2(nz,nx),dx=nz*side*r.w*.245,dz=-nx*side*r.w*.245;
         box(X+dx,9,Z+dz,6.5,1.8,3.4,pick(['#b54f36','#efe9dd','#38516d','#b5c4cb','#e0b168','#292d36']),rot);
         box(X+dx,10.3,Z+dz,3.9,1.05,2.9,'#697780',rot);glow(X+dx+side*nx*3.4,9.8,Z+dz+side*nz*3.4,7.5,'#ffe5ac')
        }
        if(rand()>.39){let xx=X+nz*side*(r.w*.5+1.1),zz=Z-nx*side*(r.w*.5+1.1);box(xx,12,zz,.6,8,.6,'#46423b');glow(xx,16.5,zz,13,'#ffb556');}
      }
    }
 }
 // OSM footprints, modeled cornices, rooftop plants and illuminated facades.
 let walls={position:[],uv:[],color:[],normal:[],kind:[]};
 let roofs={position:[],color:[]};
 const occupied=[];
 const regular=['#ad6d53','#dbb28c','#c68a6c','#b98c77','#b66347','#d6c2a7','#c5b7ac','#a88670','#ccc2b3','#6c7985'];
 const glass=['#63899a','#7a939f','#486a84','#778599','#577785'];
 const towerHeights={119:219,120:196,145:242,134:193,127:142,128:212,129:174,140:119,141:154,143:101,144:60,96:43,73:28,149:56,152:57,93:76,53:82,35:57,184:101,150:27,151:22,168:46,95:65,94:56,55:104,25:41,148:31};
 const addBuilding=(pts,h,c,style,base=7.8,trim=true,floors=0,bay=0)=>{
   let vs=pts.map(([x,z])=>new T.Vector2(x,z));if(vs.length<3)return;
   if(vs[0].equals(vs[vs.length-1]))vs.pop();
   if(T.ShapeUtils.isClockWise(vs))vs.reverse();
   const top=h+base,rCol=col.set(style===1?'#a2b7bb':pick(['#bcb7ad','#d0c6b0','#878789','#aba6a2','#969495'])).toArray();
   for(const tri of T.ShapeUtils.triangulateShape(vs,[]))for(const n of tri.reverse()){roofs.position.push(vs[n].x,top,vs[n].y);roofs.color.push(...rCol)}
   const wc=col.set(c).toArray();let u0=Math.floor(rand()*100);
   for(let i=0;i<vs.length;i++){
     let a=vs[i],b=vs[(i+1)%vs.length],dx=b.x-a.x,dz=b.y-a.y,l=Math.hypot(dx,dz);if(l<.04)continue;
     const u1=u0+Math.max(1,Math.round(l/(bay||(style===1?2.7:3.65)))),v1=floors||Math.max(1,Math.round(h/(style===1?6.3:5.9)));
     for(let [v,up] of [[a,0],[a,1],[b,1],[a,0],[b,1],[b,0]]){
       walls.position.push(v.x,up?top:base,v.y);walls.uv.push(v===a?u0:u1,up*v1);
       walls.normal.push(dz/l,0,-dx/l);walls.color.push(...wc);walls.kind.push(style)
     }
     u0=u1;
     if(trim&&l>2.5){beam([a.x,top,a.y],[b.x,top,b.y],style===1?1.7:1.25,style===1?'#a9c2ce':'#e3d6ba');
       if(h>46)beam([a.x,top-3.2,a.y],[b.x,top-3.2,b.y],1.65,style===1?'#426678':'#866a56');
       if(h>95&&l>6){beam([a.x,base,a.y],[a.x,top,a.y],1.65,style===1?'#9eb5be':'#ccbfa4');glow(a.x,top+1.2,a.y,10,'#ffe6ab')}
     }
   }
   if(base<10&&trim){
     street.save();street.shadowColor='rgba(35,21,24,.80)';street.shadowBlur=14;street.shadowOffsetX=5;street.shadowOffsetY=5;poly(pts,'#514d49');street.restore();
   }
   return top;
 };
 function block(x,z,w,d,h,c,s=0,b=8){
  return addBuilding([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h,c,s,b);
 }
 function inside(x,z,pts){
   let inside=false;
   for(let i=0,j=pts.length-1;i<pts.length;j=i++){
     const [a,b]=pts[i],[c,d]=pts[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
   }return inside;
 }
 const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
 function meshRoof(a,b,c,cap){
   let shade=col.set(c).toArray();
   const tri=(A,B,C)=>{roofs.position.push(...A,...B,...C);roofs.color.push(...shade,...shade,...shade)};
   for(let i=0;i<(a.length===2?1:a.length);i++){let j=(i+1)%a.length;tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j])}
   if(cap){shade=col.set('#7b8e9c').toArray();for(let [i,j,k] of T.ShapeUtils.triangulateShape(b.map(v=>new T.Vector2(v[0],v[2])),[]))tri(b[i],b[j],b[k])}
 }
 northGround(street,river);
 const landmarks=makeLandmarks({add:addBuilding,box,beam,ball,glow,bank,meshRoof,rect,occupied});
 const buildings=data.buildings;
 for(let [i,b] of buildings.entries()){
   let pts=b.p.map(coord);if(pts.length<3||pts.some(([x,z])=>!inBounds(x,z,2)))continue;
   let [x1,x2,z1,z2]=b.bounds,[x,z]=coord([(x1+x2)/2,(z1+z2)/2]),w=x2-x1,d=z2-z1;
   if(w<3||d<3||wd(x,z)<6||[183,68,299,141].includes(i))continue;
   if(landmarks.arch(i,pts,x,z,w,d))continue;
   let h=towerHeights[i]||Math.min(b.h*1.72,148);
   if(i>=309&&z<300&&h<18)h=Math.min(48,Math.max(w,d)*.48+11);
   let style=b.n.includes("Parking")||b.n.includes("Ramp")?9:[53,93,149,152,184].includes(i)?1:h>56?2:0;
   let c=style===1?pick(glass):style===2?'#cfb698':pick(regular);
   const roof=addBuilding(pts,h,c,style);occupied.push([x,z,w/2,d/2,pts]);
   if(i===140){
     const dx=Math.min(w*.68,35),dz=Math.min(d*.64,36);
     const level=block(x,z,dx,dz,i===143?23:10,style===1?'#8ca2af':'#c8ad92',style,roof);
     box(x,level+2,z,dx*.8,5,dz*.64,'#80909a');
     if([145,119,143].includes(i)){box(x,level+13,z,1,25,1,'#d1c8b8');glow(x,level+26,z,14,'#ff3918')}
   }
   let num=Math.min(14,Math.floor(w*d/400));
   for(let k=0;k<num;k++){
     const X=x+(rand()-.5)*w*.76,Z=z+(rand()-.5)*d*.76;
     if(!inside(X,Z,pts))continue;
     const s=rand()*5+3;box(X,roof+1.35,Z,s*1.1,3,s*.85,'#847e78');box(X,roof+3,Z,s*1.1,.55,s*.85,'#c4bfb7');
     if(rand()>.55)box(X,roof+3.5,Z,s*.54,.6,s*.54,'#5b6363')
   }
 }
 // Public Museum and the carousel pavilion on the west riverwalk.
 landmarks.museum();
 urbanDetails({box,beam,ball:null,glow,bank,rect,add:addBuilding,meshRoof,river,street});
 northBank(B);makeViaduct({...B,scene});
 const blocked=(x,z,r=0)=>occupied.some(([a,b,u,v])=>Math.abs(x-a)<u+r&&Math.abs(z-b)<v+r);
 function roadAt(x,z,r){return roads.some(o=>o.p.some(([a,b],i)=>{if(!i)return false;let [c,d]=o.p[i-1],t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1),0,1);return (x-mix(a,c,t))**2+(z-mix(b,d,t))**2<(o.w/2+r)**2}))}
 function buff(attributes){
   let geom=new T.BufferGeometry();
   for(let [attr,v] of Object.entries(attributes))geom.setAttribute(attr,new T.Float32BufferAttribute(v,attr==='uv'?2:attr==='kind'?1:3));
   if(!geom.attributes.normal)geom.computeVertexNormals();return geom;
 }
 const wallMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 wallMat.extensions={derivatives:true};wallMat.onBeforeCompile=shader=>facadeShader(shader,day,atmos);
 const roofMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 function flushBuildings(parent){
   if(walls.position.length)plane(parent,buff(walls),wallMat);
   if(roofs.position.length)plane(parent,buff(roofs),roofMat);
   walls={position:[],uv:[],color:[],normal:[],kind:[]};roofs={position:[],color:[]}
 }
 flushBuildings(scene);

 // Parks and street trees with individually varied crowns and contact shadows.
 const treeSites=[];
 function tree(x,z,s){
   const tint=Math.floor(rand()*50);
   box(x,8+s*.41,z,s*.105,s*.83,s*.105,'#624733');
   treeSites.push({x,z,s,tint});
   // Retain the same seed sequence for lighting, boulders and construction.
   for(let i=0;i<9;i++)rand();
   street.fillStyle='#1d2c224a';street.beginPath();street.ellipse(x,z,s*.52,s*.46,0,0,PI*2);street.fill();
 }
 for(let i=0;i<1850;i++){
   let x=rand()*(2*W-20)-W+10,z=N+10+rand()*(S-N-20),dist=wd(x,z);
   if(x<0&&x>-247&&z>459&&z<864||nearViaduct(x,z,7)||dist<17||blocked(x,z,3)||x<0&&dist<80&&z>510&&z<635||roadAt(x,z,3)||z>910&&z<1019&&x<0&&dist<105)continue;
   tree(x,z,rand()*10+9)
 }
 for(let side of [-1,1]){
  for(let z=N+10;z<S-10;z+=15+rand()*9){
    if(bridgeZ.some(n=>Math.abs(z-n)<19))continue;
    if(side===-1&&z>=918&&z<1018)continue;
    if(nearViaduct(bank(z,side,13),z,8))continue;
    tree(bank(z,side,13),z,10+rand()*9);
  }
  for(let z=N+10;z<S-9;z+=23){
    if(bridgeZ.some(n=>Math.abs(n-z)<13))continue;
    let x=bank(z,side,3);box(x,12,z,.72,8,.72,'#473f36');ball(x,16.65,z,1.8,2,1.8,'#ffecc2');glow(x,16.8,z,17,'#ffba60');
  }
 }
 for(let [k,[x,z]] of parkTrees.entries())tree(x,z,7.5+(k*17%13)*.68);
 // Keep thousands of additional facades and gables in separate spatial batches.
 // Three can cull a whole district when the camera moves into another block.
 districts.terrain(street);
 const expanded=new T.Group();scene.add(expanded);
 const more=batches(expanded),prevSeed=seed;
 const cluster=new Map();
 const rows=districts.generate();
 for(const b of rows.blocks){
    let id=Math.floor(b.x/640)*16+Math.floor(b.z/720);
    if(!cluster.has(id))cluster.set(id,[]);
    cluster.get(id).push(b)
 }
 for(const blocks of cluster.values()){
    districts.decorate({...more,add:addBuilding,meshRoof,blocks,tree(){}});
    flushBuildings(expanded)
 }
 const extensionTrees=rows.trees;
 districts.decorate({...more,add:addBuilding,meshRoof,blocks:[],furnish:true,tree(x,z,d,tint){
   more.box(x,8+d*.4,z,.84,d*.8,.84,'#59483c');
   street.fillStyle='#0f24293a';street.beginPath();street.ellipse(x+1,z+1,d*.57,d*.46,0,0,PI*2);street.fill()
 }});
 flushBuildings(expanded);
 more.finish();
 seed=prevSeed;
 const seasonalTrees=new T.Group();scene.add(seasonalTrees);
 const extraLeaves=new T.Group();expanded.add(extraLeaves);
 function newSeason(){
   // Reuse the same tree sites in each season, including the planted park.
   const before=seed;seed=2499;
   for(const node of seasonalTrees.children)node.dispose?.();
   seasonalTrees.clear();
   const treeBatch=batches(seasonalTrees);
   for(let {x,z,s,tint} of treeSites){
     if(foliage.bare){
       for(let j=0;j<5;j++){
         let a=j*2.4+tint,d=s*(.36-(j%3)*.065);
         let X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
         const fork=[X,8+s*(.91+j*.052),Z];
         treeBatch.beam([x,8+s*(.41+j*.073),z],fork,.86,'#58463d');
         treeBatch.beam(fork,[X+s*.13*Math.cos(a+1),fork[1]+s*.18,Z+s*.11*Math.sin(a+1)],.57,'#76685e')
       }
     }else{
       const shade=foliage.leaf(tint);
       treeBatch.ball(x,8+s*.83,z,s*.94,s*1.14,s*.99,shade,true);
       treeBatch.ball(x+s*.28,8+s*.99,z+s*.18,s*.68,s*.88,s*.70,shade);
       treeBatch.ball(x-s*.28,8+s*.72,z-s*.14,s*.65,s*.75,s*.73,shade);
     }
   }
   treeBatch.finish();
   for(const node of extraLeaves.children)node.dispose?.();
   extraLeaves.clear();
   const leafBatch=batches(extraLeaves);
   for(const [x,z,d,tint] of extensionTrees){
     if(foliage.bare){
       for(let j=0;j<3;j++){
         let a=j*2.094+tint*6.28;
         leafBatch.beam([x,8+d*(.52+j*.09),z],[x+Math.sin(a)*d*.37,8+d*(1.02+j*.045),z+Math.cos(a)*d*.37],.65,'#66554c')
       }
     }else{
       leafBatch.ball(x,8+d*.84,z,d*.95,d*1.06,d*.96,foliage.leaf(tint*93));
     }
   }
   leafBatch.finish();seed=before;
   groundMat.map.image=foliage.surface(street.canvas);
   groundMat.map.needsUpdate=true;render.shadowMap.needsUpdate=true;
 }
 const surface={position:[],uv:[]},faces={position:[],color:[]},water={position:[],uv:[]};
 function quad(g,ps,c){
  for(let i of [0,1,2,0,2,3]){
   let v=ps[i];g.position.push(...v);
   if(g.uv)g.uv.push((v[0]+DW)/(2*DW),1-(v[2]-DN)/(DS-DN));
   if(g.color)g.color.push(...col.set(c).toArray());
  }
 }
 for(let side of [-1,1]){
    for(let i=1;i<watercourse.length;i++){
      const [z,x,r]=watercourse[i-1],[Z,X,R]=watercourse[i],a=x+r*side,b=X+R*side;
      quad(surface,[[a,8,z],[b,8,Z],[DW*side,8,Z],[DW*side,8,z]]);
      quad(faces,[[a,-.6,z],[a,8,z],[b,8,Z],[b,-.6,Z]],i%4?'#9d8c77':'#b0a188');
      if(z>=N&&z<S||z>=-1146&&z<N&&side===1)beam([a,8,z],[b,8,Z],2,'#d4c4a5');
      else if(i%2===0){const r=2+Math.abs(Math.sin(i*12.3))*2;
       ball(a-side*1.63,1.45,z,r*1.8,r,r*2.4,i%3?'#958a76':'#72685b')}

      if(side==1)quad(water,[[x-r-.03,0,z],[X-R-.03,0,Z],[X+R+.03,0,Z],[x+r+.03,0,z]]);
    }

 }
 const groundMat=new T.MeshLambertMaterial({map:tx(street),side:T.DoubleSide});
 plane(scene,buff(surface),groundMat,false,true);
 plane(scene,buff(faces),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false,true);
 const reflectedCam=cam.clone(),rt=new T.WebGLRenderTarget(512,512,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const res=new T.Vector2(),waterMat={value:rt.texture};
 const ripple=new T.MeshPhongMaterial({color:'#233a3a',shininess:17,specular:'#294049'});
 ripple.onBeforeCompile=sh=>{
   sh.uniforms.tick=tick;sh.uniforms.sunshine=day;sh.uniforms.reflectedScene=waterMat;sh.uniforms.pixels={value:res};
   sh.vertexShader='varying vec2 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position.xz;');
   sh.fragmentShader='varying vec2 wp; uniform sampler2D reflectedScene;uniform vec2 pixels;uniform float tick; uniform float sunshine;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float y=wp.y-tick*2.2;
    float a=sin(wp.x*.43+y*.19+sin(wp.x*.11)+sin(y*.36+wp.x*.162+tick*.55));
    float b=cos(wp.x*1.03-y*.21+a*2.4+tick*.65+sin(wp.y*.153+wp.x*.57));
    float c=sin(wp.x*.095+y*.207+sin(.015*y+wp.x*.31));
    float r=a*b*.5+.5;
    vec2 q=gl_FragCoord.xy/pixels;
    vec2 m=vec2(1.-q.x,q.y)+vec2(.003*b+.0016*c,.006*a+.003*c+.002*b);
    vec4 refl=texture2D(reflectedScene,m);
    vec3 riverLight=mix(vec3(.09,.18,.235)+sunshine*vec3(.108,.117,.065),refl.rgb,refl.a);
    float bar=1.0-smoothstep(.33,1.22,length((wp-vec2(57.,654.))/vec2(75.,52.)));
    bar=max(bar,1.0-smoothstep(.18,1.18,length((wp-vec2(-5.,820.))/vec2(120.,40.))));
    bar=max(bar,1.0-smoothstep(.16,1.14,length((wp-vec2(-18.,1154.))/vec2(100.,70.))));
    float gravel=fract(sin(dot(floor(wp*1.7),vec2(12.3,41.1)))*4234.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.198,.139,.071)*(.6+.6*gravel),bar*.85)*(.76+.25*r);
    riverLight=mix(riverLight,vec3(.31,.245,.139)*(.7+.23*gravel),bar*.57);
   `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=riverLight*(.46+.12*c)+vec3(.009,.018,.014);
    totalEmissiveRadiance+=vec3(.34,.38,.36)*smoothstep(.91,1.,r)*.166;
   `)
 };
 const waterSurface=plane(scene,buff(water),ripple,false,true);
  window.buildBridges(B);B.finish();
 const stages=[];
 for(let stage=0;stage<5;stage++){
   let group=new T.Group();stages.push(group);scene.add(group);
   const b=batches(group),{box,ball,beam}=b;
   function boulder(z,t,w,type){
     let {x,w:width}=river(z),X=x+width*.5*t;
     ball(X,type==="riffle"?.09:.34,z,w*1.12,w*.91,w,type==='habitat'?pick(['#d7c9af','#b7b4a2','#928a78']):pick(['#947e67','#8a877f','#70675e','#776454','#b7a188']));
     for(let k=0;k<(type==="arch"?5:2);k++)box(X+(rand()-.5)*w*1.7,.18+rand()*.28,z+1+rand()*3,.38+rand()*.98,.23,.7+rand()*4,pick(['#bbebee','#91cddc','#e3f2e9']),rand()*.6-.3);
   }
   for(let z of [402,496,661,858]){
     let {x,w}=river(z),change=z>500?1:3;
     if(stage>change)continue;
     let d=stage===change?w*.55:w,xx=x+(w-d)*.5;
     box(xx,1.7,z,d,5.4,9,'#8e8376');box(xx,4.8,z,d,1.1,5.6,'#d7ceba');
     box(xx,.64,z+7,d,.9,7,'#b8dfe6');
     for(let i=-d/2+2;i<d/2;i+=3)box(xx+i,1,z+8+rand()*4,2,1,1.9+rand()*9,'#ecf3df');
   }
   rockLayout(stage,boulder);
   window.buildWorks({...b,stage});b.finish();
 }
 const shade=texture(1024);shade.fillStyle='#111929';shade.shadowColor='#0c1728';shade.shadowBlur=45;shade.fillRect(100,100,824,824);shade.shadowBlur=85;shade.fillRect(100,100,824,824);
 const shadow=plane(scene,new T.PlaneGeometry(2*W*1.245,(S-N)*1.245),new T.MeshBasicMaterial({map:tx(shade),transparent:true,opacity:.48,depthWrite:false}),false,false);
 shadow.rotation.x=-PI/2;shadow.position.set(6,-66,C+18);
 const foamGeo=new T.BufferGeometry(),points=[];
 for(let i=0;i<950;i++){points.push(rand()-.5,rand()*5,N+rand()*(S-N))}
 foamGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const waterPoints=new T.Points(foamGeo,new T.ShaderMaterial({uniforms:{tick,scale:{value:1}},transparent:true,depthWrite:false,
 vertexShader:`uniform float tick;uniform float scale; varying float brightness;
 void main(){float flow=mod(position.z+102.+tick*(position.y+3.),1452.)-102.;
 float center=60.-.10*flow-max(0.,flow-1060.)*.12;
 vec3 v=vec3(center+position.x*148.+sin(tick+position.z)*2.,1.,flow);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 gl_PointSize=max(1.,(position.y*.33+.7)*scale);
 brightness=.3+.29*sin(position.z+tick*2.);}`,
 fragmentShader:'varying float brightness; void main(){gl_FragColor=vec4(.84,1.,1.,brightness);}' }));
 waterPoints.frustumCulled=false;scene.add(waterPoints);
 let last={};
 function lighting(h){
   const noon=Math.cos((h-12.5)*PI/12);
   let d=clamp((noon+.11)*4.1,0,1),lit=clamp((noon+.36)*1.91,0,1);
   if(foliage.dark!=null){lit=1-foliage.dark;d=clamp(1-foliage.dark*1.33,0,1)}
   const edge=1-Math.abs(lit*2-1);
   day.value=d;atmos.value=lit;
   sun.color.set('#ffb679').lerp(new T.Color('#ffefdb'),clamp(noon,0,1));sun.intensity=.26+lit*.39+edge*.36;
   sun.position.set(sun.target.position.x+(h<12?-190: -870),535+Math.max(noon,0)*820,sun.target.position.z+(h<12?920:-530));sky.color.set('#94b3fe').lerp(new T.Color('#fff6e8'),lit);sky.groundColor.set('#776e89').lerp(new T.Color('#e5c7ac'),lit);
   sky.intensity=.56+lit*.16;
   shadow.material.opacity=.04+(1-lit)*.02;
   render.shadowMap.needsUpdate=true;
 }
 function draw(state){
   const {w,h,stage,light,angle,tilt,focusX,focusZ,focusY,scale,cx,cy,time}=state;
   const reach=Math.hypot(Math.max(cx,w-cx),Math.max(cy,h-cy)/Math.sin(tilt))/scale+85;
   const outside=!(Math.abs(focusX)+reach<590&&focusZ-reach> -95&&focusZ+reach<1340);
   if(expanded.visible!==outside){expanded.visible=outside;render.shadowMap.needsUpdate=true}
   const lightX=Math.round(focusX/320)*320,lightZ=Math.round(focusZ/320)*320;
   const shadowSpan=scale<.39?1890:scale<.68?1380:956;
   if(last.lightX!==lightX||last.lightZ!==lightZ||last.shadowSpan!==shadowSpan){
      sun.target.position.set(lightX,0,lightZ);
      Object.assign(sh.camera,{left:-shadowSpan,right:shadowSpan,top:shadowSpan,bottom:-shadowSpan});
      sh.camera.updateProjectionMatrix();
      lighting(light);
   }
   if(w!==last.w||h!==last.h){
     render.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(3100000/w/h)));
     render.setSize(w,h,false);render.getDrawingBufferSize(res);let m=Math.min(1,(lightweight?420:880)/Math.max(res.x,res.y));rt.setSize(Math.ceil(res.x*m),Math.ceil(res.y*m));
   }
   if(last.season!==foliage.key)newSeason();
   if(light!==last.light||foliage.dark!==last.dark)lighting(light);
   if(stage!==last.stage){stages.forEach((g,i)=>g.visible=i===stage);render.shadowMap.needsUpdate=true}
   const mag=scale*render.getPixelRatio();for(let m of glows)m.uniforms.scale.value=mag;
   waterPoints.material.uniforms.scale.value=mag;
   cam.left=-cx/scale;cam.right=(w-cx)/scale;cam.top=cy/scale;cam.bottom=-(h-cy)/scale;
   const dx=Math.sin(angle)*Math.cos(tilt),dz=Math.cos(angle)*Math.cos(tilt);
   cam.position.set(focusX+dx*2400,focusY+Math.sin(tilt)*2400,focusZ+dz*2400);cam.lookAt(focusX,focusY,focusZ);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   tick.value=time;
   const viewKey=[foliage.key,foliage.dark,w,h,light,stage,angle.toFixed(3),tilt.toFixed(3),focusX.toFixed(1),focusY.toFixed(1),focusZ.toFixed(1),scale.toFixed(3),cx.toFixed(1),cy.toFixed(1)].join('/');
   if(last.viewKey!==viewKey){
      reflectedCam.copy(cam);reflectedCam.position.y*=-1;reflectedCam.up.set(0,-1,0);reflectedCam.lookAt(focusX,-focusY,focusZ);
      reflectedCam.left=-cam.right;reflectedCam.right=-cam.left;reflectedCam.updateProjectionMatrix();reflectedCam.updateMatrixWorld();
      baseGroup.visible=waterSurface.visible=waterPoints.visible=shadow.visible=false;
      const update=render.shadowMap.needsUpdate;render.shadowMap.needsUpdate=false;
      render.setRenderTarget(rt);render.render(scene,reflectedCam);render.setRenderTarget(null);
      baseGroup.visible=false;waterSurface.visible=waterPoints.visible=true;shadow.visible=false;render.shadowMap.needsUpdate=update;
   }
   render.render(scene,cam);last={lightX,lightZ,shadowSpan,season:foliage.key,dark:foliage.dark,w,h,light,stage,viewKey};
 }
 function project(x,y,z){
    u.set(x,y,z).project(cam);return [(1+u.x)*last.w/2,(1-u.y)*last.h/2]
 }
 return {draw,project,lightweight,render,batches,texture,tx,plane,refresh(){last={};render.shadowMap.needsUpdate=true}}
}
})();
