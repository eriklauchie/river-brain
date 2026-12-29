/* Perspective river habitat, Three.js r128. Units are illustrative. */
window.buildDepth=function(element,inspect){
 const T=window.THREE,pi=Math.PI,{cos,sin}=Math;
 const opts={alpha:false,antialias:true};
 const gl=window.softwareDisplay()?null:element.getContext('webgl2',opts)||element.getContext('webgl',opts)||element.getContext('webgl2',{antialias:false})||element.getContext('webgl',{antialias:false});
 const renderer=gl?new T.WebGLRenderer({canvas:element,context:gl,...opts}):riverSoftware(element);
 const gpu=gl&&gl.getExtension('WEBGL_debug_renderer_info');
 const simple=!gl||gpu&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.08,50);
 const ray=new T.Raycaster(),sceneRoot=new T.Group();scene.add(sceneRoot);
 const sky=new T.HemisphereLight(0xe7faf2,0x858979,.86),sun=new T.DirectionalLight(0xfff3d9,.94);
 sun.position.set(-3,7,2);scene.add(sky,sun);
 const back=new T.DirectionalLight(0x97ddef,.43);back.position.set(1,2,-4);scene.add(back);
 let seed=42329;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const color=new T.Color();
 let species=[],bed,season,habitat,speed=1,w=0,h=0,last=0,dolly='',yaw=0,pitch=0,zoom=1,turn=0,angle=0,approach=1,alive=true;
 const floats=new Map(),look=new T.Vector3(0,1.36,0);
 const blur=document.createElement('canvas');blur.width=blur.height=96;
 const context=blur.getContext('2d'),g=context.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#ffffff');g.addColorStop(.47,'#ffffffbf');g.addColorStop(1,'#ffffff00');
 context.fillStyle=g;context.fillRect(0,0,96,96);
 const soft=new T.CanvasTexture(blur);
 // Refracted light at the surface and under the wave crests.
 const surface=new T.Mesh(new T.PlaneGeometry(54,56),new T.ShaderMaterial({
   uniforms:{clock:{value:0},tone:{value:new T.Color()}},side:T.DoubleSide,depthWrite:false,
   vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
   fragmentShader:`varying vec3 p;uniform float clock;uniform vec3 tone;
   void main(){
    vec2 s=p.xz*vec2(1.9,6.3);float t=clock*.82;
    float b=sin(s.x*2.1+s.y+t+cos(s.x*.63-t*.55));
    float a=sin(s.y*2.2+s.x*.7+sin(s.x*3.+t)+b*2.);
    float f=cos(.83*s.x+a*1.6+s.y*1.9-t+b)*.17+.77+.19*b;
    vec3 c=mix(tone,vec3(.66,.9,.82),clamp(f*.61+.32*a,.0,1.));
    float dist=distance(p,cameraPosition);
    gl_FragColor=vec4(mix(c,tone,smoothstep(7.,24.,dist)),1.);
   }`
 }));surface.position.set(0,3.96,0);surface.rotation.x=Math.PI*.5;scene.add(surface);
 const shafts=[];
 for(let i=0;i<(simple?12:25);i++){
   const x=rand()*19-9.5,z=rand()*9-7,len=.15+rand()*.82;
   const geo=new T.PlaneGeometry(len,6.8);
   const mesh=new T.Mesh(geo,new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
     uniforms:{alpha:{value:.1}},
     vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'varying vec2 st;uniform float alpha;void main(){float u=st.x*(1.-st.x)*4.;gl_FragColor=vec4(.85,1.,.83,u*u*alpha*smoothstep(.03,1.,st.y));}'
   }));
   mesh.rotation.z=-.29-rand()*.12;mesh.position.set(x,1.69,z);mesh.renderOrder=3;shafts.push({mesh,x,opacity:.029+.069*rand()});scene.add(mesh)
 }
 const n=simple?420:1160,raw=Array.from({length:n},()=>[rand()*19-9.5,rand()*4.3,rand()*12-7,.1+rand()]);
 const speck=new T.BufferGeometry();speck.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
 const dust=new T.Points(speck,new T.PointsMaterial({map:soft,size:.038,color:0xdaf2c1,transparent:true,opacity:.49,depthWrite:false,blending:T.AdditiveBlending}));
 dust.frustumCulled=false;scene.add(dust);
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshPhongMaterial({color:0xa5e8e6,shininess:90,specular:0xffffff,transparent:true,opacity:.19,depthWrite:false}),simple?36:98);
 bubbles.frustumCulled=false;scene.add(bubbles);const dummy=new T.Object3D();
 function resize(){
   const box=element.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,simple?.84:1.8,Math.sqrt((simple?680000:2450000)/w/h)));
   renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 function reset(){yaw=pitch=0;zoom=1;dolly=''}
 function configure(ids,which,quarter){
   if(quarter!==season||which!==habitat){
     if(bed?.dispose)bed.dispose();
     if(sceneRoot.children.length){
       const mats=new Set();
       sceneRoot.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)});
       mats.forEach(m=>{m.map?.dispose();m.dispose()});sceneRoot.clear()
     }
     habitat=which;season=quarter;
     const deep=which==='pool',fast=which==='riffle';
     speed=(fast?1.48:deep?.49:.77)*[.66,1.22,.94,1.05][quarter];
     color.set([0x184558,0x275658,0x206766,0x3f564c][quarter]).multiplyScalar(deep?.63:fast?1:1.13);
     scene.background=color;scene.fog=new T.FogExp2(color,deep?.094:fast?.077:.071);
     surface.material.uniforms.tone.value.copy(color);surface.position.y=deep?5.25:fast?3.88:3.62;
     sun.intensity=(deep?.77:fast?1.06:.96)*[.89,.93,1.09,1][quarter];sky.intensity=deep?.71:.88;
     sun.color.set([0xdbf7ff,0xfff5d7,0xfff6cd,0xffdaad][quarter]);
     bed=window.riverbed(sceneRoot,which,quarter)
   }
   species.forEach(o=>{scene.remove(o.group,o.shadow)});species=[];
   let list=ids.slice();
   if(list.includes('mussel'))list.push('mussel','mussel');
   let swimmers=0;const indices={};
   for(const id of list){
     const index=indices[id]=(indices[id]||0)+1,key=id+index;
     if(!floats.has(key)){
       const group=window.fauna3d(id);
       const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,color:0x051311}));
       shadow.rotation.x=-pi/2;
       group.traverse(obj=>obj.userData.animal=id);
       floats.set(key,{id,group,shadow})
     }
     const unit=floats.get(key);
     unit.i=['crayfish','mussel','sturgeon'].includes(id)?-index:swimmers++;
     species.push(unit);scene.add(unit.group,unit.shadow)
   }
   reset();resize();turn=angle=0;approach=1;last=0
 }
 const sizeOf={sturgeon:3.24,steelhead:2.56,chinook:2.88,walleye:2.04,sucker:1.84,smallmouth:1.89,bluegill:1.03,turtle:1.34,crayfish:.79,mussel:.48};
 function draw(t,instant=false){
   if(!bed||!alive)return;
   let dt=last?Math.min(.12,t-last):0;last=t;
   let f=instant||!dt?1:1-Math.exp(-dt*5.2);
   turn+=(yaw-turn)*f;angle+=(pitch-angle)*f;approach+=(zoom-approach)*f;
   const compact=w/h<.95,world=Math.min(13.6,cam.aspect*5.65);
   let time=t*speed,selected=null;
   bed.tick(time);surface.material.uniforms.clock.value=time;
   shafts.forEach(({mesh,x,opacity},i)=>{mesh.position.x=x+.21*sin(time*.37+i);mesh.material.uniforms.alpha.value=opacity*(.87+.22*sin(i*2+time*.7))*(habitat==='pool'?.4:1)});
   raw.forEach(([x,y,z,d],i)=>{speck.attributes.position.setXYZ(i,((x+9.5+time*d*.41)%19)-9.5,y+.16*sin(i+t*.49)+.047*sin(i+time),z+.11*sin(time*.27+i))});
   speck.attributes.position.needsUpdate=true;
   for(let i=0;i<bubbles.count;i++){
     const v=(.157*i+t*(.10+.045*cos(i)))%1,r=.006+.019*(1+cos(i*243))*.5;
     dummy.position.set((i%2?1:-1)*world*.29+.16*sin(i*457+2*v)+v*.59*speed,4.2*v,1.23+cos(i)*.21);
     dummy.scale.set(r,r*1.14,r);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix)
   }
   bubbles.instanceMatrix.needsUpdate=true;bubbles.count=Math.min(bubbles.instanceMatrix.count,habitat==='riffle'?98:14);
   const lengths=species.filter(o=>o.i>=0).length;
   const layout=compact?[[.12,2.44,0],[-.186,1.72,-.63],[.15,1.09,.16],[-.17,.64,-.75]]:[[.095,2.54,-.25],[-.233,1.67,-.53],[.27,1.21,.41],[-.13,.78,-.9]];
   for(const unit of species){
     const {group:o,shadow,id,i}=unit;
     o.visible=shadow.visible=dolly!=='algae';
     let [x,y,z]=layout[Math.max(0,i)],phase=i*3.27+id.length*.871;
     const benthic=id==='mussel'||id==='crayfish',large=id==='sturgeon';
     let len=sizeOf[id]*Math.min(1,world/(benthic?4.4:large?5.2:5.1)),dir=(i===1||i===3||id==='crayfish')?1:-1;
     x=world*(x+(compact?.08:.141)*sin(.27*t+phase)+.044*sin(.43*t+i*2));y+=.09*sin(.71*t+i)+.038*sin(1.61*t+i);z+=.49*cos(.27*t+phase);
     if(lengths===2&&i===1)y-=.12;
     if(large){x=world*.16*sin(.225*t);y=.45+.045*sin(t);z=.13}
     if(id==='mussel'){len*=1.2+i*.126;x=world*.14+(i+2)*len*.7;y=.092;z=.46+.137*cos(i*4)}
     if(id==='crayfish'){x=world*(-.17+.026*sin(t*.41));y=.14;z=.56}
     // Hold the focus point still on software renderers so the riverbed can be reused.
     if(!gl&&id===dolly&&id!=='mussel'){
       if(!unit.lock)unit.lock=[x,y,z];
       [x,y,z]=unit.lock;x+=len*.028*sin(t);y+=len*.008*cos(t)
     }else unit.lock=null;
     o.position.set(x,y,z);o.scale.setScalar(len);
     o.rotation.set(0,(dir<0?pi:0)+(benthic?i+1.85:.44*sin(.37*t+phase)+.07*sin(t*1.72)),benthic?.045:.063*cos(t*.85+i));
     if(dir>0&&id==='crayfish')o.rotation.y=-.48;
     o.userData.tick?.(t*(season===0?.66:1)+phase+11);
     shadow.position.set(x+y*.17,.084,z-.05*y);shadow.scale.set(len*1.12,.43*len,1);shadow.material.opacity=.54/(1+y);
     if(id===dolly&&!selected)selected=unit
   }
   const centerY=compact?1.16:1.35;
   const target=new T.Vector3(0,centerY,0);
   let radius=8/approach;
   if(dolly==='algae'){target.set(.29,.45,-1.92);radius=(compact?2.61:2.09)/approach}
   if(selected){target.copy(selected.group.position);if(selected.lock)target.fromArray(selected.lock);target.y=Math.max(.32,target.y);radius=Math.max(1.6,selected.group.scale.x/(Math.min(1.55,cam.aspect)*.407))/approach}
   const floorLook=selected&&['crayfish','mussel'].includes(dolly);
   if(floorLook){target.y=.26;radius=(compact?1.82:1.65)/approach}
   look.lerp(target,f);const elevation=Math.max(.045,(floorLook?.65:.175)+angle);
   const r=radius*cos(elevation);
   cam.position.set(look.x+r*sin(turn),look.y+radius*sin(elevation),look.z+r*cos(turn));
   cam.lookAt(look);if(gl)renderer.render(scene,cam);else renderer.render(scene,cam,species,sceneRoot,habitat,season,t,speed)
 }
 let pointer=null,changed=false,pinch=0;
 const fingers=new Map();
 function span(){const [p,q]=[...fingers.values()];return Math.hypot(q[0]-p[0],q[1]-p[1])}
 const restrict=(x,a,b)=>Math.max(a,Math.min(x,b));
 function aim(key){dolly=key;zoom=1;yaw=key?-.17:0;pitch=key==='algae'?.28:0}
 function controls(paint,clicked){
   element.onpointerdown=e=>{
     fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size>1){pinch=span();changed=true;element.setPointerCapture(e.pointerId);return}
     pointer={id:e.pointerId,x:e.clientX,y:e.clientY,turn:yaw,angle:pitch};changed=false;element.setPointerCapture(e.pointerId)
   };
   element.onpointermove=e=>{
     if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
     if(fingers.size>1){const d=span();if(pinch>2)zoom=restrict(zoom*d/pinch,.78,1.92);pinch=d;paint();return}
     if(pointer?.id!==e.pointerId)return;
     const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
     if(Math.hypot(dx,dy)<4)return;changed=true;
     yaw=restrict(pointer.turn-dx*.0055,-.93,.93);pitch=restrict(pointer.angle+dy*.0026,-.12,.41);paint()
   };
   element.onpointercancel=e=>{fingers.delete(e.pointerId);pointer=null};
   element.onpointerup=e=>{
     fingers.delete(e.pointerId);if(pointer?.id!==e.pointerId)return;pointer=null;if(changed)return;
     let b=element.getBoundingClientRect();
     ray.setFromCamera(new T.Vector2((e.clientX-b.left)/w*2-1,1-(e.clientY-b.top)/h*2),cam);
     const hit=ray.intersectObjects(species.filter(o=>o.group.visible).map(o=>o.group),true).find(m=>m.object.userData.animal);
     if(hit){const id=hit.object.userData.animal;if(dolly===id)inspect(id);else clicked(id)}
     else clicked('')
   };
   element.onwheel=e=>{e.preventDefault();zoom=restrict(zoom*Math.exp(-e.deltaY*.002),.78,1.92);paint()};
   element.onkeydown=e=>{if(e.key==='Escape'||e.key==='Home'){clicked('');return}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw=restrict(yaw+(e.key==='ArrowRight'?.13:-.13),-.93,.93);paint();e.preventDefault()}}
 }
 return {draw,resize,configure,controls,aim,reset,simple,zoomBy(f){zoom=restrict(zoom*f,.78,1.92)}}
};
