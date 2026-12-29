/* Street and verge detail. Road geometry follows the local map. Striping,
   parking stalls, cars, tree crowns and rooftop equipment are illustrative. */
window.gradeDetails=function(c,roads,park,day){
  let seed=279;
  const r=()=>((seed=seed*16807%2147483647)/2147483647);
  const line=(p,w,color)=>{
    c.beginPath();p.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  };
  const lot=(x,z,w,d,angle)=>{
    c.save();c.translate(x,z);c.rotate(angle);
    c.fillStyle=day?'#b8b39d':'#8b8d89';c.fillRect(-2,-2,w+4,d+4);
    c.fillStyle=r()>.45?'#64696a':'#737676';c.fillRect(0,0,w,d);
    for(let j=2;j<d-8;j+=17.5){
      const side=j+15<d?2:1;
      for(let i=3;i<w-5;i+=3.12){
        c.fillStyle='#d0cdbf';c.fillRect(i,j,.29,5.7*side);
        if(i%25<3.1&&i<w-9){
          c.fillStyle='#94957a';c.fillRect(i+.4,j,2.5,5.7*side);continue
        }
        for(let k=0;k<side;k++){
          if(r()>.61)continue;
          let a=i+.5+r()*.25,b=j+.5+5.3*k;
          c.fillStyle='#292c2d';c.fillRect(a+.54,b+.59,2.2,4.65);
          c.fillStyle=['#ab5a43','#dfdad1','#343e4b','#ede8df','#a6a6a2','#4f5e68','#26353c','#2c3544','#b6b9b6'][Math.floor(r()*9)];
          c.fillRect(a,b,2.2,4.63);
          c.fillStyle='#253340b3';c.fillRect(a+.14,b+1,1.87,.69);c.fillRect(a+.14,b+3.1,1.87,.59)
        }
      }
    }
    c.restore()
  };
  c.save();c.lineJoin='round';c.lineCap='round';
  // Green embankments inside the interchange and at its ramp shoulders.
  for(let {points,width} of viaductPaths()){
    let p=points.map(([x,,z])=>[x,z]);
    line(p,width+(width<13?26:15),day?'#7f925b':'#586b4e');
    line(p,width+4,day?'#938f77':'#5a625b')
  }
  for(let p of [[-536,313,84,95,.04],[-414,343,66,76,-.025],[-488,452,48,63,.04],[-500,562,42,57,.02],[-417,556,55,106,.016],[-552,675,89,128,.04],[-425,699,49,103,.02],[-525,945,68,84,.05],[-446,942,68,94,.042],[-436,1101,55,102,.049],[-324,950,67,70,.059],[-296,1001,60,79,.065],[220,-77,61,96,.022],[262,52,64,95,-.03],[310,185,99,44,.061],[424,71,58,108,.03],[519,491,70,97,.013],[159,242,97,89,.035],[332,699,60,87,.048],[448,1220,114,105,.025]])lot(...p);
  for(let i=0;i<8700;i++){
    const x=r()*1200-600,z=r()*1452-102;
    c.fillStyle=i%2?'#111b2f0b':'#fffce50e';c.fillRect(x,z,r()*12+1,r()*11+2)
  }
  for(let b of cityData.buildings){
    let p=b.p.map(([x,z])=>[x+Math.sign(x-river(z).x)*36,z]);
    if(p.length<3||p.some(([x,z])=>Math.abs(x)>600||z< -102||z>1350))continue;
    line(p,7,day?'#bfb9aa':'#878887');
  }
  for(let [extra,col] of [[6,day?'#cdc6b4':'#939595'],[1.8,'#797975'],[0,day?'#5e6061':'#464d55']])
    for(let {w,p} of roads)line(p,w+extra,col);
  c.lineCap='butt';
  for(let {w,p} of roads)if(w>9){
    c.setLineDash([6,5]);line(p,.56,'#eed7a5');c.setLineDash([]);
    for(let i=1;i<p.length;i++){
      let [x,z]=p[i-1],[X,Z]=p[i],d=Math.hypot(X-x,Z-z);
      if(d<20)continue;
      c.save();c.translate(x,z);c.rotate(Math.atan2(Z-z,X-x));
      if(d>62&&i===1)for(let j=1;j<w-1;j+=1.62){
        c.fillStyle='#d6d6cddd';c.fillRect(w*.72,j-w*.5,3,.79)
      }
      if(!park)for(let j=14;j<d-8;j+=r()*23+10){
        let offset=(r()>.5?1:-1)*w*.245;
        c.fillStyle=['#343d46','#efefeb','#b34d3a','#353942','#222531','#b6b6b1'][Math.floor(r()*6)];
        c.fillRect(j,offset-1,4.7,2.17);c.fillStyle='#23333c';c.fillRect(j+1,offset-.83,1.1,1.76)
      }
      c.restore()
    }
  }
  c.restore()
};

window.cityAtlas=function(){
  let cv,previous;
  const warp=([x,z])=>[x+Math.sign(x-river(z).x)*36,z];
  const roads=cityData.streets.map(o=>({p:o.p.map(warp),w:o.w}));
  return function(day){
   if(cv&&day===previous)return cv;
   previous=day;
   cv=cv||document.createElement('canvas');cv.width=1800;cv.height=2178;
   const c=cv.getContext('2d');c.scale(1.5,1.5);c.translate(600,102);
   c.fillStyle=day?'#aba794':'#737b7e';c.fillRect(-600,-102,1200,1452);
   const green=day?'#8aa05c':'#4a6747';
   for(let i=-104;i<1354;i+=2){
     let {x,w}=river(i);
     c.fillStyle=green;c.fillRect(x-w*.5-54,i,w+90,3)
   }
   for(let o of cityData.parks){
     c.beginPath();o.p.map(warp).forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();c.fillStyle=green;c.fill()
   }
   gradeDetails(c,roads,false,day);northGround(c,river);urbanGround(c,river);
   if(!day){c.fillStyle='#0717322d';c.fillRect(-600,-102,1200,1452)}
   return cv
  }
};
