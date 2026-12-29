/* Local dates in Grand Rapids. Approximate light windows, illustrative only. */
window.riverClimate=(()=>{
 const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',hourCycle:'h23',minute:'numeric'});
 function now(){const d=Object.fromEntries(fmt.formatToParts(new Date()).map(p=>[p.type,+p.value]));return {...d,hour:d.hour+d.minute/60}}
 const state={now,month:1,hour:12,season:'winter',snow:false,wx:null,instant:true,manualMonth:false};
 function update(month,hour){
   const t=now(),m=month-1;
   const date=new Date(Date.UTC(t.year,m,month===t.month?t.day:15,16));
   const day=Math.floor((date-Date.UTC(t.year,0,0))/86400000);
   const offset=new Date(date.toLocaleString('en-US',{timeZone:'America/Detroit'})+' UTC').valueOf()-date.valueOf();
   const rad=Math.PI/180,b=360*(day-81)/365*rad;
   const meridian=12+offset/3600000+85.6752/15-(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))/60;
   const lat=42.97*rad,dec=23.44*rad*Math.sin(b);
   const span=Math.acos((Math.sin(-.833*rad)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)))/rad/15;
   let rise=meridian-span,set=meridian+span;
   const dark=Math.min(1,Math.max(0,.5+Math.max(rise-hour,hour-set)/1.36));
   let solar=hour<rise?6.33*hour/rise:hour<set?6.33+(hour-rise)*12.25/(set-rise):18.58+(hour-set)*5.42/(24-set);
   const season=month<=3||month===12?'winter':month<6?'spring':month<9?'summer':'fall';
   Object.assign(state,{month,hour,rise,set,dark,solar,season,snow:!!(state.instant&&state.wx?.snow)});
 }
 const t=now();update(t.month,t.hour);state.update=update;
 return state
})();