// Grand Rapids, looking downstream from Bridge Street. Bridge proportions are
// adapted for the miniature. The walkway, traffic and lighting are illustrative.
window.buildBridges = function buildBridges({box, beam, ball, glow, river}) {
  const steel = '#354752', limestone = '#d4c8ae', ashlar = '#a99983';
  const blue = '#0062dc', edge = '#279bff', navy = '#063589', iron = '#173e5a';
  const pairs = [-1,1];
  const carColours = ['#e1643b','#fff5e1','#326486','#fff9e5','#de9e28','#445260','#bf3d31','#d1d8d6','#efeff3'];
  const coat = ['#d84822','#1e4364','#efb82a','#10947d','#bd4634','#394158'];
  function walker(x,y,z,i){
    box(x,y+.64,z,.65,1.27,.63,'#323241');
    box(x,y+1.62,z,.83,1.1,.97,coat[i%coat.length]);
    ball(x,y+2.46,z,.83,.83,.83,i%3===1?'#eab58d':'#633e31');
  }
  function car(x,y,z,d,i){
    const c=carColours[i%carColours.length];
    const van=i%6===0;
    box(x,y+.53,z,5.7,.97,2.95,'#343743');
    box(x,y+1.23,z,6.9,1.22,3.05,c);
    box(x-d*.28,y+2.24,z,van?5.88:4.06,van?1.35:1.02,2.78,'#314660');
    box(x-d*.28,y+(van?2.98:2.8),z,van?5.93:3.66,.30,2.8,c);
    box(x+d*3.47,y+1.38,z,.2,.42,2.4,'#fff5cb');
    box(x-d*3.47,y+1.26,z,.2,.36,2.4,'#c93520');
    if (i%3===1) glow(x+d*3.7,y+1.41,z,6.5,'#fff3c5');
  }
  function lantern(x,y,z,d,walk,tint){
    const h=walk?6:9, over=walk?0:2.4;
    box(x,y+1.07,z,1,2.14,1,iron);
    box(x,y+h/2,z,.48,h,.48,steel);
    if(over) beam([x,y+h-1.28,z],[x,y+h,z-d*over],.51,steel);
    const z2=z-d*over;
    ball(x,y+h,z2,walk?1.6:1.3,walk?1.65:1.17,walk?1.6:2.13,'#fff0b5');
    box(x,y+h+.68,z2,1.39,.38,walk?1.39:2.08,steel);
    glow(x,y+h,z2,walk?11:13,tint);
  }
  function crossing(z,y,width,type,stone,cap){
    const {x,w}=river(z);
    const length=w+14, start=x-length/2, span=length/5;
    const truss=type==='blue', walk=truss||type==='gillett', open=type==='pearl'||type==='fulton';
    const hw=width/2, pave=walk?0:3.65;
    const top=walk?(truss?'#c1a37f':'#d7b694'):'#5a626b';
    // Abutments, stepped approaches and cutwaters.
    for(const d of pairs){
      const a=x+d*length/2;
      box(a-d*3,4.37,z,7.8,13,width+1,ashlar);
      for(let i=0;i<7;i++){
        const h=8+(y-8)*(1-(i+.5)/7),xx=a+d*(i+.5)*2.1;
        box(xx,(h+7.4)/2,z,2.11,h-7.4,width,top);
        if(!walk) for(const e of pairs) box(xx,h,z+e*(hw-pave/2),2.12,.64,pave,limestone);
      }
    }
    for(let i=1;i<5;i++){
      const a=start+i*span;
      box(a,.36,z,7.2,3.32,width+.8,'#827b6d');
      box(a,3.6,z,5.18,7.01,width-.25,stone);
      for(const d of pairs) {
        box(a,3.48,z+d*(hw-.15),3.74,6.96,3.74,stone,Math.PI/4);
        box(a,6.76,z+d*(hw-.15),4.21,1.1,4.21,cap,Math.PI/4);
      }
      box(a,6.88,z,6.16,1.18,width+.23,cap);
      box(a,(y+5.26)/2,z,4.68,y-8.36,width-.32,stone);
      box(a,y-2.46,z,6.62,1.52,width+.49,cap);
    }
    if(!truss) {
      // Broad filled spandrels at Gillett. Exposed arch ribs with
      // daylight between their posts at Pearl and Fulton.
      for(let j=0;j<5;j++){
        const a=start+j*span;
        const arch=t=>3.17+(y-5.73)*4*t*(1-t);
        if(!open) for(let i=0;i<12;i++){
          const t=(i+.5)/12, lo=arch(t)-.26;
          box(a+t*span,(y-1.4+lo)/2,z,span/12+.025,y-1.4-lo,width-1.33,stone);
        }
        for (const d of pairs) {
          const side=z+d*(hw-1.06);
          for (let i=0;i<10;i++){
            const t=i/10,u=(i+1)/10;
            beam([a+t*span,arch(t),side],[a+u*span,arch(u),side],2.12,cap);
          }
          if(open) for(const t of [.12,.25,.38,.62,.75,.88]){
            const lo=arch(t)-.23;
            box(a+t*span,(lo+y-1.38)/2,side,1.35,y-1.38-lo,1.63,stone);
          }
        }
      }
    }
    box(x,y-1.37,z,length,1.8,width,truss?navy:cap);
    box(x,y-.38,z,length,.76,width,top);
    for(const d of pairs){
      const railZ=z+d*(hw-.34);
      if(!walk) box(x,y+.17,z+d*(hw-pave/2),length,.48,pave,cap);
      else box(x,y+.07,z+d*(hw-1.45),length,.19,1.93,truss?'#ae8a6a':'#ae715b');
      box(x,y-.67,railZ,length,.55,1.01,truss?edge:stone);
      box(x,y+.53,railZ,length,.66,.83,truss?blue:cap);
      box(x,y+2.04,railZ,length,.48,.57,truss?edge:iron);
      box(x,y+1.38,railZ,length,.23,.33,truss?blue:steel);
      for(let i=0;i<=40;i++){
        const thick=i%8===0;
        box(start+i*length/40,y+1.23,railZ,thick?1.52:.49,thick?2.35:1.69,thick?1.41:.45,truss?blue:thick?stone:steel);
      }
      if(!truss) for(let i=0;i<=5;i++){
        lantern(start+i*span,y+.3,z+d*(hw-1.59),d,walk,'#ffbb61');
      }
    }
    if(!walk){
      const lane=(width-2*pave)/4;
      for(const d of pairs){
        box(x,y+.088,z+d*.33,length,.15,.29,'#ffcf66');
        box(x,y+.082,z+d*(hw-pave-.33),length,.14,.36,'#e8e4d3');
        for(let i=0;i<15;i++)box(start+(i+.5)*length/15,y+.073,z+d*lane,5.73,.135,.37,'#fff2db');
        const points=d<0?[.085,.23,.333,.56,.62,.86]:[.137,.31,.472,.58,.731,.804,.925];
        points.forEach((t,i)=>{
          const index=i+Math.floor(z/6)+(d===1?1:3);
          const pos=d===1?t:1-t;
          car(start+pos*length+Math.cos(index*13)*4,y,z+d*lane*(index%3?.5:1.5),d,index);
        });
      }
    }else{
      for(let i=0;i<12;i++)walker(start+length*(.065+i*.076)+Math.cos(3.5*i)*4.6,y,z+Math.sin(i*1.91)*2.66,i);
      for(let i=0;i<30;i++)box(start+(i+.5)*length/30,y+.054,z,.25,.106,width-4.93,truss?'#93704f':'#bb8a73');
    }
    if(!truss)return;
    // A short girder approach on the west bank, then four five-panel
    // Pratt through trusses. Saturated blue flanges catch the light.
    const rise=14.6;
    for(const d of pairs){
      const side=z+d*(hw-.43);
      box(x,y-1.4,side,length,2.58,1.31,blue);
      box(x,y-2.62,side,length,.52,1.86,navy);
      box(x,y-.16,side,length,.64,1.63,edge);
      for(let i=0;i<9;i++)box(start+span*i/9,y-1.33,side, .45,2.42,1.64,edge);
    }
    for(let j=1;j<5;j++){
      const base=start+j*span+.54, step=(span-1.08)/5;
      const pair=(i,d,t=1)=>[base+i*step,y+t*rise,z+d*(hw-.45)];
      for(const d of pairs){
        beam(pair(0,d,0),pair(1,d),1.96,blue);
        beam(pair(4,d),pair(5,d,0),1.96,blue);
        beam(pair(1,d),pair(4,d),2.04,blue);
        beam(pair(1,d,1.074),pair(4,d,1.074),.52,edge);
        for(let i=1;i<=4;i++){
          beam(pair(i,d,0),pair(i,d),1.17,blue);
          const [ax,ay,az]=pair(i,d);
          box(ax,ay,az,1.73,1.99,1.68,blue);
          box(ax,y+.45,az,2.14,2.62,1.82,blue);
          if(i===1||i===4){
            beam(pair(i,d),pair(i===1?2:3,d,0),.82,navy);
            beam(pair(i,d,.65),pair(i,d*.45),.85,edge);
            glow(ax,ay,az,12,'#36acff');
          }
        }
        beam(pair(2,d),pair(3,d,0),.66,navy);
        beam(pair(3,d),pair(2,d,0),.66,navy);
      }
      for(let i=1;i<=4;i++){
        beam(pair(i,1),pair(i,-1),1.19,blue);
        if(i<4)for(const d of pairs)beam(pair(i,d),pair(i+1,-d),.68,edge);
      }
    }
  }
  crossing(446,13.4,26,'bridge','#a69d8d','#e2d6bd');
  crossing(770,12.4,11.8,'gillett','#ab8c6a','#e5c798');
  crossing(884,14.0,24.5,'pearl','#b3a38d','#e1d6bd');
  crossing(1096,13.3,14.2,'blue','#898478','#bba88f');
  crossing(1255,14.2,29,'fulton','#9b998f','#d7d1bf');
};
