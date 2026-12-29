/* Shared landmark geometry for the illustrated canvas renderer. */
window.makeDrawing=function(extended=false){
 const objects=[],tiles=new Map();
 const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
 const bank=(z,side,d)=>{let r=river(z);return r.x+side*(r.w/2+d)};
 const coord=([x,z])=>[x+Math.sign(x-river(z).x)*36,z];
 function add(p,h,c,type,base=8,trim=true,rows=0,bay=0){
    let x=0,z=0,signed=0;
    p.forEach(([X,Z],i)=>{x+=X;z+=Z;let [u,v]=p[(i+1)%p.length];signed+=X*v-Z*u});
    x/=p.length;z/=p.length;
    if(signed<0)p=p.slice().reverse();
    objects.push({x,z,p,h,c,type,base:base===8?0:base,top:base+h,trim,rows:rows||Math.max(1,Math.round(h/6)),bay:bay||(type===1?2.7:3.65),i:objects.length});
    return h+base
 }
 function box(x,y,z,w,h,d,c){
   if(w*d<3&&h<2)return;
   add(rect(x,z,w,d),h,c,8,y-h*.5,false)
 }
 function meshRoof(a,b,c,cap){
   let x=a.reduce((v,p)=>v+p[0],0)/a.length,z=a.reduce((v,p)=>v+p[2],0)/a.length;
   objects.push({x,z,top:a[0][1]+(cap?40:2),roof:{a,b,c,cap}})
 }
 const noop=()=>{};
 const arch=makeLandmarks({add,box,bank,beam:noop,glow:noop,occupied:[],rect,meshRoof});
 for(let [i,b] of cityData.buildings.entries()){
   let p=b.p.map(coord);if(p.length<3||p.some(([x,z])=>Math.abs(x)>=598||z<=-100||z>=1348))continue;
   let [a,c,d,e]=b.bounds,[x,z]=coord([(a+c)/2,(d+e)/2]),w=c-a,l=e-d;
   if(w<3||l<3||Math.abs(x-river(z).x)-river(z).w*.5<6||[183,68,299,141].includes(i))continue;
   let start=objects.length;
   if(arch.arch(i,p,x,z,w,l)){
     // Keep stacked pieces together so a podium cannot cover its own roof
     // when looking across the freeway.
     if([52,53,54,73,95,96,148,119,120,121,122,123,134,145].includes(i)){
       for(let j=start;j<objects.length;j++){
         const o=objects[j];
         o.campus=i;o.order=j-start;
         if(i>=119&&i<=123){o.cx=-147;o.cz=368;o.order=[4,3,2,1,0][i-119]*1000+o.order}
         else{o.cx=x;o.cz=z}
       }
     }
     continue
   }
   const h=({140:119,149:56,152:57,93:76,53:82,35:57,184:101,150:27,151:22,168:46,95:65,94:56,55:104,25:41,148:31})[i]||Math.min(b.h*1.72,148);
   const style=/Parking|Ramp/.test(b.n)?9:[53,93,149,152,184].includes(i)?1:h>56?2:0;
   add(p,h,['#b3876c','#816357','#d5c1aa','#b19b83','#b17c62','#9a9998'][i%6],style)
 }
 arch.museum();
 urbanDetails({box,beam:noop,ball:noop,glow:noop,bank,rect,add,meshRoof,river,street:null});
 let seed=221;const rng=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let side of [-1,1])for(let z=-87;z<1342;z+=15+rng()*11){
   if(nearViaduct(bank(z,side,13),z,9)||[0,205,446,770,884,1096,1255].some(n=>Math.abs(n-z)<23))continue;
   if(side===-1&&z>=918&&z<1018)continue;
   for(let j=0;j<1;j++){
    let x=bank(z,side,12+j*15+rng()*7),r=4+rng()*4;
    objects.push({x,z:z+rng()*10,top:12+r,tree:r,tint:rng()})
   }
   objects.push({x:bank(z,side,4),z,top:15,lamp:true})
 }

 for(let [x,z] of parkTrees)objects.push({x,z,top:14+rng()*6,tree:4.2+rng()*3,tint:rng()});
 const footprints=cityData.buildings.map(({bounds:[l,r,t,b]})=>{
   let d=36*Math.sign((l+r)*.5-river((t+b)*.5).x);
   return [l+d-3,r+d+3,t-3,b+3]
 });
 for(let {w,p} of cityData.streets){
   let line=p.map(coord);
   for(let i=1;i<line.length;i++){
      let [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dz=v-b,len=Math.hypot(dx,dz);
      for(let t=10+rng()*10;t<len-10;t+=15+rng()*16){
        let off=(w*.5+4+rng()*6)*(rng()>.5?1:-1),x=a+(t*dx+dz*off)/len,z=b+(t*dz-dx*off)/len;
        if(x< -591||x>591||z< -92||z>1341||nearViaduct(x,z,6)||Math.abs(x-river(z).x)<river(z).w*.5+38||footprints.some(([l,r,t,b])=>x>l&&x<r&&z>t&&z<b))continue;
        let r=3.8+rng()*4;
        objects.push({x,z,top:7+r*1.55,tree:r,tint:rng()})
      }
   }
 }
 if(extended){
   const start=objects.length;
   function line(a,b,width,c){
      objects.push({x:(a[0]+b[0])*.5,z:(a[2]+b[2])*.5,top:Math.max(a[1],b[1]),line:[a,b,width,c]})
   }
   function decorTree(x,z,d,v){objects.push({x,z,top:8+d*.85,tree:d*.5,tint:v})}
   riverDistricts.decorate({add,box,beam:line,tree:decorTree,meshRoof,light:true,
     glow(x,y,z){objects.push({x,z,top:y,lamp:true})}});
   for(let j=start;j<objects.length;j++){
     const o=objects[j];o.extra=true;
     if(o.p||o.roof){
       let pts=o.p||o.roof.a.map(([x,y,z])=>[x,z]);
       o.radius=Math.max(...pts.map(([x,z])=>Math.hypot(x-o.x,z-o.z)))+o.top+6
     }
   }
 }
 // Precompute the footprints and equipment for the non-landmark roofs.
 const shades=new Path2D();
 for(let o of objects){
   if(o.tree){shades.moveTo(o.x+o.tree*1.85,o.z+3);shades.arc(o.x+o.tree*.85,o.z+3,o.tree,0,2*Math.PI);continue}
   if(!o.p||o.top<11||o.base>10)continue;
   if(o.type!==8&&o.trim&&o.top>13&&o.p.length>2){
     let p=o.p,xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
     let w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
     if(w>12&&d>13){
       o.hvac=[];
       for(let n=0;n<Math.min(5,Math.round(w*d/700));n++){
         let x=o.x+(rng()-.5)*w*.61,z=o.z+(rng()-.5)*d*.61;
         o.hvac.push([x,z,2+rng()*3.8,2.8+rng()*6])
       }
     }
   }
   const p=o.p,d=o.top*.5;
   for(let i=0;i<p.length;i++){
     let [x,z]=p[i],[u,v]=p[(i+1)%p.length];
     if((u-x)*.49-(v-z)>0)continue;
     shades.moveTo(x,z);shades.lineTo(u,v);shades.lineTo(u+d,v+d*.49);shades.lineTo(x+d,z+d*.49);shades.closePath()
   }
   o.p.forEach(([x,z],i)=>i?shades.lineTo(x+d,z+d*.49):shades.moveTo(x+d,z+d*.49));
   shades.closePath()
 }
 let lastLight='';
 function tile(b,n,bright,j){
    const {type:t,c,i,rows}=b,k=[t,c,(i*19+j)%(b.extra?2:31),n,rows].join('-');
    if(tiles.has(k))return tiles.get(k);
    let glass=[1,3,4,5,6,10,11].includes(t);
    let w=glass?9:14,h=glass?22:20;
    let cv=document.createElement('canvas');cv.width=n*w;cv.height=rows*h;
    const g=cv.getContext('2d'),grad=g.createLinearGradient(0,0,cv.width*.16,cv.height);
    let seed=642+i*65+n*100+j*1709;
    const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    if(glass){
       grad.addColorStop(0,bright?'#8bc4dd':'#48799e');
       grad.addColorStop(.38,bright?'#6195ae':'#355a78');
       grad.addColorStop(.6,bright?'#8ba3af':'#747585');
       grad.addColorStop(.94,bright?'#28455d':'#162d47');
       g.fillStyle=grad;g.fillRect(0,0,cv.width,cv.height);
    }else{g.fillStyle=c;g.fillRect(0,0,cv.width,cv.height)}
    for(let col=0;col<n;col++){
      const x=w*col;
      if(glass){
        g.fillStyle='rgba(0,20,45,'+rnd()*.18+')';g.fillRect(x,0,w,cv.height);
        g.fillStyle='#182c48a6';g.fillRect(x,0,t===5?1.25:.71,cv.height);
      }
      for(let row=0;row<rows;row++){
        const y=row*h;
        let lit=!bright&&rnd()<(glass?.123:.17);
        if(lit)g.fillStyle=['#fee3ad','#ecc38a','#f1ab52','#fff0cc','#fdcb76'][Math.floor(rnd()*5)];
        else g.fillStyle=['#23394c','#1b3249','#32536c','#364a56'][Math.floor(rnd()*4)];
        if(glass){
          if(lit)g.fillRect(x+1,y+1,w-1,h*(.45+rnd()*.45));
          else if(rnd()>.8){g.fillStyle='#e2e9ed1a';g.fillRect(x+1,y+2,w-1,h*.52)}
        }else{
          let inset=t===9?1.15:t===12?1.45:2.65;
          g.fillRect(x+inset,y+3,w-inset*2,t===9?9:13);
          g.fillStyle='#11233896';g.fillRect(x+inset,y+3,w-inset*2,1.7);
          if(t===7||t===12){g.fillStyle='#e4d4bc';g.fillRect(x+w/2,y+3,1,13)}
          else if(t!==9)g.fillRect(x+inset,y+11,w-inset*2,1);
          g.fillStyle='#ffe7bf77';g.fillRect(x+inset-.4,y+16,w-inset*2+1,.96)
        }
      }
    }
    if(glass)for(let r=0;r<rows;r++){
      g.fillStyle=t===5?'#9fbed1aa':t===6?'#83aec576':'#c7d4dd';
      g.fillRect(0,r*h,cv.width,t===3||t===4?2.8:t===5?.82:1.55);
      g.fillStyle='#13233a8a';g.fillRect(0,r*h+h-1.2,cv.width,1.2)
    }
    tiles.set(k,cv);return cv;
 }
 function draw(ctx,s,si,co,project,path,reflection=false){
    const bright=!riverFoliage.dim(s.light);
    if(bright!==lastLight){tiles.clear();lastLight=bright}
    const pt=([x,z],y)=>project(x,y,z);
    for(let b of objects){
      b.depth=b.campus?(b.cx*si+b.cz*co)+(b.campus>=119&&b.campus<=123?b.order*.0001:b.order*.00035):b.x*si+b.z*co+b.top*.095;
      if(b.campus===73&&b.order===0)b.depth-=.01;
    }
    objects.sort((a,b)=>a.depth-b.depth);
    for(let b of objects){
      if(b.extra){
        if(reflection&&Math.abs(b.x-river(b.z).x)>340)continue;
        const [sx,sy]=project(b.x,b.top,b.z),r=(b.radius||36)*s.scale+4;
        if(sx< -r||sx>s.w+r||sy< -r||sy>s.h+r)continue;
        if(b.line){
          const [a,d,w,color]=b.line;
          path([project(...a),project(...d)],color,w);continue
        }
        if(b.lamp&&s.scale<.62){
          if(!bright){ctx.fillStyle='#ffd89a';ctx.fillRect(sx,sy,1.4,1.4)}
          continue
        }
        if(b.tree&&s.scale<.36){
          ctx.fillStyle=riverFoliage.bare?(bright?'#725e4c8c':'#211b24a6'):bright?riverFoliage.leaf(b.tint*93):'#243e43';
          ctx.beginPath();ctx.arc(sx,sy,Math.max(.84,b.tree*s.scale),0,2*Math.PI);ctx.fill();continue
        }
      }
      if(b.tree||b.lamp){
         let {x,z,top,tree:r,tint:t}=b;
         const [u,v]=project(x,top,z);
         if(b.lamp){
           path([project(x,0,z),[u,v]],'#24374d',1);
           if(!bright){ctx.save();ctx.shadowColor='#ffaf57';ctx.shadowBlur=10*s.scale;ctx.fillStyle='#ffe0a0';ctx.beginPath();ctx.arc(u,v,1.18*s.scale,0,Math.PI*2);ctx.fill();ctx.restore()}
           continue;
         }
         if(reflection||u< -15||u>s.w+15||v< -15||v>s.h+15)continue;
         r*=s.scale;
         path([project(x,0,z),[u,v]],'#554536',1.8);
         if(riverFoliage.bare){
           ctx.beginPath();
           for(let k=-2;k<3;k++){
             let X=u+r*k*.42,Y=v-r*(1-.19*Math.abs(k));
             ctx.moveTo(u,v+r*.74);ctx.lineTo(X,Y);ctx.lineTo(X+r*(k%2?.15:-.18),Y-r*.37);
             if(r>3){ctx.moveTo(X,Y);ctx.lineTo(X+r*(k%2?-.2:.15),Y-r*.2)}
           }
           ctx.strokeStyle=bright?'#554334':'#4c4041';ctx.lineWidth=Math.max(.65,s.scale*.71);ctx.stroke();continue
         }
         const autumn=riverFoliage.season==='fall';
         const grad=ctx.createRadialGradient(u-r*.38,v-r*.67,r*.1,u,v,r*1.16);
         grad.addColorStop(0,autumn?riverFoliage.leaf(t*100):bright?(t<.5?'#aac05c':'#8ca441'):(t<.5?'#70914f':'#4e8656'));
         grad.addColorStop(1,autumn?'#6f321f':bright?'#38552b':'#152d34');
         ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(u,v,r,1.04*r,0,0,Math.PI*2);ctx.fill();
         if(r>2.45){ctx.fillStyle=autumn?'#97401b99':bright?'#365b35b8':'#2b5942a6';ctx.beginPath();ctx.arc(u+r*.54,v+r*.22,r*.63,0,Math.PI*2);ctx.fill();
           ctx.fillStyle=autumn?'#feba5644':t<.5?'#c2c97766':'#8db57673';ctx.beginPath();ctx.arc(u-r*.49,v-r*.48,r*.58,0,Math.PI*2);ctx.fill()}
         continue;
      }
      if(b.roof){
         const {a,b:d,c,cap}=b.roof;
         for(let i=0;i<(a.length===2?1:a.length);i++){
           let j=(i+1)%a.length;
           path([a[i],d[i],d[j],a[j]].map(p=>project(...p)),c);
           if(cap)path([a[i],d[i]].map(p=>project(...p)),'#a1bacb',.58)
         }
         if(cap)path(d.map(p=>project(...p)),'#8a9ca9');
         continue
      }
      let {p,top,base,type,c,bay}=b;
      const roof=p.map(p=>pt(p,top));
      const sides=[];
      for(let i=0;i<p.length;i++){
         let j=(i+1)%p.length;
         if(roof[j][0]>roof[i][0]-.03)continue;
         const a=p[i],d=p[j],len=Math.hypot(a[0]-d[0],a[1]-d[1]);
         sides.push({i,j,len,dist:si*(a[0]+d[0])+co*(a[1]+d[1])});
      }
      sides.sort((a,b)=>a.dist-b.dist);
      for(let {i,j,len} of sides){
         const left=roof[j],right=roof[i],bottom=pt(p[j],base);
         const w=right[0]-left[0],h=bottom[1]-left[1];
         if(h<.01||left[0]>s.w||right[0]<0||Math.min(left[1],right[1])>s.h||Math.max(left[1],right[1])+h<0)continue;
         const shade=Math.max(0,(p[i][1]-p[j][1])/len)*.28;
         ctx.save();ctx.imageSmoothingQuality='high';
         ctx.transform(w,right[1]-left[1],0,h,left[0],left[1]);
         if(type===8||h<4||w<.6||b.extra&&w<5){ctx.fillStyle=c;ctx.fillRect(0,0,1,1)}
         else ctx.drawImage(tile(b,Math.max(1,Math.round(len/bay)),bright,j),0,0,1+.3/w,1);
         ctx.fillStyle='rgba(12,26,47,'+((bright?0:type===8?.32:.15)+shade)+')';ctx.fillRect(0,0,1,1);
         ctx.restore()
      }
      const hue=b.i%6;
      path(roof,b.campus===96&&b.order===0?'#afada6':b.campus===123?'#797e7d':type===8?c:bright?['#b6b0a7','#ded9cb','#a2a09c','#d0ccc3','#bbb7af','#818789'][hue]:['#73808c','#8a98a6','#6c727d','#92969b','#6a7580','#576573'][hue]);
      if(!reflection&&s.scale>.37&&b.hvac?.length){
         ctx.save();ctx.beginPath();roof.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
         const box=(x,z,w,d,c)=>path(rect(x,z,w,d).map(v=>pt(v,top)),c);
         for(let [x,z,w,d] of b.hvac){
            box(x+1.4,z+1.2,w+1,d+.7,'#26303b83');box(x,z,w,d,'#b9bcb7');
            box(x-.4,z-.27,w-.85,d-1,bright?'#c8c9c4':'#9fadb9');
            box(x-.4,z+.25,w*.62,d*.52,'#5b6871');
         }
         ctx.restore()
      }
      if(b.trim&&s.scale>.45)path(roof.concat([roof[0]]),bright?'#ede1cc':'#afadaa',.82)
    }
 }
 draw.shade=(ctx,project,dark)=>{
   let [x,z]=project(0,0,0),[u,v]=project(1,0,0),[a,b]=project(0,0,1);
   ctx.save();ctx.transform(u-x,v-z,a-x,b-z,x,z);ctx.fillStyle=dark?'#08172961':'#18242c64';ctx.fill(shades);ctx.restore()
 };
 return draw
};

