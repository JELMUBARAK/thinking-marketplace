 // The queue, live. Drawn once by scripts/build_queue.mjs; this script runs the line.
 // Model (08e, unchanged): people arrive at random (a fixed seed, so every run looks the same; 51 brings the first people in within seconds of an empty start); serving one takes
 // 60 / rate seconds. Time runs five times faster than life. The result line is the long-run line length, so it
 // depends only on the rates.
 // New in 14b: the room starts empty, so Play shows people coming in, the line forming and the counter serving.
 /*CONSTS*/
 var NAMES={door:'Door',line:'Waiting line',rope:'Rope barrier',desk:'Counter',clerk:'Clerk',sign:'Now serving sign'},
  DT=0.1,SPEED=5,m=null,owed=0,lamp=0,
  S=sceneKit({p:'q',dataId:'/*DATA_ID*/',parts:['door','line','rope','desk','clerk','sign'],names:NAMES,
   inObject:'In the room: ',draw:draw,say:words,advance:advance,atRest:function(){return true;},settle:settle,preview:preview}),
  $=S.$,sArr=$('arr'),sSrv=$('srv'),bar=$('bar'),cust=$('cust'),lampEl=$('lamp'),slots=[],i;
 for(i=0;i<G.SLOTS;i++)slots.push($('s'+i));
 // ---- Model ----
 function random(s){
  s.seed=(s.seed+0x6D2B79F5)|0;
  var t=Math.imul(s.seed^(s.seed>>>15),1|s.seed);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return ((t^(t>>>14))>>>0)/4294967296;
 }
 function gap(s){return -Math.log(1-random(s))*60/+sArr.value;}
 function fresh(){var s={seed:51,time:0,waiting:0,left:0,took:0,next:0,came:0};s.next=gap(s);return s;}
 function tick(s){
  s.time+=DT;
  s.next-=DT;
  while(s.next<=0){s.waiting++;s.came++;s.next+=gap(s);}
  if(s.left>0)s.left=Math.max(0,s.left-DT);
  if(s.left===0&&s.waiting>0){s.waiting--;s.took=60/+sSrv.value;s.left=s.took;}
 }
 function simulate(seconds){
  var s=fresh(),j,n=Math.round(seconds/DT);
  for(j=0;j<n;j++)tick(s);
  return s;
 }
 function advance(dt){
  var came=m.came;
  owed+=dt*SPEED;
  while(owed>=DT){owed-=DT;tick(m);}
  // The lamp over the door lights for a moment when someone comes in.
  lamp=m.came>came?0.6:Math.max(0,lamp-dt);
 }
 // Show result (reduced motion): ten minutes under these rates.
 function settle(){m=simulate(600);lamp=0;}
 // A slider moved while paused (08e): the picture shows a minute under the new rates; Play runs on from there.
 function preview(){m=simulate(60);owed=0;lamp=0;}
 // ---- Drawing ----
 function clock(t){t=Math.floor(t);return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2);}
 function draw(){
  var shown=Math.min(m.waiting,G.SLOTS),share=m.left>0&&m.took>0?Math.min(1,Math.max(0,1-m.left/m.took)):0;
  // A person not in the picture takes no tap; with nobody waiting, the line is no tab stop either.
  for(i=0;i<G.SLOTS;i++){slots[i].style.opacity=i<shown?'1':'0';slots[i].style.pointerEvents=i<shown?'':'none';}
  S.hide('line',shown===0);
  cust.style.opacity=m.left>0?'1':'0';
  cust.style.pointerEvents=m.left>0?'':'none';
  S.mark(lampEl,lamp>0,'data-lit');
  // The sign's bar: how far the person at the counter has been served. It never runs past its track.
  bar.setAttribute('d',share>0?S.poly([[G.BAR[0],G.BAR[1],G.BAR[3]],[G.BAR[0],G.BAR[1]+(G.BAR[2]-G.BAR[1])*share,G.BAR[3]]],false):'');
  bar.setAttribute('data-share',S.f(share));
  $('vals').textContent='Waiting: '+m.waiting+(m.waiting>G.SLOTS?' ('+(m.waiting-G.SLOTS)+' more out of the picture)':'')+'; counter '+(m.left>0?'serving':'free');
  $('clock').textContent='Clock '+clock(m.time)+', 5× speed';
  $('arr-out').textContent=sArr.value;$('srv-out').textContent=sSrv.value;
  sArr.setAttribute('aria-valuetext',sArr.value+' a minute');
  sSrv.setAttribute('aria-valuetext',sSrv.value+' a minute');
 }
 // The long-run line length for random arrivals and a steady serving time.
 function words(){
  var a=+sArr.value,v=+sSrv.value;
  if(a>=v)return 'Line keeps growing: '+a+' arrive a minute, the desk serves '+v+'.';
  var busy=a/v,len=busy*busy/(2*(1-busy));
  return len<0.5?'Hardly any line: the desk keeps up.':'Line of about '+Math.round(len)+' on average: the desk keeps up.';
 }
 sArr.addEventListener('input',S.moved);sSrv.addEventListener('input',S.moved);
 m=fresh();
 S.start();
