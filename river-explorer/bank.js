/* River's edge · seasonal study. All wildlife is modeled in local 3D space.
   The shared CPU depth renderer keeps this view independent of WebGL support. */
window.riverBank=(()=>{
 'use strict';
 const T=window.THREE,pi=Math.PI,{sin,cos,abs,min,max}=Math,clamp=(x,a,b)=>max(a,min(b,x));
 const $=id=>document.getElementById(id),div=$('bank'),picture=()=>document.createElement('canvas');
 const svg=name=>'<i>'+window.icons[name]+'</i>', btn=(id,label,i)=>'<button type="button" id="bk'+id+'" aria-label="'+label+'" title="'+label+'">'+svg(i)+'</button>';
 const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const info={
  heron:['Heron','Great blue heron','Watch the S-shaped neck unfold as this wading bird reaches for prey.'],
  drake:['Drake','Mallard · male','A fine white collar separates the glossy green head from a chestnut breast.'],
  hen:['Hen','Mallard · female','Mottled plumage helps this duck blend into the reeds. Look for the violet wing patch.'],
  muskrat:['Muskrat','Muskrat','Look for a long, narrow tail trailing behind a low, rounded back.'],
  young:['Ducklings','Mallard ducklings','Downy young follow the female to sheltered water near the bank.']
 };
 let t=0,month,quarter,seed=711,focus='',young=false,active=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647),pick=arr=>arr[Math.floor(rand()*arr.length)];
 const mats=new Map(),sphere=new T.SphereGeometry(1,14,10),low=new T.SphereGeometry(1,8,6);
 const add=(p,x)=>{p.add(x);return x};
 function group(p,x=0,y=0,z=0){
   const o=new T.Group();if(p)p.add(o);o.position.set(x,y,z);return o
 }
 function mat(col){
   if(col.isMaterial)return col;
   if(!mats.has(col))mats.set(col,new T.MeshPhongMaterial({color:col,side:T.DoubleSide}));
   return mats.get(col)
 }
 function shape(p,geo,color,x=0,y=0,z=0){
   const o=add(p,new T.Mesh(geo,mat(color)));o.position.set(x,y,z);return o
 }
 function oval(p,color,x,y,z,a,b,d,twist=0,lean=0,geo=sphere){
   const o=shape(p,geo,color,x,y,z);o.scale.set(a,b,d);o.rotation.set(0,lean,twist,'YXZ');return o
 }
 function geom(pos,idx,uv){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
   if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
 }
 // Hull profiles are [longitudinal station, centre height, vertical radius, breadth].
 function hull(p,c,rows,n=18){
   let v=[],f=[],uv=[],a=rows[0][0],width=rows.at(-1)[0]-a;
   rows.forEach(([x,y,h,w],i)=>{
     for(let k=0;k<n;k++){
       const th=k*2*pi/n,j=i*n+k,m=i*n+(k+1)%n;
       v.push(x,y+cos(th)*h,sin(th)*w);uv.push((x-a)/width,(1+cos(th))*.5);
       if(i)f.push(j-n,m-n,j,j,m-n,m)
     }
   });
   return shape(p,geom(v,f,uv),c)
 }
 const V=(...v)=>new T.Vector3(...v);
 // Tapered curved appendages, with a continuous radial frame along the path.
 function reed(p,c,rows,n=8,steps=rows.length-1,slim=1){
   let vs=[],fs=[],curve=new T.CatmullRomCurve3(rows.map(r=>V(...r.slice(0,3)))),side=V(0,0,1);
   if(abs(curve.getTangent(0).z)>.94)side.set(0,1,0);
   for(let i=0;i<=steps;i++){
     const k=i/steps,s=k*(rows.length-1),j=min(Math.floor(s),rows.length-2);
     const r=rows[j][3]*(1-s+j)+rows[j+1][3]*(s-j),q=curve.getPoint(k),u=curve.getTangent(k),v=side.clone().cross(u).normalize();
     side=u.clone().cross(v).normalize();
     for(let a=0;a<n;a++){
       const b=2*pi*a/n,h=i*n+a,m=i*n+(a+1)%n,pt=q.clone().addScaledVector(v,r*cos(b)).addScaledVector(side,slim*r*sin(b));
       vs.push(pt.x,pt.y,pt.z);if(i)fs.push(h-n,m-n,h,h,m-n,m)
     }
   }
   return shape(p,geom(vs,fs),c)
 }
 function skin(colors,kind){
   colors=colors.map(x=>'#'+x.toString(16).padStart(6,'0'));
   const a=picture();a.width=512;a.height=256;
   const g=a.getContext('2d');g.fillStyle=colors[0];g.fillRect(0,0,512,256);
   if(kind==='quill'){
     g.globalAlpha=.62;for(let r=-1;r<12;r++)for(let i=-1;i<16;i++){
       const x=i*37+(r%2)*18,y=r*26;
       g.fillStyle=colors[1];g.beginPath();g.ellipse(x,y,31,17,-.24,0,2*pi);g.fill();
       g.fillStyle=pick(colors.slice(2));g.beginPath();g.ellipse(x+3,y-1,29,14,-.24,0,2*pi);g.fill();
       g.fillStyle=colors[1];g.fillRect(x-18,y,26,1)
     }
   }
   for(let i=0;i<(kind==='down'?8000:3900);i++){
     const x=rand()*512,y=rand()*256,l=kind==='down'?2+rand()*11:6+rand()*25;
     g.globalAlpha=.12+rand()*.46;g.strokeStyle=pick(colors);g.lineWidth=.7+rand()*1.4;g.beginPath();g.moveTo(x,y);
     g.lineTo(x-l,y+(.17+sin(y*.022)*.15+rand()*.22)*l);g.stroke()
   }
   g.globalAlpha=1;
   const shade=g.createLinearGradient(0,0,0,256);shade.addColorStop(0,'#fff5db22');shade.addColorStop(.51,'#fff9dd00');shade.addColorStop(1,'#170a0788');g.fillStyle=shade;g.fillRect(0,0,512,256);
   return new T.MeshPhongMaterial({map:new T.CanvasTexture(a),side:T.DoubleSide})
 }
 function eyes(head,x,y,z,r,c){
   for(let s of [-1,1]){
     oval(head,0x251a13,x,y,z*s,r*1.19,r*1.16,r*.51);
     oval(head,c,x,y,(z+r*.16)*s,r,r,r*.54);
     oval(head,0x100f12,x+r*.12,y,(z+.47*r)*s,r*.61,r*.73,r*.45);
     oval(head,0xfffce6,x+r*.16,y+r*.36,(z+.84*r)*s,r*.208,r*.21,r*.16)
   }
 }
 function mallard(type){
   const p=group(),male=type==='drake',baby=type==='young';
   const ivory=0xffefd1,tail=male?0x273338:0x5d3922;
   const breast=male?0x813b24:baby?0xfac466:0xb28047;
   const body=skin(male?[0x9e9da0,0xb8b7b1,0x716b63,0x939388]:baby?[0xc58d49,0x825437,0xedc270,0xd0a35f]:[0x9d6536,0xc6a06e,0x482e1f,0x744227,0x5c3928],baby?'down':'quill');
   hull(p,body,[[-.602,.187,.002,.002],[-.515,.169,.044,.087],[-.398,.14,.106,.157],[-.28,.121,.152,.213],[-.115,.123,.188,.25],[.112,.129,.196,.252],[.244,.136,.181,.22],[.366,.144,.144,.173],[.432,.152,.095,.113],[.451,.162,.002,.002]]);
   oval(p,male?breast:body,.298,.177,0,.192,.18,.207,.28);
   if(!baby){
     for(let s of [-1,1]){
       for(let j=0;j<6;j++)oval(p,j%2?tail:0xdaccb8,-.475+j*.015,.166,s*(.02+j*.019),.175,.018,.032,-.19,s*j*.04,low);
       oval(p,body,-.116,.19,.159*s,.356,.125,.089,.006,.022*s);
       for(let j=0;j<7;j++){
         const top=.294-.014*j;
         oval(p,pick(male?[0x7f7767,0x928470,0x71695f]:[0x6d482d,0x976741,0x795134]),-.231+.023*j,top,s*(.106+.018*j),.213,.023,.041,.107-j*.015,-.106*s,low)
       }
       for(let j=0;j<4;j++)oval(p,[ivory,0x15172b,0x304192,ivory][j],-.206,.213-j*.017,s*(.242+.004*j),.12,j===2?.017:.008,.009,.058,-.167*s);
     }
     if(male)for(let s of [-1,1])reed(p,0x112224,[[-.393,.228,s*.023,.032],[-.486,.244,s*.029,.027],[-.554,.295,s*.03,.018],[-.516,.322,s*.024,.011],[-.485,.307,s*.02,.001]],7,12)
   }
   const head=group(p,.304,.232,0),face=male?0x0e5c46:baby?0xffd464:0xb98751,bill=male?0xf8b72b:baby?0x514037:0xdd7a25;
   oval(head,breast,.008,.014,0,.133,.136,.141);
   oval(head,face,.014,.135,0,.119,.158,.122);
   if(male)oval(head,ivory,.015,.102,0,.126,.032,.132,-.12);
   if(baby){oval(p,0x6b4725,-.077,.27,0,.312,.065,.16,-.03);oval(head,0xedc57c,.004,.164,0,.131,.123,.126)}
   const cap=skin(male?[0x0b5646,0x28735c,0x063033,0x056f54]:[face,0xe6c87e,0x91653c,0x75492e],'down');
   hull(head,cap,[[-.139,.267,.001,.001],[-.116,.269,.084,.076],[-.076,.268,.128,.118],[-.01,.268,.151,.151],[.073,.272,.144,.151],[.138,.256,.104,.121],[.18,.227,.058,.073],[.2,.22,.001,.001]]);
   if(!male){
     oval(head,0x775032,.005,.367,0,.142,.057,.112,-.08);
     for(let s of [-1,1]){
       reed(head,0x573821,[[-.107,.27,s*.076,.004],[-.044,.276,s*.141,.019],[.054,.281,s*.151,.015],[.124,.263,s*.122,.007],[.164,.249,s*.083,.003]],5,10);
       reed(head,0xf5cd8a,[[-.072,.323,.101*s,.005],[.04,.324,.141*s,.012],[.131,.289,.111*s,.005]],6,8);
       if(baby)oval(head,0x3d210e,-.054,.219,.131*s,.021,.015,.013)
     }
   }
   eyes(head,.083,.277,.145,.022,male?0x552d12:0x2e2119);
   hull(head,bill,[[.115,.214,.035,.064],[.157,.215,.052,.079],[.215,.204,.032,.073],[.312,.188,.021,.085],[.358,.191,.012,.05],[.37,.19,.001,.002]]);
   oval(head,0x483317,.357,.196,0,.018,.007,.028);
   for(let s of [-1,1]){
     oval(head,0x331f12,.25,.187,.073*s,.099,.004,.009,-.03);
     oval(head,0x523717,.208,.231,.046*s,.015,.004,.006,-.03);
     if(!male&&!baby)oval(head,0x524338,.266,.22,.023*s,.063,.008,.021,-.148)
   }
   p.userData.move=(v)=>{head.rotation.y=.28*sin(v*.93)+.19*sin(v*.41);head.rotation.z=.055*sin(2.96*v)-.37*max(0,cos(.67*v))**15};
   return p
 }

function heron(){
   const p=group(),dark=0x213442,pearl=0xf3e5c8,slate=skin([0x6e899a,0x889cac,0x4e687d,0x637c89,0x83919c],'quill');
   for(let s of [-1,1]){
     const a=-.13+.113*s,b=.046+.05*s;
     reed(p,0x6d6339,[[a-.036,-.035,s*.083,.018],[a,.123,s*.073,.016],[a+.061,.39,s*.076,.018],[b,.675,s*.084,.028],[b+.04,.833,s*.09,.046]],9);
     oval(p,0xb56431,b+.02,.694,s*.088,.068,.121,.061,-.12);
     oval(p,0x817147,a+.061,.39,s*.076,.027,.032,.029)
   }
   hull(p,slate,[[-.67,.739,.003,.006],[-.513,.779,.095,.133],[-.374,.801,.178,.186],[-.21,.827,.247,.231],[-.025,.854,.283,.265],[.18,.882,.273,.246],[.328,.913,.204,.195],[.401,.945,.137,.126],[.448,.986,.003,.006]]);
   for(let s of [-1,1]){
     oval(p,slate,-.089,.895,s*.176,.422,.214,.104,.28);
     for(let i=0;i<10;i++){
       const x=-.409+i*.035,y=.827+i*.019,z=s*(.126+i*.015);
       oval(p,pick([0x586d80,0x344652,0x687e8a,0x748695]),x,y,z,.314-i*.011,.038,.046,.265,-s*.145,low)
     }
     oval(p,slate,.027,.955,s*.236,.264,.12,.073,.28,-s*.056);
     for(let i=0;i<7;i++){
       const x=.29+.08*rand(),z=(.13+rand()*.036)*s;
       reed(p,i%3?pearl:dark,[[.24,.99,z,.017],[x,.825,z*1.1,.022],[x-.025,.737-rand()*.136,z*.77,.001]],5,5)
     }
   }
   const neck=group(p,.258,.962,0);
   const line=[[.002,-.062,0,.155],[.082,.149,0,.119],[.122,.284,0,.091],[.013,.423,0,.079],[-.083,.581,0,.071],[-.065,.705,0,.067],[.034,.797,0,.065],[.135,.84,0,.065]];
   reed(neck,0xb59b7c,line,18,42,.88);
   for(let s of [-1,0,1]){
     const band=line.map(([x,y,z,r],i)=>[x+r*(s?.768:.894),y-.009,z+s*.506*r,r*(s?.181:.323)]);
     reed(neck,s?dark:pearl,band.slice(0,-1),7,26)
   }
   const head=group(neck,.117,.844,0);
   for(let j=0;j<14;j++){
     const s=(j%2?1:-1),z=.058+rand()*.064;
     reed(neck,j%3?pearl:0x39495c,[[.024,.076,z*s*.728,.006],[.104,-.038,z*s,.022],[.116,-.121,z*s,.013],[.058,-.194-rand()*.12,z*s,.001]],5,7)
   }
   oval(head,0xe5dac3,.047,.014,0,.193,.098,.096,.027);
   oval(head,0xfff9e7,.05,.074,0,.137,.055,.078,-.041);
   for(let s of [-1,1]){
     reed(head,dark,[[.142,.045,.073*s,.001],[.003,.072,.075*s,.03],[-.113,.06,.055*s,.027],[-.216,.023,.021*s,.014],[-.303,-.046,.019*s,.003]],9,17);
     oval(head,0xc1bd79,.15,.014,.061*s,.059,.023,.019,.12)
   }
   eyes(head,.098,.026,.093,.025,0xffdf63);
   hull(head,0xdda442,[[.15,.017,.042,.046],[.264,.022,.033,.032],[.47,.025,.017,.018],[.59,.023,.001,.001]]);
   hull(head,0xe5aa56,[[.142,-.014,.041,.041],[.208,-.026,.026,.036],[.466,.006,.014,.012],[.59,.023,.001,.001]]);
   for(let s of [-1,1])reed(head,0x603e21,[[.136,-.019,s*.067,.006],[.263,-.013,s*.031,.003],[.564,.02,0,.001]],6);
   p.userData.move=v=>{
     const hunt=max(0,sin(v*.47))**18;
     neck.rotation.z=-.079-.062*sin(.61*v)-.62*hunt;
     head.rotation.y=.245*cos(.7*v)+.161*sin(.47*v);
     head.rotation.z=-.127+.054*sin(.9*v)-.07*hunt
   };
   return p
 }
 function muskrat(){
   const p=group(),fur=skin([0x583321,0x94522a,0x2d1a13,0x9a744a,0x593526,0x362319],'down');
   hull(p,fur,[[-.517,.003,.002,.004],[-.48,.022,.066,.083],[-.39,.058,.11,.152],[-.28,.073,.139,.186],[-.092,.067,.135,.194],[.054,.049,.11,.154],[.207,.035,.096,.104],[.28,.026,.004,.005]]);
   const tail=group(p,-.458,.005,0);
   const tail1=reed(tail,0x704734,[[0,0,0,.036],[-.14,.003,-.057,.027],[-.242,0,-.108,.023],[-.38,.005,-.135,.021],[-.535,.004,-.098,.016],[-.704,.005,-.046,.012],[-.859,.003,-.09,.001]],8,30,.63);
   const orig=tail1.geometry.attributes.position.array.slice();
   const head=group(p,.128,.021,0);
   hull(head,fur,[[-.121,.024,.001,.001],[-.06,.051,.11,.13],[.08,.077,.139,.147],[.169,.086,.124,.135],[.246,.067,.094,.093],[.318,.047,.055,.064],[.351,.035,.035,.042],[.372,.033,.001,.001]]);
   for(let s of [-1,1]){
     oval(head,0x38221c,.038,.17,s*.121,.051,.055,.031,-.36,.315*s);
     oval(head,0x986047,.041,.172,s*.139,.034,.034,.014,-.26,.33*s);
     oval(head,0x977353,.29,.037,s*.045,.069,.059,.052,-.284);
     for(let j=0;j<9;j++){
       let z=s*(.141+rand()*.139),x=.162+rand()*.308;
       reed(head,j%2?0xeee5cd:0xbfa181,[[.289,.063,s*.09,.0019],[(x+.294)*.5,.078+rand()*.03,.72*z,.0013],[x,rand()*.162,z,.00048]],4,5)
     }
   }
   oval(head,0x261815,.345,.072,0,.033,.023,.043,-.244);
   eyes(head,.185,.123,.127,.021,0x483123);
   p.userData.move=v=>{
     head.rotation.y=.164*sin(v*1.13);head.rotation.z=.046*sin(v*2.17);
     const a=tail1.geometry.attributes.position;
     for(let j=0;j<a.count;j++){let x=orig[j*3];a.array[j*3+2]=orig[j*3+2]+.139*x*sin(v*2.29+x*7.01)}
     a.needsUpdate=true
   };
   return p
 }
 // Each month changes the bank, the height of the vegetation and the brood.
 const palettes=[
   ['#b9d8e2','#92b8be','#335863','#b3b7b8','#f8f0dc',0x987344,0xc4a97c,0x77613f,0xb7bfce],
   ['#e3e6cc','#89b9aa','#2b6566','#88a870','#cddc81',0xb9c74b,0x7d9529,0x4e762b,0x908252],
   ['#bddbd6','#7ba79b','#265458','#508572','#94b167',0xa8ac3b,0x60782e,0x405828,0x807044],
   ['#ebd9b3','#92ada5','#3d5e5a','#95633f','#e3a83f',0xd69530,0x9a5f20,0x7c742b,0x9d7344]
 ];
 function makeShore(){
   seed=3129;
   const p=group(),winter=quarter===0,rockColors=[0x8b847a,0x6b665c,0x92897e,0x8b816e,0x6a6558],pal=palettes[quarter];
   function stone(x,y,z,size,snow){
     const g=low.clone(),attr=g.attributes.position;
     let a=size*(.78+.27*rand()),b=size*(.38+.42*rand()),d=size*(.68+rand()*.23);
     for(let i=0;i<attr.count;i++){
       const k=i*3,v=attr.array;
       let x=v[k],h=v[k+1],z=v[k+2],r=1+.16*sin(x*3.26+cos(z*3)+size*7+h*9.51);
       v[k]=x*r+h*.21;v[k+1]=min(.76,h*r);v[k+2]=z*r
     }
     g.computeVertexNormals();
     const o=oval(p,pick(rockColors),x,y,z,a,b,d,.26*(rand()-.5),rand()*2,g);
     if(snow&&winter)oval(p,0xf7f9f3,x,y+b*.558,z,.767*a,.307*b,.767*d,o.rotation.z,o.rotation.y,g)
   }
   const bank=x=>-3.31+.353*cos(2.5*x)+.36*sin(x*1.26);
   for(let i=0;i<55;i++){
      const x=(i-27)*.46,z=bank(x);
      oval(p,pal[8],x,-.14,z-1.98,1.2,.367+rand()*.25,2.35,.046*sin(3*i),0,low);
      for(let j=0;j<4;j++)stone(x-.24+rand()*.44,.041,z+.012+rand()*.44,.052+.242*rand(),true)
   }
   for(let i=0;i<4;i++){
      let x=1.36+i*.42,z=-2+.18*i;
      stone(x,0,z,.257+rand()*.297,true)
   }
   const trunk=reed(p,0x6a4a31,[[-4.26,.107,-1.28,.21],[-3.56,.097,-1.447,.19],[-2.74,.14,-1.828,.163],[-2.313,.115,-2.093,.132],[-1.97,.123,-2.263,.139]],9);
   const end=shape(p,new T.CircleGeometry(.132,16),0x987458,-1.952,.123,-2.267);end.rotation.y=2.048;
   oval(p,0x62482f,-4.253,.117,-1.27,.046,.189,.209,0,.261);
   oval(p,0x735536,-1.97,.123,-2.263,.091,.136,.132,0,.379);
   reed(p,0x5f4027,[[-2.612,.169,-1.915,.074],[-2.421,.39,-1.95,.047],[-2.27,.51,-1.947,.025],[-2.14,.573,-1.936,.012]],7);
   for(let j=0;j<6;j++)reed(p,winter&&j<5?0xf5f6f2:pick([0x372419,0x926039]),[[-4.27,.234,-1.22+j*.023,.019],[-3.56,.239,-1.386+j*.024,.024],[-2.74,.222,-1.76+j*.013,.018],[-2.31,.224,-2+j*.012,.016],[-1.97,.218,-2.163+j*.011,.012]],6);
   for(let i=0;i<44;i++)stone(-3.67+rand()*1.79,.018,-1.19+rand()*.64,.054+.25*rand(),true);
   // Gather reeds into one indexed mesh so each patch costs a single draw.
   for(let c=5;c<=7;c++){
     let vs=[],fs=[];
     for(let i=0;i<113;i++){
       let x=(rand()-.5)*17,z=bank(x)+.218-rand()*.92;
       if(i%4===0){x=2.472+rand()*.94;z=-1.51+rand()*.3}
       if(i%13===0){x=-2.373-rand()*.847;z=-.833+rand()*.47}
       const len=(winter?.394:1.04)*(.3+rand()*.98);
       if(i%5===0){
         let h=max(.716,len*1.35),q=rand()*.31-.155;
         reed(p,pal[c],[[x,-.033,z,.012],[x+q*.356,h*.65,z,.014],[x+q,h,z,.012]],5);
         oval(p,0x4c2b1c,x+q*.91,h-.096,z,.031,.123,.032,-q*1.64,0,low);
       }
       for(let b=0;b<7;b++){
         const d=rand()*.74-.37,dx=rand()*.31-.156,q=rand()*.39-.194,h=len*(.41+.67*rand()),w=.008+.023*rand(),k=vs.length/3;
         vs.push(x+dx-w,-.07,z,x+dx+w,-.07,z,x+dx+d*.33-w*.66,h*.699,z+q*.47,x+dx+d*.33+w*.66,h*.699,z+q*.47,x+dx+d,h,z+q);
         fs.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
       }
     }
     shape(p,geom(vs,fs),pal[c])
   }
   p.updateMatrixWorld(true);return p
 }
let canvas,ctx,back,critters,bank,mirror,animals,land,reflect,cam,refCam,models,shore;
 const ray=new T.Raycaster(),v=V(),view=new T.Matrix4(),proj=(x,y,z)=>{v.set(x,y,z).applyMatrix4(view);return [(v.x*.5+.5)*W,(.5-v.y*.5)*H]};
 let W,H,stageKey='',yaw=0,tilt=0,zoom=1,stageDepth,frameId,last,lean,camY,fill,manual;
 const labels=Object.keys(info),eye=V();
 function place(){
   const k=clamp((cam.aspect-.49)/1.24,0,1);
   models.forEach((o,i)=>{
      const key=o.userData.key;
      o.visible=key!=='young'||young;
      if(focus&&(focus!==key||i>4))o.visible=false;
      const right=key==='heron'||key==='hen'||key==='young';
      const sc=(.706+k*.361)*(key==='young'? .422:key==='heron'?1.007:key==='muskrat'?.985:1.139);
      let x=0,z=0,dx=0,phase=.469*t+i*1.7;
      if(i===0){x=-.394-.714*k;z=-1.679}
      if(i===1){x=.309+k*1.469;z=-.473}
      if(i===2){x=young?.168-.037*k:-.298-.754*k;z=1.089+.064*k}
      if(i===3){x=.074+1.003*k;z=1.82}
      if(i>3){
       x=[-.654,-.514,-.43][i-4]+[-1.18,-.938,-.573][i-4]*k;
       z=[.79,1.351,.398][i-4]+[.124,.156,.189][i-4]*k
      }
      o.userData.station=[x,z];
      const swim=i!==0,mus=i===3;
      if(swim){dx=(focus?.034:.03+k*.141)*sin(phase);z+=(focus?.017:.064)*cos(phase)}
      o.position.set(x+dx,swim?.008*cos(t*2.16+i):0,z);
      o.scale.setScalar(sc);
      o.rotation.y=(right?0:pi)+(swim?.176*cos(phase):-.089);
      o.rotation.z=swim?.018*sin(t*1.732+i):0;
      o.userData.move(t*(mus?1.37:1)+i*2);o.updateMatrixWorld(true)
   });
   const selected=focus&&models.find(o=>o.userData.key===focus);
   if(selected){
     const [x,z]=selected.userData.station,sc=selected.scale.x;
     const [cx,cy,h,w]=({heron:[.076,.872,2.74,2.084],drake:[.021,.321,1.16,1.69],hen:[.021,.321,1.16,1.69],muskrat:[-.389,.115,.777,2.211],young:[0,.291,1.164,1.699]})[focus];
     eye.set(x+(selected.rotation.y>2?-cx:cx)*sc,cy*sc,z);
     fill=max(h*sc,w*sc/cam.aspect);
   }else{
     eye.set(0,.319,0);fill=max(3.827+k*.63,2.09/cam.aspect)
   }
   const d=fill/(2*Math.tan(cam.fov*pi/360)*zoom);
   lean=clamp(tilt+(focus==='heron'?.163:focus?.221:.402-.099*k),.085,.816);
   const flat=d*cos(lean);
   camY=eye.y+d*sin(lean);
   cam.position.set(eye.x+flat*sin(yaw),camY,eye.z+flat*cos(yaw));
   cam.lookAt(eye);cam.updateMatrixWorld(true);view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   refCam.position.copy(cam.position);refCam.position.y*=-1;refCam.lookAt(eye.x,-eye.y,eye.z);refCam.updateMatrixWorld(true)
 }
 // A depth plane clips each submerged model precisely at the water line.
 function backdrop(){
   const c=back.getContext('2d'),pal=palettes[quarter],winter=quarter===0;
   seed=361;let hue=c.createLinearGradient(0,0,0,H);
   hue.addColorStop(0,pal[0]);hue.addColorStop(.38,pal[1]);hue.addColorStop(1,pal[2]);c.fillStyle=hue;c.fillRect(0,0,W,H);
   const tangent=Math.tan(cam.fov*pi/360);
   let plane=new Float32Array(W*H);
   for(let j=0;j<H;j++){
     const q=(sin(lean)-cos(lean)*tangent*(1-2*(j+.5)/H))/camY;
     plane.fill(max(0,q),j*W,(j+1)*W)
   }
   // Distant woodland is a painted horizon beyond the modeled shoreline.
   const y=min(H,H*(.5-.5*(Math.tan(lean)-camY/13)/tangent));
   if(y>0){
     const old=c.globalAlpha;c.save();c.beginPath();c.rect(0,0,W,y);c.clip();
     for(let i=0;i<80;i++){
       let x=rand()*W,yy=y-.13*H*rand()-.111*H,h=.136*H+.26*H*rand();
       c.globalAlpha=.154+rand()*.158;c.fillStyle=pick([pal[3],pal[4],pal[2]]);
       c.beginPath();c.ellipse(x,yy-h*.41,.056*H+h*.18,h*.61,0,0,pi*2);c.fill()
     }
     for(let i=0;i<(winter?77:36);i++){
       let x=W*rand(),h=(.25+rand()*.37)*H,shift=rand()*.24-.12;
       c.strokeStyle=winter?'#6b6872':'#433e2c';c.globalAlpha=.14+rand()*.23;
       c.lineWidth=.004*H+.009*H*rand();c.beginPath();c.moveTo(x,y);c.lineTo(x+shift*h,y-h);c.stroke();
       for(let j=0;j<11;j++){
         let a=rand()*.9,d=(rand()-.5)*.53;
         c.lineWidth=1+rand()*.003*H;c.beginPath();c.moveTo(x+shift*h*a,y-h*a);c.lineTo(x+(shift*a+d)*h,y-h*(a+.29));c.stroke()
       }
     }
     c.globalAlpha=old;
     if(!winter){
       for(let n=0;n<51;n++){
         const x=rand()*W,a=y-H*rand()*.481;
         for(let j=0;j<72;j++){
           c.fillStyle=pick([pal[3],pal[4],pal[2],pal[4]]);c.globalAlpha=.21+rand()*.27;
           c.beginPath();c.ellipse(x+(rand()-.5)*.114*H,a+(rand()-.5)*.09*H,rand()*.019*H+.42,.006*H+rand()*.013*H,rand()*3.14,0,2*pi);c.fill()
         }
       }
     }
     c.restore();
     let mist=c.createLinearGradient(0,0,0,y);
     mist.addColorStop(0,pal[0]+'20');mist.addColorStop(.79,pal[1]+'ab');mist.addColorStop(1,pal[1]);
     c.fillStyle=mist;c.fillRect(0,0,W,y)
   }
   for(let i=0;i<3800;i++){
     c.fillStyle=pick(['#eafaf428','#eafaf41a','#0a34431a','#0e403612']);
     c.fillRect(rand()*W,rand()*H,rand()*W*.048,.24+rand()*H*.003)
   }
   const wash=c.createRadialGradient(.29*W,0,0,.29*W,0,H*.88);
   wash.addColorStop(0,'#fff3c96a');wash.addColorStop(1,'#ffedaf00');c.fillStyle=wash;c.fillRect(0,0,W,H);
   if(!focus||(focus==='heron'&&abs(yaw)<1.46)){
     stageDepth=land.render(shore,cam,plane);
     c.save();c.globalAlpha=.269;
     reflect.render(shore,refCam);
     reflectWater(c,0);c.restore();
     c.drawImage(bank,0,0)
   }else stageDepth=plane
 }
 function reflectWater(c,k){
   let h=max(2,Math.round(H/270)),ww=mirror.width,hh=mirror.height;
   for(let j=0;j<H;j+=h){
      let dx=(sin(.68*j+k*2.62)+sin(.183*j+k*.65)+sin(.244*j-k*2.03))*.004*W;
      let y=hh-(j+h)*hh/H+2.5*sin(.464*j+k*1.91)+1.25*cos(.75*j+k*1.88);
      c.drawImage(mirror,0,y,ww,h*hh/H,dx,j,W,h)
   }
 }
 const waterLine=(c,o,x,z,r,a,offset=0)=>{
   const d=o.rotation.y;
   c.beginPath();
   for(let j=0;j<=48;j++){
     let u=j*pi/24,x1=r*cos(u)+offset,z1=r*(.654+.019*sin(14*u+t*.664))*sin(u);
     let [px,py]=proj(x+cos(d)*x1+sin(d)*z1,0,z+cos(d)*z1-sin(d)*x1);
     if(!j)c.moveTo(px,py);else c.lineTo(px,py)
   }
   c.strokeStyle='rgba(247,252,227,'+a+')';c.lineWidth=H*.002;c.stroke()
 };
 function draw(){
   place();
   const key=[month,focus,W,H,...cam.matrixWorld.elements.map(n=>Math.round(n*500))].join();
   if(stageKey!==key){backdrop();stageKey=key}
   ctx.drawImage(back,0,0);
   reflect.render(models,refCam);
   ctx.globalAlpha=.385;reflectWater(ctx,t);ctx.globalAlpha=1;
   for(let o of models){
     if(!o.visible)continue;
     const x=o.position.x,z=o.position.z,s=o.scale.x,d=o.rotation.y;
     const tall=o.userData.key==='heron',r=tall?.203:o.userData.key==='muskrat'?.314:.427;
     let [x1,y1]=proj(x,0,z),size=H/Math.max(1,cam.position.distanceTo(o.position))*1.9*r*s;
     ctx.fillStyle='#0629355e';ctx.beginPath();ctx.ellipse(x1,y1,size*1.29,size*(.023+.53*sin(lean)),0,0,2*pi);ctx.fill();
     for(let j=0;j<3;j++){
       const v=(t*.407+j/3)%1;
       waterLine(ctx,o,x,z,s*r*(1.02+v*.76),(.613-v*.58),tall?0:-v*.25*s)
     }
     if(!tall)for(let h of [-1,1]){
       for(let j=0;j<3;j++){
         const a=.176*sin(t*2.381+j*.69);
         ctx.beginPath();
         for(let i=0;i<12;i++){
           const l=i/11,X=s*(.267-1.471*l),Z=h*s*(.076+.439*Math.sqrt(l)+.044*j+l*a*.62);
           const [px,py]=proj(x+cos(d)*X+sin(d)*Z,0,z+cos(d)*Z-sin(d)*X);
           if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py)
         }
         ctx.lineWidth=(.002-.0004*j)*H;ctx.strokeStyle='rgba(232,253,249,'+(.281-j*.07)+')';ctx.stroke()
       }
     }
   }
   seed=2016;
   for(let i=0;i<578;i++){
      const x=rand()*W,y=(.328+rand()*.671)*H,f=rand()*.87+.25;
      ctx.fillStyle=i%3?'#f7f6d8':'#122b36';ctx.globalAlpha=(.038+.207*(1+sin(i+t*f*2.73))**2)*.66;
      ctx.fillRect(x+.015*W*cos(t*.471+i),y+.002*H*sin(t*1.72+i*.33),W*.017*rand()+.61,f*H*.0022)
   }
   ctx.globalAlpha=1;
   animals.render(models,cam,stageDepth);ctx.drawImage(critters,0,0)
 }
