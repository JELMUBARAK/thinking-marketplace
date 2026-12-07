 // The leaky bucket, live. Drawn once by scripts/build_leaky_bucket.mjs; this script moves the water.
 // Model (08e, unchanged): the level (0 to 1) changes by what comes in minus what leaks out; a fuller bucket leaks
 // faster (out = K x leak size x level). Past what the leak can let out, the bucket fills and overflows at the rim.
 /*CONSTS*/
 var NAMES={tap:'Tap',inflow:'Water coming in',bucket:'Bucket',water:'Water level',leak:'Leak',drain:'Drain'},
  CAP=30,K=2.5,KEEP=100,GAP=0.2,level=0,flowed=0,history=[],sinceSample=0,
  S=sceneKit({p:'lb',dataId:'/*DATA_ID*/',parts:['tap','inflow','bucket','water','leak','drain'],names:NAMES,
   inObject:'In the bucket: ',draw:draw,say:words,advance:advance,atRest:atRest,settle:settle,picked:picked,resized:resized}),
  $=S.$,f=S.f,sIn=$('in'),sLeak=$('leak'),water=$('water'),ripple=$('ripple'),stream=$('stream'),stream2=$('stream2'),
  holeEl=$('hole'),jet=$('jet'),jet2=$('jet2'),splash=$('splash'),puddle=$('puddle'),spill1=$('spill1'),spill2=$('spill2'),
  handle=$('handle'),trace=$('trace'),trBox=$('tr-box'),trSteady=$('tr-steady'),trLine=$('tr-line'),TH=84,TW=300;
 // ---- Model ----
 function inflow(){return +sIn.value;}
 function outflow(l){return K*(+sLeak.value)*l;}
 function ratio(){return inflow()/(K*(+sLeak.value));}
 function target(){return Math.min(1,ratio());}
 function over(){return ratio()>1&&level>=0.999;}
 // An overflowing bucket is settled only once it is full: just short of full it is still rising, not steady.
 function atRest(){return ratio()>1?level>=0.999:Math.abs(level-target())<0.01;}
 function step(dt){
  level=Math.max(0,Math.min(1,level+(inflow()-outflow(level))*dt/CAP));
  sinceSample+=dt;
  while(sinceSample>=GAP){sinceSample-=GAP;history.push(level);if(history.length>KEEP)history.shift();}
 }
 function advance(dt){step(dt);flowed+=dt;}
 // Show result jumps to the settled level itself, not to just short of it.
 function settle(){for(var i=0;i<600&&!atRest();i++)step(0.1);if(ratio()<=1)level=target();}
 // ---- Drawing ----
 function rOut(z){return G.R0+(G.R1-G.R0)*(z-G.Z0)/(G.Z1-G.Z0);}
 function zw(){return G.Z0+1.2+level*(G.Z1-G.Z0-4);}
 function line2(a,b,w){var d=S.poly([a,b],false);return d;}
 function drawWater(){
  var z=zw(),wet=level>0.005,q=outflow(level),w=inflow(),i,t,s;
  water.setAttribute('d',wet?S.ring(G.BX,G.BY,rOut(z)-G.T,z,72):'');
  S.hide('water',!wet);S.hide('inflow',!(w>0));
  ripple.setAttribute('d',wet&&w>0?S.ring(G.SP[0],G.SP[1],2.5+3.5*((flowed*1.6)%1),z+0.2,24):'');
  // The tap's stream, as thick as the flow; light dashes run down it so flow shows even when the level holds.
  if(w>0){
   var sd=line2([G.SP[0],G.SP[1],G.SP[2]],[G.SP[0],G.SP[1],wet?z:G.Z0+1]),sw=(1.2+w*0.8)*G.K*0.55;
   stream.setAttribute('d',sd);stream.setAttribute('stroke-width',f(sw));
   stream2.setAttribute('d',sd);stream2.setAttribute('stroke-width',f(Math.max(0.6,sw*0.3)));
   stream2.setAttribute('stroke-dasharray','6 14');stream2.setAttribute('stroke-dashoffset',f(-flowed*70%20));
  }else{stream.setAttribute('d','');stream2.setAttribute('d','');}
  // The hole: its size is the Leak slider, drawn on the pail's wall.
  var hx=G.HOLE[0],hy=G.HOLE[1],hz=G.HOLE[2],ha=G.HOLE[3],tx=-Math.sin(ha),ty=Math.cos(ha),hr=0.7+(+sLeak.value)*0.32,pts=[];
  for(i=0;i<20;i++){t=i/20*Math.PI*2;pts.push([hx+0.3*Math.cos(ha)+tx*hr*Math.cos(t),hy+0.3*Math.sin(ha)+ty*hr*Math.cos(t),hz+hr*Math.sin(t)]);}
  holeEl.setAttribute('d',S.poly(pts,true));
  // The jet: water thrown out of the hole falls in an arc; it reaches further when the bucket is fuller. At low water
  // it starts at the surface, never above it.
  if(wet&&q>0.05){
   var u=7*Math.sqrt(level),from=Math.min(hz,z),T=Math.sqrt(2*from),dx=Math.cos(ha),dy=Math.sin(ha),j=[],end;
   for(i=0;i<=14;i++){t=T*i/14;j.push([hx+dx*u*t,hy+dy*u*t,from-t*t/2]);}
   end=j[j.length-1];s=S.poly(j,false);
   var jw=(0.6+hr)*G.K*0.8;
   jet.setAttribute('d',s);jet.setAttribute('stroke-width',f(jw));
   jet2.setAttribute('d',s);jet2.setAttribute('stroke-width',f(Math.max(0.5,jw*0.3)));
   jet2.setAttribute('stroke-dasharray','4 10');jet2.setAttribute('stroke-dashoffset',f(-flowed*50%14));
   splash.setAttribute('d',S.ring(end[0],end[1],1.5+2.5*((flowed*2.2)%1),1.2,20));
   puddle.setAttribute('d',S.ring(end[0],end[1],2+Math.min(5,q*0.25),1.1,28));
  }else{jet.setAttribute('d','');jet2.setAttribute('d','');splash.setAttribute('d','');puddle.setAttribute('d','');}
  // Overflowing: sheets of water run over the near rim and down the outside.
  if(over()){
   var sp='',a,k2;
   for(k2=-3;k2<=3;k2++){a=G.AV+k2*0.24;sp+=S.poly([[G.BX+(G.R1+1.6)*Math.cos(a),G.BY+(G.R1+1.6)*Math.sin(a),G.Z1],[G.BX+(G.R0+0.6)*Math.cos(a),G.BY+(G.R0+0.6)*Math.sin(a),G.Z0]],false);}
   spill1.setAttribute('d',sp);spill1.setAttribute('stroke-width',f(1.4*G.K));
   spill2.setAttribute('d',sp);spill2.setAttribute('stroke-width',f(0.5*G.K));
   spill2.setAttribute('stroke-dasharray','5 9');spill2.setAttribute('stroke-dashoffset',f(-flowed*40%14));
   S.fig.setAttribute('data-over','');
  }else{spill1.setAttribute('d','');spill2.setAttribute('d','');S.fig.removeAttribute('data-over');}
 }
 // The trace, drawn at real size: one SVG unit is one CSS pixel.
 function resized(){
  TW=Math.max(120,(S.root.clientWidth||600)-2);
  trace.setAttribute('width',TW);trace.setAttribute('height',TH);
  trace.setAttribute('viewBox','0 0 '+TW+' '+TH);
  trBox.setAttribute('width',TW-2);trBox.setAttribute('height',TH-2);
 }
 function drawTrace(){
  var i,pts='',h=TH-12,sy=6+h-target()*h;
  trSteady.setAttribute('x1',4);trSteady.setAttribute('x2',TW-4);trSteady.setAttribute('y1',f(sy));trSteady.setAttribute('y2',f(sy));
  for(i=0;i<history.length;i++)pts+=(i?'L':'M')+f(4+(TW-8)*(i+KEEP-history.length)/(KEEP-1))+' '+f(6+h-history[i]*h);
  trLine.setAttribute('d',pts);
  $('tr-cap').textContent='Dashed: steady level, '+Math.round(target()*100)+'%';
  // Out is the leak only; when the bucket overflows, what comes in beyond the leak spills over the rim, so say so.
  var leak=outflow(level),spill=over()?Math.max(0,inflow()-leak):0;
  $('vals').textContent='In '+inflow()+', '+(spill>0?'leaks '+leak.toFixed(1)+' and spills '+spill.toFixed(1):'out '+leak.toFixed(1))+' each second; '+Math.round(level*100)+'% full';
 }
 function draw(){
  drawWater();drawTrace();
  $('in-out').textContent=sIn.value;$('leak-out').textContent=sLeak.value;
  sIn.setAttribute('aria-valuetext',sIn.value+' each second');
 }
 function picked(sel){S.mark(handle,sel==='bucket');}
 // The result line changes on a slider move, a button press or on settling, never on each frame.
 function words(){
  if(over())return 'Overflowing: more comes in than the leak can let out at the top.';
  if(inflow()===0&&level<0.01)return 'Empty: no water in, nothing to leak out.';
  if(atRest())return 'Steady at '+Math.round(level*100)+'%: as much leaks out as comes in.';
  return 'Level '+(level<target()?'rising':'falling')+': '+inflow()+' in, '+outflow(level).toFixed(1)+' out each second.';
 }
 sIn.addEventListener('input',S.moved);sLeak.addEventListener('input',S.moved);
 handle.addEventListener('click',function(){S.pick('bucket');});
 // The bucket starts empty, so Play shows the water coming in and the level rising to where it settles.
 level=0;
 for(var i=0;i<KEEP;i++)history.push(level);
 S.start();
