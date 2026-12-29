/* River Brain — downtown streetscape. The path layout is interpreted from the aerial.
   Terrain is shared by the canvas overview and the detailed WebGL view. */
(function(){
'use strict';
const lots=[[-243,469,57,58],[-244,539,57,57],[-246,744,60,111]];
const parkTrees=[[-181,475],[-180,506],[-193,532],[-179,551],[-178,576],[-183,591],[-197,605],[-207,598],[-213,608],[-229,614],[-238,623],[-240,640],[-234,711],[-243,721],[-219,719],[-198,728],[-181,753],[-174,742],[-145,747],[-178,785],[-182,816],[-171,847],[-145,851],[-250,500],[-254,562],[-252,594],[-253,784],[-254,809],[-253,838],[-235,862],[-201,862],[-153,492],[-149,488],[-133,641],[-116,663],[-127,710],[-126,723]];
window.parkTrees=parkTrees;
window.urbanGround=function(ctx,river){
 const west=(z,d=0)=>{const r=river(z);return r.x-r.w/2-d};
 const edge=(a,b,d)=>{let p=[];for(let z=a;z<=b;z+=4)p.push([west(z,d),z]);p.push([west(b,d),b]);return p};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const stroke=(p,w,c)=>{ctx.beginPath();p.forEach((v,i)=>i?(v.length===2?ctx.lineTo(...v):ctx.bezierCurveTo(...v)):ctx.moveTo(...v));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()};
 const polygon=(p,c)=>{ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=c;ctx.fill()};
 const circle=(x,z,r,c)=>{ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 const fill=(x,z,w,d,c)=>{ctx.fillStyle=c;ctx.fillRect(x,z,w,d)};
 const walk=(p,w=3.92)=>{stroke(p,w+1.65,'#7e865d');stroke(p,w,'#decfaf')};
 const park=[...edge(461,862,0),[-260,862],[-256,616],[-240,461]];
 polygon(park,'#78934f');
 polygon([...edge(481,779,7),[-171,762],[-174,715],[-148,632],[-160,584],[-154,489]],'#8da759');
 polygon([...edge(465,862,0),...edge(465,862,10).reverse()],'#738954');
 // Gentle planting beds flank the river walk.
 stroke(edge(461,862,5),6.5,'#e5d5b4');stroke(edge(461,862,9),.88,'#cfbd9b');
 walk([[-179,460],[-172,483,-165,508,-173,533],[-193,597,-153,617,-153,635]],4.25);
 walk([[-176,495],[-119,508,-106,476,west(473,5),473]]);
 walk([[-174,533],[-151,550,-110,516,west(552,5),552]],3.3);
 walk([[-156,619],[-135,630,-120,616,west(604,5),604]],3.9);
 walk([[-153,631],[-141,658,-156,696,-153,714],[-152,731,-158,743,-146,765]],5.4);
 walk([[-151,676],[-132,676,-119,674,west(674,5),674]],4.2);
 walk([[-192,711],[-178,739,-142,709,west(714,5),714]],3.5);
 walk([[-197,728],[-173,726,-165,742,-164,769]],6.4);
 walk([[-237,707],[-221,730,-233,734,-219,755]],4);
 walk([[-259,695],[-235,686,-219,724,-190,710]]);
 walk([[-246,591],[-244,623,-205,591,-176,620]],4.1);
 polygon([[-199,614],[-166,617],[-151,628],[-155,708],[-172,723],[-199,723]],'#c9bda5');
 polygon([[-192,626],[-163,628],[-154,634],[-159,711],[-176,714],[-196,708]],'#dcd3bc');
 for(let z=629;z<714;z+=5)stroke([[-192-(z-620)*.05,z],[-156-(z-620)*.05,z]],.46,'#bcae96');
 // Paths and circular lawns at the end of the pedestrian bridge.
 walk([[-201,867],[-174,858,-199,819,-173,801],[-154,787,-179,774,-148,770],[west(770),770]],7.5);
 walk([[-173,800],[-156,832,-176,850,-151,862]],4.3);
 walk([[-198,784],[-178,787,-187,755,-147,761]],4.4);
 walk([[-151,766],[-120,755,-116,782,west(782,5),782]],4.4);
 walk([[-152,810],[-138,847,-119,836,west(846,6),846]]);
 walk([[-171,831],[-149,828,-149,856,-123,858]],3.6);
 for(let [x,z,r] of [[-143,773,13.7],[-136,805,11],[-157,800,8],[-141,829,8.4]]){
   circle(x,z,r+4.5,'#dacbb1');circle(x,z,r+.45,'#78834e');circle(x,z,r,'#64823b');
   circle(x,z,r*.72,'#719142')
 }
 // Museum lots with dividers, access lanes, stall markings and planting islands.
 for(let [x,z,w,d] of lots){
   fill(x-1.8,z-1.8,w+3.6,d+3.6,'#b9b09d');
   fill(x,z,w,d,'#64676b');stroke([[x-13,z+7],[x+9,z+7]],7.8,'#64676b');
   for(let i=0;i<3;i++){
     const X=x+5+i*18;
     for(let j=9;j<d-5;j+=3.2)stroke([[X-3,z+j],[X+2.4,z+j]],.32,'#b5b8b1');
     stroke([[X+2.4,z+9],[X+2.4,z+d-5]],.41,'#bcbcb2');
     for(let Z of [z+5,z+d-4]){
       fill(X-3.3,Z-1.7,6.6,3.4,'#b9b09c');fill(X-2.9,Z-1.35,5.8,2.7,'#859851')
     }
   }
 }
 // Riverwalk alongside the public museum and terrace.
 polygon([[west(898),898],...edge(898,1030,0),[-199,1030],[-199,1010],[-208,1005],[-209,907]],'#b9b8a0');
 stroke(edge(898,1030,8),9.5,'#e4d7bd');
 stroke(edge(898,1030,13),1.3,'#ab9d87');
 walk([[-200,900],[-196,914,-155,898,-131,915]],5.6);
 walk([[-203,1017],[-190,1023,-155,1012,-134,1020]],5);
 // Calder Plaza and its large pavers.
 polygon([[312,549],[421,547],[423,641],[314,644]],'#cbc0ae');
 for(let i=0;i<=14;i++)stroke([[312+i*7.7,549],[314+i*7.7,643]],.34,'#b6ad9d');
 for(let i=0;i<=12;i++)stroke([[313,550+i*7.7],[421,548+i*7.7]],.34,'#b6ad9d');
 for(let [x,z] of parkTrees)circle(x+1.3,z+2,5.4,'#283a2b47');
 ctx.restore()
};
window.urbanDetails=function({box,beam,ball,glow,bank,rect,add,meshRoof,river,street}){
 if(street)window.urbanGround(street,river);
 const steel='#4c5a60',cream='#e1d7be';
 for(let [x,z,w,d] of lots){
   for(let i=0;i<3;i++)for(let j=0;j<(d-17)/3.2;j++){
     const k=(j*17+i*11+z)%23;
     if(k>=8)continue;
     const X=x+4.7+i*18,Z=z+10.6+j*3.2,col=['#a0493b','#e4e0d4','#657881','#2c3642','#e2e1db','#464f52','#222a2e','#a1a6a6'][k];
     box(X,8.64,Z,4.65,1.26,2.03,col);box(X-.14,9.42,Z,2.7,.68,1.79,'#3b4750');
     box(X-.14,9.86,Z,1.79,.22,1.72,col);
   }
 }
 // Lights, seats and small planted beds are kept out of the temporary construction area.
 for(let z of [480,502,651,685,714,733,804,845]){
   const X=bank(z,-1,10.3);
   box(X,8.92,z,1.16,.42,4.4,'#895e43');box(X-.46,9.53,z,.34,.9,4.4,'#976846');
   for(let dz of [-1.47,1.47])box(X,8.38,z+dz,.88,.76,.33,steel)
 }
 for(let z of [628,654,698,734,757,782,803,841]){
   const X=z<720?-148:-175;
   box(X,11.41,z,.34,6.83,.34,steel);
   box(X,15,z,.91,.86,.91,'#f5e3b9');glow(X,15,z,7,'#ffd68e')
 }
 if(ball&&street){
   for(let [k,[X,Z]] of parkTrees.entries()){
     const h=7.5+(k*17%13)*.68,leaf=['#315737','#62863b','#53713a','#4b6b3d','#709541'][k%5];
     box(X,8+h*.39,Z,.69,h*.78,.69,'#644d36');
     ball(X,8+h*.84,Z,h*.81,h,h*.74,leaf,true);
     ball(X+2,8+h*.8,Z+1.9,h*.66,h*.69,h*.57,leaf)
   }
 }
 // A compact red sculptural silhouette at Calder Plaza.
 const red='#cb4023',dark='#ae311f';
 const panel=(p,c)=>meshRoof([p[0],p[1]],[p[3],p[2]],c,false);
 panel([[382,8,577],[387,8,578],[396,32,589],[392,30,591]],red);
 panel([[392,30,591],[396,32,589],[408,8,579],[404,8,579]],dark);
 panel([[382,8,594],[387,8,593],[400,29,577],[395,27,575]],red);
 panel([[395,27,575],[400,29,577],[403,8,596],[399,8,596]],'#d5482c');
 panel([[386,15,582],[395,27,575],[392,30,591],[384,25,589]],'#dd5032');
 for(let [x,z] of [[384,577],[406,579],[384,594],[401,596]])box(x,8.36,z,5,.7,2.4,red);
 for(let z of [558,618,631])for(let x of [388,409]){
   box(x,8.55,z,5.4,1.1,5.4,cream);box(x,9.3,z,4.41,.6,4.41,'#758b49')
 }
};
})();
