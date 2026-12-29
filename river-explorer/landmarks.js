// Landmarks for the regional relief, with proportions simplified for map scale.
window.miniature = function miniature(name,{box,beam,ball}){
  const pair=[-1,1], tau=2*Math.PI, cos=Math.cos, sin=Math.sin;
  const white='#f7f5e9', red='#cf3121', dark='#283c46', steel='#99adb3', wood='#835538', glass='#245772';
  function tree(x,z,h,i){
    const leaf=['#4c8243','#769c4b','#2e694a','#a2b85b','#709243','#3c7856'][i%6];
    box(x,h*.26,z,h*.09,h*.52,h*.09,'#76523a');
    if(i%3===2){
      for(let k=0;k<3;k++)ball(x,h*(.43+.21*k),z,h*(.53-.114*k),h*.46,h*(.53-.114*k),leaf);
    }else{
      ball(x,h*.67,z,h*.63,h*.72,h*.59,leaf);
      ball(x-h*.16,h*.53,z+h*.09,h*.46,h*.5,h*.49,leaf);
      ball(x+h*.14,h*.63,z-h*.03,h*.45,h*.59,h*.45,leaf);
    }
  }
  function ring(x,y,z,rx,rz,thick,c,n=16) {
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      beam([x+rx*cos(a),y,z+rz*sin(a)],[x+rx*cos(b),y,z+rz*sin(b)],thick,c);
    }
  }
  if(name==='park'){
    [[-12,-4,17],[0,-9,21],[10,-3,23],[0,5,13],[-9,8,10],[14,5,12]].forEach((v,i)=>tree(...v,i));
    return;
  }
  if(name==='light'){
    // Grand Haven south pier, outer fog signal house and inner tower.
    box(0,1,0,43.5,2,10.5,'#918b82');
    box(0,2,0,43.7,.5,10.8,'#d9d3c3');
    box(-15,4,0,10.5,3.7,9.8,white);
    box(-15,8.8,0,10,6,9.3,red);
    for(const d of pair){
      for(let i=0;i<=10;i++)beam([-20.6,15.05-i*.335,d*i*.505],[-9.4,15.05-i*.335,d*i*.505],.68,'#643631');
      if(d===1)for(let i=-2;i<=2;i++){
        const z=i*1.75,h=3.4-Math.abs(i)*1.12;
        box(-15,11.7+h/2,z,10,h,1.81,red);
      }
      for(let i=0;i<3;i++)box(-18+i*3.1,9.4,d*4.69,1.55,2.6,.18,'#612a27');
    }
    box(-17,15.5,0,2.4,2,2.6,red);
    box(-17,16.9,0,1.9,1.1,1.9,'#ffca77');
    ball(-17,17.65,0,3,.99,3,red);
    // Tapering iron tower, octagonal lantern and rail.
    for(let i=0;i<8;i++){
      const d=7.35-i*.334;
      for(let j=0;j<3;j++) box(10,3.45+i*2.33,0,d,2.4,d*.57,i===0?white:red,j*tau/6);
    }
    for(const y of [21.9,25.9])ball(10,y,0,y===21.9?7.3:5,1,y===21.9?7.3:5,'#aa251c');
    ring(10,23.7,0,3.53,3.53,.24,'#6c2522',12);
    box(10,23,0,3.86,2.25,3.86,red);
    box(10,24.9,0,3.3,1.9,3.3,'#ffcf89');
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      box(10+3.46*cos(a),22.86,3.46*sin(a),.19,1.79,.19,'#6e2822');
      box(10+2*cos(a),24.9,2*sin(a),.28,2,.28,'#943527');
    }
    ball(10,26.5,0,4,1.9,4,red);
    box(10,28,0,.38,2.6,.38,'#763536');
    box(3,8.6,-3.6,36,.57,2.5,dark);
    for(let x=-10;x<=21;x+=5){
      for(const d of pair)beam([x,2.2,-3.52+d*1.6],[x,8.8,-3.52+d*.79],.39,dark);
      beam([x,4.8,-2.58],[x+1.85,8.53,-2.58],.27,dark);
      box(x,10.1,-2.44,.22,3,.22,dark);
      ball(x,11.8,-2.44,.79,.91,.79,'#ffe7a9');
    }
    for(const z of [-2.5,-4.6]) box(3,10.56,z,36,.2,.2,dark);
    return;
  }
  if(name==='ada'||name==='falls'){
    // Both bridges have weathered timber, clerestory openings and shingle roofs.
    const ada=name==='ada',yaw=ada?1.01:-.93, c=cos(yaw),s=sin(yaw);
    const point=([x,y,z])=>[x*c+z*s,y,z*c-x*s];
    const B=(x,y,z,w,h,d,col)=>box(...point([x,y,z]),w,h,d,col,yaw);
    const L=(a,b,t,col)=>beam(point(a),point(b),t,col);
    const siding=ada?['#a05036','#8c432f','#9e553a','#87432f']:['#907762','#806855','#796351','#9a836a'];
    const trim=ada?'#5f372c':'#594335',roof=ada?'#534e49':'#716457';
    for(const d of pair){
      B(0,2,d*14.5,13,4,4,'#ad9d83');
      B(0,4,d*14.5,14,.8,4.65,'#dfd5c0');
      B(d*5.7,9.3,0,1,9.8,32,trim);
      for(let i=0;i<26;i++) B(d*6.12,9.42,(i-12.5)*1.23,.46,9.55,1.22,siding[(i*7+i%3)%4]);
      for(let i=-4;i<=4;i++) B(d*5.79,15.17,i*3.83,.69,2.2,.62,trim);
      B(d*5.9,16.23,0,1,.59,33,trim);
      for(let i=0;i<12;i++){
        const x=i*.61;
        B(d*x,20.24-x*.55,0,.76,.83,34.8,i%3===1?(ada?'#605751':'#807163'):roof);
      }
      for(const j of pair){
        B(j*5.65,10.1,d*15.92,1.34,11.52,.99,trim);
        L([j*5.3,12.6,d*16.15],[j*2.35,15.45,d*16.15],.97,trim);
        L([j*7.1,16.32,d*17.4],[0,20.35,d*17.4],.7,'#4d3f36');
        B(j*5.12,6.2,d*17.25,.42,3.6,.54,trim);
        B(j*5.12,7.9,d*18.14,.7,.7,4.7,wood);
      }
      for(let i=-6;i<=6;i++){
        const h=4.88-Math.abs(i)*.52;
        B(i*.94,15.11+h*.5,d*16,.95,h,.72,siding[(i+6)%4]);
      }
      if(!ada)B(0,16.32,d*16.5,6.73,1.42,.27,'#e3d7b9');
    }
    B(0,4.68,0,12.9,.84,40,'#835f4b');
    B(0,5.11,0,9.82,.12,40,'#b29776');
    tree(-14,-11,17,ada?1:3); tree(14,-11,20,ada?3:2);
    return;
  }
  if(name==='lowell'){
    // Showboat VI with promenade rails, wheelhouse and bright red sternwheel.
    box(-2,.95,0,34,1.9,13.8,'#433737');
    box(-2,1.91,0,34.45,.58,14,red);
    box(-2,7.6,0,32.8,11.25,12.98,white);
    for(const y of [2.26,7.56,13.15]){
      box(-2,y,0,35,.66,14.15,'#ede9df');
      for(const d of pair){
        for(let i=0;i<9;i++){
          const x=-16.4+i*3.58;
          if(y<13)box(x,y+2.56,d*6.52,1.88,2.12,.19,glass);
          box(x,y+1.3,d*6.85,.2,2.43,.2,white);
        }
        box(-2,y+2.47,d*6.85,34.66,.23,.23,steel);
      }
    }
    box(-9,15.93,0,10.4,5.44,9.78,white);
    for(const d of pair)for(let i=0;i<4;i++){
      box(-12.69+i*2.44,16.04,d*4.93,1.91,3,.17,glass);
      box(-9+d*5.22,16.04,-3.52+i*2.35,.18,3,1.75,glass);
    }
    box(-9,19,0,11.2,.7,10.38,red);
    for(const z of [-4,4]){
      box(-1,17.2,z,1.76,7.83,1.76,white);
      box(-1,20.81,z,2.1,1.43,2.1,red);
      box(-1,21.72,z,2.27,.49,2.27,dark);
    }
    box(17,4.53,0,1,1,14,dark);
    for(let i=0;i<12;i++){
      const a=tau*i/12, b=tau*(i+1)/12, x=17+cos(a)*4.1, y=4.55+sin(a)*4.1;
      box(x,y,0,.74,.79,12,red);
      for(const z of [-5.5,0,5.5]){
        beam([17,4.55,z],[x,y,z],.4,red);
        beam([x,y,z],[17+cos(b)*4.1,4.55+sin(b)*4.1,z],.47,red);
      }
    }
    return;
  }
  if(name==='stage'){
    // Low oval canopy with dark trussed soffit, stage house and raked seating.
    box(0,7,-8.8,31,14,12.2,'#7b5241');
    box(0,7,-2.27,24,13,1.3,'#252c32');
    box(0,1.63,-.8,26,2.76,7,'#575150');
    for(let row=0;row<8;row++){
      const r=7+row*1.87;
      for(let j=-6;j<=6;j++){
        if(j===0||Math.abs(j)===4) continue;
        const a=j*.171;
        box(r*sin(a),.77+row*.38,r*cos(a),r*.155,.97,1.31,row%2?'#527689':'#3c5a6a',a);
      }
    }
    for(const d of pair){
      box(d*11.5,8,-1.35,3,12,2,'#161d25');
      for(const j of pair)beam([d*15,0,7],[d*15+j*3.98,15.8,6],.84,steel);
      beam([d*15,0,7],[d*15,15.8,11],.68,steel);
    }
    for(let j=-4;j<=4;j++){
      box(j*2.21,12.87,-1.23,1.15,.65,1,'#ffc46a');
      const x=j*4.3, z=16*Math.sqrt(1-(x/21.5)**2);
      beam([x,14.9,-z],[x,14.9,z],.52,dark);
    }
    ball(0,15.59,0,43.3,1.81,34.88,dark);
    ball(0,16.35,0,43.5,2.1,35,white);
    ring(0,16,0,21.51,17.3,.67,'#d6d7d2',24);
    return;
  }
  if(name==='arch'){
    box(0,.57,0,19,1.14,41,'#c3aa80');
    for(let i=-10;i<=10;i++)box(0,1.16,i*1.91,18.98,.12,1.8,i%3?'#c8b08e':'#d3c29f');
    for(const d of pair){
      for(let i=-3;i<=3;i++)box(d*9.2,3.11,i*6.27,.69,4,.71,wood);
      for(const y of [3.44,5.12])box(d*9.2,y,0,.58,.54,39,wood);
      box(d*12.65,4.43,0,6.53,8.86,6.45,'#938575');
      for(let row=0;row<5;row++)for(let k=0;k<3;k++){
        ball(d*12.65+(k-1)*2.08,.94+row*1.61,3.21,2.23,1.74,1.16,['#c4b49e','#afa28f','#988a7b','#b9b2a7'][(row*3+k)%4]);
      }
      box(d*12.65,8.61,0,7.38,1,7.26,'#dacfba');
      box(d*12.65,17.8,0,4.35,18.18,4.26,'#915939');
      for(const y of [10.31,16.58,24.61])box(d*12.65,y,0,4.55,1.27,4.51,'#414343');
      ball(d*12.65,13.64,2.27,2.36,2.36,.26,white);
      ball(d*12.65,13.64,2.41,2.01,2.01,.17,'#8b3f33');
    }
    for(let i=-13;i<=13;i++){
      const x=i*.87,y=23.01-x*x*.031;
      box(x,y,0,.9,5.4,1.83,'#713632');
      box(x,y+2.71,0,.91,.4,2.17,'#402e29');
    }
    box(0,19.34,0,9,2.01,1.14,'#834536');
    tree(-14,-11,18,1); tree(15,-11,23,2);
    return;
  }
  if(name==='rapids'){
    // Sparse floor bands keep glazing legible.
    const cool='#4480a1', silver='#cbd4d6', slate='#365d76', cobalt='#0865d3', blue='#287eef';
    // River House. Its upper setbacks and silver balconies define the silhouette.
    for(const [x,y,w,h,d] of [[-12,0,11.4,37,10.2],[-11.5,37,9.87,5,9.45],[-10.67,42,8,3.78,8.2],[-9.43,45.78,5.48,2.67,6]]){
      box(x,y+h/2,-10,w,h,d,slate);
      for(let k=1.43;k<h;k+=1.57) box(x,y+k,-10,w+.4,.35,d+.36,silver);
      box(x,y+h,-10,w+.32,.4,d+.4,silver);
    }
    for(const x of [-16.32,-11.4,-7.36])box(x,18.5,-4.6,.54,37,.68,'#bed1d8');
    box(-17.62,18.66,-10,1.08,37.32,3.8,'#b5bdbe');
    // Amway Grand Plaza tower, dark glazed facets and diagonal crown.
    box(5,17.8,-8,10.75,35.6,11.87,'#214862');
    for(let i=0;i<11;i++){
      const h=36.95+i*.62,x=.1+i*.99;
      box(x,(35+h)/2,-8,1.04,h-35,11.93,'#29617f');
      box(x,h,-8,1.06,.36,12.08,'#7fa2b3');
      box(x,h*.49,-1.98,.17,h*.98,.24,'#467f9f');
    }
    for(let i=0;i<4;i++){
      const z=-12.48+i*3;
      box(-.38,18.16,z,2.51,36.32,2.54,i%2?'#244660':'#2f5c72',Math.PI/4);
    }
    for(let i=1;i<21;i++)box(5,i*1.72,-1.9,10.89,.17,.25,'#5991b2');
    beam([-.42,36.64,-1.95],[10.41,43.4,-1.95],.52,silver);
    // Pantlind masonry wing.
    box(15.21,7.4,-8.1,9,14.8,12.5,'#b99372');
    box(15.21,14.8,-8.1,9.4,1,12.91,'#e0cfb2');
    for(let i=0;i<4;i++)box(12.14+i*2.05,8.16,-1.79,.98,10.79,.21,'#624738');
    for(let i=0;i<6;i++)box(15.21,3.18+i*1.98,-1.65,8.61,.5,.34,'#cea98b');
    // JW Marriott. Flat boxes tangent to an ellipse form a glazed curtain wall.
    const jx=6.77,jz=5.01,rx=7.32,rz=4.49;
    for(let i=0;i<20;i++){
      const a=tau*i/20,b=a+tau/20;
      const x1=jx+rx*cos(a),z1=jz+rz*sin(a),x2=jx+rx*cos(b),z2=jz+rz*sin(b);
      box((x1+x2)*.5,14,(z1+z2)*.5,Math.hypot(x2-x1,z2-z1)+.16,28,.43,[glass,cool,'#407492','#286786'][Math.floor(i/3)%4],Math.atan2(z1-z2,x2-x1));
      box(x1,14,z1,.19,28,.19,'#92bacb');
    }
    for(let k=1;k<=7;k++)ring(jx,k*4,jz,rx+.15,rz+.15,k===7?.58:.26,'#b6d4de',16);
    ball(jx,28,jz,14.88,1.11,9.15,'#d5dfe2');
    box(jx,28.95,jz,7,1.49,3.34,'#9cabb0');
    // Four steel through-truss spans.
    box(0,3.62,15.96,42,1.15,5.37,'#989992');
    for(let k=-2;k<=2;k++)box(k*10.15,1.7,15.96,1.89,3.4,6.18,'#a78e72');
    for(let k=0;k<4;k++){
      const x=-20.3+k*10.15;
      for(const z of [13.36,18.56]){
        box(x+5.08,3.96,z,10.26,.69,.64,cobalt);
        box(x+5.08,8.34,z,6.18,.65,.65,blue);
        for(const s of pair){
          const u=x+(s===1?0:10.15);
          beam([u,4,z],[u+s*2.04,8.36,z],.64,cobalt);
          beam([u+s*2.04,4,z],[u+s*2.04,8.36,z],.43,cobalt);
          beam([u+s*2.04,8.36,z],[x+5.08,4,z],.44,blue);
        }
        box(x+5.08,6.14,z,.38,4.38,.38,cobalt);
      }
      for(const t of [2.04,5.08,8.11])box(x+t,8.3,15.96,.53,.52,5.26,cobalt);
    }
    tree(-15,6,9,0);tree(-10,8,6,1);tree(18,5,7,4);
  }
};
