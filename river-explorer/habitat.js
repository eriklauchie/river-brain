/* Seasonal intensity categories from the River Brain public wildlife calendar. */
window.riverLife=(()=>{
const calendar=[["Chinook salmon","fish","000000012210"],["Coho salmon","fish","000000012210"],["Steelhead","fish","122210001121"],["Lake sturgeon","fish","111122111111"],["River redhorse","fish","111122111111"],["Walleye","fish","112211111221"],["Smallmouth bass","fish","111122221111"],["Largemouth bass","fish","111112221111"],["Northern pike","fish","112211111111"],["Channel catfish","fish","111122221111"],["Flathead catfish","fish","111112221111"],["White sucker","fish","111211111111"],["Gizzard shad","fish","111112111111"],["Pugnose shiner","fish","111112111111"],["Spotted gar","fish","111112221111"],["Snuffbox mussel","mussel","111122211111"],["Purple wartyback","mussel","111112211111"],["Freshwater mussels","mussel","111111221111"],["Bald eagle","wild","222111111112"],["Great blue heron","wild","111222222111"],["North American river otter","wild","122111111111"],["American mink","wild","111221111111"],["North American beaver","wild","111121111221"],["Muskrat","wild","112211111111"],["Spiny softshell turtle","wild","111122221111"],["Northern map turtle","wild","111122221111"],["Mudpuppy","wild","222111111122"],["Sea lamprey","inv","000122100000"],["Round goby","inv","111122221111"],["Zebra mussel","inv","111112221111"],["Common carp","inv","111122111111"]];
const animals={
 steelhead:['Steelhead','Oncorhynchus mykiss','Look for a pink stripe and small dark spots across the tail. These rainbow trout move between Lake Michigan and the river.','Cool, moving water','122210001121'],
 chinook:['Chinook salmon','Oncorhynchus tshawytscha','A dark mouth and spots on both lobes of the tail distinguish a Chinook. Adults return from Lake Michigan in late summer and fall to spawn.','Main channel and spawning gravel','000000012210'],
 smallmouth:['Smallmouth bass','Micropterus dolomieu','Dark vertical bars interrupt a bronze flank. A bass can hold just downstream of a boulder and dart into faster water for prey.','Rocky runs and eddies','111122221111'],
 walleye:['Walleye','Sander vitreus','Watch for the spiny first dorsal fin and the white tip on the lower tail. Its reflective eyes help it feed when little light reaches the riverbed.','Deep runs and rocky edges','112211111221'],
 sturgeon:['Lake sturgeon','Acipenser fulvescens','Four barbels hang under the snout. The fish searches the bottom for food and draws it in with a mouth that extends downward. Young lake sturgeon have been documented in the Grand.','Riverbed · uncommon','111122111111'],
 sucker:['White sucker','Catostomus commersonii','Fleshy lips face the bottom. The fish draws up small invertebrates and other food from sand and gravel. Adults move onto shallower gravel in spring.','Gravel and sand','111211111111'],
 bluegill:['Bluegill','Lepomis macrochirus','The black flap behind the eye and the deep, rounded body are good clues. Look toward sheltered edges where the current eases.','Backwaters and vegetation','111112221111'],
 crayfish:['Crayfish','Freshwater crustacean','Watch the antennae and paired claws. Crevices beneath rocks shelter crayfish that scavenge and feed on small animals. A sudden tail flick can propel them backwards.','Rock crevices','111122222111'],
 turtle:['Painted turtle','Chrysemys picta','Yellow head stripes and warm markings along the shell edge distinguish a painted turtle. It favors quiet water and often basks on logs. In cold months it can overwinter underwater.','Sheltered margins','111122221111'],
 mussel:['Freshwater mussels','Unionidae','The shell lies partly buried in the riverbed. Mussels filter particles from the water. Their larvae spend part of their lives attached to host fish.','Stable patches of sand and gravel','111111221111']
};
const months='January February March April May June July August September October November December'.split(' ');
const stories=[
 'In quiet winter pools, walleye stay near the bed while steelhead hold in the current.',
 'Steelhead gather in cold runs. Look for a narrow pink stripe along their sides.',
 'Spring flows bring steelhead and walleye onto shallow gravel.',
 'White suckers move upstream. Their downturned mouths are easy to spot against the gravel.',
 'Watch the riverbed for a lake sturgeon. A spring visit by this fish is rare.',
 'Smallmouth bass patrol the rock edges while bluegill shelter in quieter water.',
 'Sunlight reaches the gravel. Crayfish work beneath the stones and turtles forage along the bank.',
 'The first Chinook may arrive from Lake Michigan as summer turns toward fall.',
 'Returning Chinook salmon move upstream. Look for dark spots on both lobes of the tail.',
 'Chinook gather over gravel. Steelhead begin to join them in the cooler water.',
 'Steelhead move into deeper runs as the last of the salmon finish spawning.',
 'Steelhead hold in the current. Look lower for walleye and the steady outline of a white sucker.'
];
const scenes=[
 'steelhead walleye sucker mussel','steelhead sucker walleye mussel','steelhead walleye sucker crayfish mussel',
 'sucker steelhead walleye smallmouth mussel crayfish','steelhead sucker smallmouth sturgeon mussel crayfish',
 'smallmouth bluegill turtle sucker crayfish mussel','smallmouth turtle bluegill walleye crayfish mussel',
 'chinook bluegill smallmouth turtle crayfish mussel','chinook steelhead smallmouth sucker crayfish mussel',
 'chinook steelhead walleye smallmouth mussel','steelhead chinook walleye sucker mussel','steelhead walleye sucker mussel'
].map(s=>s.split(' '));
let month=11,current=[],paused=reduce,alive=false,t=0,previous=0,raf,marks=[],season=-1,layer,foreground,w,h,ratio,floor,particles,beams,ceiling,brush;
const water=$('pool'),ctx=water.getContext('2d'),tau=2*Math.PI,sin=Math.sin,cos=Math.cos;
let volume,failed=false,biome='',focused='';
const terrain={riffle:['Riffle','Fast water','Cobble & boulders','Fish shelter behind rocks, where the current slows.'],pool:['Pool','Slower water','Silt & fallen timber','Deep water and submerged wood give fish cover.'],shallows:['Shallows','Gentle current','Rooted plants','Plants shelter small fish and trap drifting particles.']};
function pickAnimal(id){
 if(!volume){if(id)profile(id);return}
 focused=id;volume.aim(id);$('focusAnimal').hidden=!id;
 $('animalMore').innerHTML=(id==='algae'?'Algae on rocks':animals[id]?.[0]||'')+icon('ChevronRight');
 for(let b of $('speciesStrip').children)b.setAttribute('aria-pressed',b.dataset.animal===id);
 if(paused)volume.draw(t,true)
}
function notes(){
 const [name,speed,bedName,caption]=terrain[biome];
 panel('life','<span class="kicker">'+months[month]+' · Illustrated habitat</span><h2>'+name+'</h2><div class="bioTags">'+icon('Waves')+speed+icon('Layers')+bedName+'</div><p>'+caption+'</p><h3>Algae on rocks</h3><p>Algae grow in a thin living film on stones. This scene shows '+['sparse winter growth.','fresh spring growth.','longer green strands in summer.','golden patches among fallen leaves.'][season]+'</p><p class="meta">Seasonal illustration. This scene cannot detect a harmful bloom.</p><div class="controls">'+(volume?'<button class="action" id="bedZoom">See the riverbed</button>':'')+'</div><div class="sources"><a target="_blank" rel="noopener" href="https://www.michigan.gov/egle/faqs/water-quality-protection/harmful-algal-blooms">Michigan EGLE · Identify & report blooms ↗</a></div>');
 drawer.setAttribute('aria-label','Habitat and algae');if($('bedZoom'))$('bedZoom').onclick=()=>{closePanel();pickAnimal('algae')}
}
function change(m,place){
 month=(m+12)%12;season=Math.floor(((month+1)%12)/3);current=scenes[month];
 biome=terrain[place]?place:['pool','riffle','shallows','riffle'][season];
 const name=months[month];history.replaceState(null,'','#underwater/'+(month+1)+'/'+biome);
 for(const b of $('habitatPick').querySelectorAll('[data-bed]'))b.setAttribute('aria-pressed',b.dataset.bed===biome);
 if(biome==='riffle')current=current.filter(id=>!['turtle','bluegill'].includes(id));
 if(biome==='pool')current=current.filter(id=>!['turtle'].includes(id));
 if(biome==='shallows')current=current.filter(id=>!['chinook','sturgeon'].includes(id));
 if(!current.includes('walleye')&&biome==='pool'){
   current=['walleye',...current.filter(id=>id!=='bluegill')];
   // Keep four distinct swimming positions and preserve the bottom dwellers.
   if(current.filter(id=>!['mussel','crayfish'].includes(id)).length>4)current=current.filter(id=>id!=='sucker');
 }
 if(!current.includes('bluegill')&&biome==='shallows')current=['bluegill',...current.filter(id=>id!=='walleye')].slice(0,6);
 if(!current.includes('smallmouth')&&biome==='riffle'&&season===2)current.unshift('smallmouth');
 if(!current.includes('mussel'))current.push('mussel');
 $('diveTitle').textContent=name;
 $('diveEyebrow').textContent=['Winter','Spring','Summer','Fall'][season]+'  ·  Illustration';
 $('diveCopy').textContent=stories[month];
 $('speciesStrip').innerHTML=current.map(id=>'<button data-animal="'+id+'">'+animals[id][0]+'</button>').join('');
 for(let [i,b] of Array.from($('months').children).entries())b.setAttribute('aria-pressed',i===month);
 paintAnimal.prepare(current);
 $('focusAnimal').hidden=true;focused='';
 if(!failed)try{
   const pane=$('pool3d');pane.hidden=false;water.hidden=true;$('aquaticNav').hidden=false;
   if(!volume){volume=buildDepth(pane,profile);volume.controls(()=>{if(paused)volume.draw(t,true)},pickAnimal)}
   volume.configure(current,biome,season);volume.draw(t,true);return
 }catch(e){console.warn('Switching to the field illustrations.',e);failed=true;volume=null;$('pool3d').hidden=true;water.hidden=false;$('aquaticNav').hidden=true}
 backdrop();draw()
}
function guide(){
 panel('life','<span class="kicker">Grand River · '+months[month]+'</span><h2>Field guide</h2><p>Typical seasonal activity · Illustrations, not live sightings.</p>'+
 Object.keys(animals).sort((a,b)=>+current.includes(b)-+current.includes(a)).map(id=>'<button class="record" data-life="'+id+'"><div><small>'+(current.includes(id)?'In this scene':animals[id][3])+'</small><strong>'+animals[id][0]+'</strong></div><canvas width="200" height="94" style="width:100px"></canvas></button>').join('')+
 '<h3>Also along the Grand</h3><p class="meta">Additional seasonal highlights for '+months[month]+' from the River Brain calendar. Other resident species may also be present.</p>'+
 (calendar.filter(([a,g,s])=>!Object.values(animals).some(o=>o[0]===a)&&s[month]==='2').map(([a])=>a).join(' · ')||'Try a different month.')+
 '<h3>Sources</h3><div class="sources">'+links+'</div>');
 drawer.setAttribute('aria-label','Field guide');
 for(let b of content.querySelectorAll('[data-life]'))paintAnimal(b.querySelector('canvas').getContext('2d'),b.dataset.life,100,47,164,1,0,0);
}
const links=[
 ['River Brain seasonal calendar','https://riverbrain.carbonstories.us/#life'],
 ['Fish Ladder Park migration guide','https://www.riverforall.com/2021/09/when-to-watch-for-fish-migration-at-fish-ladder-park/'],
 ['Michigan Sea Grant · Lower Grand','https://www.canr.msu.edu/uploads/files/Greening/MI_Sea_Grant/Fishes_of_the_Grand_River_Checklist.pdf'],
 ['Michigan DNR · Fish identification','https://www.michigan.gov/dnr/education/michigan-species/fish-species'],
 ['GVSU · Young lake sturgeon','https://scholarworks.gvsu.edu/theses/1119/'],
 ['Grand River Network · Fish and mussels','https://grandriver.network/2026/10/grand-river-restoration-progress/']
].map(([name,href])=>'<a target="_blank" rel="noopener" href="'+href+'">'+name+icon('ExternalLink')+'</a>').join('');
function profile(id){
 let [name,latin,note,where,availability]=animals[id];
 const sample=scenes.findIndex(a=>a.includes(id));
 panel('life','<span class="kicker">'+where+'</span><h2>'+name+'</h2><canvas id="sample" width="800" height="430" style="width:100%;border-radius:16px;background:linear-gradient(#bfd6cd,#74a29c)"></canvas><p class="meta"><i>'+latin+'</i></p><p>'+note+'</p>'+
 '<h3>Seasonal activity</h3><div class="annual">'+[...availability].map((v,i)=>'<span class="level'+v+'" title="'+months[i]+[' · Away',' · Possible',' · Active'][+v]+'">'+months[i][0]+'</span>').join('')+'</div><p class="meta">Dark blue · peak activity &nbsp; Light blue · possible</p>'+
 '<div class="controls">'+(!current.includes(id)?'<button class="action" id="seeInMonth">See in '+months[sample]+'</button>':'<button class="action" id="returnToLife">Back to the river</button>')+'<button class="action" id="backGuide">Field guide</button></div><h3>Further reading</h3><div class="sources">'+links+'</div>');
 drawer.setAttribute('aria-label',name);paintAnimal($('sample').getContext('2d'),id,400,214,672,1,0,0);
 $('backGuide').onclick=guide;
 if($('returnToLife'))$('returnToLife').onclick=closePanel;
 if($('seeInMonth'))$('seeInMonth').onclick=()=>{closePanel();change(sample,({bluegill:'shallows',turtle:'shallows',chinook:'riffle',sturgeon:'riffle'})[id])}
}
function backdrop(){
 const r=water.getBoundingClientRect();w=Math.round(r.width);h=Math.round(r.height);
 if(w<1||h<1)return;
 ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(2700000/w/h));
 water.width=Math.round(w*ratio);water.height=Math.round(h*ratio);
 function plane(){let b=document.createElement('canvas');b.width=water.width;b.height=water.height;const c=b.getContext('2d');c.scale(ratio,ratio);return c}
 let c=plane();layer=c.canvas;
 let seed=323;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 floor=Math.min(h*.808,$('speciesStrip').getBoundingClientRect().top-r.top-8);
 const palette=[['#add3d5','#44777f','#123d4c','#102e39'],['#b7d6bd','#487e77','#173e43','#122e31'],['#b6dbbd','#398578','#124747','#092e32'],['#dad4ae','#697f68','#264843','#0d3033']][season];
 let g=c.createLinearGradient(0,0,w*.11,h);[0,.19,.65,1].forEach((v,i)=>g.addColorStop(v,palette[i]));c.fillStyle=g;c.fillRect(0,0,w,h);
 let beam=c.createRadialGradient(w*.59,0,0,w*.62,0,h*.91);beam.addColorStop(0,'#efffecca');beam.addColorStop(.42,'#bdfff82c');beam.addColorStop(1,'#aaeced00');c.fillStyle=beam;c.fillRect(0,0,w,h);
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
 for(let i=0;i<1880;i++){
   let v=rnd()**2,u=rnd()*w;
   c.beginPath();c.ellipse(u,h*v*.146,2+rnd()*w*.051,.5+rnd()*2.4,sin(i)*.058,0,tau);
   c.fillStyle=i%3?'#22464636':'#fcffdc68';c.fill()
 }
 beams=Array.from({length:63},(_,i)=>[w*rnd(),rnd()*w*.104+2,rnd()*.055+.013]);
 for(let [x,b,a] of beams){
  let p=c.createLinearGradient(0,0,0,h*.85);p.addColorStop(0,'rgba(244,255,223,'+(a*2.1)+')');p.addColorStop(1,'#e1fff900');
  c.beginPath();c.moveTo(x,0);c.lineTo(x+b,0);c.lineTo(x+b-.18*h,h*.91);c.lineTo(x-.31*h,h*.91);c.fillStyle=p;c.fill()
 }
 // Pale river light recedes into suspended sediment above the gravel.
 const stone=(x,y,r,b,lit)=>{
   let tone=rnd(),j=7+Math.floor(rnd()*5);
   c.save();c.translate(x,y);c.rotate(rnd()*.56-.28);
   c.beginPath();c.ellipse(r*.09,b*.53,r*1.17,b*.62,0,0,tau);c.fillStyle='#0916178f';c.fill();
   c.beginPath();for(let i=0;i<j;i++){let a=i/j*tau,u=.86+rnd()*.23;c.lineTo(r*u*cos(a),b*u*sin(a))}c.closePath();
   let l=c.createLinearGradient(-r*.25,-b,r*.25,b);
   let pale=tone>.74?'#c1b693':tone>.36?'#a08d62':'#878b76';
   l.addColorStop(0,pale);l.addColorStop(.29,tone>.73?'#817960':tone>.35?'#70613e':'#4b5750');l.addColorStop(.79,'#303831');l.addColorStop(1,'#111f20');c.fillStyle=l;c.fill();
   if(lit&&r>6){
     c.clip();for(let i=0;i<r*2;i++)rect((rnd()*2-1)*r,(rnd()*2-1)*b,rnd()*2+.4,rnd()*1.6+.2,i%2?'#e8d89936':'#25271c48');
     if(r>24){c.fillStyle='#727b3f75';for(let i=0;i<16;i++){c.beginPath();c.ellipse(r*(2*rnd()-1),-b*rnd()*.92,r*.19,b*.16,rnd(),0,6.29);c.fill()}}
   }
   c.restore()
 };
 const reeds=(x,y,size,tint)=>{
   for(let i=0;i<16;i++){
    let a=x+(rnd()-.5)*size*.45,b=y-size*(.2+.8*rnd()),d=a+(.26+rnd()*.28)*size;
    c.beginPath();c.moveTo(a,y);c.bezierCurveTo(a-16,y-33,d-38,b+10,d,b);c.bezierCurveTo(d-26,b+13,a-4,y-16,a+4,y);c.fillStyle=tint[rnd()<.5?1:0];c.fill()
   }
 };
 const shift=h*.808-floor;c.save();c.translate(0,-shift);
 for(let i=0;i<3;i++){
   let base=(.55+.067*i)*h;
   for(let x=-20;x<w+80;){let a=12+rnd()*69;stone(x,base+sin(x*.014)*27,a,a*(.36+rnd()*.45),false);x+=a*.67}
   for(let j=0;j<11;j++)reeds(w*rnd(),base,22+rnd()*h*.21,['#203d2e','#345040']);
   rect(0,0,w,h,palette[2]+['7a','61','4a'][i])
 }
 rect(0,h*.692,w,h*.31+shift,'#463f30');
 for(let row=0;row<24;row++){
   let a=row/23,r=3+a*a*34,y=h*(.695+.367*a);
   for(let x=-24;x<w+30;){let rad=(.34+rnd()*.93)*r;stone(x,y+rnd()*12,rad,rad*(.36+.46*rnd()),row>6);x+=rad*.98}
 }
 for(let [x,y,a] of [[.04,.766,.124],[.19,.73,.067],[.94,.726,.081],[.99,.774,.126],[.58,.734,.046]])stone(x*w,y*h,a*h,a*h*.56,true);
 for(let x of [0,.11,.83,.99])reeds(x*w,h*.78,h*(.15+rnd()*(season===0?.07:.28)),['#456036','#596e40']);
 c.restore();let haze=c.createLinearGradient(0,h*.41,0,h);haze.addColorStop(0,palette[2]+'00');haze.addColorStop(.5,palette[2]+'85');haze.addColorStop(.72,'#1e443f43');haze.addColorStop(1,'#071f2bd4');rect(0,0,w,h,haze);
 // Parallax foreground and caustic glints
 c=plane();foreground=c.canvas;
 for(let i=0;i<230;i++){let x=rnd()*w,y=(.7+.171*rnd())*h;rect(x,y,1+rnd()*6,.5+rnd(),i%2?'#deca8952':'#a8dcc733')}
 for(let x of [-.017,.02,.99,1.02])reeds(x*w,h*.91,h*(.29+rnd()*.19),['#0d2b23','#213d2a']);
 particles=Array.from({length:Math.min(510,w*.52)},()=>[rnd()*w,rnd()*h,rnd(),rnd()*tau]);
 const visualTop=Math.max(38,$('diveInfo').getBoundingClientRect().bottom-r.top);
 ceiling=Math.min(h*.347,Math.max(visualTop+5,h*.224));
}
function draw(){
 if(volume){volume.draw(t);return}
 if(!layer||!w||!h)return;
 const c=ctx,q=mobile(),cold=season===0,time=t*(cold?.72:1),room=floor-ceiling,scale=Math.min(w/1250,h/840);
 c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);c.setTransform(ratio,0,0,ratio,0,0);
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<58;i++){
   let u=w*(.5+.49*cos(83*i)),v=h*(.03+.046*sin(i*603+t*.31));c.beginPath();c.ellipse(u,v,4+w*.031*(1+sin(i*61+t*.93)),1.45,0,0,tau);c.fillStyle='#f6ffe73b';c.fill()
 }
 for(let i=0;i<9;i++){let a=w*.56+sin(i*73+t*.13)*w*.49;c.beginPath();c.moveTo(a,0);c.lineTo(a+5+w*.05*sin(i+t*.16),0);c.lineTo(a-.13*h,floor);c.lineTo(a-.29*h,floor);c.fillStyle='#ebffd709';c.fill()}
 c.restore();
 for(let j=0;j<11;j++){
    const x=(w+190)-((time*17+sin(j)*56+280+j*11)%(w+300)),y=ceiling+room*(.44+sin(j*1.86)*.116)+5*sin(t*1.4+j);
    c.fillStyle='#13373745';c.beginPath();c.ellipse(x,y,13,2.7,0,0,tau);c.moveTo(x+9,y);c.lineTo(x+18,y-4);c.lineTo(x+18,y+4);c.fill()
 }
 marks=[];
 let swim=current.filter(a=>!['crayfish','mussel','sturgeon'].includes(a));
 let mobilePos=swim.length===3?[[.4,.19],[.72,.46],[.352,.694]]:[[.38,.16],[.748,.353],[.32,.55],[.7,.723]];
 let desktopPos=[[.41,.234],[.743,.52],[.24,.642],[.71,.105]];
 function stamp(id,x,y,len,dir,i){
   let seed=1.73*i;
   if(y>floor-25){c.fillStyle='#0b1d1a9e';c.beginPath();c.ellipse(x+4,y+len*.114,len*.49,len*.079,0,0,tau);c.fill()}
   paintAnimal(c,id,x,y,len,dir,time,seed);
   marks.push({id,x,y,len})
 }
 swim.forEach((id,i)=>{
  let [u,v]=(q?mobilePos:desktopPos)[i],phase=i*2.88,dir=i===1||i===3?1:-1;
  let size=({bluegill:143,turtle:182,walleye:268,steelhead:352,chinook:389,smallmouth:232,sucker:225})[id];
  let L=q?Math.min(w*.57,size*w/648):Math.min(w*.36,size*scale*1.1);
  let x=w*(u+.065*sin(.32*time+phase)+.028*cos(time*.49+phase)),y=ceiling+room*v+8*sin(.69*time+phase);
  stamp(id,x,y,L,dir,i)
 });
 if(current.includes('sturgeon'))stamp('sturgeon',w*(.5+.072*sin(time*.24)),floor-room*.118,w*(q?.69:.379),-1,6);
 if(current.includes('crayfish'))stamp('crayfish',w*(.28+.024*sin(time*.27)),floor-h*.034,Math.min(153,q?w*.25:w*.124),1,7);
 for(let i=0;i<3;i++)stamp('mussel',w*(.564+i*.031),floor-h*(.03+.013*sin(i*1.35)),Math.min(87,q?w*.121:w*.055)*(1-.145*i),i===1?-1:1,8+i);
 c.drawImage(foreground,0,0,w,h);
 for(let [x,y,s,u] of particles){
   const v=(y+h-h*.1-(time*(3+17*s))%h)%h;
   let a=(x+time*(7+15*s)+4*sin(t+u))%w;
   c.beginPath();c.arc(a,v,.45+1.41*s,0,tau);c.fillStyle='rgba(235,255,232,'+(.09+s*.39)+')';c.fill()
 }
 for(let i=0;i<24;i++){
    let b=(i*.343+time*(.082+.017*sin(i)))%1;
    let x=w*(.13+.047*sin(i*3)+b*.068)+sin(t+i*5)*4,y=h*(.765-b*.7);
    c.beginPath();c.arc(x,y,1.3+2.4*(1+sin(8*i)),0,tau);c.strokeStyle='#ddffff66';c.stroke();c.fillStyle='#acfafe11';c.fill()
 }
}
function tick(now){
 if(!alive||paused)return;
 raf=requestAnimationFrame(tick);
 if(document.hidden||section){previous=now;return}
 if(now-previous<(volume?.simple?80:33))return;
 t+=Math.min(.1,(now-previous)/1000);previous=now;draw()
}
function stop(){alive=false;cancelAnimationFrame(raf)}
function controlMotion(){control('motion',paused?'Play underwater animation':'Pause underwater animation',paused?'Play':'Pause')}
function start(n,place){stop();alive=true;let now=riverClimate.month;change(n>=1&&n<=12&&Number.isInteger(n)?n-1:now-1,place);controlMotion();previous=performance.now();if(!paused)raf=requestAnimationFrame(tick)}
$('motion').onclick=()=>{paused=!paused;controlMotion();cancelAnimationFrame(raf);if(!paused)raf=requestAnimationFrame(tick)};
$('months').innerHTML=months.map((name,i)=>'<button aria-label="'+name+'" data-month="'+i+'">'+name.slice(0,3)+'</button>').join('');
$('months').onclick=e=>{const b=e.target.closest('button');if(b)change(+b.dataset.month)};
$('prevMonth').onclick=()=>change(month-1);$('nextMonth').onclick=()=>change(month+1);
$('allLife').onclick=guide;
$('speciesStrip').onclick=e=>{let b=e.target.closest('[data-animal]');if(b){const id=b.dataset.animal;if(focused===id||!volume)profile(id);else pickAnimal(id)}};
content.addEventListener('click',e=>{const b=e.target.closest('[data-life]');if(b)profile(b.dataset.life)});
water.onclick=e=>{const r=water.getBoundingClientRect();let a=marks.slice().reverse().find(p=>Math.abs(p.x-e.clientX+r.x)<p.len*.55&&Math.abs(p.y-e.clientY+r.y)<Math.max(25,p.len*.225));if(a)profile(a.id)};
water.onkeydown=e=>{if(e.key==='ArrowLeft')change(month-1);if(e.key==='ArrowRight')change(month+1);if(e.key==='Enter')guide()};
addEventListener('resize',()=>{if(alive){if(volume)volume.resize();else backdrop();draw()}});
$('habitatPick').onclick=e=>{const b=e.target.closest('[data-bed]');if(b)change(month,b.dataset.bed)};
 $('bedGuide').onclick=notes;
 $('algae').onclick=()=>focused==='algae'?notes():pickAnimal('algae');
 $('animalMore').onclick=()=>focused==='algae'?notes():profile(focused);
 $('animalBack').onclick=$('centerFish').onclick=()=>pickAnimal('');
 $('nearFish').onclick=()=>{volume.zoomBy(1.23);if(paused)draw()};
 $('farFish').onclick=()=>{volume.zoomBy(1/1.23);if(paused)draw()};
 return {start,stop,guide}
})();
