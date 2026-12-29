/* Oxford / Butterworth. Metres E and S of the River Brain origin.
   Trail alignment from the accompanying corridorData OpenStreetMap extracts
   (© OpenStreetMap contributors, ODbL). Dimensions from HistoricBridges.org.
   Small park features illustrate the city design, not an as-built survey. */
window.oxfordTrail=(()=>{
 const src={
  city:'https://www.grandrapidsmi.gov/city-news/posts/oxford-trail/',
  design:'https://grandriver.network/wp-content/uploads/2023/09/ARPA-4003-Oxford-Trail-Renderings-Spring-2024.pdf',
  bridge:'https://historicbridges.org/bridges/browser/?bridgebrowser=michigan%2Fgrandplate%2F',
  river:'https://grandriver.network/projects/oxford-trail/',
  county:'https://www.kentcountymi.gov/518/Kent-Trails',
  parks:'https://www.kentcountymi.gov/DocumentCenter/View/846/Trail-Map-PDF',
  input:'https://publicinput.com/h6432',
  creek:'https://grandriver.network/projects/plaster-creek-trail/'
 };
 // Kent Trails has overlapping ways on the former interurban right of way.
 // The straight girder deck is 680 ft long, centred on its mapped approach.
 const axis=[56/Math.hypot(56,214),214/Math.hypot(56,214)];
 const along=ft=>axis.map((v,i)=>+([-904,2366][i]+v*(ft-340)*.3048).toFixed(2));
 const bridge=[along(0),along(680)],piers=[180,280,380,480].map(along);
 const north=[-892,2029],junction=[-942,2193],oxford=[-815,3038],godfrey=[-621,2968],hall=[-979,3632];
 const lines=[
  [north,[-893,2086],[-933,2143],junction,[-940,2223],bridge[0],bridge[1],[-876,2473],[-809,2735],[-798,2797],[-792,2858],[-798,2965],[-803,2997],oxford],
  [oxford,[-817,3053],[-831,3050],[-835,3030],[-849,3034],[-850,3050],[-836,3065]],
  [[-852,2566],[-850,2575],[-848,2551],[-819,2655],[-836,2634],[-835,2633]]
 ];
 // These extensions are in the December street data. Separate them from the
 // original trail so that mapped pavement never implies a public opening.
 const extensions=[
  [[-798,2965],godfrey],
  [oxford,[-809,3048],[-845,3179],[-884,3202],[-939,3389],[-922,3393],[-925,3441]],
  [[-937,3482],hall]
 ];
 // Only interpolate the unverified crossing. No invented route to Plaster Creek.
 const proposed=[[[-925,3441],[-937,3482]]];
 const connections=[
  [junction,[-955,2221],[-1082,2311],[-1115,2307],[-1126,2325],[-1195,2362],[-1359,2442],[-1424,2456],[-1529,2517],[-1578,2529],[-1693,2577],[-1764,2584],[-1814,2589],[-1870,2616],[-1966,2618],[-2021,2630],[-2178,2700],[-2460,2744],[-2504,2744],[-2531,2703],[-2535,2682],[-2502,2585],[-2447,2490],[-2436,2454],[-2388,2375],[-2347,2222],[-2336,2149],[-2344,2070],[-2361,2034]],
  [north,[-1032,2028],[-1102,2041],[-1173,2051],[-1266,2024],[-1496,2020],[-1762,2001],[-1784,2008],[-1837,1995],[-2083,1988],[-2227,1991],[-2315,2014],[-2361,2034]],
  [[-1762,2001],[-1769,2127],[-1759,2182],[-1758,2399],[-1749,2533],[-1764,2584]],
  [[-2361,2034],[-2426,2073],[-2498,2146],[-2522,2288],[-2553,2378],[-2586,2436],[-2620,2489],[-2699,2572],[-2805,2665],[-2875,2715]]
 ];
 const labels=[
  ['Wealthy Street',north,'The Oxford Trail starts on the west side of the Grand River. The park loop leads west toward Kent Trails.',src.city],
  ['Oxford Trail Bridge',piers[1],'The former Michigan Railway crossing carries the trail over the Grand River and Market Avenue. The 680-foot deck includes a former swing span.',src.bridge],
  ['Chestnut Street',[-848,2551],'The city design adds an overlook and parking at Chestnut, with outdoor exercise space farther south.',src.design],
  ['Oxford Street Trailhead',[-836,3065],'At 751 Oxford Street SW, the project adds play and gathering spaces beside the trail. A separate street bridge crosses the path here.',src.city],
  ['Godfrey Avenue',godfrey,'The eastern extension links the linear park to Godfrey Avenue and the Roosevelt Park neighborhood.',src.city],
  ['Hall Street',hall,'The south extension reaches Hall Street. A future link to the Plaster Creek Trail is a separate project.',src.creek],
  ['Butterworth Park',[-1764,2584],'The river path and the north side of the loop meet at a cross-park path. The network connects Black Hills with Kent Trails.',src.river],
  ['Kent Trails North',[-2498,2146],'The north trailhead on Butterworth Drive connects the city trail network with Millennium Park and the westward route toward Johnson Park.',src.parks]
 ].map(([name,p,note,source])=>({name,p,note,source}));
 function details({road,grass,grove,building}){
  const ll=([x,z])=>[x/81500-85.6752,42.97444-z/111000];
  const path=(w,...a)=>road(a.map(ll),w);
  const fill=(c,...a)=>grass(a.map(ll),c);
  const box=(x,z,w,h,c,a=0)=>fill(c,...[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[x+(u*Math.cos(a)-v*Math.sin(a))/2,z+(u*Math.sin(a)+v*Math.cos(a))/2]));
  const hut=(x,z,w,d,h,c,a=0)=>building(ll([x,z]),w,d,h,c,a);
  // Continue the existing street centreline to the Butterworth junction.
  path(12,[-1335,2007],[-1501,2005],[-1744,1992],[-1884,1978],[-2152,1971],[-2281,1975],[-2364,2009],[-2431,1986],[-2504,1960]);
  fill('#9baa69',[-1091,2065],[-1485,2053],[-1724,2034],[-1725,2540],[-1554,2492],[-1352,2409],[-1181,2327]);
  fill('#909f61',[-1802,2053],[-2234,2016],[-2301,2069],[-2306,2269],[-2364,2415],[-2478,2680],[-2271,2681],[-2052,2614],[-1797,2566]);
  // North trailhead and reclaimed low ground, west of the loop.
  fill('#728d5c',[-2451,2079],[-2415,2100],[-2398,2198],[-2436,2293],[-2498,2308],[-2475,2170]);
  box(-2562,2154,39,105,'#8c9189',.44);
  path(6,[-2580,2099],[-2545,2114],[-2582,2200],[-2621,2184]);
  hut(-2601,2258,19,13,5,'#777364',.47);
  // Linear green space from the bridge landing to Oxford. Chestnut already
  // exists in the street data. The Court lies in the street bridge's shade.
  fill('#7d9a57',[-909,2499],[-858,2481],[-766,2808],[-765,2937],[-791,3077],[-870,3080],[-875,2900],[-864,2766]);
  box(-837,2579,11,25,'#a2a298',-.27);
  box(-813,2694,17,35,'#c0b191',-.24);
  box(-839,2865,31,17,'#d2c8b1');
  hut(-846,2865,9,8,4.5,'#e0dfcc');hut(-831,2865,9,8,4.5,'#e0dfcc');
  for(let r of [9,14,19])for(let i=-3;i<=3;i++){
    const a=i*.32;box(-858+r*Math.cos(a),2902+r*Math.sin(a),1.6,2.7,'#a59a83',a)
  }
  box(-827,3004,24,39,'#85b6c1',.09);box(-827,2994,21,14,'#bd8660',.09);
  hut(-826,2994,5,5,7,'#476778');
  box(-834,3040,15,12,'#8ba090',.02);box(-834,3043,5,5,'#bb8466');
  path(10,[-657,3083],[-715,3052],[-775,3045],[-822,3044],[-905,3044]);
  path(12,[-1170,3634],hall,[-780,3627],[-596,3626]);
  for(const [x,z,w,h,n] of [
    [-1298,2091,93,19,29],[-1461,2427,56,15,16],[-1713,2313,17,126,27],[-1778,2257,15,99,19],
    [-2006,2572,55,28,18],[-2265,2617,86,31,23],[-2388,2351,16,77,23],[-2483,2412,27,101,40],
    [-2461,2142,24,63,21],[-2521,2064,28,32,18],[-2596,2191,23,56,19],[-2387,2088,19,64,22],
    [-886,2601,16,49,12],[-863,2714,21,59,21],[-851,2816,19,29,10],[-774,2863,9,59,13],
    [-866,2950,14,40,13],[-774,3014,10,31,7],[-820,3134,10,29,8],[-891,3298,16,43,10],[-966,3525,10,28,7]
  ])grove(ll([x,z]),w,h,n);
 }
 return {lines,extensions,proposed,connections,endpoints:[north,oxford],bridge,piers,pivot:piers[1],labels,details};
})();
