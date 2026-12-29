/* River history. Separate, interpretive period illustrations reuse the downtown
   camera and scale. No archaeological, cadastral or hydraulic accuracy is implied. */
window.riverYears=(()=>{
 const account=['River for All · Our River’s Story','https://www.riverforall.com/history/'];
 const people=['Grand River Bands of Ottawa Indians','https://www.grandriverbands.com/about/'];
 return [
 {id:'1700',date:'c. 1700',tag:'Before European settlement',title:'Owashtanong',caption:'Anishinaabe communities gathered at the rapids.',pins:[['The rapids',-19,635],['River travel',35,1065],['Wooded banks',-210,336]],
 story:'Anishinaabe people, including the Odawa, knew this river as Owashtanong. Around 1700, villages of the Three Fires gathered near the rapids in what is now downtown Grand Rapids. People fished, traveled and traded along the river.',detail:'The river also holds spiritual significance. The Grand River Bands of Ottawa Indians are part of this region today. The illustration shows a wooded river with shallows and islands. It does not locate specific villages or cultural sites.',sources:[people,account]},
 {id:'1821',date:'1820s',tag:'1821–1830s',title:'Trade and displacement',caption:'Trading posts appeared as settlers took Native land.',pins:[['Trade along the bank',191,795],['Canoe travel',-54,1118],['River islands',93,309]],
 story:'The 1821 Treaty of Chicago gave the United States control of land south of the Grand River. Settlement displaced Native families, sometimes by force. European traders established posts and exchanged goods with Odawa communities.',detail:'Follow the riverbank to see the beginnings of the new trading settlement. The clearings and log buildings represent this change. Their positions are illustrative.',sources:[account,people]},
 {id:'1850',date:'1850',tag:'1835–1850',title:'Water powers the mills',caption:'An east-bank canal diverted water to sawmills.',pins:[['Power canal',214,120],['Riverside mills',141,431],['Growing city',289,919]],
 story:'Workers started digging the East Side Power Canal in 1835. By 1842, it supplied water to turn mill machinery. Dams diverted flow toward the canal, changing the rapids and helping the lumber industry grow.',detail:'Grand Rapids incorporated as a city in 1850. Look along the east bank for the narrow mill channel and timber yards. The new timber crossing at Bridge Street opened in 1845. The narrow blue strip shows the downtown end of the longer mill canal.',sources:[['History Grand Rapids · First bridge','https://www.historygrandrapids.org/audio/2421/the-first-bridge'],['History Grand Rapids · East Side Canal','https://www.historygrandrapids.org/audio/2495/east-side-canal'],['Grand Rapids Public Museum · GR175','https://www.grpm.org/gr175/'],account]},
 {id:'1883',date:'1883',tag:'July 1883',title:'A river full of logs',caption:'A logjam filled the channel above Bridge Street.',pins:[['Logjam',-2,293],['Bridge Street',31,446],['Mill district',226,798]],
 story:'Log drives carried timber past Leonard Street to the city’s sawmills. In July 1883, logs piled up at Grand Rapids during high water. A view from West Bridge Street shows a channel crowded with lumber and the east bank lined with smokestacks.',detail:'Pine and oak fed the furniture industry. The jam swept away two railroad crossings upstream of Fulton and Wealthy streets. Logging debris, oils, sewage and factory waste polluted the same river that powered the mills.',sources:[['Grand Rapids Historical Commission · Logjam','https://www.historygrandrapids.org/audio/2438/logjam'],['History Grand Rapids · Leonard Street','https://www.historygrandrapids.org/item/1609'],['History Grand Rapids · West Bridge photograph','https://www.historygrandrapids.org/item/243'],account]},
 {id:'1904',date:'1904',tag:'March 1904',title:'Water in the streets',caption:'Floodwater spread into West Side neighborhoods.',pins:[['The West Side',-349,586],['Pearl Street',-75,884],['Fulton Street',-99,1255]],
 story:'In March 1904 the Grand overflowed its banks. Water covered streets and reached homes and businesses across the West Side. Compare the river here with the narrower channel in later scenes.',detail:'Floodwalls followed in the years after the flood. The illustration suggests how water reached city blocks. It is not a map of flood depths or the surveyed flood boundary.',sources:[['Grand Valley State University · 1904 and 2004 photographs','https://www.gvsu.edu/geology/1904-flood-in-grand-rapids-44.htm'],['City of Grand Rapids · GR Forward','https://www.grandrapidsmi.gov/files/assets/public/departments/planning-department/files/gr-forward/introduction.pdf#page=24']]},
 {id:'1964',date:'1964',tag:'1959–1964',title:'Freeways cross the city',caption:'Raised roads reshaped both sides of the river.',pins:[['US-131',-311,818],['I-196',40,207],['Low-head dams',11,496]],
 story:'US-131 curved around buildings on the west bank. In 1964, I-196 opened through downtown, carrying another major highway across the Grand. By this time, floodwalls and low dams had already changed how the water moved.',detail:'The illustration uses today’s freeway alignments as a guide. The original S-curve was rebuilt in 2000. Compare this view with the modern city to see how the skyline and waterfront changed.',sources:[['History Grand Rapids · Wealthy Street','https://www.historygrandrapids.org/photo/836/wealthy-st-bridge/collection/4334'],['History Grand Rapids · Railroad crossings','https://www.historygrandrapids.org/article/2148/grand-rapids-railroad-bridges-'],['Federal Highway Administration · The S-curve','https://fhwaapps.fhwa.dot.gov/planworkst/Reference/CaseStudy/23'],['Michigan Highways · I-196','https://michiganhighways.org/listings/MichHwys180-199.html'],['USDA · Lower Grand River plan','https://www.nrcs.usda.gov/sites/default/files/2026-01/MI_LowerGrandEAFinal.pdf#page=18']]},
 {id:'2015',date:'2015–25',tag:'2015–2025',title:'Cleaning the river',caption:'Grand Rapids finished separating its sewers in 2015.',story:'The Clean Water Act of 1972 helped turn decades of pollution into a public priority. Grand Rapids separated its sanitary sewers from the stormwater system, eliminating combined sewer overflows in 2015.',detail:'The scene uses the modern skyline to show the river before the Lower Reach work began. All four low-head dams remain in the channel. The Sixth Street Dam upstream is separate.',sources:[['City of Grand Rapids · Sewer Improvement Project','https://www.grandrapidsmi.gov/departments/environmental-services/wastewater/sewer-improvement-project/'],account]}
 ]
})();

