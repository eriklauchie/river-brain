/* Orientation and form informed by the riverfront views of Gensler, Goettsch Partners,
   Pioneer and Experience GR. Bay counts are visual estimates. See the model notes. */
window.facadeShader = function(shader,day,atmos){
 shader.uniforms.sunshine=day;shader.uniforms.skyMix=atmos;
 shader.vertexShader='attribute float kind; varying vec3 details; varying vec3 pos; varying vec3 outward;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n details=vec3(uv,kind); pos=position; outward=normal;');
 shader.fragmentShader=`
   varying vec3 details; varying vec3 pos; varying vec3 outward; uniform float sunshine; uniform float skyMix;
   float hsh(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
   }
   float bands(float u,float width, float aa){
    float coverage=1.-smoothstep(width-aa,width+aa,abs(fract(u+.5)-.5));
    return mix(coverage,2.*width,smoothstep(.22,.6,aa));
   }
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float style=details.z;
   vec2 uv0=details.xy;
   float A=uv0.x;float B=uv0.y;
   float ax=min(1.,max(.003,fwidth(A)*.48));
   float ay=min(1.,max(.003,fwidth(B)*.48));
   vec2 cell=floor(uv0); float random=hsh(cell); float floorNoise=hsh(vec2(cell.y,27.));
   vec3 base=diffuseColor.rgb;
   vec3 selfLit=vec3(0.);
   float night=1.-sunshine;
   float glass=0.;
   float grid=0.;
   float lamp=0.;
   float vertical=bands(A,.037,ax);
   float edge=bands(B,.049,ay);
   float wall=1.;
   bool glazed=style==1.||style==3.||style==4.||style==5.||style==6.||style==10.||style==11.;
   if(glazed){
     vec3 n=normalize(outward);
     vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
     vec3 refl=reflect(-viewDir,n);
     float sx=refl.x*.72+refl.z*.69;
     float streak=(pos.x+pos.z)*.004;
     float height=pos.y*.005;
     float sky=smoothstep(-.3,1.25,height+.23*sx-.09);
     float buildings=.11+.2*hsh(vec2(floor((sx+streak)*13.),13.1));
     float trim=smoothstep(buildings-.03,buildings+.03,height);
     vec3 top=mix(vec3(.14,.32,.51),vec3(.40,.69,.83),skyMix);
     vec3 low=mix(vec3(.045,.10,.185),vec3(.12,.23,.32),skyMix);
     vec3 mirror=mix(low,top,sky*.79+.18*trim);
     mirror+=vec3(.08,.12,.15)*(.5+.5*sin(4.*sx+.17*height+streak))*trim;
     mirror+=vec3(.24,.155,.087)*exp(-pow(abs(height-.49-sx*.22)*6.,2.))*(.42+.58*skyMix)*trim;
     mirror+=vec3(.18,.15,.12)*pow(max(0.,dot(refl,normalize(vec3(-.6,-.5,-.53)))),21.);
     mirror*=.86+.15*hsh(vec2(cell.x,27.))+.04*floorNoise+.05*random;
     float rail=.0;float seam=0.;
     if(style==3.||style==4.){
       bool cap=style==3.?abs(n.x)>.87:abs(n.z)>.84;
       float stripe=cap?.014:(style==3.?.060:.074);
       rail=bands(B,stripe,ay);
       mirror*=vec3(.59,.92,1.10);
       if(style==4.&&abs(pos.z-352.)<9.&&n.x>.65)rail=max(rail,bands(B,.14,ay));
     }
     if(style==5.){
       rail=bands(B,.017,ay);mirror*=vec3(.69,.93,1.03);seam=bands(A,.025,ax);
       mirror*=.92+.22*n.z;
     }
     if(style==6.){
       rail=max(bands(B,.03,ay),bands(B+.115,.012,ay)*.57);mirror*=vec3(.68,.85,.99);
       if(abs(pos.z-957.)>22. || (pos.z>972.&&pos.z<975.))mirror*=.51;
       if(abs(pos.z-971.)<1.5)selfLit+=vec3(.06,.075,.47)*night;
     }
     if(style==1.||style==10.){rail=edge*.75;mirror=mix(mirror,base,.15);}
     if(style==11.){rail=bands(B,.057,ay);mirror*=.36;}
     vec3 reflected=mix(mirror,mirror*.51,vertical);
     reflected=mix(reflected,vec3(.79,.83,.85)*(.63+.37*skyMix),rail);
     reflected*=1.-seam*.4;
     glass=(1.-vertical)*(1.-rail);
     vec2 room=vec2(floor(A*.5),floor(B));
     float roomSeed=hsh(room+vec2(3.71,7.1));
     float chance=style==10.?.36:(style==4.?.16:.099);
     lamp=smoothstep(1.-chance,1.-chance+.03,roomSeed);
     float blinds=smoothstep(.925,1.,hsh(cell*1.451));
     lamp*=mix(.96,.08,blinds)*(.69+random*.31);
     lamp*=1.-smoothstep(.74,.95,fract(B))*.58;
     selfLit+=reflected*.88;
     diffuseColor.rgb=base*.13;
   } else if(style==8.){
     diffuseColor.rgb*=.93+.07*floorNoise;
   } else if(style==9.){
     float slot=(1.-bands(B,.24,ay))*(1.-bands(A,.085,ax));
     diffuseColor.rgb=mix(base,vec3(.085,.11,.15),slot);glass=slot;lamp=.08*edge;
   } else {
     float piers=style==2.?.18:style==7.?.162:style==12.?.102:.209;
     float slab=style==2.?.17:style==7.?.205:style==12.?.07:.176;
     float punched=(1.-bands(A,piers,ax))*(1.-bands(B,slab,ay));
     float sash=style==7.||style==12.?bands(A+.5,.026,ax):.67*bands(B-.58,.025,ay);
     if(style==7.)base*=mix(vec3(1.),vec3(.76,.64,.60),.7*bands(A*.25,.046,.25*ax));
     vec3 pane=vec3(.09,.15,.21)+vec3(.105,.135,.15)*random;
     diffuseColor.rgb=mix(base,pane,punched);
     diffuseColor.rgb*=1.-.2*smoothstep(.62,.93,fract(B))*punched;
     diffuseColor.rgb=mix(diffuseColor.rgb,base*.66,sash*punched);
     if(style==2.)diffuseColor.rgb+=.09*bands(B,.035,ay);
     if(style==12.)diffuseColor.rgb*=.87+.13*floorNoise;
     glass=punched*(1.-.8*sash);
     lamp=smoothstep(.79,.98,random)*(.68+floorNoise*.38);
   }
   lamp*=glass*night;
   vec3 bulb=mix(vec3(1.,.51,.16),vec3(1.,.85,.55),hsh(cell+1.));
   selfLit+=bulb*lamp*1.23;
   diffuseColor.rgb*=.76+.24*smoothstep(7.,28.,pos.y);
   `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=selfLit;
   `);
};
window.makeLandmarks=function({add,box,beam,ball,glow,skin,bank,meshRoof,rect,occupied,road}) {
 const g=8,scale=1.72;
 const glass='#3e6386',ivory='#d7c9ae',blue='#1f486a',silver='#c3cbcd',stone='#cdba9d';
 const light='#ffd5a2',deep='#354861';
 function band(pts,y,thick,c,axis=0){
   for(let i=0;i<pts.length;i++){
     let a=pts[i],b=pts[(i+1)%pts.length];
     if(axis===1&&Math.abs(a[0]-b[0])<.4||axis===2&&Math.abs(a[1]-b[1])<.4)continue;
     beam([a[0],y,a[1]],[b[0],y,b[1]],thick,c)
   }
 }
 function resize(ps,x,z,w,d){return ps.map(([X,Z])=>[x+(X-x)*w,z+(Z-z)*d])}
 const el=(x,z,a,b,N=36)=>Array.from({length:N},(_,i)=>[x+Math.sin(i*Math.PI*2/N)*a,z+Math.cos(i*Math.PI*2/N)*b]);
 function arch(i,pts,x,z,w,d){
   if(![52,53,54,73,95,96,148,152,168,205,119,120,121,122,123,127,128,129,130,131,132,133,134,135,136,143,144,145,182].includes(i))return false;
   occupied.push([x,z,w/2,d/2,pts]);
   // Mechanical screen and cooling units, shell dimensions in the model grid.
   function plant(X,Y,Z,width,depth,n=3){
     box(X,Y+1.2,Z,width,2.4,depth,'#7a8283');
     box(X,Y+2.5,Z,width+.32,.34,depth+.32,'#cfd1ca');
     const r=Math.min(width/n*.72,depth*.76);
     for(let j=0;j<n;j++)box(X+width*((j+.5)/n-.5),Y+2.88,Z,r,.48,r,'#46535b');
   }
   if(i===52||i===53||i===54){
     // Civic buildings adjoining Calder Plaza. Pale fins and dark recessed glazing.
     const h=i===53?63:i===52?24:36,n=i===53?9:i===52?3:5;
     add(pts,h,'#243544',11,g,false,n,1.8);
     for(let j=0;j<pts.length;j++){
       let a=pts[j],b=pts[(j+1)%pts.length],num=Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3.5);
       for(let k=0;k<num;k++){
         let X=a[0]+(b[0]-a[0])*k/num,Z=a[1]+(b[1]-a[1])*k/num;
         box(X,g+h*.51,Z,.86,h*.99,.86,i===53?'#857a68':'#a19580')
       }
     }
     band(pts,g+h,1.42,'#d9d6c7');
     if(i===52){
       // Simplified broad shapes of the red, black and white rooftop mural.
       box(x,g+h+.22,z,41,.42,40,'#eeeae2');
       function patch(p,c){let b=p.map(([X,Z])=>[x+X,g+h+.5,z+Z]);meshRoof(b,b.map(()=>[x+p[0][0],g+h+.5,z+p[0][1]]),c,false)}
       patch([[-20,-20],[20,-20],[-8,-8],[-20,-5]],'#ba432c');
       patch([[-20,3],[-10,-6],[5,-9],[16,-8],[-7,5]],'#293339');
       patch([[8,-2],[18,-6],[20,-5],[19,20],[17,12]],'#283339');
       patch([[-9,10],[-7,6],[3,4],[9,8],[6,13],[0,14]],'#d05337');
     }else{
       box(x,g+h+.34,z,w*.82,.68,d*.69,'#b9b9ad');
       plant(x-4,g+h+.7,z,17,8,4);
     }
   }
   if(i===95||i===148){
     // Large parking decks on either side of downtown.
     const Y=i===95?37:39;
     add(pts,Y-g,'#858782',9,g,false,5,5.45);
     band(pts,Y+.44,1.36,'#a4a49f');
     function deck(X,Z,w,d){
       box(X,Y+.19,Z,w,.38,d,'#5e6468');
       let n=Math.floor((w-4)/3),lanes=Math.floor(d/15);
       for(let j=0;j<lanes;j++)for(let k=0;k<n;k++){
         const u=X+2-w/2+k*3,v=Z-d/2+5+j*15,seed=(j*71+k*17+7*j*k)%29;
         box(u,Y+.44,v,.14,.10,5.3,'#e4e1cc');
         if(seed<8){
           box(u+1.47,Y+.92,v,1.83,1.05,4.19,['#d8d9d2','#2e3f46','#3f4d61','#9e9b92','#883d32','#24282f','#afb1ad','#e2e0d9'][seed]);
           box(u+1.47,Y+1.66,v,1.55,.54,2.55,'#394851')
         }
       }
     }
     if(i===95){
       deck(199,338,89,66);deck(176,388,57,33);
       box(175,37.19,411,51,.38,16,'#5e6468');
       add(rect(159,407,15,15),6,'#b1aea1',8,Y+.45,false,1);
       plant(159,Y+6.45,407,9,4,2);
     }else deck(-247,1055,64,31);
   }
   if(i===168){
     // Follow the actual L-shaped plan of the Rowe.
     add(pts,57,'#886655',12,g,false,10,3.45);
     for(let y of [17,58,65])band(pts,y,1.18,'#dfd5bd');
     add([[244.8,386],[255.7,385.7],[256.4,418],[245.4,418.2]],9,'#49575f',10,65,false,2,2.35);
     plant(231,65,427,12,5,3)
   }
   if(i===205){
     add(pts,41,'#477180',10,g,false,6,2);
     for(let j=1;j<=6;j++)band(pts,g+j*41/6,1.36,'#ced6d3');
     add(rect(327,402,44,23),6,'#b9c2c2',8,49,false,1);
     plant(319,55,402,18,10,4);plant(339,55,402,11,10,2)
   }
   if(i===152){
     add(pts,48,'#bcad97',12,g,false,8,3.79);
     for(let y of [16,55])band(pts,y,1.52,'#ede6d4');
     plant(x,56,z,11,6,3)
   }
   if(i===119){
     // River House. The terraced crown steps in at the balconies.
     let h=123.8*scale,one=h/34,y=g+27*one;
     add(pts,27*one,blue,3,g,false,27,1.94);
     for(let X of [x-11.2,x+1.3]){
       let Z=421.65;
       add(rect(X,Z,4.05,1.9),22*one,blue,11,g+5*one,false,22,1.9);
       for(let j=5;j<27;j++){box(X,g+j*one+.3,Z+1.36,4.3,.63,2.9,silver);box(X,g+j*one+1.27,Z+2.6,4.3,.28,.18,deep)}
     }
     for(let side of [-1,1]){
       let X=x+side*28.5,Z=side===1?412.6:420;
       for(let j=4;j<27;j++){box(X,g+j*one+.27,Z,4.3,.55,5.2,silver);box(X,g+j*one+1.2,Z+2.55,4.3,1.4,.25,'#345675')}
     }
     for(let [f,n,width,depth] of [[27,2,.87,.91],[29,3,.70,.84],[32,2,.52,.77]]){
      let p=resize(pts,x,z,width,depth);add(p,n*one,glass,3,g+f*one,false,n,1.9);band(p,g+f*one,1.2,silver);
     }
     box(x,g+h+.42,z,18,1,8,'#77868c');glow(x+9,g+h+1,z,8,'#ff3724');
   }
   if(i===120){
     let h=82.8*scale;
     add(pts,h*.88,blue,4,g,false,15,1.95);
     let top=resize(pts,x,z,.8,.78);add(top,h*.12,glass,4,g+h*.88,false,2,2.3);band(top,g+h,.84,silver);
     box(x,g+h+1,z,8,2,13,deep);glow(x,g+h+3,z,8,'#ff4c32');
   }
   if(i===121||i===122){
     add(pts,28,glass,3,g,false,4,2.1);
     if(i===121)for(let n=0;n<8;n++)box(-128+34*Math.sin(n*.19),14,381+35*Math.cos(n*.19),1.6,12,1.6,'#e4dccf')
   }
   if(i===123)add(pts,24,stone,9,g,false,5,9);
   if(i===145){
     // West face of Amway's remodel. Four folded bays and a glazed sloping cap.
     const body=[[104,839],[133,839],[131,875.5],[102.5,875.5],[102.8,869]];
     for(let j=0;j<4;j++)body.push([100+j*.4,866-j*6],[103.2+j*.4,863-j*6]);
     body.push([104,843.2]);
     const h=100*scale,base=g+19,rim=g+h-23;
     add(pts,19,'#756c64',2,g,true,3,4.2);
     add(body,rim-base,glass,5,base,false,24,1.87);
     let roof=body.map(([X,Z])=>[X,rim+7+(875.5-Z)*.435,Z]);
     meshRoof(body.map(([X,Z])=>[X,rim,Z]),roof,'#465f76',true);
     for(let i=0;i<roof.length;i++){
      let a=roof[i],b=roof[(i+1)%roof.length];
      beam(a,b,.73,'#90aabb');beam([a[0],rim,a[2]],a,.59,deep);
      let n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.8);
      for(let j=1;j<n;j++){
        let p=a.map((v,k)=>v+(b[k]-v)*j/n);
        beam([p[0],rim,p[2]],p,.26,'#20394c')
      }
      if(i<4)glow(...a,10,'#ff5639');
     }
     band(body,rim,1.05,'#aab7c2');
     for(let [X,Z] of body)glow(X,rim,Z,7,'#ff8464');
   }
   if(i===134){
     // Elliptical JW Marriott, with a recessed lobby and an extra curved parapet.
     let p=el(108.6,957.3,14.1,23.5,36),h=78.1*scale;
     let podium=resize(p,108.6,957.3,.91,.95);
     add(podium,12,glass,10,g,false,2,2.05);
     for(let i=0;i<36;i+=2){let [X,Z]=p[i];box(X,14,Z,1,12,1,'#e0d5c4');if(i%4===0)glow(X,11,Z,9,light)}
     add(p,h-16,glass,6,g+12,false,22,1.56);
     let parapet=resize(p,108.6,957.3,.93,.955);
     add(parapet,4,deep,6,g+h-4,false,1,1.73);
     band(parapet,g+h,.65,silver);
     for(let k=0;k<24;k++){
       let a=k*Math.PI/12,b=a+Math.PI/12;
       beam([108+9*Math.cos(a),g+h+.35,957+9*Math.sin(a)],[108+9*Math.cos(b),g+h+.35,957+9*Math.sin(b)],.46,ivory)
     }
     for(let dx of [-2,2])box(108+dx,g+h+.4,957,.65,.32,8,ivory);
     box(108,g+h+.42,957,4,.36,.66,ivory);
     glow(108,g+h+.61,935.2,8,'#ff3225');
   }
   if(i===143||i===144){
    let h=i===143?67:39;
    add(pts,h,ivory,2,g,true,i===143?11:7,3.6);
    for(let j of [h-7,11,h-2])band(pts,g+j,1.5,'#eee0c8');
    if(i===143){box(256,77,848,16,6,25,'#b3a089');box(255,80,848,17,.85,26,'#806f5f')}
   }
   if([127,128,129].includes(i)){
    let count=i===127?18:i===128?32:24,h=count*105.2*scale/34;
    add(pts,h,'#cebdad',7,g,false,count,3.65);
    let top=resize(pts,x,z,.85,.87);
    add(top,10.6,'#b29b8c',7,g+h,false,2,3.5);
    band(top,g+h+10.6,1.37,stone);
    let left=Math.min(...pts.map(v=>v[0]));
    for(let Z of [z-d*.39,z+d*.39]){
     add(rect(left+.52,Z,2.4,6),h*.85,deep,11,g+h*.15,false,Math.round(count*.85),2.8);
     for(let j=Math.ceil(count*.15);j<count;j++)box(left-.71,g+j*h/count,Z,1.5,.5,6.8,'#d5c9b9')
    }
   }
   if(i===130||i===182){
     add(pts,25,'#a58773',9,g,true,5,6.4);
     if(i===182){box(x,33.5,z,31,1,60,'#707c73');box(x,34,z,21,.4,38,'#627f77');for(let d of [-1,1]){box(x+10*d,34.3,z,.4,.2,36,'#dacfb6');box(x,34.3,z+18*d,20,.2,.4,'#dacfb6')}}
   }
   if([131,132,133,135,136].includes(i)){
    let n={131:7,132:6,133:4,135:7,136:4}[i];
    add(pts,n*5.4,i===133?'#ac9280':'#994f39',i===131?12:0,g,true,n,i===131?5.2:3.7);
    if(i===131)for(let z=1050;z<1089;z+=5.2)box(85.5,26,z,2.2,36,1.3,'#b87d50')
   }
   if(i===96){
     // The northern exhibition hall is mainly opaque. A clerestory crosses the roof.
     add(pts,20,'#aa7353',8,g,false,1);
     let p=[[132,487],[272,487],[272,639],[132,639]];
     add(p,10,'#c1bfb9',8,28,false,1);
     for(let j=0;j<=14;j++){
       let Z=486+11*j,y=38+.078*(Z-486)+.0009*(Z-535)**2 ;
       box(132,21+(y-21)*.5,Z,2,y-21,1.3,'#ededdf');
       if(j<14)box(131.95,27+(y-27)*.5,Z+5.5,1.2,y-27,11.2,'#b5b9b6');
     }
     for(let j=0;j<32;j++){
       let Z=486+j*4.87,y=38+.078*(Z-486)+.0009*(Z-535)**2;
       box(201,y,Z+2.3,141,1.63,5.5,'#cececa');
       for(let dx of [-1,1])box(201+dx*43,y+1,Z,1,.8,5.7,'#a2aaa9');
       if(j>2&&j<29)box(250,y+1.03,Z+2,4.25,.64,5.48,'#659c9d');
       if(j%4===0)box(201,y+.96,Z,139,.32,.32,'#a0aaa9')
     }
     for(let j=0;j<19;j++){
       const a=j*Math.PI/19,b=(j+1)*Math.PI/19;
       const arc=(X,t)=>[X,37+17*Math.sin(t),649-18*Math.cos(t)];
       let A=arc(127,a),D=arc(127,b),B=arc(273,a),E=arc(273,b);
       meshRoof([A,B],[D,E],j%4?'#73929e':'#97b3bb',false);
       beam(A,D,1.6,silver);beam(A,B,.48,'#c4d1d2');
       if(j===7||j===11)glow(...A,8,light);
     }
     add(rect(196,650,135,28),13,glass,10,26,false,2,3);
     add(rect(190,716,143,92),14,blue,10,24,false,2,3.4);
     for(let Y of [25,31.5,38])box(190,Y,716,146,1.45,95,'#c4bfb5');
     for(let z=675;z<759;z+=8.6)box(117,23,z,1.25,31,1.25,'#c5c2b4');
     for(let i=0;i<6;i++)box(210,40,689+i*12,30,3,6,'#9b9c97');
   }
   if(i===73){
     // Ford Presidential Museum. A dark, two-storey glazed wall spans the long face.
     // Approximate facade and fountain proportions from SAH Archipedia and NARA.
     const pale='#efebe0',face=z=>-189.77-.05065*(z-618);
     const contour=(z1,z2,a,b)=>[[face(z1)+a,z1],[face(z1)+b,z1],[face(z2)+b,z2],[face(z2)+a,z2]];
     add(pts,17.2,'#ccc5b4',8,g,false,1);
     band(pts,25.2,1.25,pale);
     const tri=[[-190.1,618.2],[-195.4,722.8],[-244.9,668.1]];
     const ring=(s,y)=>tri.map(([X,Z])=>[-210+(X+210)*s,y,669+(Z-669)*s]);
     meshRoof(ring(1,25.48),ring(.81,25.48),pale,false);
     meshRoof(ring(.81,25.48),ring(.79,25.7),'#737e83',false);
     meshRoof(ring(.79,25.7),ring(0,25.7),'#a7aaac',false);
     add(contour(625,715,-3,1.1),13.5,'#234455',11,9.05,false,2,1.86);
     for(let y of [9.15,15.82,22.44])band(contour(625,715,.94,1.1),y,.5,'#a2b0b1');
     add(contour(623,717,-4,1.55),2.65,pale,8,22.65,false,1);
     for(let Z=625;Z<715;Z+=7.5)box(face(Z)+1.26,15.9,Z,.38,13.45,.43,'#b6bdbc');
     add(contour(677,692,-2,8.3),1.08,'#d5cdbd',8,16.6,false,1);
     for(let Z of [677.6,691.4])box(face(Z)+7.8,12.3,Z,.82,8.6,.82,pale);
     for(let [X,Z,w,d] of [[-207,653,6,8],[-228,669,6,6],[-210,681,8,6],[-202,671,3,8]]){
       box(X,26.29,Z,w,1.13,d,'#999fa0');box(X,26.95,Z,w,.32,d,pale);
       box(X,27.26,Z,w*.65,.46,d*.73,'#657075')
     }
     const pool=contour(632,708,17.8,31.8);
     add(pool,.48,'#789fa1',8,8,false,1);
     meshRoof(pool.map(([x,z])=>[x,8.53,z]),pool.map(()=>[-167.8,8.53,670]),'#547e86',false);
     band(pool,8.6,.85,pale);
     const X=face(670)+24.8;
     for(let j=0;j<10;j++){
       const t=j*.628319;
       beam([X+1.8*Math.sin(t),8.52,670+1.8*Math.cos(t)],[X,19.8+(j%3)*.55,670],.23,'#c3e1e5')
     }
     box(-151,24,672,.53,32,.53,'#d8ddda');
     box(-156,37.65,672,9.75,5.2,.24,'#b5483c');
     for(let j=0;j<4;j++)box(-156,35.5+j*1.26,672,9.7,.49,.32,'#f9f8e9');
     box(-153.12,38.95,672,4.04,2.59,.37,'#324c75')
   }
   return true
 }
 function museum(){
   // Riverfront gallery, raised pavilion and riverwalk. Reconstructed as separate masses.
   const brick='#a56448',limestone='#d8c7ac',steel='#657780',rimColor='#ddd5be';
   const p=[[-204,921],[-191,921],[-191,911],[-158,911],[-158,920],[-145,920],[-145,983],[-151,983],[-151,1012],[-193,1012],[-193,992],[-207,992],[-207,953],[-204,953]];
   occupied.push([-176,962,31,51,p]);
   add(p,30.5,brick,12,g,false,3,6.74);band(p,38.5,1.45,limestone);
   add(rect(-191,965,27,43),36,'#995539',8,g,false,1);
   box(-191,44.4,965,27.4,.84,43.4,'#c6c6bb');
   add(rect(-172.5,956,14.3,58),8,'#aebac0',8,38.5,false,1);
   for(let dx of [-1,1]){
     let x=-172.5+dx*7.8;
     meshRoof([[x,46.6,926],[x,46.6,986]],[[-172.5,51,926],[-172.5,51,986]],'#dce1df',false);
     for(let Z=927;Z<986;Z+=6)beam([x,46.7,Z],[-172.5,51.1,Z],.38,steel)
   }
   // Smaller cylindrical volumes clustered at the north end, with metal domes.
   for(let [X,Z,r,Y] of [[-159,918,10.8,37],[-193,925,12.5,39]]){
     const p=el(X,Z,r,r,22);
     add(p,Y-g,'#b46a4d',12,g,false,3,4.83);band(p,Y,1.2,limestone);
     const ring=t=>el(X,Z,r*Math.cos(t),r*Math.cos(t),22).map(([x,z])=>[x,Y+.54+r*.72*Math.sin(t),z]);
     for(let j=0;j<7;j++)meshRoof(ring(j*Math.PI/14),ring((j+1)*Math.PI/14),'#7b888f',false);
     for(let j=0;j<9;j++){
       const a=2*Math.PI*j/9;
       beam([X+r*Math.cos(a),Y+.9,Z+r*Math.sin(a)],[X+.78*r*Math.cos(a),Y+.49*r,Z+.78*r*Math.sin(a)],.28,'#b6c1c1')
     }
   }
   for(let [X,Z,Y] of [[-195,958,44.8],[-188,977,44.8],[-166,997,38.5],[-183,999,38.5]]){
     box(X,Y+1.1,Z,9,2.2,8,'#828788');box(X,Y+2.36,Z,9.5,.34,8.5,'#ddd9ca');
     for(let dx of [-2,2])box(X+dx,Y+2.72,Z,3,.45,3,'#52606a')
   }
   add(rect(-146.5,959,10,59),29.4,'#394f59',11,g,false,3,2.68);
   for(let k=0;k<=9;k++)box(-141.4,23,929.5+k*6.54,2,30,1.44,limestone);
   for(let y of [9,17,37.2])box(-141.25,y,959,2.6,1.61,60,limestone);
   const X=bank(972,-1,-3),Z=972,N=24;
   const rim=(r,y)=>el(X,Z,r,r,N).map(([x,z])=>[x,y,z]);
   for(let dx of [-1,1])for(let dz of [-1,1])box(X+8*dx,4,Z+8*dz,2.15,9,2.15,'#858c8c');
   for(let z of [963,981]){
     add(rect(X-19,z,18,6.3),6.84,'#456579',10,17.18,false,1,1.82);
     box(X-19,17.2,z,18,.92,7.12,rimColor);box(X-19,24.2,z,18,.67,7.13,steel)
   }
   const lower=el(X,Z,14.1,14.1,N),upper=el(X,Z,15.1,15.1,N);
   add(lower,8.7,blue,11,g,false,1,2.1);add(upper,10.9,'#3c5968',10,16.7,false,1,2.2);
   for(let [a,b] of upper){
     box(a,22.1,b,.56,10.8,.56,'#bfc6bf');glow(a,22.8,b,4,light);
     beam([a,27.8,b],[X+(a-X)*.2,35.7,Z+(b-Z)*.2],.27,'#afbab9')
   }
   for(let [r,y] of [[14.2,8.45],[16.45,16.8],[15.75,27.66]])band(el(X,Z,r,r,N),y,1.36,rimColor);
   meshRoof(rim(16.8,17),rim(15,17),limestone,false);
   meshRoof(rim(16.36,27.68),rim(3.1,35.62),'#64717a',false);
   add(el(X,Z,3,3,12),2.3,steel,8,35.57,false,1);
   meshRoof(rim(3.5,37.94),rim(0,40.18),'#455967',false);
   box(X,41.1,Z,.48,4.5,.48,'#e4bd75');
   for(let j=0;j<5;j++)box(-139-j*1.4,8.38+j*.55,1003,2.2,.85,18-j*.7,['#928879','#a69f92','#c9c2ab'][j%3])
 }
 return {arch,museum};
};
