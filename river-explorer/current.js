/* Software perspective render pass. The camera, vertex animation, skin
   maps, habitat geometry and ray selection use the same Three scene. */
window.riverSoftware=function(el){
 const T=window.THREE,context=el.getContext('2d',{willReadFrequently:true,alpha:false});
 const layer=()=>document.createElement('canvas');
 const bed=layer(),back=layer(),animals=layer(),stone=layer(),ground=back.getContext('2d',{willReadFrequently:true});
 const fauna=softFish(animals),terrain=softFish(bed);
 const {sin,cos}=Math;
 let bedDepth,ratio=1,W,H,t0=-10,key='',stamp=0;
 const p=new T.Vector3(),pt=new T.Matrix4(),vec=new T.Vector3(),scale=new T.Vector3(),col=new T.Color();
 function resize(w,h){
   W=Math.max(1,Math.round(w*ratio));H=Math.max(1,Math.round(h*ratio));
   for(const c of [el,back,bed,animals]){c.width=W;c.height=H}
   key=''
 }
 function project(x,y,z){
   p.set(x,y,z).applyMatrix4(pt);
   p.x=(p.x*.5+.5)*W;p.y=(.5-p.y*.5)*H;return p
 }
 function background(cam,root,habitat,season){
   const deep=habitat==='pool',fast=habitat==='riffle',c=ground;
   const tint=[['#a3d4e0','#376d80','#183849'],['#d3e8cd','#547e72','#25484f'],['#c4f6dd','#419a88','#114755'],['#ebd497','#7f8e63','#29464b']][season];
   const wash=c.createLinearGradient(0,0,.14*W,H);wash.addColorStop(0,tint[0]);wash.addColorStop(.25,tint[1]);wash.addColorStop(.73,tint[2]);
   c.fillStyle=wash;c.fillRect(0,0,W,H);
   const bloom=c.createRadialGradient(W*.56,-H*.14,0,W*.56,0,.77*H);
   bloom.addColorStop(0,'#e4ffebac');bloom.addColorStop(1,'#e4ffeb00');c.fillStyle=bloom;c.fillRect(0,0,W,H);
   let seed=1729;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let i=0;i<1070;i++){
     c.fillStyle=i%2?'#15454c30':'#d9fff34f';
     c.fillRect(rand()*W,rand()**2*H*.126,2+W*rand()*.054,rand()*1.8+.25)
   }
   for(let i=0;i<50;i++){
     const x=rand()*W,s=rand()*.11*W;
     const fill=c.createLinearGradient(0,0,0,H);fill.addColorStop(0,'rgba(230,255,240,'+(rand()*.12)+')');fill.addColorStop(.85,'#ecffff00');
     c.fillStyle=fill;c.beginPath();c.moveTo(x,0);c.lineTo(x+s,0);c.lineTo(x+s-.21*H,H);c.lineTo(x-.39*H,H);c.fill()
   }
   const meshes=[];let grit;
   root.traverse(o=>{if(o.isInstancedMesh)grit=o;else if(o.isMesh)meshes.push(o)});
   bedDepth=terrain.render(meshes,cam);
   c.drawImage(bed,0,0);
   if(grit){
     const matrix=new T.Matrix4();
     for(let i=0;i<grit.count;i++){
       grit.getMatrixAt(i,matrix);vec.setFromMatrixPosition(matrix);scale.setFromMatrixScale(matrix);
       const d=cam.position.distanceTo(vec);if(d<1||d>12||vec.z>cam.position.z)continue;
       const {x,y,z}=project(vec.x,vec.y,vec.z);
       if(z>1||z<0||x<0||x>W||y<0||y>H||Math.hypot(vec.x-.28,vec.z+1.92)<.79)continue;
       const r=Math.min(48,H*1.36*scale.x/d);if(r<.7)continue;
       grit.getColorAt(i,col);
       c.fillStyle='#07151491';c.beginPath();c.ellipse(x+r*.18,y+r*.34,r*1.03,r*.45,0,0,7);c.fill();
       c.fillStyle=col.getStyle();c.beginPath();c.ellipse(x,y,r,r*(.31+rand()*.35),.5*rand()-.25,0,7);c.fill();
       c.fillStyle='#e3d49d55';c.fillRect(x-r*.6,y-.31*r,r*.82,.13*r+.45);
     }
   }
   const haze=c.createLinearGradient(0,H*.1,0,H);
   haze.addColorStop(0,'#497e7a0a');haze.addColorStop(.48,tint[2]+'52');haze.addColorStop(1,'#05252919');
   c.fillStyle=haze;c.fillRect(0,0,W,H);
   if(deep){c.fillStyle='#092a4270';c.fillRect(0,0,W,H)}
   if(fast){c.fillStyle='#ccead40b';c.fillRect(0,0,W,H)}
 }
 function render(scene,cam,species,root,habitat,season,t,speed){
   scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);pt.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   let c=context,keyNow=[habitat,season,...cam.matrixWorld.elements.map(v=>Math.round(v*160))].join('/');
   if(keyNow!==key||stamp!==root.children[0]){
     background(cam,root,habitat,season);stamp=root.children[0];key=keyNow;t0=t
   }
   c.drawImage(back,0,0);
   for(let j=0;j<12;j++){
      const x=(.56+sin(j*7+.089*t)*.52)*W;
      c.fillStyle='#eaffee09';c.beginPath();c.moveTo(x,0);c.lineTo(x+W*.052,0);c.lineTo(x-H*.2,H);c.lineTo(x-H*.31,H);c.fill()
   }
   for(let a of species){
     if(!a.group.visible)continue;
     let o=a.group,{x,y}=project(o.position.x+.2*o.position.y,.09,o.position.z),r=.47*H*1.36*o.scale.x/cam.position.distanceTo(o.position);
     c.fillStyle='rgba(5,26,23,'+(.38/(1+o.position.y))+')';c.beginPath();c.ellipse(x,y,r,.151*r,0,0,7);c.fill()
   }
   fauna.render(species.map(o=>o.group),cam,bedDepth);c.drawImage(animals,0,0);
   for(let j=0;j<392;j++){
     const s=.5+.42*cos(j*138),u=((j*.3882+t*(.044+.06*s)*speed)%1)*17-8.5;
     const {x,y,z}=project(u,(j*.67+t*.011)%3.82,5*sin(j*113.07));
     if(x<0||x>W||y<0||y>H||z>=1)continue;
     c.fillStyle='rgba(234,254,200,'+(.095+s*.26)+')';c.beginPath();c.arc(x,y,.56+s*1.06,0,7);c.fill()
   }
   for(let j=0;j<(habitat==='riffle'?72:22);j++){
     const v=(t*.14+j*.318)%1;
     const {x,y,z}=project((j%2?1:-1)*Math.min(2.8,1.55*cam.aspect)+sin(j*13+v*2)*.13+v*.55,4*v,1+sin(j));
     if(z>1)continue;
     c.strokeStyle='#edffff6a';c.lineWidth=.83;c.beginPath();c.arc(x,y,1.4+cos(3*j)*.8,0,7);c.stroke()
   }
 }
 return {setPixelRatio(r){ratio=r},setSize:resize,render}
};
