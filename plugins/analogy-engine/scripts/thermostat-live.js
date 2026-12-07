 // The thermostat, live. Drawn once by scripts/build_thermostat.mjs; this script runs the room.
 // Model (08e, unchanged): the room cools toward 12 degrees outside. The thermostat switches the heater half a degree
 // each side of the set point, and its message reaches the heater only after the delay, so heat arrives late.
 // New in 14b: the room starts cold, at the outside temperature, so Play shows it warming and then swinging.
 /*CONSTS*/
 var NAMES={thermostat:'Thermostat','set-point':'Set point',signal:'Signal wire',heater:'Heater',room:'Room temperature',window:'Window'},
  DT=0.1,OUTSIDE=12,COOL=0.08,HEAT=1.6,KEEP=200,m=null,owed=0,flowed=0,reached=false,
  S=sceneKit({p:'th',dataId:'/*DATA_ID*/',parts:['thermostat','set-point','signal','heater','room','window'],names:NAMES,
   inObject:'In the room: ',draw:draw,say:words,advance:advance,atRest:function(){return true;},settle:settle,resized:resized,preview:preview}),
  $=S.$,f=S.f,sSet=$('set'),sDelay=$('delay'),needle=$('needle'),led=$('led'),mark=$('set-mark'),msg=$('msg'),
  glow=$('glow'),waves=$('waves'),air=$('air'),draught=$('draught'),
  trace=$('trace'),trBox=$('tr-box'),trSet=$('tr-set'),trLine=$('tr-line'),TH=84,TW=300,WL=[],WTOT=0;
 // ---- Model ----
 function fresh(temp){var s={temp:temp,on:false,queue:[],warm:false,trace:[]},i;for(i=0;i<KEEP;i++)s.trace.push(temp);return s;}
 function tick(s,set,delay){
  if(s.temp<set-0.5)s.on=true;else if(s.temp>set+0.5)s.on=false;
  var lag=Math.round(delay/DT);
  s.queue.push(s.on);
  while(s.queue.length>lag+1)s.queue.shift();
  s.warm=s.queue.length>lag?s.queue[0]:false;
  s.temp+=(-COOL*(s.temp-OUTSIDE)+(s.warm?HEAT:0))*DT;
  s.trace.push(s.temp);if(s.trace.length>KEEP)s.trace.shift();
 }
 function simulate(seconds){
  var s=fresh(+sSet.value),i,n=Math.round(seconds/DT);
  for(i=0;i<n;i++)tick(s,+sSet.value,+sDelay.value);
  return s;
 }
 function advance(dt){
  owed+=dt;flowed+=dt;
  while(owed>=DT){owed-=DT;tick(m,+sSet.value,+sDelay.value);}
  // The first time the room reaches the set point, the words move on from warming up.
  if(!reached&&m.temp>=+sSet.value-0.5){reached=true;S.say();}
 }
 function settle(){m=simulate(60);reached=true;}
 // A slider moved while paused (08e): the picture shows the room under the new settings; Play runs on from there.
 function preview(){m=simulate(40);reached=true;owed=0;}
 // ---- Drawing ----
 function onWall(r,t,dy){return [G.T[0]+dy,G.T[1]-r*Math.cos(t),G.T[2]+r*Math.sin(t)];}
 function angleOf(deg){var d=Math.max(G.LOW,Math.min(G.HIGH,deg));return (225-(d-G.LOW)/(G.HIGH-G.LOW)*270)*Math.PI/180;}
 // The wire as a list of lengths, so a point a share of the way along it can be found.
 (function(){var i,a,b;for(i=1;i<G.WIRE.length;i++){a=G.WIRE[i-1];b=G.WIRE[i];WL.push(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));WTOT+=WL[WL.length-1];}})();
 function along(t){
  var d=t*WTOT,i,a,b,u;
  for(i=0;i<WL.length;i++){if(d<=WL[i]||i===WL.length-1){a=G.WIRE[i];b=G.WIRE[i+1];u=WL[i]?Math.min(1,d/WL[i]):0;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];}d-=WL[i];}
  return G.WIRE[G.WIRE.length-1];
 }
 function stretch(t0,t1){var pts=[],n=Math.max(2,Math.ceil((t1-t0)*40)),i;for(i=0;i<=n;i++)pts.push(along(t0+(t1-t0)*i/n));return S.poly(pts,false);}
 function drawRoom(){
  var set=+sSet.value,t=m.temp,q=m.queue,n=q.length,i,j,d='',
   // The whole wire holds the delay's worth of messages, so just after the start only the thermostat end is lit.
   whole=Math.max(n,Math.round(+sDelay.value/DT)+1);
  needle.setAttribute('d',S.poly([onWall(0,0,3.7),onWall(6.4,angleOf(t),3.7)],false));
  var a=angleOf(set),tip=onWall(6.4,a,3.8),l=onWall(9.6,a+0.2,3.8),r=onWall(9.6,a-0.2,3.8);
  mark.setAttribute('d',S.poly([tip,l,r],true));
  S.mark(led,m.on,'data-lit');
  // The message on its way: the newest state leaves the thermostat, the oldest reaches the heater.
  for(i=0;i<n;i=j){
   j=i;while(j<n&&q[j]===q[i])j++;
   if(q[i])d+=stretch((n-j)/whole,(n-i)/whole);
  }
  msg.setAttribute('d',d);
  glow.style.display=m.warm?'':'none';
  // Warm air rising over the radiator while heat arrives.
  var w='',k2,z,y;
  if(m.warm){for(k2=0;k2<3;k2++){y=G.RAD[1]+G.RAD[3]*(k2+1)/4;var pts=[];for(z=0;z<=24;z+=2)pts.push([G.RAD[0]+3,y+2.2*Math.sin(z*0.35-flowed*4+k2),G.RAD[4]+2+z]);w+=S.poly(pts,false);}}
  waves.setAttribute('d',w);
  waves.setAttribute('stroke-dashoffset',f(-flowed*12%16));
  // Heat leaks out at the window, faster the warmer the room is than outside.
  var loss=Math.max(0,t-OUTSIDE)/16,dr='';
  if(loss>0.05){for(k2=0;k2<2;k2++){y=G.WIN[1]+8+k2*22;var p2=[];for(z=0;z<=18;z+=2)p2.push([G.WIN[0]+1.5+z*0.25,y+1.6*Math.sin(z*0.4+flowed*3+k2),G.WIN[3]-z*0.9]);dr+=S.poly(p2,false);}}
  draught.setAttribute('d',dr);
  draught.style.opacity=Math.min(1,0.25+loss).toFixed(2);
  draught.setAttribute('stroke-dashoffset',f(flowed*10%14));
  // The air warms with the room: a tint on the floor.
  air.style.fillOpacity=(Math.max(0,Math.min(1,(t-OUTSIDE)/14))*0.32).toFixed(3);
 }
 // The trace, drawn at real size: one SVG unit is one CSS pixel.
 function resized(){
  TW=Math.max(120,(S.root.clientWidth||600)-2);
  trace.setAttribute('width',TW);trace.setAttribute('height',TH);
  trace.setAttribute('viewBox','0 0 '+TW+' '+TH);
  trBox.setAttribute('width',TW-2);trBox.setAttribute('height',TH-2);
 }
 function drawTrace(){
  var i,pts='',h=TH-12,y=function(v){return 6+h-(Math.max(G.LOW,Math.min(G.HIGH,v))-G.LOW)/(G.HIGH-G.LOW)*h;},sy=y(+sSet.value);
  trSet.setAttribute('x1',4);trSet.setAttribute('x2',TW-4);trSet.setAttribute('y1',f(sy));trSet.setAttribute('y2',f(sy));
  for(i=0;i<m.trace.length;i++)pts+=(i?'L':'M')+f(4+(TW-8)*(i+KEEP-m.trace.length)/(KEEP-1))+' '+f(y(m.trace[i]));
  trLine.setAttribute('d',pts);
  $('tr-cap').textContent='Dashed: set point '+sSet.value+'°';
  $('vals').textContent='Room '+m.temp.toFixed(1)+'°, '+OUTSIDE+'° outside; heater '+(m.warm?'on':'off');
 }
 function draw(){
  drawRoom();drawTrace();
  $('set-out').textContent=sSet.value+'°';$('delay-out').textContent=sDelay.value+' s';
  sSet.setAttribute('aria-valuetext',sSet.value+' degrees');
  sDelay.setAttribute('aria-valuetext',sDelay.value+(sDelay.value==='1'?' second':' seconds'));
 }
 // What these settings do once settled, so the line does not depend on where the playing run happens to be.
 function words(){
  if(!reached)return 'Cold start: the room warms from '+OUTSIDE+'° toward '+sSet.value+'°.';
  var s=simulate(60),tail=s.trace.slice(-KEEP),low=Math.min.apply(null,tail),high=Math.max.apply(null,tail);
  return high-low<1.6
   ?'Stays close to '+sSet.value+'°: the heater can correct almost at once.'
   :'Swings between '+low.toFixed(1)+'° and '+high.toFixed(1)+'°: the delay makes it overshoot.';
 }
 sSet.addEventListener('input',S.moved);sDelay.addEventListener('input',S.moved);
 m=fresh(OUTSIDE);
 S.start();