function resize(){
   if(!active)return;
   const box=canvas.getBoundingClientRect(),w=Math.max(1,box.width),h=Math.max(1,box.height);
   const ratio=min(window.devicePixelRatio||1,1.72,Math.sqrt(1070000/w/h));
   W=max(1,Math.round(w*ratio));H=max(1,Math.round(h*ratio));
   for(const sheet of [canvas,back,bank,critters]){sheet.width=W;sheet.height=H}
   mirror.width=Math.ceil(W*.418);mirror.height=Math.ceil(H*.418);
   cam.aspect=refCam.aspect=W/H;cam.updateProjectionMatrix();refCam.updateProjectionMatrix();
   stageKey='';draw()
 }
 function clock(){
   $('bkPlay').innerHTML=svg(paused?'Play':'Pause');
   $('bkPlay').title=paused?'Play':'Pause';
   $('bkPlay').setAttribute('aria-label',paused?'Play wildlife animation':'Pause wildlife animation')
 }
 function tick(now){
   if(!active||paused)return;
   frameId=requestAnimationFrame(tick);
   if(document.hidden||now-last<46)return;
   t+=min(.142,(now-last)*.001);last=now;draw()
 }
 function play(){
   paused=!paused;clock();cancelAnimationFrame(frameId);if(!paused){last=performance.now();frameId=requestAnimationFrame(tick)}
 }
 function choose(id='',rerender=true){
   focus=(!young&&id==='young')?'':id;
   zoom=1;yaw=tilt=0;
   for(let k of labels)$('bk'+k).setAttribute('aria-pressed',String(k===focus));
   const label=$('bkNote');
   label.hidden=!focus;
   if(focus){
     const item=info[focus];
     label.innerHTML='<b>'+item[1]+'</b><span>'+item[2]+'</span>'
   }
   $('bkHome').disabled=!focus;
   if(rerender)draw()
 }
 function controls(){
   const points=new Map();let base,span=0,moved=false;
   const distance=()=>{const [u,v]=[...points.values()];return Math.hypot(u[0]-v[0],u[1]-v[1])};
   function nudge(change=1,turn=0,rise=0){
     yaw=clamp(yaw+turn,focus?-pi:-.682,focus?pi:.682);tilt=clamp(tilt+rise,-.162,.413);zoom=clamp(zoom*change,.77,2.81);
     $('bkHome').disabled=false;
     if(!manual)manual=requestAnimationFrame(()=>{manual=0;if(active)draw()})
   }
   canvas.onpointerdown=e=>{
     points.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);
     if(points.size>1){moved=true;span=distance();return}
     base=[e.clientX,e.clientY];moved=false
   };
   canvas.onpointermove=e=>{
     if(!points.has(e.pointerId))return;
     points.set(e.pointerId,[e.clientX,e.clientY]);
     if(points.size>1){const next=distance();if(span>3)nudge(next/span);span=next;return}
     if(!base)return;
     const dx=e.clientX-base[0],dy=e.clientY-base[1];if(!moved&&Math.hypot(dx,dy)<4)return;
     moved=true;base=[e.clientX,e.clientY];nudge(1,-dx*(focus?.008:.004),dy*.004)
   };
   canvas.onpointercancel=e=>{points.delete(e.pointerId);base=null};
   canvas.onpointerup=e=>{
     points.delete(e.pointerId);base=null;if(moved)return;
     let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
     ray.setFromCamera(new T.Vector2(x*2-1,1-2*y),cam);
     let target=ray.intersectObjects(models.filter(m=>m.visible),true)[0]?.object;
     while(target&&!target.userData.key)target=target.parent;
     const id=target?.userData.key||'';
     choose(focus===id?'':id)
   };
   canvas.onwheel=e=>{e.preventDefault();nudge(Math.exp(-.0016*e.deltaY))};
   canvas.onkeydown=e=>{
     if(e.key==='Home'||e.key==='Escape')choose();
     else if(e.key==='ArrowLeft'||e.key==='ArrowRight')nudge(1,e.key==='ArrowLeft'?.123:-.123);
     else if(e.key==='ArrowUp'||e.key==='ArrowDown')nudge(1,0,e.key==='ArrowUp'?.069:-.069);
     else if(e.key==='+'||e.key==='=')nudge(1.21);else if(e.key==='-')nudge(.826);else if(e.key===' ')play();else return;
     e.preventDefault()
   };
   $('bkHome').onclick=()=>choose();$('bkPlay').onclick=play;
   $('bkMinus').onclick=()=>nudge(.8);$('bkPlus').onclick=()=>nudge(1.25);
   $('bkPrev').onclick=()=>change(month===1?12:month-1);
   $('bkNext').onclick=()=>change(month===12?1:month+1);
   $('bkMonth').onchange=e=>change(+e.target.value);
   for(let k of labels)$('bk'+k).onclick=()=>choose(k===focus?'':k);
   addEventListener('resize',resize);
   if(window.ResizeObserver)new ResizeObserver(()=>{if(active&&abs(cam.aspect-canvas.clientWidth/max(1,canvas.clientHeight))>.001)resize()}).observe(canvas)
 }
 function setup(){
   div.innerHTML='<canvas id="bkCanvas" tabindex="0" aria-label="3D riverbank. Tap an animal, drag to orbit or pinch to zoom."></canvas>'+
   '<div id="bkTime" class="bkGlass">'+btn('Prev','Previous month','ChevronLeft')+'<label><select aria-label="Riverbank month" id="bkMonth">'+names.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join('')+'</select></label>'+btn('Next','Next month','ChevronRight')+'</div>'+
   '<div class="bkGlass" id="bkTools">'+btn('Play','Pause wildlife animation','Pause')+btn('Minus','Zoom out','Minus')+btn('Plus','Zoom in','Plus')+btn('Home','Show all animals','RotateCcw')+'</div>'+
   '<div id="bkStudy"><div id="bkNote" role="status" aria-live="polite"></div><div role="group" id="bkAnimals" aria-label="View an animal" class="bkGlass">'+labels.map(key=>'<button type="button" id="bk'+key+'" aria-label="'+info[key][1]+'">'+info[key][0]+'</button>').join('')+'</div></div>';
   canvas=$('bkCanvas');ctx=canvas.getContext('2d',{alpha:false});
   cam=new T.PerspectiveCamera(31,1,.048,32);refCam=cam.clone();
   bank=picture();back=picture();critters=picture();mirror=picture();
   land=softFish(bank);reflect=softFish(mirror);animals=softFish(critters);
   seed=644;
   models=[heron(),mallard('drake'),mallard('hen'),muskrat(),mallard('young')];
   for(let i=0;i<2;i++){
     const duck=models[4].clone(),head=duck.children.find(o=>o.isGroup);
     duck.userData.move=v=>{head.rotation.y=.27*sin(v*1.07);head.rotation.z=.052*sin(2.96*v)-.27*max(0,cos(.619*v))**13};
     models.push(duck)
   }
   models.forEach((o,i)=>o.userData.key=labels[min(4,i)]);
   controls();clock()
 }
 function change(m,first=false){
   month=m;
   const season=Math.floor((month%12)/3);
   if(quarter!==season){
     shore?.traverse(o=>{if(o.isMesh&&o.geometry!==low&&o.geometry!==sphere)o.geometry.dispose()});
     quarter=season;shore=makeShore()
   }
   young=month>=5&&month<=7;
   $('bkMonth').value=String(m);$('bkyoung').hidden=!young;
   history.replaceState(null,'','#bank/'+month);
   choose(first?'':focus,false);
   if(first)resize();else draw()
 }
 function start(m){
   stop();active=true;
   if(!canvas)setup();
   const current=Number(new Date().toLocaleString('en-US',{month:'numeric',timeZone:'America/Detroit'}));
   change(Number.isInteger(+m)&&+m>0&&+m<=12?+m:current,true);
   last=performance.now();if(!paused)frameId=requestAnimationFrame(tick)
 }
 function stop(){active=false;cancelAnimationFrame(frameId);cancelAnimationFrame(manual);manual=0}
 return {start,stop,get month(){return month}}
})();
