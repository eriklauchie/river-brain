// Illustrative construction equipment and temporary works. Local model axes are +X forward, +Y up.
window.buildWorks = function ({box, beam, ball, glow, river, stage}) {
  if (stage !== 1 && stage !== 2 && stage !== 3) return;
  const winter = stage === 2, pi = Math.PI;
  const bank = z => { const {x,w}=river(z); return x-w/2; };
  let seed = 314159;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd()*a.length)];
  const stone = ['#908375','#b5a491','#807870','#bcae98','#9e9180','#726e69'];
  const bag = ['#fff9e5','#efe9da','#ede6d8','#fffaeb'];
  const yellow='#ffc01d', gold='#f1970a', rubber='#23252a', steel='#565964',
    chrome='#dfdfdb', orange='#fb5a18', glass='#254053', white='#fff9ee';
  function model(x,y,z,yaw=0) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const p=([u,v,w])=>[x+u*c+w*s, y+v, z+w*c-u*s];
    return {
      b:(u,v,w,a,h,d,col,rot=0)=>box(...p([u,v,w]),a,h,d,col,yaw+rot),
      o:(u,v,w,a,h,d,col)=>ball(...p([u,v,w]),a,h,d,col),
      l:(a,b,w,col)=>beam(p(a),p(b),w,col),
      lamp:(u,v,w,r,col)=>glow(...p([u,v,w]),r,col)
    };
  }
  function excavator(x,y,z,dir) {
    const {b,o,l,lamp}=model(x,y,z,-dir*pi/2+.12);
    for(const side of [-1,1]){
      const t=side*2.8;
      b(0,1.2,t,10.9,2.4,2.05,rubber);
      for(const a of [-5.3,5.3])o(a,1.2,t,2.4,2.42,2.05,rubber);
      b(0,1.1,side*3.86,10,1.4,.19,steel);
      for(const a of [-4,0,4])o(a,1.1,side*3.99,1.2,1.2,.28,'#a4916e');
    }
    b(0,2,0,6.9,1.45,5.7,steel);
    b(-.55,3.4,0,11.6,1.45,8.25,gold);
    b(-4.45,5.55,0,4.5,3.5,8.26,yellow);
    b(-6.75,5.4,0,.25,1.65,6.5,rubber);
    b(-3.3,7.3,-1.35*dir,2.3,.3,3.1,steel);
    b(-4.75,8.25,-2.6*dir,.55,2.2,.55,rubber);
    b(.6,5.15,-2.8*dir,6.3,2.15,2.45,yellow);
    for(let a=0;a<4;a++)b(a*.72-4.95,5.8,4.16*dir,.35,1.5,.14,rubber);
    // A glazed cab on the camera-facing side, above a double set of tracks.
    b(1.6,4.62,2.61*dir,5.4,1.35,3.16,yellow);
    b(1.55,7.45,2.61*dir,5,4.3,2.94,glass);
    b(1.55,9.8,2.61*dir,5.55,.58,3.4,yellow);
    for(const a of [-.92,.6,3.99])b(a,7.46,4.09*dir,.25,4.58,.21,rubber);
    b(1.5,8.9,4.11*dir,4.8,.3,.15,'#799da7');
    o(-.24,10.45,2.67*dir,.78,.97,.78,orange);
    lamp(-.24,10.7,2.67*dir,2.6,'#ffac41');
    // Raised double boom, offset piston, dipper and toothed scoop.
    const joint=[10,15.7,-.53*dir], tip=[17.8,13,-.53*dir];
    l([2.15,4.7,-.53*dir],joint,2.25,yellow);
    l(joint,tip,2.19,yellow);
    l([3.9,4.2,.39*dir],[8.5,9.65,.39*dir],.76,gold);
    l([8.5,9.65,.39*dir],[10.7,14.6,.39*dir],.45,chrome);
    l([9.9,17.1,-.53*dir],[15,16.6,-.53*dir],.73,gold);
    l([15,16.6,-.53*dir],[18.8,15.7,-.53*dir],.45,chrome);
    l([18.7,15.7,-.53*dir],[20.9,-.7,-.53*dir],1.78,gold);
    l([19.8,12.6,.15*dir],[21.43,5.8,.15*dir],.66,yellow);
    l([21.43,5.8,.15*dir],[21.6,-1,.15*dir],.4,chrome);
    for(const a of [joint,tip]){
      o(a[0],a[1],a[2],2.55,2.55,2.55,yellow);
      o(a[0],a[1],a[2]+1.3*dir,.86,.86,.3,steel);
    }
    b(20.97,-1.6,-.53*dir,2.35,3.4,4.45,steel);
    b(19.4,-3.12,-.53*dir,4.3,1.4,4.45,rubber);
    for(const w of [-2,-1,0,1])b(16.94,-3.58,w*dir,1.6,.5,.55,steel);
  }
  function truck(x,y,z,angle,loaded) {
    const {b,o,l}=model(x,y,z,angle);
    b(0,2,0,15.2,1.2,5.4,steel);
    for(const side of [-1,1]){
      for(const a of [-5.6,-2.35,5.2]){
        o(a,1.51,side*2.83,3.1,3.04,1.72,rubber);
        o(a,1.51,side*3.68,1.35,1.4,.25,'#a99573');
      }
    }
    b(5.63,4,0,4.91,2.65,6.21,loaded?yellow:white);
    b(5.36,6.03,0,4.34,2.63,5.93,glass);
    b(5.32,7.55,0,4.91,.68,6.44,loaded?yellow:white);
    b(8.14,3.95,0,.2,1.83,3.42,rubber);
    b(8.28,2.55,0,.6,.71,6.5,chrome);
    b(3.05,6.35,-2.79,.51,5.7,.51,steel);
    b(-2.57,3.86,0,10.7,1.1,6.77,'#a66722');
    for (const side of [-1,1]) {
      b(8.16,4.2,side*2.43,.22,.72,1.17,white);
      b(-2.6,5.38,side*3.22,10.7,3.66,.6,gold);
      for(let i=0;i<5;i++)b(-7.35+i*2.28,5.4,side*3.64,.43,3.7,.38,yellow);
      b(-2.59,7.12,side*3.36,10.95,.5,.7,yellow);
    }
    for(const a of [-7.79,2.64])b(a,5.41,0,.7,3.75,6.85,yellow);
    if(loaded)for(let i=0;i<12;i++)o(-6.4+(i%4)*2.53,6.1+rnd()*.94,-1.73+Math.floor(i/4)*1.71,3.68,2.84,2.21,pick(stone));
  }
  function drum(x,y,z) {
    box(x,y+.16,z,1.9,.32,1.9,rubber);
    box(x,y+1.35,z,1.46,2.37,1.46,orange);
    box(x,y+1.7,z,1.53,.65,1.53,white);
  }
  function heap(x,y,z,r) {
    ball(x,y,z,1.8*r,.98*r,1.84*r,pick(stone));
    for(let i=0;i<23;i++){
      const a=i*2.39996, t=Math.sqrt(i/23), s=(.29+rnd()*.31)*r;
      ball(x+t*r*Math.cos(a)*.89,y+(1-t)*r*.56,z+t*r*Math.sin(a)*.89,s*1.2,s,s,pick(stone));
    }
  }
  // West bank work yard. Fence follows the bank, with a gate at each end.
  const yard=8.6;
  const mid=bank(575)-36;
  box(mid,8.24,575,49,.72,89,winter?'#b3afa7':'#bba789');
  for(let i=0;i<2;i++){
    const {b}=model(mid-15,yard,546+i*22);
    b(0,1.05,0,5.28,1.55,15.96,steel);
    b(0,3.7,0,6.82,4.7,17.17,'#eeeae4');
    b(0,6.14,0,7.26,.51,17.51,'#fffdf2');
    b(0,6.74,-4,3.52,.87,3.29,'#b8babd');
    b(-3.46,3.78,3.42,.25,3.87,2.35,'#6b8591');
    for(const side of [-1,1])b(side*3.46,4.28,-3.94,.21,1.82,4.3,glass);
  }
  for(const side of [-1,1]) {
    const x = mid+side*24.5;
    for(let i=0;i<=12;i++) box(x,10.39,531+i*7.34,.6,3.83,.6,steel);
    for(const y of [9.05,11.68])beam([x,y,531],[x,y,619],.44,'#898b8c');
    for(const z of [531,619]){
      for(let i=0;i<4;i++)box(mid+side*(7+i*5.79),10.3,z,.63,3.83,.63,steel);
      for(const y of [9.05,11.68])beam([x,y,z],[mid+side*7,y,z],.44,'#898b8c');
      drum(mid+side*6.35,yard,z);
    }
  }
  for(const dz of [551,589,610]) {
    box(mid-24.8,10.66,dz,.3,2.07,6.2,orange);
    box(mid-25,10.66,dz,.17,.66,5.78,white);
  }
  heap(mid+12,yard,551,winter?6:9);
  heap(mid+15,yard,568,winter?5:7);
  heap(mid-13,yard,602,winter?6:9);
  if (winter) return;
  truck(mid+8,yard,597,pi/2,false);
  // Staging at the upstream or downstream end of the park, depending on season.
  const dir=stage===1?1:-1, z=stage===1?624:530;
  const bx=bank(z), reach=river(z).w/2-15, h=5.35;
  const r=reach-17;
  const Z=t=>z+t*dir;
  box(bx+reach/2-1.6,2.05,z,reach+3.2,6.58,20.3,'#998978');
  box(bx+reach/2-1.6,h-.24,z,reach+3.2,.48,16.8,'#d3b993');
  for(let i=0;i<7;i++) {
    const top=8.27-(i/6)*2.91;
    box(bx-9+i*3,(top+1)/2,z,3.12,top-1,16.8,'#c8b18c');
  }
  box(bx+r-5,2.04,Z(14),26,6.55,19.98,'#b5a080');
  for(let i=0;i<34;i++){
    const u=rnd()*reach;
    const t=(i%2?1:-1)*(9.6+rnd()*1.9);
    if(t>0 && u>r-19)continue;
    ball(bx+u,1.15+rnd()*1.75,Z(t),4+rnd()*3,4.15,4.55,pick(stone));
  }
  for(let i=0;i<5;i++){
    const u=14+i*(reach-20)/4;
    drum(bx+u,h,Z(-7.7));
    if(u<r-19)drum(bx+u,h,Z(7.7));
  }
  const finish=stage===1?51:48;
  const rim = [
    [bank(Z(finish))-1, Z(finish)],
    [bx+r+1, Z(finish)],
    [bx+r+10, Z(finish-8)],
    [bx+r+10, Z(15)],
    [bx+r+7, Z(9)]
  ];
  // Hand-laid pale cofferdam and a shallow dewatered area at the former ledge.
  const bedW=r+1;
  box(bx+bedW/2,.26,Z((finish+10)/2),bedW,.56,finish-10,'#a5957e');
  box(bx+r+3,.26,Z((finish+11)/2),9,.55,finish-24,'#a5957e');
  for(let i=1;i<rim.length;i++){
    const [x0,z0]=rim[i-1], [x1,z1]=rim[i];
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/3.76);
    beam([x0,1.06,z0],[x1,1.06,z1],3.07,'#d5cec2');
    for(let j=0;j<n;j++){
      for(const level of [0,1]){
        const t=(j+level*.43)/n;
        ball(x0+(x1-x0)*t,1.1+level*1.92+rnd()*.3,z0+(z1-z0)*t,level?4.47:5.73,3,level?4.44:5.27,pick(bag));
      }
    }
  }
  truck(bx+reach*.33,h,z+.67,-.03,true);
  excavator(bx+r-9,h,Z(16.7),dir);
  heap(bx+14,.55,Z(finish-9),4.8);
  heap(bx+22,.55,Z(finish-15),4);
};
