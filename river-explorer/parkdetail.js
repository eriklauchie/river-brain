/* Park-to-park atlas. Coordinates run east, south in metres. Parcel and building
   anchors follow the shared OSM layer. Feature outlines are illustrative.
   Two local transforms register the design plans against streets and buildings. */
(()=>{
'use strict';
const canalPlan='https://grandriver.network/wp-content/uploads/2023/09/5a_Canal-Park-Site-Concept.pdf';
const marketPlan='https://grandriver.network/wp-content/uploads/2023/09/East-Riverfront-Phase-1_Plan.pdf';
const sixthPlan='https://www.grandrapidsmi.gov/media/egdhpan2/sixth-street-resource-guide.pdf';
const fishPlan='https://www.grandrapidsmi.gov/files/assets/public/v/2/departments/parks-and-recreation/files/parks/parks-master-plan/2022-gr-parks-strategic-master-plan-appendix.pdf#page=199';
const fordPlan='https://www.grandrapidsmi.gov/media/bbqf3x2m/ah-nab-awen-brochure.pdf';
const C=(u,v)=>[204+(v-288)*.281+(u-1042)*.003,-524-(u-1042)*.282+(v-288)*.003];
const M=(u,v)=>[-43+.199*(u-1260)+.241*(v-647),1632-.241*(u-1260)+.199*(v-647)];
const loc=(name,[x,z],area,note,source)=>({name,x:Math.round(x),z:Math.round(z),area,note,source});
window.parkLandmarks=[
 loc('Canal Park launch',C(1202,256),'leonard','The canoe and kayak launch sits beside the terraced river steps, north of the playscape.',canalPlan),
 loc('Owashtanong playscape',C(948,292),'leonard','The play area sits between the open lawn and the restroom building along Monroe Avenue.',canalPlan),
 loc('Canal Park pavilion',C(514,257),'leonard','The event pavilion faces the Grand River near the Newberry Street end of the park.',canalPlan),
 loc('Sixth Street picnic shelter',[155,-121],'sixth','The east bank park connects the bridge, open lawn and riverside picnic area.',sixthPlan),
 loc('Fish ladder overlook',[-29,15],'sixth','At the west end of Sixth Street Dam, a series of pools gives fish a way past the dam. The riverwalk passes beside the overlook.',fishPlan),
 loc('Gerald R. Ford Presidential Museum',[-177,669],'core','The museum faces the river across Ah-Nab-Awen Park. The park name means “Resting Place.”',fordPlan),
 loc('Riverfront terraces',M(1055,179),'market','The first phase of the east riverfront plan places stepped seating and a path to the water between the amphitheater lawn and the river.',marketPlan),
 loc('Planned kayak launch',M(177,265),'market','The site plan places a barrier-free kayak launch just upstream of the CSX rail crossing.',marketPlan)
];
window.moreParks=function({grass,grove,pier,building,road}){
 const P=([x,z])=>[x/81500-85.6752,42.97444-z/111000],GRID=(x,z)=>[x,z];
 const path=(f,p)=>Array.from({length:p.length/2},(_,i)=>P(f(p[2*i],p[2*i+1])));
 const dense=(f,p)=>{let a=path(f,p);return a.flatMap(([x,z],i)=>{let [u,v]=a[(i+1)%a.length];return [[x*.82+u*.18,z*.82+v*.18],[x*.18+u*.82,z*.18+v*.82]]})};
 const patch=(f,c,...p)=>grass(path(f,p),c),soft=(f,c,...p)=>grass(dense(f,p),c);
 const trees=(f,pts)=>pts.forEach(([u,v,w,d,n])=>grove(P(f(u,v)),w,d,n));
 const edge=(f,w,...p)=>pier(path(f,p),w);
 const bed=(f,c,u,v,w,d)=>grass(Array.from({length:24},(_,i)=>P(f(u+w*Math.sin(i*Math.PI/12),v+d*Math.cos(i*Math.PI/12)))),c);
 const ribbon=(f,c,w,...p)=>{
   const a=Array.from({length:p.length/2},(_,i)=>f(p[2*i],p[i*2+1]));
   const side=l=>a.map(([x,z],i)=>{let [X,Z]=a[Math.max(i-1,0)],[u,v]=a[Math.min(i+1,a.length-1)],W=l*.5*w/(Math.hypot(X-u,Z-v)||1);return P([x+W*(Z-v),z-W*(X-u)])});
   grass([...side(1),...side(-1).reverse()],c)
 };
 const stone='#e4d5b7',land='#92af66',wood='#64854c',light='#a9bb71',sand='#cbbb9d',dark='#637e4c';
 const walk=(f,...p)=>ribbon(f,stone,3.6,...p);
 // Indian Mill Creek mouth, west bank woodland and the Leonard to Ann trail.
 soft(GRID,'#77985f',-63,-2343,39,-2342,60,-2246,56,-2157,11,-2103,-56,-2091,-69,-2147,-41,-2204);
 patch(GRID,land,226,-2330,269,-2336,260,-1920,265,-1710,268,-1504,277,-1156,244,-1157,227,-1723);
 trees(GRID,[[31,-2204,20,75,32],[26,-2117,21,36,20],[255,-2206,5,82,11],[256,-1965,4,87,9],[258,-1712,6,72,12],[266,-1455,6,91,14],[268,-1235,5,54,9]]);
 // Canal Park. Newberry Street at the south, the old restroom building at
 // the middle of the park and the offset north property edge tie the plan to OSM.
 soft(C,wood,90,115,450,165,525,180,464,210,185,173,90,160);
 soft(C,light,591,188,725,199,835,218,906,234,880,310,776,294,662,247);
 patch(C,sand,463,214,521,190,565,216,590,286,462,286);
 building(P(C(511,256)),9.5,17.9,5.5,'#b67a43',.012);
 edge(C,5,489,176,535,184,574,191);
 walk(C,426,181,510,191,574,209,634,252,701,282,856,318,1015,334,1076,325,1205,371,1341,371,1430,354,1612,391,1737,463,1845,480,1960,470);
 edge(C,3.2,651,259,627,239,580,232,548,252);
 soft(C,'#b7c9bb',894,250,925,236,977,251,1010,275,1014,317,981,327,948,320,903,318,892,283);
 bed(C,'#739e9c',931,274,25,32);bed(C,'#d7a558',931,263,13,10);
 bed(C,'#6d9498',975,295,24,23);bed(C,'#edbd72',978,296,12,10);
 walk(C,878,317,909,289,934,302,952,271,982,259,1000,282,999,316,1020,333);
 soft(C,'#b9a986',1046,330,1094,328,1142,360,1108,380,1071,372);
 walk(C,1069,270,1140,292,1204,316,1268,331,1335,295,1389,317,1440,337);
 soft(C,land,1107,378,1266,361,1348,340,1412,365,1418,454,1253,421);
 edge(C,3.5,1205,311,1202,255,1180,253,1223,255);
 for(let v=0;v<4;v++)edge(C,1.7,1238,316+v*8,1288,317+v*8,1320,300+v*8);
 edge(C,4.1,1433,342,1439,316,1456,319);
 edge(C,3.3,1856,431,1888,404,1904,413);
 trees(C,[[242,154,4,26,9],[435,201,5,15,5],[598,256,4,10,4],[715,231,6,12,4],[874,272,5,12,4],[1099,297,5,10,5],[1265,391,5,17,5],[1372,401,6,7,4],[1568,378,3,14,4],[1738,449,9,14,5],[1946,479,6,21,6]]);
 // Sixth Street bridge lawns. Picnic and utility structures already come
 // from the mapped building footprints. Keep the recreation field open.
 soft(GRID,light,172,-222,203,-223,206,-61,190,-51,166,-60,166,-133,175,-173);
 walk(GRID,163,-223,194,-218,205,-207,205,-151,198,-127,169,-122,157,-122);
 walk(GRID,200,-126,200,-72,196,-58,176,-46,159,-54,151,-65);
 soft(GRID,sand,163,-53,196,-51,215,-35,214,-16,162,-17,158,-33);
 edge(GRID,4,155,-37,141,-34,132,-31);
 for(let j=0;j<5;j++)edge(GRID,1.48,136+j*2.3,-17,135+j*2.3,-9,132+j*2.3,-5);
 trees(GRID,[[187,-209,12,5,5],[207,-170,3,21,6],[202,-84,4,15,3],[175,-73,4,7,2],[149,-151,1,12,3],[165,-33,4,5,2],[132,74,3,24,5],[129,166,2,18,5]]);
 // Fish Ladder Park. The stepped channel, viewing edge and landing are
 // drawn over the river surface. The dam itself belongs to stretch.js.
 patch(GRID,land,-153,-14,-32,-7,-27,30,-36,116,-80,93,-136,20);
 soft(GRID,'#84918a',-150,-15,-96,-12,-79,12,-80,25,-108,35,-126,23);
 walk(GRID,-119,26,-94,41,-67,36,-50,33,-37,35);
 walk(GRID,-76,88,-58,66,-50,51,-41,45);
 edge(GRID,4.1,-51,9,-39,8,-28,13,-28,28,-37,31);
 edge(GRID,2.8,-28,-6,-17,-5,-18,37,-29,41);
 for(let j=0;j<6;j++)edge(GRID,1.65,-29,-3+j*7,-18.3,-2+j*7);
 trees(GRID,[[-119,5,17,8,6],[-102,49,7,9,5],[-73,62,9,12,5],[-58,90,8,12,4],[-64,21,4,3,2],[-44,117,3,5,2]]);
 // West bank strip and the Ah-Nab-Awen lawns around the Ford Museum.
 patch(GRID,wood,-49,119,-25,136,-26,322,-35,419,-52,434,-56,344,-49,244);
 trees(GRID,[[-53,158,6,24,7],[-52,242,6,19,5],[-55,326,4,18,5],[-60,404,4,16,3]]);
 patch(GRID,land,-169,462,-46,462,-57,536,-69,594,-68,716,-83,863,-192,859,-180,735,-153,727,-150,612,-164,581);
 soft(GRID,light,-137,481,-74,471,-77,532,-91,618,-123,607,-133,553);
 walk(GRID,-141,460,-135,502,-139,548,-144,582,-122,626,-119,690,-116,718,-107,772);
 walk(GRID,-139,505,-110,518,-85,502,-64,482);
 walk(GRID,-140,537,-122,549,-97,541,-75,552);
 walk(GRID,-118,632,-95,629,-86,609);
 patch(GRID,stone,-154,620,-128,618,-114,633,-118,705,-134,723,-158,721);
 patch(GRID,'#539194',-138,632,-124,632,-128,708,-142,708);
 walk(GRID,-117,671,-90,671,-81,662);
 walk(GRID,-150,718,-132,731,-102,718,-80,715);
 walk(GRID,-169,862,-146,835,-148,810,-135,793,-122,774,-97,770,-77,771);
 walk(GRID,-115,779,-97,795,-99,827,-113,861);
 for(let [x,z,r] of [[-109,771,13.5],[-100,804,11.5],[-121,800,7.5],[-106,828,8.5]]){
   bed(GRID,stone,x,z,r+4,r+4);bed(GRID,'#6c8d48',x,z,r,r)
 }
 trees(GRID,[[-144,488,6,19,5],[-144,571,6,21,6],[-151,602,7,5,3],[-95,647,3,10,3],[-98,710,4,7,2],[-146,746,6,12,4],[-144,805,6,20,4],[-132,853,11,3,4]]);
 // Lyon Square overlook and the museum's riverside pedestrian terrace.
 bed(GRID,stone,67,799,11,11);edge(GRID,4.8,72,799,60,799,60,805);
 edge(GRID,3.9,-96,925,-89,940,-89,955,-86,972,-92,990,-100,1007);
 soft(GRID,light,-157,1054,-96,1054,-95,1086,-157,1083);
 walk(GRID,-159,1084,-139,1068,-109,1061,-94,1069);
 trees(GRID,[[-147,1061,7,3,3],[-127,1081,10,3,3],[-190,1273,6,10,3]]);
 // East Riverfront Phase 1 plan. The terrace, pocket green and kayak launch
 // are design features. The host's dashed route communicates work status.
 soft(M,land,110,352,315,244,530,210,840,173,1130,139,1351,111,1336,249,1200,377,1163,300,1113,249,779,251,481,256,343,312,207,444,173,576,186,654,108,651);
 soft(M,light,1167,215,1251,192,1300,228,1286,286,1214,361,1211,292);
 soft(M,'#849d58',502,273,824,254,1054,228,1152,244,1204,303,1190,405,1155,493,1099,502,1091,337,1012,298,942,279,743,289);
 walk(M,162,648,139,576,132,480,171,400,211,330,312,289,436,240,562,222,751,222,905,208,1058,233,1154,202,1241,165,1346,143);
 edge(M,6,695,221,744,214,780,207);
 soft(M,sand,937,180,998,155,1058,139,1124,143,1116,169,1044,201,994,200);
 for(let n=0;n<4;n++)edge(M,1.65,989,151+n*8,1040,158+n*8,1096,152+n*8,1122,142+n*8);
 walk(M,1036,222,1009,201,977,188,905,190,846,201);
 edge(M,3.4,213,330,176,264,156,274,193,255);
 walk(M,1188,220,1255,203,1289,226,1290,258,1257,308);
 trees(M,[[128,495,9,13,7],[206,352,7,13,6],[330,280,12,6,7],[444,237,6,7,4],[624,222,10,5,5],[819,201,7,5,3],[958,188,5,6,3],[1164,188,12,7,5],[1305,188,7,5,4],[1271,274,4,8,3]]);
 // Mark the curved seating bowl as landscape bands. Leave mapped structures intact.
 const arc=(radius,c,w)=>{
   let pts=[];
   for(let j=0;j<=30;j++){let t=-1.55+j*.051;pts.push(798+radius*Math.cos(t),547+radius*Math.sin(t))}
   ribbon(M,c,w,...pts)
 };
 arc(171,'#d1c7b2',35);
 for(let i=0;i<7;i++)arc(95+i*25,i===3?'#c4c1b6':'#9d9c92',3.45);
};
})();
