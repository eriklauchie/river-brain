/* River Brain · continuous bank study. Local projected metres.
 * Uses the USGS centreline and channel polygons, public streets, OSM
 * footprints/trails and the explorer's own park drawings. Plants, lighting,
 * deck profiles, shoreline textures and distant massing are interpretive.
 * Perspective projection in software. A moving orthophoto-like material is
 * generated locally from vectors, so no tiles, external images or GPU required.
 */
window.makeShore=function(canvas){
 'use strict';
 const {abs,min,max,hypot,PI,sin,cos,floor,round,sqrt}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v));
 const ctx=canvas.getContext('2d',{alpha:false}),M=window.michigan,D=window.corridorData,B=window.riverBlocks;
 const xy=window.toRiverXY,ll=p=>window.riverLL(p).reverse();
 function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
 function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function col(a,b,t){let v=0;for(const i of [16,8,0])v=v*256+round(((a>>i)&255)*(1-t)+((b>>i)&255)*t);return v}
 const css=n=>'#'+('00000'+n.toString(16)).slice(-6);
 const base=M.grand[0],channel=base.slice(base.findIndex(p=>p[0]<-85.338)).map(xy);
 channel.push([-47308,-9210]);
 let length=0;const dist=channel.map(([x,z],i)=>i?length+=hypot(x-channel[i-1][0],z-channel[i-1][1]):0);
 function sample(m){
   m=cl(m,0,length);let a=0,b=dist.length-1;
   while(b>a+1){let n=(a+b)>>1;if(m<dist[n])b=n;else a=n}
   let t=(m-dist[a])/(dist[b]-dist[a]||1);
   return channel[a].map((v,j)=>v+(channel[b][j]-v)*t)
 }
 function nearest(p){
   let [x,z]=xy(p),best=Infinity,m=0;
   for(let j=1;j<channel.length;j++){
     const [u,v]=channel[j-1],dx=channel[j][0]-u,dz=channel[j][1]-v;
     let t=cl(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)),h=(x-u-dx*t)**2+(z-v-dz*t)**2;
     if(h<best){best=h;m=dist[j-1]+t*(dist[j]-dist[j-1])}
   }return m/length
 }
 const pointAt=t=>ll(sample(t*length));
 function bounds(p){
   let a=1e8,b=a,c=-a,d=-a;
   for(let [x,z] of p){a=min(a,x);b=min(b,z);c=max(c,x);d=max(d,z)}
   return {p,a,b,c,d}
 }
 function rect(x,z,w,h,a=0){
   let ca=cos(a),sa=sin(a);
   return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([i,j])=>[x+(i*ca-j*sa)/2,z+(i*sa+j*ca)/2])
 }
 const greens=[],lakes=[],water=[],roads=[],paths=[],structures=[],decks=[],lawns=[],piers=[];
 function shape(arr,p,color){if(p.length)arr.push({...bounds(p),color})}
 function shore(p){
   if(!p.length)return;
   const b=bounds(p.map(xy));if(b.c> -52300&&b.d> -16600&&b.a<32000&&b.b<12300)water.push(b)
 }
 for(let p of M.channels)shore(p);
 for(let p of M.lakes){
   if(!p.length||p.length<4)continue;
   let b=bounds(p.map(xy));if(b.c> -52300&&b.d> -16600&&b.a<32000&&b.b<12300)lakes.push(b)
 }
 function road(p,w){if(p.length>1)roads.push({...bounds(p),w})}
 function building(p,h,tint,top=0,kind=''){
   const b=bounds(p),x=(b.a+b.c)/2,z=(b.b+b.d)/2;
   if(p.length<3||!isFinite(h))return;
   structures.push({...b,x,z,h,tint,top,kind,r:hypot(b.c-b.a,b.d-b.b)*.5})
 }
 for(const [label,p] of B.parks)shape(greens,p,label.includes('Plaza')?'#bcbdb8':'#9cb770');
 for(const [h,p] of B.buildings){
   if(h===76.9&&p[0][0]===81)building(Array.from({length:24},(_,i)=>[72.6+14.1*cos(i*PI/12),957.3+23.5*sin(i*PI/12)]),78.1,'#5587a2',0,'marriott');
   else if(h===97&&p[0][0]===97){
     let folded=[[68,839],[97,839],[95,875.5],[66.5,875.5],[66.8,869]];
     for(let j=0;j<4;j++)folded.push([64+j*.4,866-j*6],[67.2+j*.4,863-j*6]);
     folded.push([68,843.2]);building(folded,77,'#445e76',0,'amway')
   }else if(h===10.9&&p[0][0]===76)building(p,14,'#8d9a99',0,'devos');
   else if(h===146.2)building(p,124,'#527084',0,'riverhouse');
   else building(p,h)
 }
 for(const p of M.streets)road(p.map(xy),7);
 for(const p of M.arteries)road(p.map(xy),11);
 for(const p of M.roads)road(p.map(xy),13);
 for(const [w,p] of B.roads)road(p,w===26?14:w);
 for(const t of D.trails)if(!t.name?.startsWith('Oxford'))for(const l of t.lines)shape(paths,l.map(xy));
 for(const t of D.routes)if(t.status==='completed'&&t.id!=='oxford')for(const l of t.lines)shape(paths,l.map(xy));
 for(const l of window.oxfordTrail?.lines||[])shape(paths,l,'#5797c2');
 const api={
  pond:p=>shape(lakes,p.map(xy)),grass:(p,c)=>shape(greens,p.map(xy),c),
  road:(p,w)=>road(p.map(xy),w),pier:(p,w)=>piers.push([p.map(xy),w]),
  field:(p,w,d,a=0)=>lawns.push([...xy(p),w,d,a,0]),
  diamond:(p,r,a=0)=>lawns.push([...xy(p),r,r,a,1]),
  building:(p,w,d,h,c,a=0)=>building(rect(...xy(p),w,d,a),h,c),
  grove:()=>{}
 };
 window.westParks?.(api);window.riversideDetails?.(api);window.moreParks?.(api);window.oxfordTrail?.details(api);
 api.pond([[-85.6708,43.0128],[-85.67026,43.0116],[-85.67054,43.00961],[-85.67036,43.00895],[-85.67055,43.00775],[-85.67007,43.00669],[-85.67067,43.00586],[-85.67135,43.007],[-85.67115,43.00834],[-85.67133,43.00975],[-85.67133,43.0116]]);
 // Crossing axes from intersections of the packaged road and river linework.
 // Major bridges are separated into independently occluding spans.
 for(let [x,z,a,l,w,y=8,t=''] of [
 [16276,2118,2,240,18],[10794,-3473,-1,195,14],[7767,-9896,90,220,17],[5370,-9664,90,202,11],
 [1103,-5381,30,220,12],[1026,-5196,1,298,36,13],[160,-2349,0,204,22],[177,-1145,2,213,22],
 [68,-249,3,183,13,8,'truss'],[42,212,12,205,35,16],[29,445,3,180,23],[-3,770,-1,150,6,7,'walk'],[-15,883,3,164,22],[-24,1096,0,145,8,8,'blue'],[-91,1240,3,198,21],[-189,1398,50,222,37,16],[-413,1770,45,242,9,9,'iron'],[-579,2032,2,271,24],[-904,2366,75.34,207,6,8,'iron'],
 [-2902,2995,100,310,36,14],[-3699,4100,104,280,10],[-7493,6578,29,289,20],
 [-16399,259,-1,475,34,12],[-22854,-4534,87,410,20],[-33944,-7281,104,380,16],[-44231,-11192,118,367,32,13],
 [-47070,-9161,-.5,490,8,1.5,'pier'],[-47060,-9283,-.5,465,6,1.5,'pier']
 ])decks.push({x,z,a:a*PI/180,l,w,y,t});
 for(let [x,z,h,w] of [[-47308,-9163,10,9],[-47088,-9161,13,5]]){
   building(rect(x,z,w,w),h,'#cf412c',1,'light');
   building(rect(x,z,w+1,w+1),.7,'#61291e',1+h,'light');
   building(rect(x,z,3.8,3.8),3,'#fff6c9',1.7+h,'light');
   building(rect(x,z,4.4,4.4),.7,'#853524',4.7+h,'light')
 }
 const raised=[];
 if(window.viaductPaths){
   for(let {points,width,lanes} of viaductPaths()){
     const p=points.map(([x,y,z])=>[abs(x-37)>116?x-Math.sign(x-37)*36:37+(x-37)/1.45,y-7,z]);
     const rows=p.map(([x,y,z],i)=>{
       let [a,,b]=p[max(i-1,0)],[c,,d]=p[min(i+1,p.length-1)],l=hypot(c-a,d-b)||1;
       return (u,v=0)=>[x+u*(b-d)/l,y+v,z+u*(c-a)/l]
     });
     let along=0;
     for(let i=1;i<p.length;i++){
       let [x,y,z]=p[i],a=p[i-1],l=hypot(x-a[0],z-a[2]);
       raised.push({x:(x+a[0])*.5,z:(z+a[2])*.5,h:y,r:19,freeway:true,A:rows[i-1],B:rows[i],w:width*.5,
        pier:floor(along/38)!==floor((along+l)/38),lanes,l});
       along+=l
     }
   }
 }
 const noise=rng(137),speck=new Float32Array(65536);
 for(let j=0;j<speck.length;j++)speck[j]=noise()-.5;
 function treeImage(index,winter,fall,spring,snow){
   // Branch structure is generated from a recursively split 3D stem.
   const c=cv(108,124),g=c.getContext('2d'),r=rng(1279+6553*index);
   const shade=(v,k)=>css(col(v,k<0?0x10242b:0xffedaf,abs(k)));
   const crown=[],pine=index>=8;g.translate(54,120);g.scale(.80,.94);g.translate(-54,-120);
   const base=pine?[0x2c5446,0x3e684e,0x436850][index%3]:(fall?[0xab6630,0xbf4f2a,0x808345,0xd69c30,0xa1401e,0xa8863c,0x947236,0xca7433]:spring?[0x79a55d,0x568636,0x92b962,0x89a859,0x749340,0x8bb453,0x658d5a,0x91aa53]:[0x607f39,0x446c45,0x466e32,0x699446,0x4d763d,0x729444,0x395a37,0x5a823f])[index];
   function limb(x,y,z,yaw,d,l,n){
     let u=x+l*sin(d)*cos(yaw),v=y-l*cos(d),w=z+l*sin(d)*sin(yaw);
     g.strokeStyle=n>1?'#55493a':'#6b5c47';g.lineWidth=n===3?5:n*n*.33+.65;
     g.beginPath();g.moveTo(x,y+z*.22);g.lineTo(u,v+w*.22);g.stroke();
     if(n>0){for(let i=0;i<4;i++)limb(u,v,w,yaw+1.57*i+r()*.6,n===3?.3+i*.177+r()*.3:d*.61+.95*r(),l*(.62+r()*.25),n-1)}
     else{crown.push([u,v,w,6+r()*12]);if(winter){g.strokeStyle='#847465';g.lineWidth=.9;for(let j=0;j<5;j++){g.beginPath();g.moveTo(u,v+w*.22);g.lineTo(u+22*r()-11,v+w*.22-12*r());g.stroke()}}}
   }
   if(pine){g.fillStyle='#473e2f';g.fillRect(52,50,4,71);for(let i=0;i<120;i++){let f=i/120,y=98-84*f,z=r()*6.28,rad=(24-19*f)*(.5+.5*r());crown.push([54+sin(z)*rad,y,rad*cos(z),12-8*f])}}
   else limb(54,120,0,r()*6,.12,34,3);
   if(!winter||pine){
     for(let [x,y,z,b] of crown.sort((a,b)=>a[2]-b[2])){
       let k=cl((54-x)*.003+(50-y)*.004-z*.006,-.45,.37);
       for(let t=0;t<22;t++){
         let s=r()*6.28,a=sqrt(r())*b,u=x+a*cos(s),v=y+z*.22+a*sin(s);
         let light=cl(k+(x-u+y-v)*.016+r()*.15-.15,-.6,.52);
         g.fillStyle=snow&&light>.1?'#e7ece6':shade(base,light);
         g.beginPath();g.arc(u,v,1.5+r()*b*.5,0,PI*2);g.fill()
       }
     }
   }
   c.shorePixels=g.getImageData(0,0,108,124).data;return c
 }
 let cache='',patch,tiles,items,trees,mask,X,Z,scale,range,season,key='';
 const N=2048,center=N/2;
 function terrain(cx,cz,d,m){
    range=d<525?1350:d<880?2300:3250;
    const step=range/3;
    X=round(cx/step)*step;Z=round(cz/step)*step;scale=N/(2*range);
    let snow=window.riverClimate?.snow,winter=m<4||m===12,fall=m>=9&&m<12,spring=m>=4&&m<=5;
    const s=[snow,winter,fall,spring].join(),id=[X,Z,range,s].join();
    if(id===cache)return;
    cache=id;
    if(key!==s){key=s;trees=Array.from({length:11},(_,j)=>treeImage(j,winter,fall,spring,snow))}
    if(!patch)patch=cv(N,N);
    let g=patch.getContext('2d',{willReadFrequently:true});
    g.setTransform(scale,0,0,scale,center-X*scale,center-Z*scale);
    g.lineJoin='round';g.lineCap='round';items=[];
    const inside=b=>b.c>=X-range&&b.a<=X+range&&b.d>=Z-range&&b.b<=Z+range;
    const near=(x,z,a=0)=>abs(x-X)<range+a&&abs(z-Z)<range+a;
    function path(p){g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i])}
    function fill(p,c){g.beginPath();path(p);g.closePath();g.fillStyle=c;g.fill()}
    function line(p,c,w){g.beginPath();path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
    function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
    const wild=snow?'#e0e6e6':winter?'#8c8373':fall?'#878148':spring?'#8cae62':'#799354',grass=snow?'#e5e9e7':winter?'#aba190':fall?'#baa564':'#9db86a';
    const shoreColor=snow?'#bbc8d0':winter?'#766c60':fall?'#695f36':'#486e46';
    g.fillStyle=wild;g.fillRect(X-range-1,Z-range-1,N/scale+2,N/scale+2);
    let rand=rng(39);
    for(let i=0;i<800;i++)dot(X+range*(2*rand()-1),Z+range*(2*rand()-1),55*rand()+4,i%2?'#fff2ad13':'#3026150d');
    if(abs(X)<range+2300&&abs(Z)<range+3300)fill([[-1490,-3160],[1320,-3160],[1830,3000],[-1690,3000]],snow?'#c1c8ca':'#9e9c8e');
    for(let b of greens)if(inside(b)){
      const c=b.color||grass,green=parseInt(c.slice(3,5),16)>parseInt(c.slice(1,3),16);
      fill(b.p,green&&(winter||fall||snow)?grass:c)
    }
    for(let [x,z,w,h,a,type] of lawns)if(near(x,z,120)){
      g.save();g.translate(x,z);g.rotate(a);
      if(type){
        g.beginPath();g.moveTo(0,0);g.arc(0,0,w,-.73,.73);g.closePath();g.fillStyle=grass;g.fill();g.strokeStyle='#e1d4aa';g.lineWidth=2;g.stroke();
        fill([[0,0],[19,-19],[38,0],[19,19]],'#cda470');
        fill([[6,0],[19,-13],[32,0],[19,13]],grass)
      }else{g.fillStyle=grass;g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='#edeace';g.lineWidth=1;g.strokeRect(-w/2,-h/2,w,h);line([[-w/2,0],[w/2,0]],g.strokeStyle,1);g.beginPath();g.arc(0,0,8,0,PI*2);g.stroke()}
      g.restore()
    }
    let rr=roads.filter(inside);
    for(let b of rr)line(b.p,'#c9c2ae',b.w+3);
    for(let b of rr){line(b.p,'#797b77',b.w);if(b.w>9){g.setLineDash([5,7]);line(b.p,'#ede4ba',.65);g.setLineDash([])}}
    for(let b of paths)if(inside(b)){line(b.p,'#fff3d8',5);line(b.p,b.color||'#8e7958',3)}
    const stream='#285f6c';
    for(let i=1;i<D.rivers.length;i++)for(let l of D.rivers[i].lines)line(l.map(xy),stream,[1,32,9,22,27,8,8,7,7][i]);
    for(const b of lakes)if(inside(b)){line(b.p,b.p.length>2500?'#dac899':shoreColor,b.p.length>2500?175:15);fill(b.p,stream)}
    // Islands in the NHD extract share the outer water polygon.
    g.beginPath();
    for(let b of water)if(inside(b)){path(b.p);g.closePath()}
    g.strokeStyle=shoreColor;g.lineWidth=20;g.stroke();
    g.strokeStyle='#b69e77';g.lineWidth=6;g.stroke();
    g.fillStyle=stream;g.fill('evenodd');
    g.strokeStyle='#537e79';g.lineWidth=1.7;g.stroke();
    if(X< -46000)line([channel.at(-3),channel.at(-2),channel.at(-1)],stream,106);
    for(const [p,w] of piers)line(p,'#ccb28b',w);
    if(near(0,600,1300)){
      window.rockLayout?.(2,(z,t,d)=>{
       let r=window.river?.(z)||{x:23-z*.042,w:193};
       let x=r.x+t*(r.w-55)*.5;
       if(z>1080)x=max(x,-91+(z-1112)*-.36+2.6);
       items.push({x,z,r:d,h:d*.47,rock:true})
       line([[x,z],[x-.7,z+d*1.9]],'#d3e1d4',1.9);dot(x,z,d*.55,'#796c57')
      });
      for(const [a,b] of [[[-35,398],[98,405]],[[-43,490],[91,499]]]){
        line([a,b],'#e8efe3',5);line([[a[0],a[1]-2],[b[0],b[1]-2]],'#645944',1.6);
        for(let i=0;i<125;i++)line([[a[0]+i,a[1]+i*.06],[a[0]+i-.6,a[1]+i*.06+rand()*8]],'#f3fcec91',.84)
      }
      line([[-16,0],[144,0]],'#e4f0df',9);
      line([[-16,-6],[144,-6]],'#766e5c',4)
    }
    for(let b of structures)if(inside(b)){
      fill(b.p,'#777475');items.push(b)
    }
    let spans=[];
    for(let item of raised)if(near(item.x,item.z,22)){
      items.push(item);
      let {A,B,w}=item;
      fill([A(w),A(-w),B(-w),B(w)].map(([x,y,z])=>[x+y*.54,z+y*.28]),'#0c1e2d6b')
    }
    for(let b of rr)if(b.w>=7){
      for(let j=1;j<b.p.length;j++){
        let [u,v]=b.p[j-1],dx=b.p[j][0]-u,dz=b.p[j][1]-v,l=hypot(dx,dz)||1;
        if(!near(u,v,l))continue;
        for(let t=17;t<l;t+=34){
          let x=u+(dx*t+dz*b.w*.46)/l,z=v+(dz*t-dx*b.w*.46)/l;
          if(near(x,z,-1))items.push({x,z,r:5,h:5,lamp:true})
        }
      }
    }
    for(let b of decks)if(near(b.x,b.z,b.l)&&(!raised.length||b.z!==212)){
      const {x,z,a,l,w,t,y}=b,n=round(l/36);
      const pt=(u,v)=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)];
      const u=l/n;
      for(let i=0;i<n;i++){
        let [cx,cz]=pt(-l/2+(i+.5)*u,0);
        items.push({x:cx,z:cz,r:u,h:y+9,deck:b,i,n,u})
      }
      spans.push(b)
    }
    let pixels=g.getImageData(0,0,N,N).data;
    mask=new Uint8Array(N*N);
    for(let j=0;j<mask.length;j++)if(pixels[4*j+2]>pixels[4*j]+17)mask[j]=1;
    const at=(x,z)=>(center+(x-X)*scale|0)+N*(center+(z-Z)*scale|0);
    function paintTree(x,z,rnd,nearBank=false){
      if(!near(x,z,-1))return;
      const i=at(x,z),r=pixels[i*4],v=pixels[i*4+1],b=pixels[i*4+2];
      if(mask[i]||abs(r-v)<5&&abs(v-b)<9&&!snow||b+2>=v&&!snow||r>155&&v<154)return;
      const city=abs(x)<1480&&z<2800&&z> -3080;
      const th=sin(x*.017+z*.023)+cos(x*.01-z*.015)+sin(x*.043-z*.009);
      const park=v>174&&r>145||winter&&r>165||fall&&r>175;
      let den=nearBank?.80:city?(park?.13:.025):park?.06:cl(.55+th*.37,.04,.97);
      if(rnd()>den)return;
      const h=(8+rnd()*15)*(city?.72:1),k=floor(rnd()*11);
      items.push({x,z,h,r:h*.65,tree:k});
      if(nearBank||range<2000&&rnd()<.22){
        g.beginPath();g.ellipse(x+h*.28,z+h*.17,h*.43,h*.28,.47,0,PI*2);
        g.fillStyle=winter&&k<8?'#3b34361c':'#18272345';g.fill()
      }
    }
    for(let j=floor((Z-range)/10);j<(Z+range)/10;j++){
      let rz=(j*10),spacing=range>2000?20:12;
      if(spacing===20&&j%2)continue;
      for(let i=floor((X-range)/spacing);i<(X+range)/spacing;i++){
        let r=rng(Math.imul(i,381720319)^Math.imul(j,12028393));
        paintTree(i*spacing+r()*spacing,rz+r()*spacing,r)
      }
    }
    for(let b of water)if(inside(b))for(let j=1;j<b.p.length;j++){
      let [x,z]=b.p[j-1],dx=b.p[j][0]-x,dz=b.p[j][1]-z,l=hypot(dx,dz)||1;
      if(!near(x,z,l))continue;
      let r=rng(j*33+99);
      for(let u=0;u<l;u+=6+r()*7){
        let px=x+dx*u/l,pz=z+dz*u/l;
        if(!near(px,pz,15))continue;
        let x1=px+dz/l*9,z1=pz-dx/l*9;
        if(mask[at(x1,z1)]){x1=2*px-x1;z1=2*pz-z1}
        if(abs(x1)<240&&z1> -150&&z1<1350&&r()<.45)continue;
        paintTree(x1,z1,r,true)
      }
    }
    for(let b of items)if(b.p){
      let dx=b.h*.57,dz=b.h*.29;
      g.beginPath();for(let j=0;j<b.p.length;j++){
        const [x,z]=b.p[j],[a,c]=b.p[(j+1)%b.p.length];
        if((a-x)*dz-(c-z)*dx>0)continue;
        path([[x,z],[x+dx,z+dz],[a+dx,c+dz],[a,c]]);g.closePath()
      }
      g.fillStyle='#16303c5b';g.fill()
    }
    for(let b of spans)fill(rect(b.x+b.y*.66,b.z+b.y*.42,b.l,b.w+2,b.a),'#06142670');
    tiles=g.getImageData(0,0,N,N).data
 }
 let pix,W,H,centerX,centerY,F,eyeX,eyeY,eyeZ,fx,fz,cp,sp,dusk,haze,elevation;
 function project(x,y,z){
   const dx=x-eyeX,dz=z-eyeZ,u=dx*fx+dz*fz,v=eyeY-y,d=u*cp+v*sp;
   const k=F/max(.8,d);
   return [centerX+k*(dz*fx-dx*fz),centerY+k*(v*cp-u*sp),k,d]
 }
 function ground(){
   let out=pix.data,i=0,sea=col(0xbad8df,0x304366,dusk);
   const R=sea>>16,G=(sea>>8)&255,B=sea&255;

   const dr=1-.77*dusk,dg=1-.62*dusk,db=1-.43*dusk;
   const waveDir=sqrt(cl(abs(fx*.39+fz*.9))),waveGain=1-.77*dusk;
   for(let j=0;j<H;j++){
     const a=(j-centerY)/F;
     const d=sp+a*cp>0?eyeY/(sp+a*cp):1e6;
     const v=d*(cp-a*sp),k=d/F,stepX=-fz*k,stepZ=fx*k;
     let x=eyeX+v*fx-stepX*centerX,z=eyeZ+v*fz-stepZ*centerX;
     let h=cl((d-elevation*.57)/(range*.98))*1;
     const far=cl((d-elevation*.78)/(range*.6)),weather=far*far*(3-2*far),blue=31+waveDir*20;

     for(let a=0;a<W;a++,i+=4,x+=stepX,z+=stepZ){
       let tx=center+(x-X)*scale,tz=center+(z-Z)*scale;
       let dR=R,dG=G,dB=B;
       if(tx>=0&&tx<N-1&&tz>=0&&tz<N-1&&weather<1){
          let m=(tx|0)+N*(tz|0),q=m*4;
          let g=speck[((x*2&255)+((z*2&255)<<8))]*9;
          let r=tiles[q],v=tiles[q+1],b=tiles[q+2];
          if(k*scale<.94){
            let t=(tx%1),u=(tz%1),a=(1-t)*(1-u),b1=t*(1-u),c=u*(1-t),d1=t*u,n=q+4*N;
            r=r*a+tiles[q+4]*b1+tiles[n]*c+tiles[n+4]*d1;
            v=v*a+tiles[q+5]*b1+tiles[n+1]*c+tiles[n+5]*d1;
            b=b*a+tiles[q+6]*b1+tiles[n+2]*c+tiles[n+6]*d1
          }
          if(mask[m]){
            let u=(x*fx+z*fz),l=(z*fx-x*fz);
            let n=speck[((u*3&255)<<8)+(l*.73&255)],n2=speck[((u*1.31&255)<<8)+(l*.46&255)];
            let flare=max(0,(n*n2-.136)*1020);
            let wave=(15*n+11*n2+g+flare*.75)*waveGain;
            if(!mask[m-6]||!mask[m+6]||!mask[m-N*6]||!mask[m+N*6])wave+=n*12+9;
            else if(!mask[m-15]||!mask[m+15]||!mask[m-N*15]||!mask[m+N*15])wave-=n*7+6;
            let p=(v/96),D=max(0,.75-p);
            r=(r*.92+blue*h*.88-D*32)*dr+wave;
            v=(v*.94+blue*h-D*54)*dg+wave;
            b=(b+blue*h*1.25-D*60)*db+wave;
          }else{
            r=(r+g)*dr;v=(v+g)*dg;b=(b+g)*db;
          }
          let f=weather+(1-weather)*cl((max(abs(tx-center),abs(tz-center))/center-.80)*5);
          dR=r*(1-f)+R*f;dG=v*(1-f)+G*f;dB=b*(1-f)+B*f
       }
       out[i]=dR;out[i+1]=dG;out[i+2]=dB;out[i+3]=255
     }
   }
   // Composite distant crowns directly into this frame before the
   // perspective buildings. Near trees remain in the sorted geometry.
 }
 function canopy(b,p,opacity){
   const size=b.h*p[2],w=size*1.04,h=size*(1-.22*sp);
   const x=p[0]-w*.5,y=p[1]-h*.96,left=max(0,round(x)),right=min(W,round(x+w)),end=min(H,round(y+h));
   const rows=124/h,cols=108/w;
   const src=trees[b.tree].shorePixels,dst=pix.data;
   const dr=1-dusk*.64,dg=1-dusk*.53,db=1-dusk*.34;
   for(let iy=max(0,round(y));iy<end;iy++){
     let row=(floor((iy+.5-y)*rows)*108)<<2;
     for(let j=left,i=(iy*W+left)<<2;j<right;j++,i+=4){
       let q=row+(floor((j+.5-x)*cols)<<2);
       if(!src[q+3])continue;
       let a=src[q+3]*opacity/255,b=1-a;
       dst[i]=dr*src[q]*a+dst[i]*b;
       dst[i+1]=dg*src[q+1]*a+dst[i+1]*b;
       dst[i+2]=db*src[q+2]*a+dst[i+2]*b
     }
   }
 }
 function polygon(points,color,close=true,w=0){
   if(points.some(p=>p[3]<.7))return;
   ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
   for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
   if(close)ctx.closePath();
   if(w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 function beam(a,b,c,w){polygon([a,b],c,false,max(.55,w*(a[2]+b[2])*.5))}
 function lit(p,size,tint){
   if(p[3]<2||dusk<.3)return;
   const r=cl(p[2]*size,1,3);
   ctx.fillStyle=tint+'1c';ctx.beginPath();ctx.arc(p[0],p[1],r*1.92,0,PI*2);ctx.fill();
   ctx.fillStyle=tint;ctx.fillRect(p[0]-r/2,p[1]-r/2,r,r)
 }
 function stone(b,p){
   const {x,z,r,h}=b;
   if(p[2]*r<1.6)return;
   let ca=sin(x+z),sa=cos(x+z);
   const pt=(u,v,y)=>project(x+(u*ca-v*sa)*r,y*h,z+(u*sa+v*ca)*r);
   const deep=dusk>.6?'#1c2531':'#4b473c',top=dusk>.6?'#485265':'#a08c72';
   let cap=pt(-.12,-.06,.93);
   let a=pt(-.56,-.21,0),c=pt(.35,-.4,0),d=pt(.61,.19,.07),e=pt(-.11,.49,0);
   polygon([a,c,d,e],deep);polygon([a,c,cap],top);
   polygon([d,e,cap],dusk>.6?'#38465a':'#77664e');
   for(let i=0;i<5;i++){
     const o=cos(i*.8+x)*.4;
     let bead=project(x+o*r,.08,z+r*(.58+.19*i));
     ctx.fillStyle=dusk>.6?'#8da6bcad':'#f4ffffdb';
     ctx.fillRect(bead[0],bead[1],max(.7,p[2]*(.25+.15*sa)),max(.74,p[2]*.12))
   }
 }
 function elevated(item,k){
   const {A,B,w,h,pier,lanes,l}=item;
   const pavement=dusk>.5?'#3d4657':'#a6a295',rim=dusk>.5?'#697583':'#dad5c6';
   const a=(s,t=0)=>project(...A(s,t)),b=(s,t=0)=>project(...B(s,t));
   if(pier){
     beam(b(0,-h),b(0,-1),'#726e67',w*.43);
     beam(b(-w*.82,-2),b(w*.82,-2),'#817e74',1.5)
   }
   for(let u of [-w,w])polygon([a(u),b(u),b(u,-1.8),a(u,-1.8)],'#595755');
   polygon([a(-w),a(w),b(w),b(-w)],pavement);
   for(let u of [-w,w])beam(a(u,.25),b(u,.25),rim,.52);
   if(k>.65&&l>6){
      for(let i=1;i<lanes;i++){
        let v=i*2*w/lanes-w;
        const p=a(v),q=b(v);
        beam(p,q.map((v,i)=>(v+p[i])*.5),'#f3ede0',.17)
      }
      if(l>10&&w>6&&floor(item.x+item.z)%3===0){
        let v=w*.42;
        const p=a(v,.7),q=b(v,.7);
        beam(p,q.map((v,i)=>(v+p[i])*.5),item.x%5>1?'#414951':'#f2e5d5',2)
      }
   }
   if(pier&&w>6)lit(b(-w,4),1.55,'#ffdb91')
 }
 function deck(item){
   const {deck:b,i,n,u}=item,{x,z,a,l,w,t,y}=b;
   const ca=cos(a),sa=sin(a),o=i*u-l/2;
   const pt=(s,v,h=0)=>project(x+(s+o)*ca-v*sa,y+h,z+(s+o)*sa+v*ca);
   const night=dusk>.58;
   const concrete=night?'#515b68':'#b5b4a7',face=night?'#222b38':'#696962';
   const steel=t==='blue'?'#1766c1':t==='iron'?'#5f4536':t==='truss'?'#8c3d2f':face;
   if(i>0){
     for(let k of w>10?[-.29,.29]:[0]){
       let p1=pt(0,k*w,-y),p2=pt(0,k*w,-1);beam(p1,p2,face,3.6);beam(p1,p2,concrete,2.4)
     }
   }
   const side=(eyeZ-z)*ca-(eyeX-x)*sa<0?-1:1;
   let v=w*side*.5;
   polygon([pt(0,-v),pt(u+.15,-v),pt(u+.15,v),pt(0,v)],night?'#394156':t?'#cdbfa6':'#898885');
   if(!t){
     beam(pt(0,0),pt(u,0),'#e5cfa3',.35);
     for(let dir of [-1,1]){
       if(w>23)for(let j=0;j<5;j++)beam(pt(j*u/5,dir*v*.5),pt((j+.45)*u/5,dir*v*.5),concrete,.24);
       const p=u*(.36+.19*dir),l=dir*v*.61;
       beam(pt(p-2.6,l,.67),pt(p+2.6,l,.67),['#eae5d8','#b84e2d','#504e48','#d2d5db'][(i+2+dir)%4],1.9);
       beam(pt(p-1.4,l,1.3),pt(p+1.4,l,1.3),'#354453',1.55);
       lit(pt(p+dir*2,l,1),.8,'#ffdfac')
     }
   }
   polygon([pt(0,v),pt(u,v),pt(u,v,-1.65),pt(0,v,-1.65)],steel);
   for(let j of [-v,v]){
     beam(pt(0,j,.4),pt(u,j,.4),concrete,.72);
     beam(pt(0,j,1.3),pt(u,j,1.3),steel,.25);
     if(t==='walk'||z===883||z===1240){
       let prev;
       for(let q=0;q<=10;q++){
          let h=-y+1.3+(y-3.2)*q*(10-q)*.04,p=pt(q*u/10,j,h);
          if(prev)beam(prev,p,concrete,1.37);
          if(q%2===0)beam(p,pt(q*u/10,j),concrete,.76);
          prev=p
       }
     }
     if(t==='blue'||t==='truss'||t==='iron'){
       const h=t==='iron'?2.1:6.9;
       beam(pt(0,j,h),pt(u,j,h),steel,.65);
       for(let k=0;k<7;k++)beam(pt(u*k/7,j,k%2?h:0),pt(u*(k+1)/7,j,k%2?0:h),steel,.48)
     }
     if(t!=='pier'){beam(pt(u*.5,j),pt(u*.5,j,t?3.6:6.3),face,.28);lit(pt(u*.5,j,t?3.6:6.3),1.4,t==='blue'?'#85f7ff':'#ffe1ae')}
   }
 }
 function block(b,k){
   const {p,h,top,tint,x,z}=b;
   const base=p.map(([x,z])=>project(x,top,z)),roof=p.map(([x,z])=>project(x,top+h,z));
   const height=k*h;
   let raw=(floor(abs(x*13+z*7))%6),c=tint?parseInt(tint.slice(1),16):h>60?0x6291a1:[0xb6a89b,0xc9c9bc,0xa27965,0xc3af9b,0xa1907d,0xa8b4b5][raw];
   if(!isFinite(c))c=0x999890;
   let palette=css(col(c,0x162036,.8*dusk)),shadow=css(col(c,0x131f2f,.28+.56*dusk));
   let faces=[];
   for(let i=0;i<p.length;i++){
      let j=(i+1)%p.length,a=p[i],d=p[j],dx=d[0]-a[0],dz=d[1]-a[1],w=hypot(dx,dz);
      if(w<.15)continue;
      faces.push({i,j,w,depth:(base[i][3]+base[j][3])*.5})
   }
   if(height>4)faces.sort((a,b)=>b.depth-a.depth);
   for(let {i,j,w} of faces){
      let a=base[i],b1=base[j],c=roof[j],d=roof[i];
      polygon([a,b1,c,d],abs(a[0]-b1[0])>abs(a[1]-b1[1])*1.2?palette:shadow);
      if(height<12||w*k<4||h<5||top>0)continue;
      const nx=cl(floor(w/(h>40?3.2:4)),1,35),ny=cl(floor(h/3.4),1,35);

      const win=(s,t)=>[a[0]*(1-s)+b1[0]*s+t*((d[0]-a[0])*(1-s)+(c[0]-b1[0])*s),a[1]*(1-s)+b1[1]*s+t*((d[1]-a[1])*(1-s)+(c[1]-b1[1])*s),k,1];
      if(height<30||w*k<14){
        for(let z=0;z<ny;z++)beam(win(.05,(z+.5)/ny),win(.95,(z+.5)/ny),dusk>.6&&z%3===1?'#c7a97b':'#435361',1.32)
      }else if(nx*ny>0){
        for(let r=0;r<ny;r++)for(let n=0;n<nx;n++){
           let s=(n+.14)/nx,t=(r+.3)/ny,u=(n+.85)/nx,v=(r+.82)/ny;
           let tint=dusk>.55&&((n*67+r*31+i*39+n*r*13)%11)<4?'#f1d09a':dusk>.55?'#1d304a':(n+r)%6?'#334951':'#64818a';
           polygon([win(s,t),win(u,t),win(u,v),win(s,v)],tint)
        }
      }
   }
   const tintTop=b.kind==='light'?palette:css(col([0xbac0bc,0xd5d0c1,0xa49e95,0x9c9787,0xcccbc1,0xcac9c0][raw],0x2c4053,dusk*.9));
   polygon(roof,tintTop);
   if(k*b.r>22){polygon(roof,shadow,true,.8);if(!b.kind&&b.r>11&&k>.5){
     const q=project(p[0][0]*.26+x*.74,h+top,p[0][1]*.26+z*.74);
     if(q[3]>1){ctx.fillStyle=shadow;ctx.fillRect(q[0],q[1],k*3.6,k*1.9);ctx.fillStyle=palette;ctx.fillRect(q[0],q[1]-.8*k,k*2.8,k*1.7)}
   }}

   if(b.kind==='devos'){
      const cap=(x,z,w,d,h,c)=>{
        const face=rect(x,z,w,d).map(([a,b])=>project(a,h,b));polygon(face,c);polygon(face,shadow,true,.75)
      };
      const metal=dusk>.6?'#3d5165':'#d5d7cd';
      cap(168,563,133,181,h+1,metal);
      for(let i=0;i<22;i++)beam(project(102,h+1,478+8*i),project(234,h+1,478+8*i),dusk>.6?'#34475b':'#b4bdbb',.48);
      cap(169,629,130,5,h+1.2,'#629193');
      cap(169,650,128,7,h+1.2,'#76b0b1');
      cap(183,721,73,53,h+1.2,metal);
      cap(192,724,36,21,h+4,shadow);
      polygon([[121,h+2,501],[108,h+2,532],[109,h+2,591],[122,h+2,612],[133,h+2,546]].map(([a,y,z])=>project(a,y,z)),dusk>.6?'#182734':'#7b8c95')
   }
   if(b.kind==='amway'||b.kind==='riverhouse'||b.kind==='marriott'){
      let prev=roof,body=p;
      const glass=dusk>.6?'#14283c':'#305068',steel=dusk>.6?'#6985a1':'#aec3cc';
      const steps=b.kind==='amway'?[[1,1,0]]:b.kind==='marriott'?[[.95,.95,3]]:[[.87,.91,7],[.70,.84,14],[.52,.77,22]];
      for(let [w,d,dy] of steps){
        const top=p.map(([u,v])=>project(x+(u-x)*w,h+(b.kind==='amway'?7+(875.5-v)*.435:dy),z+(v-z)*d));
        for(let {i,j} of faces){
          polygon([prev[i],prev[j],top[j],top[i]],glass);
          beam(top[i],top[j],steel,.58);
          if(b.kind==='amway'){
            beam(prev[i],top[i],steel,.5);
            for(let t=.1;t<1;t+=.1){
              const mid=(a,b)=>a.map((v,i)=>v*(1-t)+b[i]*t);
              beam(mid(prev[i],prev[j]),mid(top[i],top[j]),'#516a7d',.32)
            }
          }
        }
        polygon(top,glass);polygon(top,steel,true,.94);prev=top
      }
      lit(prev[0],1.75,'#ff5450');
      if(b.kind==='marriott'){
        polygon(Array.from({length:20},(_,n)=>project(x+9*cos(PI*n/10),h+3.4,z+9*sin(PI*n/10))),steel,true,1);
        for(let d of [-2,2])beam(project(x+d,h+3.4,z-4),project(x+d,h+3.4,z+4),steel,.88);
        beam(project(x-2,h+3.4,z),project(x+2,h+3.4,z),steel,.88)
      }
   }
   if(b.kind==='light')lit(roof[0],2,'#ffeeaa')
 }
 function render({progress=.41,yaw=0,pitch=.52,distance=325,month=7,dark=0}={}){
   const r=cl(distance,85,1200),m=cl(progress)*length,[x,z]=sample(m),[x0,z0]=sample(m-80),[x1,z1]=sample(m+80);
   let cw=canvas.clientWidth||canvas.width||800,ch=canvas.clientHeight||canvas.height||600;
   const ratio=min(window.devicePixelRatio||1,sqrt(1050000/cw/ch),2);
   const w=max(2,round(cw*ratio)),h=max(2,round(ch*ratio));
   if(w!==W||h!==H){W=canvas.width=w;H=canvas.height=h;pix=ctx.createImageData(w,h)}
   centerX=W/2;centerY=H*.51;F=min(H*1.03,W*1.52);
   const az=Math.atan2(z1-z0,x1-x0)+yaw;
   fx=cos(az);fz=sin(az);cp=cos(pitch);sp=sin(pitch);eyeX=x-r*cp*fx;eyeZ=z-r*cp*fz;
   eyeY=sp*r+3;elevation=r;dusk=cl(dark);
   terrain(x,z,r,month);ground();
   const queue=[];
   for(let b of items){
     if(b.lamp&&dusk<.35||abs(b.x-x)>range*.94||abs(b.z-z)>range*.94)continue;
     const p=project(b.x,0,b.z),d=p[3];
     if(d<6||d>r*.78+range*.6+b.r)continue;
     const k=p[2],size=b.r*k;
     if(size<.55||p[0]<-size*1.6||p[0]>W+size*1.6||p[1]<-size-5||p[1]>H+size+b.h*k*1.45)continue;
     let opacity=1-cl((d-r*.78)/(range*.6))**2;
     if(d<r*.48)opacity*=cl((d/r-.25)/.23);
     if(opacity<.04)continue;
     queue.push({b,p,d,opacity})
   }
   queue.sort((a,b)=>b.d-a.d);
   ctx.lineJoin='round';ctx.lineCap='round';
   for(let q of queue)if(q.b.tree!==undefined&&q.b.h*q.p[2]<72)canopy(q.b,q.p,q.opacity);
   ctx.putImageData(pix,0,0);
   for(let {b,p,d,opacity} of queue){
     ctx.globalAlpha=opacity;
     const k=p[2];
     if(b.freeway)elevated(b,k);
     else if(b.rock)stone(b,p);
     else if(b.lamp){
       if(dusk>.35&&!mask[(center+(b.x-X)*scale|0)+N*(center+(b.z-Z)*scale|0)])lit(project(b.x,4,b.z),1.6,'#ffdd92')
     }else if(b.tree!==undefined){
       let size=b.h*k;
       if(size<72)continue;
       let h=size*(1-.22*sp);
       ctx.drawImage(trees[b.tree],p[0]-size*.52,p[1]-h*.96,size*1.04,h)
     }else if(b.deck)deck(b);
     else block(b,k)
   }
   ctx.globalAlpha=1;
   if(dusk>.01){
     ctx.fillStyle='rgba(10,22,46,'+(.32*dusk)+')';ctx.fillRect(0,0,W,H)
   }
   const sky=ctx.createLinearGradient(0,0,0,H*.37);
   sky.addColorStop(0,css(col(0xafd0d8,0x253b61,dusk))+'5a');sky.addColorStop(1,'#b4d3d600');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H*.37)
 }
 function dispose(){tiles=null;mask=null;patch=null;pix=null;items=null;trees=null;cache=key='';W=H=0}
 return {render,dispose,nearest,pointAt,length}
};
