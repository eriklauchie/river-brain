/* World reference shared by the downtown relief and the park-to-park map.
   Local axes are metres east and south of 42.97444 N, 85.6752 W. */
window.toRiverXY=([lon,lat])=>[(lon+85.6752)*81500,(42.97444-lat)*111000];
window.riverLL=([x,z])=>[42.97444-z/111000,x/81500-85.6752];
window.mapsAt=([x,z],zoom=17)=>{
  const [lat,lon]=riverLL([x,z]);
  return 'https://www.google.com/maps/@?api=1&map_action=map&center='+lat.toFixed(6)+'%2C'+lon.toFixed(6)+'&zoom='+zoom+'&basemap=satellite'
};
(()=>{
 const signatures=new Set(cityData.buildings.map(b=>b.p[0].map(Math.round).join()));
 for(let [h,p] of riverBlocks.buildings){
   if(signatures.has(p[0].join())||p.some(([x,z])=>Math.abs(x)>563||z< -100||z>1348))continue;
   if(cityData.buildings.some(b=>Math.abs(b.p[0][0]-p[0][0])<1.7&&Math.abs(b.p[0][1]-p[0][1])<1.7))continue;
   let xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
   cityData.buildings.push({p,h,n:'',bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]})
 }
 // Keep the motorway segments and their original precision for deck profiles.
 cityData.streets=riverBlocks.roads.filter(([w,p])=>w!==26&&p.some(([x,z])=>Math.abs(x)<635&&z>=-280&&z<=1450)).map(([w,p])=>({w,p}));
 cityData.parks=riverBlocks.parks.filter(([n,p])=>p.some(([x,z])=>Math.abs(x)<630&&z> -180&&z<1400)).map(([n,p])=>({p,n}));
})();
/* All three views draw the same restoration features. Layout within each zone
   is illustrative, referenced to USDA's final plan pp. 34–35 and field reports. */
window.rockLayout=function(stage,drop){
 if(stage===0)return;
 let seed=1658;const r=()=>((seed=seed*16807%2147483647)/2147483647);
 // Approximate the visible crests in the November overheads, independent
 // of any submerged grade control. Positive t is east, z increases downstream.
 for(let [n,z] of [639,654,670].entries()){
   for(let j=0;j<36;j++){
     let q=j/35,t=-.675+q*.766+.007*Math.sin(j*8);
     let y=z+(n===2?6.2*Math.sin(q*3.5):3*Math.cos(4*Math.PI*q+n*.7))+1.6*Math.sin(13*q+n)+(r()-.5)*1.7;
     if((n===0&&j===22)||(n===1&&(j===11||j===12))||j===3||j===30)continue;
     drop(y,t,1.32+r()*.95,'arch');
     if(r()>.54)drop(y+1.8+r()*1.6,t-.012,1.1+r()*.65,'riffle')
   }
 }
 function cluster(z,t,n=3,size=2.15,kind='habitat'){
   for(let i=0;i<n;i++)drop(z+(i?9*r()-4:0),t+(i?(.082*r()-.041):0),size*(.76+r()*.5),kind)
 }
 for(let i=0;i<23;i++)drop(646+r()*23,-.99+r()*.31,.9+r()*.8,'riffle');
 if(stage>1){
  for(let [j,t] of [.17,.34,.59,.81].entries()){
    for(let i=0;i<5;i++)cluster(634+i*12+4*j+(r()-.5)*7,t+.032*Math.sin(i+j),1+(r()>.52?1:0),2.2)
  }
  for(let t of [-.67,-.23,.22,.62])for(let j=0;j<4;j++)cluster(808+j*10,t+.02*(r()-.5),2);
  for(let i=0;i<56;i++){let t=1.62*(r()-.5);if(Math.cos(t*18)>.04)drop(820+r()*6+5*t, t,1+r(),'riffle')}
 }
 // Museum side. Keep one central group separate from the short white
 // shoulder under Blue Bridge. Its outer edge ends before mid-channel.
 for(let [z,side] of [[966,-1],[1040,-1]])for(let j=0;j<12;j++){
   let q=j/11;drop(z-19*Math.sin(q*2.36),side*(.98-.29*q+Math.max(0,q-.82)*.48),1.9+r()*.82,'hook')
 }
 for(let [z,t] of [[980,.06],[975,.01],[984,.12],[995,.21],[971,.34],[981,.53],[1011,.57]])cluster(z,t,3);
 for(let j=0;j<35;j++){let t=-.975+j*.0198;if(j===13||j===23)continue;drop(1148-10*j/34+1.8*Math.sin(j*.44)+r()*2,t,1.55+.55*r(),'hook')}
 for(let [z,t] of [[1146,-.20],[1158,-.09],[1158,.17],[1167,.31],[1174,.15],[1181,.63],[1190,.50],[1195,.69],[1162,.89]])cluster(z,t,2+Math.floor(2*r()),2.45);
 if(stage===4)for(let j=0;j<17;j++)drop(465+r()*24,(r()-.5)*1.59,1.72+r()*1.58,'habitat')
};
window.northBank=function({box,beam,ball,river}){
 // Sixth Street Dam stays in every Lower Reach phase.
 const {x,w}=river(0);
 box(x,2.15,0,w,5.8,11,'#746d60');box(x,4.9,0,w,1,5,'#aca997');
 box(x,.7,6,w,1.05,10,'#d8efed');
 for(let i=0;i<w;i+=2.2)box(x-w/2+i,.96,8+Math.sin(i)*2,1.4,.6,5+4*Math.cos(i*.48),'#f8f9ec');
 const west=x-w/2;
 for(let k=0;k<7;k++){
   box(west+3,3+k*.72,34-k*7,13,1.8,7.2,'#d0c3a4');
   box(west+2,4.1+k*.72,32-k*7,9,.4,5,'#88b2b8')
 }
 for(let side of [-1,1])box(west+3+side*6,5,13,2,9,50,'#bdaf92');
};
window.northGround=function(c,river){
 // Parallel lots and service paths on the old post office block.
 const lot=(x,z,w,h)=>{
   c.fillStyle='#656562';c.fillRect(x,z,w,h);c.fillStyle='#d8d6c6';
   for(let j=0;j<h-10;j+=18)for(let i=2;i<w-3;i+=3.5){c.fillRect(x+i,z+j+1,.22,6);
     if(Math.sin(i+j*j)>-.28){c.fillStyle=['#cbc9bf','#383d40','#ada49b','#727a86','#304051','#8c483a'][Math.abs(Math.round(i+3*j))%6];c.fillRect(x+i+.54,z+j+1,2.3,5);c.fillStyle='#d8d6c6'}}
 };
 lot(170,65,60,95);lot(-244,447,84,58);lot(-278,779,53,79);lot(-349,903,80,67);lot(186,333,82,70);
 let x=river(-35).x+river(-35).w*.5+4;
 c.save();c.translate(x,-60);c.fillStyle='#47a8ba';c.fillRect(0,0,44,55);
 for(let i=0;i<3;i++){
    c.fillStyle=['#297d99','#c86f44','#7ecbd4'][i];c.fillRect(i*14.5,2,14,51);
    c.strokeStyle='#f9e8c0';c.lineWidth=.44;c.strokeRect(i*14.5+1,5,12,44);
    c.beginPath();c.arc(i*14.5+7,26,4,0,Math.PI*2);c.stroke()
 }
 c.restore()
};

