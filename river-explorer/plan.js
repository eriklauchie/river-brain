/* Canvas fallback for browsers without an available WebGL context. */
window.makePlan=function(canvas){
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const {W,N:L,S:H}=riverDistricts;
 let state,si,co,tilt,surface,localLight;
 const drawLandmarks=makeDrawing(true),atlas=cityAtlas();
 function project(x,y,z){
  let {focusX,focusZ,focusY,cx,cy,scale}=state;
  x-=focusX;z-=focusZ;
  return [cx+(co*x-si*z)*scale,cy+((si*x+co*z)*Math.sin(tilt)-(y-focusY)*Math.cos(tilt))*scale];
 }
 function draw(s){
  state=s;si=Math.sin(s.angle);co=Math.cos(s.angle);tilt=s.tilt;
  const pix=Math.min(devicePixelRatio||1,2),dark=riverFoliage.dim(s.light);
  if(canvas.width!==Math.floor(s.w*pix)||canvas.height!==Math.floor(s.h*pix)){canvas.width=s.w*pix;canvas.height=s.h*pix}
  ctx.setTransform(pix,0,0,pix,0,0);ctx.clearRect(0,0,s.w,s.h);
  function path(ps,c,stroke){
   ctx.beginPath();ps.forEach((p,i)=>{if(!i)ctx.moveTo(...p);else ctx.lineTo(...p)});
   if(stroke){ctx.strokeStyle=c;ctx.lineWidth=stroke*s.scale;ctx.stroke()}else{ctx.closePath();ctx.fillStyle=c;ctx.fill()}
  }
  function flat(ps,y=0){return ps.map(([x,z])=>project(x,y,z))}
  const rect=[[-W,L],[W,L],[W,H],[-W,H]];
  path(flat(rect),dark?'#516070':'#bec3b7');ctx.save();ctx.clip();
  let pts=Array.from({length:1+(H-L)/12},(_,i)=>[river(L+i*12).x,L+i*12]);
  let shore=(side,bump)=>pts.map(([x,z])=>[x+side*(river(z).w*.5+bump),z]);
  let belt=d=>flat([...shore(1,d),...shore(-1,d).reverse()]);
  ctx.save();ctx.translate(s.cx,s.cy+s.focusY*Math.cos(tilt)*s.scale);ctx.scale(s.scale,s.scale*Math.sin(tilt));ctx.rotate(s.angle);ctx.translate(-s.focusX,-s.focusZ);
  const seasonKey=riverFoliage.key+dark;
  if(localLight!==seasonKey){
    const cv=document.createElement('canvas');cv.width=2*W;cv.height=H-L;
    const g=cv.getContext('2d');g.translate(W,-L);
    g.drawImage(atlas(!dark),-600,-102,1200,1452);riverDistricts.terrain(g,!dark);
    surface=riverFoliage.surface(cv);localLight=seasonKey
  }
  ctx.drawImage(surface,-W,L,2*W,H-L);ctx.restore();
  path(belt(9),dark?'#9b9381':'#e3d7bf');path(belt(2.5),'#565448');
  const water=ctx.createLinearGradient(0,s.h*.22,0,s.h*.82);
  water.addColorStop(0,dark?'#213347':'#304443');water.addColorStop(1,dark?'#121f37':'#213440');
  path(belt(0),water);
  ctx.save();ctx.clip();
  if(s.stage>0){
    let seed=8482;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let [z,t,d,H] of [[652,.57,58,59],[655,-.85,24,48],[818,.02,110,50],[1155,.27,91,65],[1010,-.76,30,66]]){
      let x=river(z).x+t*river(z).w*.5;
      let [a,b]=project(x,0,z);
      ctx.save();ctx.translate(a,b);ctx.scale(s.scale,Math.sin(tilt)*s.scale);ctx.rotate(s.angle);
      ctx.scale(1,H/d);
      const bed=ctx.createRadialGradient(0,0,0,0,0,d*1.25);
      bed.addColorStop(0,'#88734ae0');bed.addColorStop(.62,'#80663f87');bed.addColorStop(1,'#80663f00');
      ctx.fillStyle=bed;ctx.fillRect(-1.25*d,-1.25*d,2.5*d,2.5*d);
      if(s.scale>.45)for(let j=0;j<740;j++){let u=rnd()*6.283,r=Math.sqrt(rnd())*d;ctx.fillStyle=j%2?'#f4d89b42':'#2c272951';ctx.fillRect(Math.cos(u)*r,Math.sin(u)*r,rnd()*1.5+.48,.4+rnd()*1.87)}
      ctx.restore()
    }
  }
  if(s.scale>.5){
    ctx.save();ctx.globalAlpha=.24;
    drawLandmarks(ctx,s,si,co,(x,y,z)=>project(x,-y,z),path,true);ctx.restore();
  }
  for(let i=0;i<1200;i++){
     let z=L+((i*177.331)%(H-L)),x=river(z).x+Math.sin(i*i*34.689)*100;
     path(flat([[x,z],[x+Math.sin(i)*5+6,z-.53]]),i%2?'#f5faff50':'#0e334620',.8)
  }
  ctx.restore();
  drawLandmarks.shade(ctx,project,dark);
  const line=(a,b,z,width,c,y=0)=>path(flat([[a,z],[b,z]],y),c,width);
  for(const z of [0,402,496,661,858]){
    let from=z===0?8:z>500?1:3,r=river(z);
    if(s.stage<=from){
      let a=s.stage===from?r.x:r.x-r.w/2,b=r.x+r.w/2;
      line(a,b,z,5,'#495e59');line(a,b,z+1.8,2.6,'#adaea0');line(a,b,z+4,2.2,'#c3d9cd');
      ctx.save();ctx.lineCap='round';
      for(let i=0;i<b-a;i+=1.5){
         let q=Math.abs(Math.sin(927.61*i+z)),t=Math.abs(Math.sin(12.9*i+z));
         path([project(a+i,1,z+2.8),project(a+i+.65,0,z+6+q*q*9)],t>.62?'#e0ece7c2':'#d3ebe776',1.8);
         if(q>.55)path([project(a+i,0,z+6+t*14),project(a+i+.61,0,z+7+t*15)],'#d4f4ee97',1.3);
      }
      ctx.restore()
    }
  }
  rockLayout(s.stage,(z,t,d,kind)=>{
    const a=river(z),x=a.x+a.w*.5*t;
    const [u,v]=project(x,.5,z),r=Math.max(.44,d*.54*s.scale);
    const wave=kind==='arch'||kind==='hook'?3.12:1.25;
    if(kind==='arch'||kind==='hook')for(let j=0;j<5;j++){
      const h=x-d*.55+j*d*.275,k=d*(1.4+Math.sin(7.6*h)*.94);
      path([project(h,0,z),project(h+Math.sin(h)*.5,0,z+k),project(h+Math.sin(k),0,z+k*1.67)],j%2?'#e5f0eebf':'#dbe2da6d',.48)
    }
    path([project(x-d*.42,0,z),project(x+.3,0,z+wave*d),project(x+d*.48,0,z)],kind==='riffle'?'#a2c7cf7d':'#cde5dec4',d*.43);
    path([project(x-d*.45,0,z+d*.38),project(x-d*.3,0,z+d*1.6)],'#fafeead4',d*.18);
    ctx.beginPath();ctx.ellipse(u,v,r,Math.max(.3,r*.85),0,0,Math.PI*2);ctx.fillStyle=kind==='habitat'?'#e6dfcc':kind==='arch'?'#696755':'#969581';ctx.fill();
  });
  if(s.stage===1||s.stage===3){let z=s.stage===1?625:530,x=river(z).x;line(x-112,x-20,z,21,'#ba9f81');line(x-54,x-32,z,15,'#ffb81c')}
  for(let z of [446,770,884,1096,1255]){
   const {x,w}=river(z),span=(w+14)/5,end=x+(w+14)*.5,start=x-(w+14)*.5;
   const blue=z===1096,walk=blue||z===770,half=walk?6:13;
   const rect=(x,z,rx,rz,h,c)=>path(flat([[x-rx,z-rz],[x+rx,z-rz],[x+rx,z+rz],[x-rx,z+rz]],h),c);
   rect(x+3,z+4,span*2.5,half,0,'#11213056');
   for(let j=1;j<=4;j++){
     const X=start+span*j;
     path([project(X,0,z),project(X,12,z)],'#8d8272',6)
   }
   for(let level=8;level<=13;level++)rect(x,z,span*2.5,half,level,level===13?(walk?'#caa778':'#545b62'):blue?'#103e8f':'#746957');
   for(let side of [-1,1]){
     const Z=z+half*side;
     line(start,end,Z,1.7,blue?'#2383fe':'#decba7',14);
     if(blue){
       for(let j=1;j<=4;j++){
        const X=start+span*j,point=(v,y=28)=>project(X+span*v*.2,y,Z);
        path([point(0,14),point(1),point(4),point(5,14)],'#2188ff',2.2);
        for(let i=1;i<=4;i++){
          path([point(i,14),point(i),project(X+span*i*.2,28,z-half*side)],'#146fe2',1.2);
          path([point(i),point(i+(i>2?-1:1),14)],'#095fe0',1)
        }
       }
     }else{
       if(!walk){line(start,end,z,1,'#ffd685',13.3);for(let j=0;j<9;j++)rect(start+18+span*j*.51+side*Math.sin(j)*9,z+side*5,3.5,1.64,15,['#deb364','#efeee9','#b6442e','#28486e'][j%4])}
       for(let j=0;j<=5;j++){let X=start+span*j;path([project(X,14,Z),project(X,22,Z)],'#34485a',.9);
       if(dark){ctx.save();ctx.shadowColor='#ffc776';ctx.shadowBlur=s.scale*9;line(X-1.2,X+1.2,Z,2.5,'#ffe0a0',22);ctx.restore()}}
     }
   }
  }
  ctx.restore();
  paintHighways(ctx,project,path,s,si,co,dark);
  drawLandmarks(ctx,s,si,co,project,path);
 }
 return {draw,project,lightweight:true}
};
