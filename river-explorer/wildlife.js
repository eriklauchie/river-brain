/* River Brain | Grand River wildlife
   Original canvas field illustrations. Diagnostic markings based on Michigan DNR
   species accounts, the Michigan crayfish field guide and painted turtle card.
   Static pigments and scales are rendered once. Tail, fins and limbs move
   independently. Local coordinates are 500 units from tail to nose. */
(()=>{
'use strict';
const cache=new Map(),sin=Math.sin,cos=Math.cos,tau=2*Math.PI;
let c,random;
function paint(path,fill,edge,w){
 if(typeof path==='string')path=new Path2D(path);
 if(fill){c.fillStyle=fill;c.fill(path)}
 if(edge){c.strokeStyle=edge;c.lineWidth=w||1;c.stroke(path)}
 return path
}
function stroke(d,color,w=1){paint(d,null,color,w)}
function dot(x,y,a,b,fill,angle=0,edge,width){
 c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=width||1;c.stroke()}
}
function gradient(g,colors){colors.forEach((item,i)=>Array.isArray(item)?g.addColorStop(...item):g.addColorStop(i/(colors.length-1),item));return g}
function linear(x,y,u,v,...colors){return gradient(c.createLinearGradient(x,y,u,v),colors)}
function halo(x,y,r,...colors){return gradient(c.createRadialGradient(x,y,0,x,y,r),colors)}
function scoped(p,func){c.save();c.clip(p);func();c.restore()}
function layer(x,y,w,h,fn){
 const cvs=document.createElement('canvas'), s=1.55;
 cvs.width=Math.round(w*s);cvs.height=Math.round(h*s);
 const old=c;c=cvs.getContext('2d');c.setTransform(s,0,0,s,-x*s,-y*s);c.lineJoin=c.lineCap='round';
 fn();c=old;return (ctx)=>ctx.drawImage(cvs,x,y,w,h)
}
function eye(x,y,r,iris='#ebbc55',pupil='#0b1a1f'){
 dot(x-r*.09,y+r*.12,r*1.4,r*1.28,halo(x,y,r*1.34,'#17211c','#111e1c9a','#17181b00'));
 dot(x,y,r,r,linear(x,y-r,x,y+r,'#1e2b21',iris,'#fbebad','#655637'),0,'#243025',r*.15);
 for(let i=0;i<25;i++){let a=tau*i/25;dot(x+r*.81*cos(a),y+r*.81*sin(a),r*.072,r*.035,'#3434176b',a)}
 dot(x,y,r*.69,r*.69,pupil);dot(x-r*.18,y-r*.36,r*.32,r*.19,'#e3ffffd6',-.44);dot(x+r*.39,y+r*.24,r*.09,r*.09,'#c6ffffb5');
}
// Distal points are the tips of the individual fin rays.
function fin(a,b,tips,hue,spiny=false,rim='#d8e1b8ae'){
 const [ax,ay]=a,[bx,by]=b,n=tips.length-1,mid=tips[n>>1],path=new Path2D();
 path.moveTo(ax,ay);
 for(let i=0;i<=n;i++){
  let [x,y]=tips[i];
  if(spiny&&i){let [u,v]=tips[i-1];path.quadraticCurveTo((x+u)/2+(bx-ax)*.018,(y+v)/2+(ay-y)*.19,x,y)}
  else path.lineTo(x,y)
 }
 path.lineTo(bx,by);path.closePath();
 paint(path,linear((ax+bx)/2,(ay+by)/2,...mid,'#253327ea',hue+'f3',hue+'c4'),'#1a261e85',1.4);
 for(let i=0;i<=n;i++){
  let t=i/n,u=ax+(bx-ax)*t,v=ay+(by-ay)*t,[x,y]=tips[i];
  stroke('M'+u+' '+v+'L'+x+' '+y,'#13211e86',spiny?2.45:1.45);
  stroke('M'+(u+.78)+' '+v+'L'+(x+.78)+' '+y,i?rim:'#ffefbaad',spiny?1.3:.65)
 }
 return path
}
function fan(a,b,u,v,m,n,color,rim){
 let tips=[];for(let j=0;j<=n;j++){let t=j/n,s=1-t;tips.push([s*s*u[0]+2*t*s*m[0]+t*t*v[0],s*s*u[1]+2*t*s*m[1]+t*t*v[1]])}
 return fin(a,b,tips,color,false,rim)
}
function pepper(n,x0,x1,y0,y1,r,col,filter=()=>true){
 for(let i=0;i<n;i++){let x=x0+(x1-x0)*random(),y=y0+(y1-y0)*random(),a=r*(.3+random()*.77);
 if(filter(x,y))dot(x,y,a,a*(.59+random()*.52),col,random()-.5)}
}
const anatomy={
 steelhead:{h:54,g:397,eye:[450,-12,10.4,'#ebcf87'],f:'#886d51',tail:'#796c53',notch:18,ty:58,sy:21,pect:[394,18],pal:['#102d36','#2e5351','#5c7e73','#c7a1a0','#c4c7b3','#eee6c9','#8b9181'],
 body:'M72 -17 C140 -12 198 -50 295 -54 Q370 -58 423 -36 C451 -31 480 -16 496 -4 Q502 0 495 5 L499 8 Q498 15 476 22 C432 38 389 49 323 50 C202 54 156 14 73 18Z'},
 chinook:{h:65,g:378,eye:[439,-10,10,'#d2be70'],f:'#664c32',tail:'#493e31',notch:31,ty:67,sy:20,pect:[374,22],pal:['#152e2e','#31422e','#65613b','#99784e','#b8593a','#c18050','#bdab74'],
 body:'M74 -18 C150 -16 224 -65 307 -65 Q358 -63 398 -44 Q420 -37 440 -32 Q471 -24 494 -7 C501 -1 498 7 492 9 L486 11 Q497 5 500 10 Q493 22 463 30 C405 51 366 60 307 58 C178 52 152 16 74 20Z'},
 smallmouth:{h:76,g:356,eye:[431,-18,13.5,'#e26732'],f:'#927547',tail:'#78532d',notch:16,ty:70,sy:29,pect:[352,16],pal:['#1a2c1e','#465331','#82662b','#ae873b','#c6a963','#ecd595','#987e4d'],
 body:'M68 -25 C135 -20 189 -74 287 -76 C348 -77 396 -54 438 -42 Q461 -33 478 -16 L497 -10 Q498 -3 494 1 L500 1 Q500 12 486 19 L433 46 Q385 70 322 72 C194 80 143 26 68 28Z'},
 walleye:{h:58,g:366,eye:[437,-19,15.3,'#eeda7f','#427469'],f:'#b38942',tail:'#80743d',notch:39,ty:70,sy:22,pect:[362,14],pal:['#162f2c','#384326','#736527','#b19346','#ceba73','#eee7c4','#908460'],
 body:'M71 -19 C143 -16 211 -61 316 -59 Q383 -59 426 -41 Q448 -38 476 -17 L495 -9 Q500 -4 493 1 L500 3 Q501 11 471 21 Q412 49 346 53 C226 62 155 20 71 21Z'},
 sucker:{h:49,g:401,eye:[454,-14,8.7,'#dbcb94'],f:'#b48753',tail:'#83694e',notch:42,ty:63,sy:17,pect:[404,23],pal:['#202e27','#45482d','#70683b','#a09765','#c5c6a3','#f1edda','#999c83'],
 body:'M76 -15 C155 -13 234 -55 325 -48 Q391 -45 433 -35 Q478 -26 495 -5 Q502 5 498 15 L487 20 Q485 28 471 31 C424 39 368 45 320 45 C214 42 151 12 75 17Z'},
 bluegill:{h:99,g:329,eye:[442,-25,15.6,'#9c975e'],f:'#8d8356',tail:'#998452',notch:30,ty:72,sy:24,pect:[326,21],pal:['#102d2a','#304933','#717633','#988c33','#c79630','#df8133','#a2783a'],
 body:'M68 -21 C159 -22 174 -99 301 -99 Q386 -95 441 -54 Q467 -42 482 -18 L497 -9 Q499 -5 495 1 L500 3 Q499 12 485 17 C443 56 395 91 316 93 C193 98 147 20 68 25Z'},
 sturgeon:{h:37,g:388,eye:[433,-2,5.6,'#b99661'],f:'#70654b',pect:[389,14],pal:['#1b312f','#41463a','#535540','#686b55','#9d9e7d','#d7c7a2','#877c67'],
 body:'M55 -10 Q145 -13 237 -32 Q339 -47 398 -27 L445 -16 Q483 -4 499 7 Q500 11 486 14 Q450 15 425 19 C359 25 303 34 244 28 Q137 13 58 11Z'}
};
function tail(id,a){
 if(id==='sturgeon'){
   fin([91,-5],[92,7],[[0,-55],[12,-40],[17,-35],[24,-29],[32,-22],[38,-15],[44,-7],[47,0],[46,6],[43,11],[36,20],[34,23],[28,29],[20,36]],'#675d45');
   paint('M90 -8 Q54 -17 0 -55 Q17 -32 40 -14 L64 4 L86 6Z',linear(45,-25,34,-8,'#262f25','#79755c'));
   stroke('M0 -55 Q42 -24 80 -12','#a9a47d',1.5);return
 }
 let {notch:n,ty:y,sy:s}=a,tips=[];
 for(let j=-11;j<=11;j++){
   let t=Math.abs(j)/11,x=4+n*(1-Math.pow(t,1.65));
   tips.push([x+(t>.94?2:0),j*y/11])
 }
 let caudal=fin([96,-s*.53],[96,s*.57],tips,a.tail,false,'#dfd78476');
 scoped(caudal,()=>{
  if(id==='steelhead'||id==='chinook')pepper(id==='steelhead'?114:77,0,84,-y,y,id==='steelhead'?1.8:3.2,'#111f1cdd');
  if(id==='walleye')paint('M-2 37 L34 71 H-2Z','#f4eee0');
  if(id==='smallmouth')stroke('M12 -72Q52 0 14 74','#3b231f7d',9)
 });
}
function median(id,a){
 let f=a.f;
 if(id==='steelhead'||id==='chinook'){
   let k=id==='steelhead'?0:-10;c.save();c.translate(0,k);
   let d=fan([304,-44],[222,-36],[294,-92],[199,-62],[250,-84],12,f);
   scoped(d,()=>pepper(75,202,300,-91,-40,id==='steelhead'?1.85:2.8,'#101e1cc7'));c.restore();
   paint('M162 -24 C146 -46 126 -48 128 -41 Q142 -30 132 -19Z',linear(134,-43,153,-17,'#413e29','#8e7858'),'#25352b',1);
   fan([196,27],[135,19],[146,67],[119,45],[129,64],id==='chinook'?16:11,f);
   fan([293,37],[267,36],[237,78],[222,71],[229,76],8,f)
 }else if(id==='sturgeon'){
   fan([176,-12],[107,-4],[132,-52],[91,-17],[95,-41],15,f);fan([146,8],[104,6],[116,37],[84,23],[90,33],9,f);
   fan([248,21],[212,18],[206,44],[182,39],[196,43],10,f)
 }else if(id==='sucker'){
   fan([321,-42],[222,-32],[288,-91],[195,-52],[225,-65],12,f);
   fan([181,21],[158,16],[139,53],[105,51],[114,52],7,f);
   fan([291,32],[260,31],[241,65],[221,63],[231,66],10,f)
 }else{
   let blue=id==='bluegill',bass=id==='smallmouth',w=id==='walleye';
   let tips=blue?[[366,-103],[349,-117],[332,-126],[312,-134],[293,-139],[275,-140],[258,-137],[240,-131],[226,-124],[216,-117],[207,-104]]:bass?[[343,-74],[326,-87],[306,-98],[287,-105],[269,-108],[253,-107],[237,-101],[224,-93],[212,-81],[201,-75],[193,-64]]:[[375,-61],[359,-84],[341,-95],[324,-108],[308,-113],[292,-117],[277,-116],[264,-110],[252,-104],[239,-98],[228,-90],[215,-84],[206,-72],[199,-66]];
   let front=fin(blue?[372,-72]:bass?[344,-61]:[375,-45],blue?[217,-71]:bass?[206,-54]:[217,-41],tips,f,true);
   if(w)scoped(front,()=>dot(219,-62,18,16,'#131f1cda'));
   let back=blue?fan([241,-78],[120,-38],[206,-109],[90,-54],[93,-135],21,f):bass?fan([217,-55],[113,-26],[176,-94],[89,-54],[94,-97],17,f):fan([196,-31],[102,-15],[166,-78],[74,-40],[90,-73],20,f);
   if(blue)scoped(back,()=>dot(144,-89,19,13,'#111c2599',-.6));
   let anal=blue?fan([284,78],[132,37],[211,127],[99,57],[109,119],15,f):bass?fan([220,58],[125,36],[171,95],[95,57],[105,99],13,f):fan([216,31],[134,20],[157,70],[110,42],[129,66],13,f);
   if(w)scoped(anal,()=>paint('M181 67L135 78L109 37Z','#f6f1da'));
   let x=blue?351:bass?357:362,y=blue?80:bass?61:42;
   fan([x,y-9],[x-25,y-5],[x-46,y+31],[x-93,y+20],[x-69,y+28],8,blue?'#524839':f)
 }
}

function scales(a,id){
 let w=id==='sucker'?8.6:id==='bluegill'?8.1:id==='smallmouth'?7.5:5.2,h=w*.74;
 // Staggered scale rows with mixed edge tones.
 let shadows=new Path2D(),sun=new Path2D();
 for(let i=-Math.ceil(a.h/h);i<=Math.ceil(a.h/h);i++){
   for(let x=63+Math.abs(i%2)*w*.5;x<a.g+7;x+=w){
     let y=h*i-.00014*(x-236)**2+(random()-.5)*.9;
     let W=w*(id==='sucker'?1.18-.46*x/380:1);
     shadows.moveTo(x+W*.6,y-h*.6);shadows.quadraticCurveTo(x-W*.23,y,x+W*.56,y+h*.64);
     if(random()>.44){sun.moveTo(x+.4*W,y+.24*h);sun.lineTo(x+.8*W,y+.41*h)}
   }
 }
 stroke(shadows,id==='sucker'?'#241e1885':'#1c211955',.8);
 stroke(sun,'#fbf8c678',1);
}
function flank(id,a){
 const {h,g}=a;
 let out=paint(a.body,linear(0,-h,0,h,...a.pal),'#1a2d25a3',1.7);
 scoped(out,()=>{
   if(id==='chinook'){
    paint('M70 0 Q261 -54 433 -33 L433 -5 C318 -13 189 26 70 4Z',linear(0,-48,0,14,'#382f2833','#4f5e359d'));
    pepper(1140,76,419,-63,43,4.2,'#3b34182f')
   }
   if(id==='steelhead'){
     for(let [layer,w] of [['#c6355c23',24],['#b73d612c',15],['#b4466227',8]])stroke('M57 0Q186 8 315 2L406 0',layer,w);
     pepper(420,100,458,-20,24,1.5,'#ffe0d35c');
   }
   if(id==='smallmouth'||id==='bluegill'||id==='walleye'){
     let blue=id==='bluegill',bass=id==='smallmouth';
     for(let j=0;j<(blue?7:10);j++){
       let x=128+j*(blue?29:25),w=blue?11:bass?9:10;
       const col=linear(x,-h,x+w,h*.72,...(blue?['#082b2580','#10372a87','#142a241a']:bass?['#13271fa8','#3d2914ad','#492d1200']:['#192113bb','#2f2a0ba7','#12281200']));
       let y=-h-4,Y=h*(.4+random()*.35);
       paint('M'+(x-w)+' '+y+' q3 '+(h*.6)+' 9 '+h+' l'+(w*.5)+' '+Y+' l'+(w*.65)+' '+(-Y)+' L'+(x+w)+' '+y+'Z',col)
     }
     pepper(bass?720:360,82,g,-h,44,bass?4:3,'#36221145');
     if(!blue)pepper(550,109,g,-h,41,2.1,'#f8dea057');
     if(blue)dot(352,66,116,70,halo(352,66,106,'#e45920','#b3601300'))
   }
   if(id==='sturgeon'){
    pepper(650,54,405,-32,35,2.2,'#342e2255');
    for(let row=0;row<3;row++){
     let n=[25,13,20][row];
     for(let i=0;i<n;i++){
       let r=i/n,x=[73,154,116][row]+[320,240,246][row]*r;
       let y=row===0?2-11*sin(r*2.47):row===1?-16-19*sin(r*2.45):10+14*sin(r*2.35);
       let z=row===0?5:row===1?7:4;
       c.save();c.translate(x,y);c.scale(z,z);
       paint('M-1.4 0L0 -1L1 -.3L.85 .48L-.3 .78Z','#403c32');
       paint('M-1.4 0L0 -1L1 -.3L-.2 .25Z',row===1?'#aeab88':'#cfcb9c');
       stroke('M-1.4 0L-.2 .17L1 -.3','#e9dfb9',.16);c.restore()
     }
    }
   }else{
    scales(a,id);
    if(id==='steelhead'||id==='chinook'){
      let king=id==='chinook';
      pepper(king?245:560,65,426,-h,king?0:33,king?3.1:1.92,'#0d1d1dda',(x,y)=>y<-10||random()>.39+y*.014);
    }
    stroke('M70 1 C167 6 274 -4 '+(g+2)+' -5','#352b197a',1.8);
    stroke('M70 2 C167 7 274 -3 '+(g+2)+' -4','#f0f7c8af',.85);
    c.save();c.setLineDash([.7,4]);stroke('M70 2 C167 7 274 -3 '+(g+2)+' -4','#2b2d23c8',1.45);c.restore()
   }
   paint(out,linear(63,0,235,0,'#19271e76','#445e5029','#476c7200'));
   paint(out,linear(0,-h,0,h,[0,'#94d9c537'],[.095,'#12291d3f'],[.45,'#87cecd23'],[.62,'#ffffff00'],[.88,'#fffcdd25'],[1,'#1835342d']));
   // Curved operculum. Its highlights, cheek and gill rakers follow species proportions.
   let y=h*.72;
   let arc='M'+(g+32)+' '+(-y)+' Q'+(g-27)+' '+(-h*.42)+' '+g+' '+(y*.74)+' Q'+(g+4)+' '+(y*.88)+' '+(g+27)+' '+y;
   let head=paint(arc+' L502 '+h+' 502 '+(-h)+'Z',linear(0,-h,0,h,a.pal[0],a.pal[1],a.pal[2],a.pal[4],a.pal[5]),'#17231f77',1.5);
   scoped(head,()=>{
     dot(g+20,y*.27,64,y*1.3,halo(g+22,y*.24,y*.98,id==='bluegill'?'#54c6bbd1':id==='steelhead'?'#d77782cc':id==='sucker'?'#dfce984f':'#fceab45c','#ece3a400'));
     pepper(84,g,481,-h,13,1.2,'#111a1966');
     if(id==='bluegill'){
       stroke('M329 24Q403 51 466 20','#5bb7a3',6);
       stroke('M343 27Q417 61 463 26','#222d2666',4);
       stroke('M347 18Q389 2 407 0M372 27Q404 13 425 14M425 4L449 11','#5cbfba',3);
     }else if(id==='smallmouth'){
       stroke('M427 -16L367 -36M426 -14L351 -2M423 -9L368 24','#3c2b18c9',7);
       stroke('M425 -8L390 37','#34271a99',4)
     }
     if(id==='walleye')stroke('M365 -21L405 27M381 -14L409 17M387 -28L417 5','#52411c77',4.2);
     if(id==='sturgeon')stroke('M395 -19L422 -7L483 6M398 -4L431 9L473 9','#ede0ab67',1.3);
   });
   stroke(arc,'#1623209a',2.9);
   c.save();c.translate(2,-1);stroke(arc,'#fff8d486',1.25);c.restore();
   stroke('M'+(g+39)+' '+(-y*.69)+' Q'+(g-19)+' 9 '+(g+38)+' '+(y*.83),'#27211880',1.2);
   if(id==='bluegill'){dot(330,-9,20,16,'#1b2220',.12,'#687e5c',2);dot(322,-8,12,12,'#122529')}
   if(id!=='sturgeon'&&id!=='sucker'){
     let x=id==='bluegill'?461:id==='smallmouth'?437:id==='chinook'?412:id==='walleye'?420:426;
     let mouth='M500 0 Q487 -3 '+(x+11)+' 13 L'+x+' 10';
     paint(mouth+' Q'+(x+2)+' 22 '+(x+7)+' 24 Q478 30 502 7Z',linear(450,0,452,31,'#2b3428','#bea677','#f6e4bd'));
     stroke(mouth,id==='chinook'?'#0c1515':'#202825',id==='chinook'?7:3.2);
     stroke('M494 -3 Q472 -6 '+(x+12)+' 10 Q'+(x+3)+' 12 '+(x+1)+' 7',id==='chinook'?'#573c1c':'#f4daa4',2.6);
     if(id==='walleye')for(let j=0;j<8;j++){
       let x=484-j*6,y=j*.92;paint('M'+x+' '+(y-2)+'l-1 5 -2 -5Z','#ffeec4')
     }
     stroke('M489 10 Q467 20 '+(x+14)+' 19','#fff1cb83',1.45)
   }
   dot(id==='sturgeon'?450:472,id==='sturgeon'?-6:-10,2.6,1.55,'#16211c',.22,'#eef1b277',.85);
   eye(...a.eye);stroke(a.body,'#d0ffd457',1.7)
 });
 if(id==='sturgeon'){
   dot(429,18,11,4,'#927959',.05);dot(428,19,8,2,'#362e24');
   for(let j=0;j<4;j++){let x=451+4*j;stroke('M'+x+' 12 q-1 13 '+(-5+j)+' '+(20-j*.7),'#493e31',2.6);stroke('M'+x+' 12 q-1 12 '+(-5+j)+' '+(20-j*.7),'#d7bc84',1.3)}
 }else if(id==='sucker'){
   dot(485,22,14,5.5,'#d8ab7a',-.29,'#513d2c',1.7);dot(484,24,8,2,'#52382a',-.31)
 }else if(id==='chinook'){
   paint('M463 -12Q500 -13 499 1Q498 10 489 9Q490 5 484 0Z','#544826');stroke('M498 1 Q497 8 489 8','#121915',2.5)
 }
}
function fish(id,a){
 let [x,y]=a.pect;
 let caudal=layer(-4,-76,106,152,()=>tail(id,a));
 let body=layer(52,-144,452,280,()=>{median(id,a);flank(id,a)});
 let limb=layer(-140,-15,154,89,()=>{
   let end=id==='bluegill'?[-126,11]:id==='sturgeon'?[-82,32]:id==='smallmouth'?[-78,34]:[-77,29];
   fan([1,-3],[-4,11],end,[-59,43],[-91,36],14,a.f,'#f5e4ab90');stroke('M1 -3Q-7 2 -5 11','#f0e7b387',2)
 });
 return (ctx,t,seed)=>{
   let phase=seed*6.3+t*({sturgeon:3.55,sucker:4.6,bluegill:8.2}[id]||5.65);
   let pulse=.65+.35*sin(phase*.27);
   ctx.save();ctx.translate(336,0);ctx.rotate(.009*sin(phase+.4));ctx.translate(-336,0);
   ctx.save();ctx.translate(82,0);ctx.transform(1-.18*Math.pow(sin(phase),2)*pulse,-.098*sin(phase)*pulse,0,1,0,0);ctx.translate(-82,0);caudal(ctx);ctx.restore();
   body(ctx);ctx.translate(x,y);ctx.rotate(.18*sin(phase*.88));ctx.scale(.87+.12*sin(phase*.88+.6),.9+.13*cos(phase*.88));limb(ctx);
   ctx.restore()
 }
}
function turtle(){
 const body=layer(2,-118,505,180,()=>{
   paint('M6 5 Q46 18 119 7L110 28 Q72 29 6 5Z','#393f2b');
   paint('M276 12 Q353 4 401 -31 Q425 -50 451 -47 Q493 -45 501 -20 L495 -16 Q486 -2 457 -2 Q424 -3 393 23 Q360 46 295 34Z',linear(449,-44,455,13,'#76713b','#242d22','#373722','#a4a154'),'#182922',3);
   stroke('M384 -12Q405 -27 419 -30 M357 24Q418 2 423 -5L461 -10 M395 13Q429 -1 438 -1','#efd15c',5);
   stroke('M322 26Q384 7 410 -11M369 6L398 -6','#dc6430',5);dot(427,-28,13,7,'#efd552',-.3);
   stroke('M459 -18 Q481 -14 498 -19','#131d12',2.7);
   eye(461,-29,8.5,'#fad044');dot(490,-27,2.2,1.6,'#251d0e');
   paint('M50 4 Q137 81 308 36 Q350 24 380 11 L311 -19Z',linear(205,12,205,48,'#7a401b','#dfa94b','#824929'));
   let dome=paint('M28 1 C61 -27 92 -91 208 -104 C306 -111 348 -50 380 8 Q188 43 28 1Z',linear(201,-107,208,16,'#929375','#384a2c','#353925','#25231d'),'#1c2418',3);
   scoped(dome,()=>{
    for(let x=57;x<403;x+=55){
     let y=(x-205)**2*.0024;
     stroke('M'+x+' 28q-16 -25 -6 -55 l28 -23 -8 -60','#141d14',2.6);
     for(let i=1;i<5;i++)dot(x+19,-37+y*.36,26-i*4,31-i*4,null,.12,'#ccbb6b28',1.8)
    }
    stroke('M44 -17 Q123 -90 303 -75 L372 -43','#10191193',3);
    pepper(410,40,384,-109,21,1.5,'#f7e68742');
    for(let j=0;j<14;j++){
     let x=39+j*25,y=16-(x-206)**2*.0006;
     paint('M'+x+' '+y+' l-8 -12 13 7 9 -4 6 14Z','#bc4824')
    }
   });stroke('M28 1 Q188 43 380 8','#ffa64f',3)
 });
 let paddle=layer(-122,-36,157,98,()=>{
   let p=paint('M8 -20 Q-20 -21 -47 3 L-86 6 Q-108 11 -107 21 L-95 38 Q-85 44 -55 34 L-13 24 Q22 14 8 -20Z',linear(-35,-18,-28,37,'#232a1c','#53502a','#222b20'),'#1c2017',2.4);
   scoped(p,()=>{
    for(let j=0;j<3;j++)stroke('M0 '+(j*9-13)+'Q-52 '+(21+j*6)+' -90 '+(8+13*j),j%2?'#dc6e33':'#debe5b',4);
    pepper(90,-101,-21,3,42,1.5,'#1d291e9b')
   });
   for(let n=0;n<4;n++)stroke('M-90 '+(n*7+15)+'q-17 1 -25 6','#b3a46c',2.5)
 });
 return (ctx,t,s)=>{
   function leg(x,y,r,far){ctx.save();ctx.translate(x,y);ctx.rotate(r);if(far){ctx.scale(.88,.88);ctx.globalAlpha*=.86}paddle(ctx);ctx.restore()}
   let a=3.5*t+s*6;
   leg(137,10,-.4+.5*cos(a),1);leg(324,7,-.92+.94*sin(a),1);
   body(ctx);leg(121,19,-.12-.4*cos(a));leg(323,28,-.76-.72*sin(a))
 }
}
function crayfish(){
 let carapace=layer(-8,-110,518,160,()=>{
   let amber=linear(167,-55,173,22,'#a5a070','#847043','#604429','#302617');
   for(let j=-1;j<2;j++)dot(52,j*14+3,48,17,amber,-j*.32,'#3a3324',2);
   for(let i=0;i<6;i++){
     let x=80+i*22,y=4-22*sin(i*.32);
     let plate=paint('M'+(x-18)+' '+(y-18-i*2)+' q22 -10 39 2 l4 '+(32+i*4)+' q-16 18 -34 6Z',linear(x,y-28,x,y+28,'#cab270','#7f7541','#886137','#362a1d'),'#403b24',2.1);
     scoped(plate,()=>pepper(18,x-18,x+12,y-14,y+23,2,'#2b251a8c'));
     dot(x,y+9,6,4,'#463b1f');
   }
   let shell=paint('M201 -47 Q230 -64 270 -57 L333 -43 L319 -37 Q322 -9 290 9 Q249 27 216 18 Q192 -9 201 -47Z',amber,'#3b301a',2.2);
   scoped(shell,()=>{pepper(95,190,320,-59,20,2,'#3927117c');pepper(67,190,320,-50,20,1.2,'#edba6b8c')});
   stroke('M277 -56Q245 -18 255 16','#382a1c',2.5);stroke('M202 -46 Q234 -59 273 -55','#bfbe89',3.5);
   eye(304,-42,9,'#a78046');
   for(let n=0;n<3;n++)stroke('M313 -29Q362 '+(-84+n*17)+' '+(493-18*n)+' '+(-83+32*n),'#d18f50',2.1)
 });
 let claw=layer(-22,-44,212,100,()=>{
   stroke('M-3 0Q17 14 61 1','#40301b',24);stroke('M-4 -1Q16 13 61 -1','#aa733e',16);
   let hand=paint('M42 -2 Q64 -27 103 -22 Q156 -21 181 -35 Q174 -13 113 1 Q161 16 183 6 Q165 36 91 30 Q45 25 42 -2Z',linear(90,-24,88,34,'#a38352','#776439','#5a3920'),'#412916',2);
   scoped(hand,()=>pepper(83,35,177,-24,28,2,'#d89c48ad'));
   stroke('M112 0L154 -14M115 4L155 13','#e0914c',3);
   stroke('M164 -19L178 -30M158 19L179 10','#262419',5)
 });
 return(ctx,t,s)=>{
   let a=t*3.2+s*4;
   function arm(x,y,b,far){ctx.save();ctx.translate(x,y);ctx.rotate(b);if(far)ctx.scale(.89,.89);claw(ctx);ctx.restore()}
   arm(296,-19,-.1+.12*cos(a),true);
   for(let row=0;row<2;row++){
    if(row===1)carapace(ctx);
    for(let i=0;i<4;i++){
      let x=208+i*25,y=row?5:-5,off=(i-1.6)*33,foot=off+9*sin(a*2+i*3+row*3);
      let d='M'+x+' '+y+'l'+(off*.45)+' 12 l'+(off*.64)+' 25 L'+(x+foot*1.4)+' '+(64+7*sin(a*2+i*3+row*3));
      stroke(d,'#332b1b',9);stroke(d,row?'#b8843e':'#6a522d',5)
    }
   }
   arm(302,5,.15+.12*sin(a));
 }
}
function mussel(){
 return layer(-4,-156,509,309,()=>{
   let path='M3 -12 Q18 -101 154 -116 C220 -123 244 -124 283 -133 C400 -163 493 -99 497 0 C499 151 295 148 174 107 Q-13 60 3 -12Z';
   let shell=paint(path,halo(339,-104,320,'#c1a672','#857641','#585531','#303321','#1d2720'),'#161f17',4);
   scoped(shell,()=>{
    for(let i=0;i<42;i++){
      let a=i*.062+.39,d=random()*.06;
      stroke('M348 -99l'+(500*cos(a+d))+' '+(500*sin(a+d)),'#171f1464',2+random()*11)
    }
    for(let j=1;j<36;j++){
      c.save();c.translate(350,-106);c.scale(j/35,j/35);c.translate(-350,106);
      stroke(path,j%4?'#3e362292':'#131e16da',j%4?3:9);c.translate(-1,2);
      stroke(path,'#f4d59173',2);c.restore()
    }
    pepper(1083,0,500,-150,139,3,'#efe08538');
    dot(291,-74,130,42,halo(292,-74,108,'#e9fff128','#e9fff100'),-.12)
   });
   stroke('M21 32Q152 151 380 122Q501 98 496 -4','#141f1c',9)
 })
}
const factories={crayfish,turtle,mussel};
function get(id){
 if(!cache.has(id)){
   let n=12345;random=()=>((n=n*16807%2147483647)/2147483647);
   if(Object.hasOwn(anatomy,id))cache.set(id,fish(id,anatomy[id]));
   else if(Object.hasOwn(factories,id))cache.set(id,factories[id]())
 }
 return cache.get(id)
}
window.paintAnimal=function(ctx,id,x,y,length,dir=1,time=0,seed=0){
 if(!(length>0))return;
 const render=get(id);if(!render)return;
 ctx.save();ctx.translate(x,y);ctx.scale((dir<0?-1:1)*length/500,length/500);ctx.translate(-250,0);
 c=ctx;render(ctx,time,seed);c=undefined;ctx.restore()
};
window.paintAnimal.prepare=ids=>ids.forEach(get);
})();