window.paintHighways=function(ctx,proj,path,s,si,co,dark,geo=false){
 let strips=[],cues=[];
 function polygon(p,c){path(p.map(a=>proj(...a)),c)}
 function line(a,b,c,w){path([proj(...a),proj(...b)],c,w)}
 function shift(x,z){return !geo?x:x-36*Math.max(-1,Math.min(1,(x-river(z).x)/(river(z).w*.5)))}
 for(const {points,width:w,lanes:n} of viaductPaths()){
    let sheets=points.map(([X,Y,Z],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
      const x=shift(X,Z),y=geo?Y-7:Y,z=Z;
      const dx=shift(b[0],b[2])-shift(a[0],a[2]),dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
      return (u,v=0,t=0)=>[x+(-u*dz+t*dx)/l,y+v,z+(u*dx+t*dz)/l]
    });
    let h=w*.5;
    for(let i=1;i<sheets.length;i++){
      let a=sheets[i-1],b=sheets[i],v=a(0),depth=v[1]+.0001*(v[0]*si+v[2]*co);
      strips.push({a,b,h,n,i,depth});
      const shadow=([x,y,z])=>[x+7+y*.14,0,z+5+y*.17];
      polygon([a(-h),a(h),b(h),b(-h)].map(shadow),'#141e2760');
      if(i%5===1&&i+2<sheets.length&&Math.abs(v[0]-river(v[2]).x)>river(v[2]).w*.43){
        for(let d of n>1?[-1,1]:[0]){
          let u=d*h*.65;
          polygon([a(u-1.3,-v[1]),a(u+1.3,-v[1]),a(u+1.3,-2),a(u-1.3,-2)],'#827e75');
          polygon([a(u+1.3,-v[1]),a(u+1.3,-2,3),a(u+1.3,-2),a(u+1.3,-v[1],3)],'#565551');
        }
        line(a(-h,-4),a(h,-4),'#a89b8b',3);
      }
    }
 }
 strips.sort((a,b)=>a.depth-b.depth);
 for(let {a,b,h,n,i} of strips){
   const sl=(w,y,c,t=0)=>polygon([a(-w,y,-t),a(w,y,-t),b(w,y,t),b(-w,y,t)],c);
   sl(h,-2.45,'#343c43',.37);
   for(let off of [-h,h])polygon([a(off,-2.45),b(off,-2.45),b(off,.7),a(off,.7)],'#787977');
 }
 // Lift the roadway as a continuous surface above its fascia. Finish the flyovers last.
 for(let {a,b,h,n,i} of strips){
   const sl=(w,y,c,t=0)=>polygon([a(-w,y,-t),a(w,y,-t),b(w,y,t),b(-w,y,t)],c);
   sl(h,.01,dark?'#7e8289':'#a8a7a0',.5);
   sl(h-.75,.06,dark?'#676e76':'#94938b',.96);
   for(let d of [-1,1])line(a((h-.35)*d,.64),b((h-.35)*d,.64),d>0?'#eeede4':'#dad2c4',.7);
   if(s.scale>.32){
     if(n>1)for(let d of [-1,1]){
       let p=a(d*2.05,.09),q=b(d*2.05,.09);
       line(p,p.map((v,k)=>v+(q[k]-v)*.56),'#e0ded2',.46)
     }
     line(a(h-1.25,.24),b(h-1.25,.24),'#ffe2a3',.34);
     if(i%(n>1?5:10)===2){
       let u=n>1?4*((i*71)%3-1):0;
       line(a(u,1,-2.45),a(u,1,2.45),['#243348','#e9dfdd','#ab4838','#b0b5b8','#31302d','#e7e9df'][i%6],2.34);
       line(a(u,1.8,-1),a(u,1.8,1),'#405767',1.71);
       if(dark)line(a(u-.8,1,2.5),a(u+.8,1,2.5),'#fff1af',.62)
     }
   }
 }
};