window.makeRelief=function(trees,rnd,decorate){
 const units=[];
 function box(x,y,z,w,h,d,c,angle=0){
    let a=Math.cos(angle),b=Math.sin(angle);
    let corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+(u*w*a+v*d*b)*.5,z+(-u*w*b+v*d*a)*.5]);
    units.push({x,y,z,w,h,d,c,corners})
 }
 function beam(a,b,r,c){units.push({x:(a[0]+b[0])*.5,y:(a[1]+b[1])*.5,z:(a[2]+b[2])*.5,a,b,r,c})}
 function ball(x,y,z,w,h,d,c){units.push({x,y,z,w,h,d,c})}
 for(let [x,z] of trees){let r=3+4*rnd();ball(x,r*.83,z,r,r*1.46,r,['#3c7148','#799137','#4e843e','#75a654','#648648'][Math.floor(rnd()*5)])}
 decorate({box,beam,ball});
 return function(ctx,cam,project,fit){
   const {k,a,t}=cam;
   for(let o of units)o.dep=o.x*Math.sin(a)+o.z*Math.cos(a)+o.y*.64;
   units.sort((a,b)=>a.dep-b.dep);
   const face=(points,fill)=>{ctx.beginPath();for(let v of points)ctx.lineTo(...v);ctx.closePath();ctx.fillStyle=fill;ctx.fill()};
   for(let o of units){
      const {x,y,z,w,h,d,c}=o;
      const [X,Y]=project([x,z],y);
      let lim=(o.r?52:Math.max(w,h,d))*k;
      if(X< -lim||X>fit.w+lim||Y< -lim||Y>fit.h+lim)continue;
      if(o.a){
        ctx.beginPath();ctx.moveTo(...project([o.a[0],o.a[2]],o.a[1]));ctx.lineTo(...project([o.b[0],o.b[2]],o.b[1]));ctx.lineWidth=k*o.r;ctx.strokeStyle=c;ctx.stroke();
      }else if(o.corners){
        let hi=o.corners.map(p=>project(p,y+h*.5)),lo=o.corners.map(p=>project(p,y-h*.5));
        for(let i=0;i<4;i++){let j=(i+1)%4;if(hi[j][0]>hi[i][0])continue;
           face([hi[i],hi[j],lo[j],lo[i]],c);ctx.fillStyle=i%2?'#1622375e':'#3d30252b';ctx.fill()
        }
        face(hi,c);
      }else{
        let r=w*k*.53;if(r<.2)continue;
        if(r>1){
           ctx.beginPath();ctx.ellipse(X+r*.66,Y+r*.61,r,r*.82,0,0,Math.PI*2);ctx.fillStyle='#2543284d';ctx.fill()
        }
        ctx.beginPath();ctx.ellipse(X,Y,r,k*(h*Math.cos(t)+d*Math.sin(t))*.425,0,0,Math.PI*2);
        ctx.fillStyle=c;ctx.fill();
        if(r>1.6){let g=ctx.createLinearGradient(X-r,Y-r,X+r,Y+r);g.addColorStop(0,'#fcffa151');g.addColorStop(1,'#182c308f');ctx.fillStyle=g;ctx.fill()}
      }
   }
 }
};
