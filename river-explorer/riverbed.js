/* Grand River substrate study. Three r128, world Y up. Silt, fractured glacial
   cobble, periphyton, rooted plants and waterlogged wood are illustrative. */
window.riverbed=function riverbed(scene,habitat,season){
 'use strict';
 const T=window.THREE,fast=habitat==='riffle',deep=habitat==='pool',weed=!fast&&!deep;
 const group=new T.Group();group.name='Riverbed · '+habitat;scene.add(group);
 const tau=Math.PI*2,{sin,cos,abs,max,min,pow}=Math;
 let seed=fast?21997:deep?38881:51671;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647),R=(a,b)=>a+(b-a)*rnd();
 const choose=a=>a[Math.floor(rnd()*a.length)],clamp=(a,b=0,c=1)=>max(b,min(a,c));
 const C=hex=>new T.Color(hex),V=(x,y,z)=>new T.Vector3(x,y,z);
 const growth=[.38,.78,1,.7][season],current=fast?1.6:deep?.53:.82;
 const algae=[0x525338,0x747835,0x608337,0x786027][season];
 const tips=[0x88835a,0x93b95a,0x9fbb44,0xb39c4c][season];
 const plant=[0x665a3a,0x4e813e,0x458142,0x786b32][season];
 const tick={value:0};
 // Four seamless scales of mineral texture, plus a caustic field stored
 // in the green channel. The same small texture is shared by all batches.
 const N=128,bytes=new Uint8Array(N*N*4);
 const grid=Array.from({length:N*N},()=>rnd());
 function noise(x,z,s){
   const i=Math.floor(x/s),j=Math.floor(z/s),a=x/s-i,b=z/s-j;
   const g=(u,v)=>grid[((i+u)*s%N)+((j+v)*s%N)*N];
   return ((1-a)*g(0,0)+a*g(1,0))*(1-b)+((1-a)*g(0,1)+a*g(1,1))*b
 }
 for(let j=0,i=0;j<N;j++)for(let k=0;k<N;k++,i+=4){
   const u=k/N*tau,v=j/N*tau;
   const a=noise(k,j,2),b=noise(k,j,8),d=noise(k,j,32),f=noise(k,j,64);
   const g=sin(4*u+1.4*sin(3*v)+sin(u-3*v))+sin(4*v+1.2*sin(3*u))+.64*sin(6*u-4*v+2*f);
   bytes[i]=clamp(78+rnd()*94+54*a+30*b-45*(a<.12),0,255);
   bytes[i+1]=255/(1+g*g*74);
   bytes[i+2]=(a*.12+b*.23+d*.38+f*.27)*255;
   bytes[i+3]=255;
 }
 const texture=new T.DataTexture(bytes,N,N,T.RGBAFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.needsUpdate=true;
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{bedTime:tick,bedMap:{value:texture},bedSpeed:{value:current},bedLight:{value:(deep?.17:weed?.33:.41)*[.62,.88,1,.85][season]}});
   shader.vertexShader='uniform float bedTime,bedSpeed; attribute float sway; varying vec3 bedPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float ph=bedTime*bedSpeed+position.x*1.15+position.z*.9;
   transformed.x+=sway*(sin(ph)*.108+cos(2.29*ph+position.y*3.1)*.05);
   transformed.z+=sway*.066*sin(1.37*ph);
   transformed.y+=sway*.035*cos(ph);
   bedPoint=transformed;
   #ifdef USE_INSTANCING
     bedPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
   #endif
   `);
   shader.fragmentShader='uniform float bedTime,bedSpeed,bedLight;uniform sampler2D bedMap;varying vec3 bedPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 bedUV=bedPoint.xz+bedPoint.y*vec2(.36,.65);
   float flowTime=bedTime*bedSpeed;
   vec3 grit=texture2D(bedMap,bedUV*.71).rgb;
   vec3 grain=texture2D(bedMap,bedUV*2.06).rgb;
   vec2 waterCoord=bedPoint.xz*.38+bedPoint.y*vec2(.11,.04);
   float bend=texture2D(bedMap,waterCoord*.72-vec2(flowTime*.033,0.)).b;
   float flash=texture2D(bedMap,waterCoord+vec2(-flowTime*.046,bend*.125)).g;
   float flash2=texture2D(bedMap,waterCoord.yx*.82+vec2(-bend*.126,-flowTime*.027)).g;
   float grainLight=.27+grit.r*.3+grain.r*.3+grit.b*.46+grain.b*.16;
   diffuseColor.rgb*=grainLight+bedLight*(flash*.86+flash2*.59+flash*flash2);
   `)
 };
 material.customProgramCacheKey=()=>'grand-bed-1';
 material.addEventListener('dispose',()=>texture.dispose());
 // Indexed batches stay below the 16-bit vertex limit.
 let pos=[],cols=[],sways=[],ix=[];
 function vert(x,y,z,c,s=0){pos.push(x,y,z);cols.push(c.r,c.g,c.b);sways.push(s);return sways.length-1}
 function quad(a,b,c,d){ix.push(a,b,c,a,c,d)}
 function flush(name){
   if(!ix.length)return;
   const geometry=new T.BufferGeometry();
   for(const [key,data,n] of [['position',pos,3],['color',cols,3],['sway',sways,1]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n));
   geometry.setIndex(ix);geometry.computeVertexNormals();geometry.computeBoundingSphere();
   const mesh=new T.Mesh(geometry,material);mesh.name=name;group.add(mesh);
   pos=[];cols=[];sways=[];ix=[]
 }
 function relief(x,z){
   const back=clamp((-z-1.35)*.16),side=clamp((abs(x)-4)*.19),bank=back+side*.58;
   return -.047+.008*sin(7*x+3*z)+.014*cos(3*z-.5*x)+.017*sin(2.5*x-1.3*z)+
     bank*((fast?1.1:deep?.37:.62)+.42*sin(1.4*x+z)*sin(x*.9-z*.28)+.27*cos(x+z*.7))
 }
 const rocks=[],tufts=[],shadows=[];
 function addRock(x,z,w,h,d,moss=1){
   if(z>-1.14-d&&z<1.14+d&&abs(x)<4.15+w)return;
   rocks.push({x,z,w,h,d,moss});
   shadows.push([x+.15*h,z-.17*h,w*1.26,d*1.18])
 }
 // Distinct silhouettes near the camera, with the middle left clear.
 if(fast){
   addRock(-1.85,-2.68,1.09,1.05,.82);addRock(-.69,-2.59,.47,.44,.43);
   addRock(1.34,-3.92,.69,.68,.7);addRock(2.58,-4.19,1.16,1.6,.86);
   addRock(4.48,-2.67,.99,.88,.9);addRock(-4.71,-2.58,1.28,1.34,.97)
 }
 if(weed){addRock(-1.96,-2.15,.8,.62,.7);addRock(2.6,-2.63,.88,.82,.86)}
 addRock(1.65,2.02,.6,deep?.27:.49,.45);
 addRock(-1.47,1.83,.48,.34,.45);
 addRock(-3.63,2.57,.98,deep?.35:.74,.73);
 addRock(3.17,1.89,.67,.56,.56);
 for(let n=0;n<(fast?94:deep?41:62);n++){
   const x=R(-12,12),z=R(-12,-2.4),w=R(.23,fast?1.2:.87);
   addRock(x,z,w,w*R(.53,1.2),w*R(.68,1.06))
 }
 for(let n=0;n<160;n++){
   const x=R(-7,7),z=R(-5,3.6),w=R(.08,.35);
   addRock(x,z,w,w*R(.42,.92),w*R(.68,1.06))
 }
 // Reference stone for the periphyton close-up. Place beyond the open lane.
 addRock(.26,-1.92,.75,.58,.54,1.5);
 const sand=deep?0x71603e:weed?0xa9986d:0xb39c74;
 const nx=132,nz=105;
 const shadeGrid=new Float32Array((nx+1)*(nz+1));
 for(let q=0;q<shadows.length;q++){
   const [u,v,w,d]=shadows[q];
   for(let j=max(0,Math.floor((v+14-1.57*d)/20*nz));j<=min(nz,(v+14+1.57*d)/20*nz);j++){
     const z=-14+j/nz*20,dy=(v-z)/d;
     for(let i=max(0,Math.floor((u+14-1.57*w)/28*nx));i<=min(nx,(u+14+1.57*w)/28*nx);i++){
       const x=28*(i/nx-.5),dx=(u-x)/w,at=j*(nx+1)+i;
       shadeGrid[at]=max(shadeGrid[at],min(1,1.18-.56*(dx*dx+dy*dy)))
     }
   }
 }
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=28*(i/nx-.5),z=-14+j/nz*20;
   const dark=shadeGrid[j*(nx+1)+i];
   const shade=clamp(.75+.12*sin(2*x+.85*z)+.1*cos(5.6*z+2.8*x)+.11*rnd()-.1*abs(z)*.28,.28,1.02);
   const k=vert(x,relief(x,z),z,C(sand).multiplyScalar(shade*(1-.81*dark)));
   if(j&&i)quad(k-nx-2,k-1,k,k-nx-1)
 }
 flush('Sediment and depositional ripples');
 // Natural gravel scatters. Small pebbles use a shared low-poly stone.
 const pebble=new T.IcosahedronGeometry(1,0),count=fast?2780:deep?1310:2070;
 const pColors=[],a=pebble.attributes.position;
 for(let i=0;i<a.count;i++){const s=.69+.32*a.getY(i);pColors.push(s,s,s)}
 pebble.setAttribute('color',new T.Float32BufferAttribute(pColors,3));
 pebble.setAttribute('sway',new T.Float32BufferAttribute(new Float32Array(a.count),1));
 const grainMat=material.clone();grainMat.customProgramCacheKey=material.customProgramCacheKey;grainMat.onBeforeCompile=material.onBeforeCompile;
 const scatter=new T.InstancedMesh(pebble,grainMat,count),helper=new T.Object3D();
 const colors=[0x847969,0x8e816c,0x595345,0x4a4739,0xae8e62,0x9b9784,0x554a3f,0xceb181,0x694c39];
 for(let i=0;i<count;i++){
   let x=R(-7.5,7.5),z=R(-6.7,3.35);
   if(rnd()<.56){x=R(-4.8,4.8);z=R(-1.9,2.69)}
   const r=.022+pow(rnd(),2.38)*(fast?.163:.112),h=r*R(.32,.83);
   helper.position.set(x,relief(x,z)+h*.28,z);helper.rotation.set(R(-.32,.32),rnd()*tau,R(-.28,.28));
   helper.scale.set(r,h,r*R(.57,1.05));helper.updateMatrix();scatter.setMatrixAt(i,helper.matrix);
   scatter.setColorAt(i,C(choose(colors)).multiplyScalar(R(.59,1.06)))
 }
 scatter.name='Mixed glacial gravel';group.add(scatter);
 // Each boulder is made from irregular superellipsoid rings. A broken
 // periphyton layer colonizes lit surfaces and sprouts short filaments.
 for(const {x,z,w,h,d,moss} of rocks){
   const focus=moss>1,n=focus?38:w>.58?14:8,L=focus?16:w>.58?7:4;
   const y0=relief(x,z)-h*.07,base=C(choose(colors)),lean=R(-.21,.21),a0=R(0,tau);
   const wave=R(.1,.29),rough=R(.5,.95),colony=focus?min(1,.14+growth):R(.45,1)*growth*moss;
   const shape=u=>Math.sign(u)*pow(abs(u),rough);

   for(let row=0;row<=L;row++){
     const u=row/L,lat=-.47+u*2.035;
     for(let j=0;j<n;j++){
       const theta=tau*j/n+a0,r=pow(cos(lat),.72)*(1+wave*sin(3*theta+.3*lat)*.56)*R(.92,1.08);
       let dx=shape(cos(theta))*r,dz=shape(sin(theta))*r;
       let px=x+w*(dx+u*lean),pz=z+d*dz,py=y0+h*(sin(lat)*(1+.09*dx-.08*dz)+R(-.038,.038));
       if(row===L){px=x+w*lean;pz=z;py=y0+h}
       const amount=clamp((u-.32)*1.65+sin(7*px+5*pz)*.21+R(-.35,.29))*colony;
       const c=base.clone().lerp(C(focus?[0x787745,0x78a345,0x86bb42,0xb68e31][season]:algae),amount).multiplyScalar((.24+.87*u)*R(.87,1.07));
       const k=vert(px,py,pz,c);
       if(row){const p=j?k-1:k+n-1;quad(p-n,p,k,k-n)}
       if(row<L&&amount>.18&&rnd()<amount*(focus?1.12:.77)&&w>.17)tufts.push([px,py,pz,R(.048,.22)*(.35+growth)])
     }
   }
   if(sways.length>54000)flush('Boulders')
 }
 flush('Moss-covered fieldstone');
 // Waterlogged cottonwood, fractured roots and bark ridges.
 function branch(from,to,size,tip,seed,old=false){
   const along=to.clone().sub(from).normalize(),right=V(0,1,0).cross(along).normalize(),up=along.clone().cross(right).normalize();
   const n=size>.09?17:7,segments=size>.09?14:5;
   const v0=sways.length;
   const bark=Array.from({length:n},()=>R(.54,1.1));
   for(let r=0;r<=segments;r++){
     const t=r/segments;
     const pt=from.clone().lerp(to,t).addScaledVector(up,size*sin(6*t+seed)*sin(Math.PI*t)*.46).addScaledVector(right,size*.38*sin(9*t)*sin(Math.PI*t));
     const radius=(size+(tip-size)*t)*(1+.14*sin(t*8+seed));
     for(let j=0;j<n;j++){
       const a=tau*j/n,rad=radius*(.72+.31*bark[j])*R(.94,1.06);
       const p=pt.clone().addScaledVector(right,rad*cos(a)).addScaledVector(up,rad*sin(a));
       const c=C(old?0x776345:0x6d462c).lerp(C(algae),max(0,sin(a)*growth*.55*sin(t*8+seed))).multiplyScalar(bark[j]*(.69+.38*sin(a)));
       let k=vert(p.x,p.y,p.z,c);
       if(r){const prev=j?k-1:k+n-1;quad(prev-n,k-n,k,prev)}
       if(size>.12&&sin(a)>.53&&rnd()<growth*.49)tufts.push([p.x,p.y,p.z,R(.075,.2)])
     }
   }
   for(const i of [0,segments]){
     const p=i?to:from,k=vert(p.x,p.y,p.z,C(0x957753));
     for(let j=0;j<n;j++)ix.push(k,v0+i*n+j,v0+i*n+(j+1)%n)
   }
 }
 if(deep||weed){
   const a=deep?V(-6,.12,-2.45):V(6,.1,-4.7),b=deep?V(1.25,.7,-4.1):V(.95,.38,-4.2);
   branch(a,b,deep?.46:.28,deep?.21:.11,3.76,true);
   const limbs=deep?[
      [.4,[-3.6,1.46,-3.2],.22], [.65,[-1.61,1.15,-4.44],.145],[.78,[.82,1.25,-4.3],.12],
      [.85,[.81,.12,-2.7],.135],[.91,[2.32,1.02,-4.76],.125],[.97,[2.62,.35,-3.85],.09],
      [.78,[1.45,.13,-4.7],.11]
   ]:[[.18,[3.47,.92,-4.6],.12],[.57,[2.5,.67,-3.74],.08],[.81,[.96,.01,-3.52],.09]];
   for(let [u,v,s] of limbs){
     const start=a.clone().lerp(b,u),end=V(...v);
     branch(start,end,s,.024,4*u);
     for(let sign of [-1,1])branch(start.clone().lerp(end,.73),end.clone().add(V(R(-.2,.28),sign*.23,R(-.35,.5))),s*.32,.01,1)
   }
   if(deep){
     branch(V(-3,.06,2.05),V(-1.16,.16,1.57),.125,.087,2,true);
     branch(V(-1.81,.12,1.78),V(-.85,.09,1.81),.06,.017,1);
     branch(V(-3.58,1.36,-3.2),V(-2.48,1.65,-3.12),.095,.011,2);
   }
 }
 for(let j=0;j<(deep?36:14);j++){
   const z=R(-6,-1.75),x=R(-6,6);
   branch(V(x,relief(x,z)+.067,z),V(x+R(-.9,.7),relief(x,z)+.14,z+R(-.44,.42)),R(.02,.05),.015,x)
 }
 flush('Snags and driftwood');
 // Tapered ribbon plants use bend weights so roots stay fixed.
 function blade(x,y,z,h,w,angle,lean,color,end,filament=false){
   const N=filament?4:7,curve=R(0,tau),wave=R(.6,1.8),bend=sin(angle),fan=cos(angle);
   const col=C(color),endColor=C(end);
   for(let i=0;i<=N;i++){
     const t=i/N,phase=curve+t*wave*3.2;
     let dx=h*(lean*t*t+fan*t*.31+.047*(sin(phase)-sin(curve))),dz=h*(bend*t*.24+.048*sin(5*t));
     let width=w*pow(1-t,.48)*(.76+.42*sin(Math.PI*t))+.0004;
     const dxw=width*cos(angle*.32+t*1.76),dzw=width*sin(angle*.32+t*1.76);
     const ay=y+h*(t-(filament?.45:.14)*pow(t,3)),s=h*t*t*current;
     const c=col.clone().lerp(endColor,pow(t,.79)).multiplyScalar(.52+.43*t);
     const k=vert(x+dx-dxw,ay,z+dz-dzw,c,s);
     vert(x+dx+dxw,ay,z+dz+dzw,c.clone().multiplyScalar(.79),s);
     if(i)quad(k-2,k-1,k+1,k)
   }
 }
 for(const [x,y,z,h] of tufts){
   for(let i=0;i<3;i++)blade(x+R(-.018,.018),y-.023,z+R(-.018,.018),h*R(.67,1.31),R(.004,.014),R(-2.8,2.8),R(.32,.83)*current,algae,tips,true);
   if(sways.length>50000)flush('Filamentous algae')
 }
 flush('Filamentous algae');
 // Broad leaves paired along a branching stem.
 function pondweed(x,y,z,h){
   let ph=rnd()*tau,prev;
   for(let i=0;i<12;i++){
     const t=i/11,cx=x+h*(.22*t*t+.04*sin(ph+8*t)),cy=y+h*t,cz=z+h*.085*cos(ph+t*4);
     const s=current*h*t*t;
     let k=vert(cx-.008,cy,cz,C(plant),s);vert(cx+.008,cy,cz,C(plant),s);
     if(i)quad(prev,prev+1,k+1,k);prev=k;
     if(i<2)continue;
     for(let side of [-1,1]){
       let a=ph+i*1.86+(side===1?0:Math.PI);
       const l=R(.075,.19)*min(1,h)*(.74+.22*sin(Math.PI*t));
       for(let j=0;j<=4;j++){
         const f=j/4,rx=cx+l*f*cos(a),rz=cz+l*f*sin(a),ry=cy+l*(.76*f-.48*f*f+.19*sin(Math.PI*f));
         const w=l*(.019+.24*sin(Math.PI*f)),b=C(plant).lerp(C(tips),f*.75).multiplyScalar(.48+t*.55);
         const q=vert(rx+w*sin(a),ry,rz-w*cos(a),b,s+.02*f);
         vert(rx-w*sin(a),ry,rz+w*cos(a),b.clone().multiplyScalar(.8),s+.02*f);
         if(j)quad(q-2,q-1,q+1,q)
       }
     }
   }
 }
 const clumps=weed?105:fast?44:37;
 function grass(x,z,h,n,lush){
   for(let i=0;i<n;i++){
     const a=R(-Math.PI,Math.PI),r=rnd()*.16,px=x+r*cos(a),pz=z+r*sin(a),y=relief(px,pz)-.03;
     if(weed&&lush&&i<2&&season!==0)pondweed(px,y,pz,h*R(.64,1.19));
     else blade(px,y,pz,h*R(.42,1.24),R(.009,.028),a,R(.06,.48)*current,plant,tips)
   }
   if(sways.length>48000)flush('Water plants')
 }
 for(let i=0;i<clumps;i++){
   let x=R(-9,9),z=R(-10,-1.88),h=R(.32,weed?2.55:fast?.66:.87)*growth;
   if(abs(x)<1.3&&z>-4)h*=.41;
   grass(x,z,h,weed?13:8,i%3===0)
 }
 for(const [x,z,r] of [[-1.38,1.57,.62],[1.4,1.63,.43],[-2.44,1.88,1.17],[3.42,2.08,1.39],[-3.85,1.76,.97],[5.24,.3,1.25],[-5.5,-.5,.87],[1.94,-1.93,1.1],[-2.41,-1.65,1.32]]){
   grass(x,z,growth*r*(weed?1.55:deep?.64:.47),weed?25:17,weed)
 }
 flush('Water plants');
 // Fallen leaves settle among pebbles. Keep the display lane low.
 if(season===3||deep){
   for(let i=0;i<(season===3?87:17);i++){
     const x=R(-6,6),z=R(-5.2,2.51),a=rnd()*tau,l=R(.09,.19),y=relief(x,z)+.055;
     const c=C(choose([0xb5642b,0xa18a33,0x8c5327,0x9c461e,0x68401c])).multiplyScalar(season===3?.93:.52);
     const k=vert(x,y+.014,z,c);
     for(let j=0;j<20;j++){
       const th=tau*j/20,rad=l*(j%2?.44:.27)*(1+.34*cos(th)),dx=rad*cos(th),dz=rad*sin(th);
       vert(x+dx*cos(a)-dz*sin(a),y+.022*sin(th*3),z+dz*cos(a)+dx*sin(a),c.clone().multiplyScalar(R(.64,1.12)));
       ix.push(k,k+1+j,k+1+(j+1)%20)
     }
   }
   flush('Leaf litter')
 }
 return {tick(t){tick.value=t},dispose(){
    scene.remove(group);for(const part of group.children)part.geometry.dispose();material.dispose();grainMat.dispose();scatter.dispose?.()
 }}
};