window.drawPast=(()=>{
 // Approximate floodplain around the historic downtown stretch. The centerline
 // follows the same Grand as the modern atlas outside its survey stations.
 const W=2400,N=-2400,S=3200,pi=Math.PI,ta=pi*2;
 let season,seasonKey;
 const course=[[-9000,1600],[-4800,617],[-4066,163],[-3211,237],[-2186,148],[-1854,148],[-1128,186],[-250,72],[0,55],[1255,-77],[1351,-139],[1940,-535],[2077,-622],[2150,-701],[2223,-792],[2311,-921],[2372,-1039],[2415,-1134],[2511,-1322],[2609,-1524],[2647,-1625],[2817,-2138],[2896,-2599],[3018,-2954],[4050,-3700],[4470,-5200],[5410,-7120],[8400,-10190]];
 function cross(z){
   if(z>=0&&z<=1255){let r=river(z);return [r.x,r.w/2]}
   const b=course.findIndex(([v])=>v>=z);
   if(b<=0)return [z<0?1600:-10190,83];
   const [z1,x1]=course[b-1],[z2,x2]=course[b],q=(z-z1)/(z2-z1);
   const d=(x2-x1)/(z2-z1);
   let w=80+28*Math.max(0,1-Math.abs(z<0?z:z-1255)/235);
   if(z>1400)w=66*Math.hypot(1,d);
   return [x1+(x2-x1)*q,w]
 }
 let surround;

 let current=-1,base,objects=[],seed,lastFrame;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const block=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
 const bark=['#334a2e','#44663e','#658444','#517e48','#729449','#476847','#768a42','#425c34','#66825b'];
 const homes=['#ece0c6','#ddc8a9','#b0a69a','#d0a878','#cabba3','#cba698'];
 const brick=['#865749','#a9654d','#8a4837','#b46f50','#92523c','#775049'];
 const shape=(g,p,c,width=0)=>{
   g.beginPath();for(let [x,z] of p)g.lineTo(x,z);
   if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
 };
 function make(t){
   seed=142;objects=[];current=t;
   season=riverFoliage.season;seasonKey=riverFoliage.key;
   const winter=season==='winter',autumn=season==='fall';
   const tint=(riverFoliage.snow?['#dde4e4','#dae0df','#d8deda','#ced0cf','#c4c7c7','#c9cccc']:winter?['#cecac0','#cdc6b5','#bbb39f','#a69780','#948c81','#aba9a4']:
    autumn?['#a49c56','#a39254','#a89962','#aa9980','#998e72','#afa89a']:
    ['#8ca762','#94a760','#a9ac70','#b2a387','#9c937a','#aaa599'])[t];
   const water=['#367272','#377675','#3e7475','#4b605b','#6d6857','#3c6372'][t];
   // A lower-resolution surround carries the river and tree cover beyond
   // the illustrated blocks when the camera rotates or zooms out.
   surround=surround||document.createElement('canvas');surround.width=surround.height=1200;
   const bg=surround.getContext('2d');
   bg.scale(.05,.05);bg.translate(12000,12000);bg.fillStyle=tint;bg.fillRect(-12000,-12000,24000,24000);
   for(let i=0;i<22500;i++){
     let x=rand()*16600-8300,z=rand()*15800-7900;
     bg.fillStyle=rand()>.54?'#563e2722':'#f7e5a927';bg.fillRect(x,z,20+180*rand(),15+110*rand())
   }
   const span=Array.from({length:1201},(_,i)=>{const z=i*20-12000;return [cross(z)[0],z]});
   shape(bg,span,winter?'#72685b':'#65753f',230);shape(bg,span,water,163);
   base=base||document.createElement('canvas');base.width=3000;base.height=3500;
   const g=base.getContext('2d');g.scale(.625,.625);g.translate(W,-N);
   g.fillStyle=tint;g.fillRect(-W,N,2*W,S-N);
   function blob(x,z,w,d,c){
     g.beginPath();g.ellipse(x,z,w,d,0,0,ta);g.fillStyle=c;g.fill()
   }
   function line(p,c,w){shape(g,p,c,w)}
   function bank(z){
     let [x,w]=cross(z);
     const rough=t<3?18:t===3?6:0;
     x+=rough*(Math.sin(z/142)+.55*Math.cos(z/95));
     return [x,w+(t<2?34:0)+rough*(.52*Math.sin(.035*z)+.52*Math.sin(.009*z)+.22*Math.cos(z*.13))]
   }
   for(let i=0;i<26700;i++){
     let x=rand()*W*2-W,z=N+rand()*(S-N);
     blob(x,z,rand()*33+3,rand()*13+1,rand()<.45?'#3445330e':'#fff9bc0e')
   }
   const edge=(side,offset)=>Array.from({length:1+(S-N)/4},(_,i)=>{let z=N+4*i,[x,d]=bank(z);return [x+side*(d+offset),z]});
   const belt=(gap,c)=>shape(g,edge(-1,gap).concat(edge(1,gap).reverse()),c);
   const streets=[];
   if(t>=2){
     const color=t>=5?'#686969':'#c7b895';
     for(let z of [17,219,446,667,884,1096,1255]){
       if(t===2&&z!==446&&z!==884&&z!==1255)continue;
       let p=[[t===2?-255:-600,z-22],[0,z],[600,z+8]];
       streets.push(p);line(p,t>2?'#e4d6ba':'#a49065',t>2?20:12);line(p,color,t>2?14:9)
     }
     for(let x of [-526,-411,-300,-185,189,299,407,516]){
       if(t===2&&x<0)continue;
       let p=[[x+38,N],[x,830],[x-18,S]];streets.push(p);line(p,'#ddd1ad',17);line(p,color,11)
     }
   }
   const crossings=t<2?[]:t===2?[446]:[-1145,446,884,1255,...(t>=4?[-249,1096,1770]:[]),...(t===5?[2035]:[])];
   if(t>=3){
     // Sparse outer blocks give way to open fields. Use a projected
     // grid for the illustration, never today's parcel boundaries.
     for(let z=-1640;z<2270;z+=116){
       if(z>-45&&z<1300)continue;
       const [x,r]=bank(z);
       for(const side of [-1,1]){
         const length=(t===5?1650:1150)+rand()*116;
         const j=side===1?7:-14;
         const end=side===1?length:-length;
         line([[x+side*(r+19),z],[end,z+j]],t===5?'#d1cdbe':'#d0c0a0',14);
         line([[x+side*(r+19),z],[end,z+j]],t===5?'#707476':'#bfa986',8)
       }
     }
     for(let x=-1460;x<1460;x+=115){
       if(x>-595&&x<580)continue;
       for(let z=-1550;z<1950;z+=117){
         const [mid,r]=bank(z);if(Math.abs(x-mid)<r+75)continue;
         line([[x,z],[x,z+119]],t===5?'#737679':'#d3c1a1',10)
       }
     }
     for(let z of crossings)if(z<0||z>1350){
       line([[-1270,z-8],[1310,z+8]],t===5?'#737675':'#c5b291',17)
     }
     // Railroad tracks and loading yards near the southern bend.
     for(const s of [-1,1]){
       const tracks=[];
       for(let z=1550;z<2450;z+=14){
         let [m,r]=bank(z);tracks.push([m+s*(r+61),z])
       }
       line(tracks,'#70533e',8);line(tracks,'#beac92',3)
     }
   }
   belt(26,winter?'#938671':t>=5?'#8c8980':t>=3?'#9f825e':'#758b46');belt(10,t>=5?'#ccc3b2':'#d8bc8a');
   belt(3,t>=4?'#575c58':'#689080');belt(0,['#417e79','#3c827e','#4b8279','#606d63','#776f5b','#486d77'][t]);
   belt(-17,water);
   for(let i=0;i<8350;i++){
     let z=rand()*(S-N)+N,[x,w]=bank(z);x+=(rand()*2-1)*(w-5);
     line([[x,z],[x+rand()*2,z+rand()*13+1]],rand()>.5?'#e1f3e03f':'#152f392b',.68+rand())
   }
   if(t<3){
     for(let [x,z,r] of [[103,305,23],[-105,961,16],[182,-1464,21],[124,-882,19],[-341,1613,18]]){
       let ps=Array.from({length:50},(_,i)=>[x+r*Math.cos(i*ta/50)+6*Math.sin(2*i*ta/50),z+3.3*r*Math.sin(i*ta/50)]);
       shape(g,ps,'#c6b282');shape(g,ps.map(([u,v])=>[x+(u-x)*.8,z+(v-z)*.91]),winter?'#8e816c':autumn?'#99713a':'#78934b');
       for(let i=0;i<17;i++)tree(x+(rand()-.5)*r,z+(rand()-.5)*4.4*r,6+rand()*6);
     }
     for(let j=0;j<13;j++){
       const z0=18+j*88+rand()*40;
       for(let k=0;k<150;k++){
         let u=rand()*2-1,z=z0+u*22+14*Math.cos(u*6+j)+rand()*46,[x,w]=bank(z);
         if(rand()<.17||t===2&&z>840)continue;
         x+=u*(w-13);
         blob(x,z,3,9,'#bbe7d37d');blob(x-.2,z-1,1.8,3.5,'#edf9da91');
         if(rand()>.6)blob(x,z-4,2.6,2,'#837b61')
       }
     }
   }
   if(t===2||t===3){
      const race=[[185,-232],[229,-110],[220,54],[210,115],[190,187],[154,224],[83,266]];
      line(race,'#816e58',27);line(race,'#588a8b',20);
      line([[-52,29],[166,-7]],'#6a553d',9);line([[-52,34],[166,-2]],'#d8e5d9',4);
   }
   if(t===4){
     const flood=[[-1150,334],[-910,-80],[-545,-205],[-386,-48],[-146,132],[-203,209],[-318,288],[-39,103],[-31,1229],[-198,1301],[-688,1260],[-769,1114],[-940,907],[-1118,613]];
     shape(g,flood,'#717863c9');g.save();g.clip();
     for(let i=0;i<2000;i++){let x=-rand()*1180,z=rand()*1550-204;line([[x,z],[x+1,z+rand()*23]],'#e0e3ca55',1.8)}
     g.restore()
   }
   if(t===5)for(let z of [0,402,496,661,858]){
     let [x,w]=bank(z);line([[x-w,z],[x+w,z]],'#bcb8a6',8);line([[x-w,z+6],[x+w,z+6]],'#eef1dd',4)
   }
   if(t===3){
     for(let j=0;j<4880;j++){
       let z=438-2110*Math.pow(rand(),1.67),[x,w]=bank(z),u=(rand()*2-1)*(w-10),a=(rand()-.5)*2.5,d=5+rand()*7;
       let p=[[x+u+Math.sin(a)*d,z+Math.cos(a)*d],[x+u-Math.sin(a)*d,z-Math.cos(a)*d]];
       line(p,'#47372b',3.65);line(p,pick(['#cd9c61','#95704a','#997849','#b88453']),2.56)
     }
   }
   if(t<3)for(let [x,z] of [[-48,185],[43,1092],[68,630],[-87,805],[109,810],[49,-222],[194,-908],[155,-1432],[-391,1740],[-567,2020]]){
     g.save();g.translate(x,z);g.rotate(rand()*.8-.4);
     line([[0,12],[-2,24],[-8,38]],'#e3e2b5ab',1);line([[0,12],[2,24],[8,38]],'#e3e2b5ab',1);
     shape(g,[[0,-17],[4,-6],[4,7],[0,17],[-4,7],[-4,-6]],'#733d26');
     blob(0,0,2.6,10,'#dbaf6e');blob(0,-5,1.8,2,'#362d27');blob(0,6,1.8,2,'#473939');g.restore()
   }
   function tree(x,z,r){
     const leaf=pick(bark);objects.push({x,z,r,leaf,conifer:rand()<.25});
     blob(x+r*.72,z+r*.46,r*1.47,r*.72,'#182c2b54')
   }
   function build(x,z,w,d,h,big=false,roof=true,style=''){
     objects.push({x,z,w,d,h,c:big?pick(brick):pick(homes),roof,style,big});
     shape(g,block(x+h*.31,z+h*.17,w+h*.28,d+h*.16),'#1623295b')
   }
   if(t===1){
     for(let [x,z] of [[208,776],[233,796],[222,846],[274,870],[248,891],[180,783],[251,785]]){
       blob(x,z,35,32,'#bfa476');build(x,z,23,15,11,false,true,'log')
     }
     line([[148,725],[211,800],[251,884],[376,912]],'#d6bb8b',8)
   }
   if(t>=2){
     for(let j=0;j<(t===2?64:t===5?295:416);j++){
       let x=rand()*1120-560,z=rand()*1380-71,[mid,w]=bank(z);
       if(t===2&&(x<0&&j%8||z<385&&x>265))continue;
       let big=(Math.abs(x-mid)<240&&t>=3)||t===5&&x>110&&rand()>.48;
       let a=big?rand()*28+26:rand()*14+13,b=big?25+rand()*39:15+rand()*13;
       if(Math.abs(x-mid)<w+a*.52+9||t===5&&nearViaduct(x,z,Math.max(a,b)*.56))continue;
       if(streets.some(([[u,v],[c,d]])=>Math.abs(u-c)>230?Math.abs(z-v)<10+b/2:Math.abs(x-u)<9+a/2))continue;
       if(objects.some(q=>q.w&&Math.abs(q.x-x)<(q.w+a)*.5+4&&Math.abs(q.z-z)<(q.d+b)*.5+4))continue;
       let h=big?rand()*(t===5?65:26)+18:11+rand()*9;
       build(x,z,a,b,h,big,t<=3&&!big||!big&&rand()>.36);
       if(t>=3&&big&&t!==5&&rand()>.48)build(x+a*.35,z,6,6,h+rand()*32+9,true,false,'stack')
     }
     if(t<4)for(let [x,z,w,d] of [[246,71,23,55],[238,164,32,42],[175,378,35,50],[161,537,30,47],[168,643,31,51]]){
       build(x,z,w,d,23,true,true,'mill');
       for(let i=0;i<12;i++)line([[x-w*.4,z+d*.61+i*2],[x+w*.46,z+d*.61+i*2]],i%2?'#a57044':'#67452b',1.86)
     }
     for(let z of crossings){
       let [x,w]=bank(z);objects.push({x,z,w:w*2+22,bridge:true});
       line([[x-w,z+8],[x+w,z+8]],'#11263366',22)
     }
   }
   if(t>=2){
     // Repeating blocks outside the downtown core. Timber yards, warehouse
     // districts and scattered houses replace forest as the city grows.
     let limit=t===2?720:t===3?1080:t===4?1260:1580;
     const zLimit=t===2?870:t===3?1400:t===4?1680:2040;
     for(let i=-16;i<16;i++)for(let j=-19;j<21;j++){
       let x=i*111+35,z=j*116+37;
       if(Math.abs(x)>limit||Math.abs(z-360)>zLimit||Math.abs(x)<593&&z>-118&&z<1395)continue;
       let density=(t===2?.28:t===3?.62:.88)-.23*(Math.abs(x)/limit);
       if(rand()>density)continue;
       let [mid,r]=bank(z),gap=Math.abs(x-mid)-r;
       if(gap<84||t===5&&nearViaduct(x,z,43)||crossings.some(Z=>Math.abs(z-Z)<43))continue;
       const industry=(gap<228||z>1410&&gap<480)&&t>=3;
       if(industry){
         const s=44+rand()*27;
         build(x,z,s,41+rand()*34,21+rand()*18,true,false);
         if(t<5&&rand()<.43)build(x+s*.39,z,7,7,46+rand()*12,true,false,'stack')
       }else for(let k=0;k<4;k++){
         let u=x+(k%2-.5)*41,v=z+((k>>1)-.5)*44;
         if(rand()>.87||Math.abs(u-mid)<r+37)continue;
         build(u,v,16+rand()*12,18+rand()*12,9+rand()*9,false,t<5||rand()>.33)
       }
     }
   }
   for(let i=0;i<13100;i++){
     const x=rand()*2*W-W,z=N+rand()*(S-N);
     if(Math.abs(x)<592&&z>-90&&z<1340)continue;
     const [mid,r]=bank(z),distance=Math.abs(x-mid);
     if(distance<r+16)continue;
     if(t>=3&&Math.abs(z-360)<2000&&Math.abs(x)<1580&&distance>r+37)continue;
     if(t===2&&x>0&&x<740&&z>-200&&z<1420)continue;
     if(t===4&&z>-300&&z<1450&&x<0&&x>-1050)continue;
     if(t===5&&x>-600&&x<600&&nearViaduct(x,z,11))continue;
     const R=6+rand()*15;
     // Soft ground canopy at small scales, individual trees in the foreground.
     if(t<3||Math.abs(x)>1380||Math.abs(z-300)>1850){
       blob(x,z,R*2.9,R*2.3,winter?'#755f4f38':autumn?'#74583d55':'#32542a60')
     }
     if(Math.abs(x)<1570&&z>-1860&&z<2320&&(!winter||rand()>.32))tree(x,z,R)
   }
   for(let i=0;i<(t<=1?2450:t===2?1410:t===5?400:299);i++){
     let x=rand()*1178-589,z=rand()*1426-88,[mid,w]=bank(z);
     if(Math.abs(x-mid)<w+7||t<3&&x>120&&x<381&&z>685&&z<916||t===4&&x<0||t===5&&nearViaduct(x,z,12))continue;
     if(t>=2&&objects.some(o=>o.w&&Math.abs(o.x-x)<o.w*.5+6&&Math.abs(o.z-z)<(o.d||16)*.5+5))continue;
     tree(x,z,rand()*(t<2?12:7)+(t<2?7:4))
   }
 }
 const sprites=[];
 function sprite(leaf,conifer){
   const n=bark.indexOf(leaf);
   const id=season+n+Number(conifer);if(sprites[id])return sprites[id];
   const winter=season==='winter',autumn=season==='fall';
   if(conifer)leaf=winter?'#465652':'#426348';else leaf=riverFoliage.leaf(n)
   const cv=sprites[id]=document.createElement('canvas');cv.width=80;cv.height=120;
   const g=cv.getContext('2d');
   g.fillStyle='#483822';g.fillRect(36,56,7,62);
   if(conifer){
      for(let i=0;i<3;i++){
        let x=33-7*i,y=92-19*i;
        shape(g,[[40,y-52],[40+x,y-3],[40,y+6],[40-x,y-3]],leaf);
        shape(g,[[40,y-52],[40+x,y-3],[40,y+6]],'#002b2969');
        shape(g,[[40,y-52],[31,y-7],[40-x,y-3]],winter?'#cdd1d877':'#dfec9144')
      }
   }else if(winter){
     for(let i=-5;i<=5;i++){
       const x=39+i*6.85,y=16+Math.abs(i)*9+6*Math.sin(i*n);
       shape(g,[[40,84],[x,y],[x+6*Math.cos(i),y-11]],'#584737',5);
       shape(g,[[x,y],[x-8,y-6]],'#746050',2.5)
     }
   }else{
     for(let [x,y,r] of [[42,60,35],[54,56,24],[32,54,29],[36,35,26],[24,49,19]]){
        let grad=g.createRadialGradient(x-r*.48,y-r*.55,0,x,y,1.17*r);
        grad.addColorStop(0,autumn?'#e4b96b':'#a3bb65');grad.addColorStop(.36,leaf);grad.addColorStop(1,autumn?'#6c3922':'#20382d');
        g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,ta);g.fill()
     }
   }
   return cv
 }
 return function(canvas,s,t){
   if(t!==current||seasonKey!==riverFoliage.key)make(t);
   const {w,h,angle,tilt,focusX,focusY,focusZ,cx,cy,scale}=s;
   let si=Math.sin(angle),co=Math.cos(angle),st=Math.sin(tilt),ct=Math.cos(tilt);
   let r=Math.min(devicePixelRatio,2,Math.sqrt(3500000/(w*h)));
   if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)}
   const frame=[w,h,r,t,seasonKey,riverFoliage.dark,angle,tilt,focusX,focusY,focusZ,cx,cy,scale].join('|');
   if(lastFrame===frame)return P;
   lastFrame=frame;
   const ctx=canvas.getContext('2d');ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);
   function P(x,y,z){let a=x-focusX,b=z-focusZ;return [cx+scale*(co*a-si*b),cy+scale*((si*a+co*b)*st-(y-focusY)*ct)]}
   const path=(p,c,w=0)=>shape(ctx,p,c,w*scale);
   const at=(p,y)=>p.map(([x,z])=>P(x,y,z));
   let [u,v]=P(0,0,0);ctx.save();ctx.transform(co*scale,si*st*scale,-si*scale,co*scale*st,u,v);
   ctx.drawImage(surround,-12000,-12000,24000,24000);
   ctx.drawImage(base,-W,N,2*W,S-N);ctx.restore();

   objects.forEach(o=>o.rank=o.x*si+o.z*co);objects.sort((a,b)=>a.rank-b.rank);
   function build(p,y,color,top,windows){
     let roof=at(p,y),ground=at(p,0);
     for(let j=0;j<p.length;j++){
       let i=(j+1)%p.length;if(roof[i][0]>roof[j][0])continue;
       const side=[roof[i],roof[j],ground[j],ground[i]];
       path(side,color);path(side,j%2?'#12253e56':'#4c200c16');
       if(windows&&scale>.18){
          let [x,z]=p[i],[X,Z]=p[j],l=Math.hypot(X-x,Z-z),cols=Math.floor(l/6);
          if(l*scale>4)for(let q=0;q<cols;q++)for(let a=5;a<y-1.3;a+=6){
            let L=x+(X-x)*(q+.5)/cols,B=z+(Z-z)*(q+.5)/cols;
            path([P(L,a-2.5,B),P(L,a+1,B)],'#2b3b3d',2.7)
          }
       }
     }
     path(roof,top);return roof
   }
   for(let o of objects){
      let {x,z,w:dw,d,h:ht}=o;
      let [X,Y]=P(x,0,z),extra=(o.r?o.r*4:dw+(d||0)+(ht||0))*scale;
      if(X< -extra||X>w+extra||Y< -extra||Y>h+extra)continue;
      if(o.leaf){let a=scale*o.r;ctx.drawImage(sprite(o.leaf,o.conifer),X-a,Y-a*(1+ct*1.84),a*2,a*(1.42+ct*1.52));continue}
      if(o.bridge){
        let rail=z===1096||z===1770,covered=t===3&&(z===446||z===-1145||z===884);
        for(let j=-2;j<=2;j++)build(block(x+j*dw/5,z,4,17),11,'#695740','#9d8b75');
        build(block(x,z,dw,rail?10:17),12,'#7c654e',rail?'#59595c':t<5?'#ae8c6a':'#898986');
        for(let side of [-1,1]){
          let B=z+side*(rail?4:7);
          path([P(x-dw/2,14,B),P(x+dw/2,14,B)],'#ddcfb4',1.8);
          if(rail||covered)for(let j=0;j<20;j++){
            let A=x-dw/2+j*dw/20;
            path([P(A,13,B),P(A,26,B),P(A+dw/20,26,B),P(A,13,B)],rail?'#594c3e':'#6a452e',2)
          }
        }
        if(covered)path(at(block(x,z,dw,19),27),'#78382c');
        continue
      }
      let roof=build(block(x,z,dw,d),ht,o.style==='log'?'#956b46':o.c,o.style==='stack'?'#282522':'#71665a',o.style!=='stack');
      if(o.roof){
        let l=P(x-dw*.5,ht+7,z),q=P(x+dw*.5,ht+7,z);
        path([roof[0],roof[1],q,l],'#8f705b');path([l,q,roof[2],roof[3]],'#5d4943');
        const i=si>0?1:0;path([roof[i],roof[3-i],i?q:l],o.c)
      }
   }
   const darkness=riverFoliage.dark??0;
   if(darkness>0){
     ctx.fillStyle='rgba(12,28,53,'+(.62*darkness)+')';ctx.fillRect(0,0,w,h);
     if(t>0)for(let o of objects)if(o.w&&!o.bridge&&o.style!=='stack'&&Math.cos(o.x*o.z)>.41){
       const [x,y]=P(o.x,o.h*.55,o.z);
       if(x<0||y<0||x>w||y>h)continue;
       ctx.fillStyle='rgba(255,204,127,'+(.75*darkness)+')';
       ctx.fillRect(x,y,Math.max(1.4,scale*4),Math.max(.8,scale*2))
     }
   }
   if(t===5)paintHighways(ctx,P,path,s,si,co,darkness>.51);
   return P
 }
})();
