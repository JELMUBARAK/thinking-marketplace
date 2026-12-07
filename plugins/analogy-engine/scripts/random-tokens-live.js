 // Random sharing of tokens, live. Drawn once by scripts/build_random_tokens.mjs; this script moves the marbles.
 // Model (08e, unchanged): each step every token tries a random neighbouring spot; nobody steers. A fixed seed makes
 // every run the same. The wall on the middle line lets tokens through only at the doorway (rows 3 to 6). All tokens
 // start on the left. The result line changes on a button, a slider or the first time the sides even out.
 /*CONSTS*/
 var NAMES={tokens:'Tokens',left:'Left half',right:'Right half',wall:'Wall',gap:'Gap in the wall',box:'Box'},
  RATE=30,KEEP=200,EVERY=3,m=null,owed=0,mixed=false,
  S=sceneKit({p:'tok',dataId:'/*DATA_ID*/',parts:['tokens','left','right','wall','gap','box'],names:NAMES,
   inObject:'In the box: ',draw:draw,say:words,advance:advance,atRest:function(){return mixed;},settle:settle,
   resized:resized,picked:function(p){S.mark(far,p==='tokens');}}),
  $=S.$,sN=$('n'),near=$('mb'),far=$('far'),trace=$('trace'),trBox=$('tr-box'),trMid=$('tr-mid'),trLine=$('tr-line'),
  TH=84,TW=300,pool={near:[],far:[]};
 // ---- Model ----
 function random(s){
  s.seed=(s.seed+0x6D2B79F5)|0;
  var t=Math.imul(s.seed^(s.seed>>>15),1|s.seed);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return ((t^(t>>>14))>>>0)/4294967296;
 }
 function fresh(){
  var s={seed:20261129,steps:0,tokens:[],trace:[1]},i,n=+sN.value;
  for(i=0;i<n;i++)s.tokens.push({x:Math.floor(random(s)*G.MID),y:Math.floor(random(s)*G.ROWS)});
  return s;
 }
 function share(s){
  var i,left=0;
  for(i=0;i<s.tokens.length;i++)if(s.tokens[i].x<G.MID)left++;
  return left/s.tokens.length;
 }
 function through(y){return y>=3&&y<=6;}
 function tick(s){
  var i,p,way,x,y;
  for(i=0;i<s.tokens.length;i++){
   p=s.tokens[i];way=Math.floor(random(s)*4);
   x=p.x+(way===0?1:way===1?-1:0);y=p.y+(way===2?1:way===3?-1:0);
   if(x<0||x>=G.COLS||y<0||y>=G.ROWS)continue;
   if((p.x<G.MID)!==(x<G.MID)&&!through(p.y))continue;
   p.x=x;p.y=y;
  }
  s.steps++;
  if(s.steps%EVERY===0){s.trace.push(share(s));if(s.trace.length>KEEP)s.trace.shift();}
 }
 function advance(dt){
  owed+=dt*RATE;
  while(owed>=1){owed-=1;tick(m);}
  if(!mixed&&Math.abs(share(m)-0.5)<=0.08)mixed=true;
 }
 // Show result (reduced motion): long after the start.
 function settle(){m=fresh();for(var i=0;i<1500;i++)tick(m);mixed=true;}
 function restart(){m=fresh();owed=0;mixed=false;S.moved();}
 // Start again. In reduced motion a restart would jump straight back to the same result, so it shows the start.
 function again(){
  if(!S.still()){restart();return;}
  m=fresh();owed=0;mixed=false;S.draw();
  $('read').textContent='Started again with '+m.tokens.length+' tokens.';
 }
 // ---- Drawing ----
 // One circle per marble, made once and reused; the near half's marbles are drawn over the wall, the far half's under it.
 function circles(list,box,n){
  while(list.length<n){var c=document.createElementNS(box.namespaceURI,'circle');c.setAttribute('class','tk');box.appendChild(c);list.push(c);}
  for(var i=0;i<list.length;i++)list[i].style.display=i<n?'':'none';
 }
 function drawTokens(){
  var n=m.tokens.length,rw=G.CELL*(n>80?0.22:0.3),r=S.f(rw*G.K),i,p,wx,wy,side,
   sides={near:[],far:[]};
  for(i=0;i<n;i++){
   p=m.tokens[i];
   // A small fixed offset per token, so tokens sharing a spot can still be told apart.
   wx=(p.y+0.5+((i*53%11)-5)/14)*G.CELL;wy=(G.COLS-p.x-0.5-((i*37%11)-5)/14)*G.CELL;
   side=(p.x<G.MID)===(G.NEAR==='left')?'near':'far';
   sides[side].push([wx*G.CA+wy*G.SA,S.iso(wx,wy,rw)]);
  }
  ['near','far'].forEach(function(k){
   var list=sides[k],els=pool[k];
   // Far first, so a nearer marble covers a farther one.
   list.sort(function(a,b){return a[0]-b[0];});
   circles(els,k==='near'?near:far,list.length);
   for(i=0;i<list.length;i++){els[i].setAttribute('cx',S.f(list[i][1][0]));els[i].setAttribute('cy',S.f(list[i][1][1]));els[i].setAttribute('r',r);}
  });
 }
 // The trace, drawn at real size: one SVG unit is one CSS pixel.
 function resized(){
  TW=Math.max(120,(S.root.clientWidth||600)-2);
  trace.setAttribute('width',TW);trace.setAttribute('height',TH);
  trace.setAttribute('viewBox','0 0 '+TW+' '+TH);
  trBox.setAttribute('width',TW-2);trBox.setAttribute('height',TH-2);
 }
 function drawTrace(){
  var i,pts='',h=TH-12,y=function(v){return 6+h-v*h;},mid=S.f(y(0.5));
  trMid.setAttribute('x1',4);trMid.setAttribute('x2',TW-4);trMid.setAttribute('y1',mid);trMid.setAttribute('y2',mid);
  for(i=0;i<m.trace.length;i++)pts+=(i?'L':'M')+S.f(4+(TW-8)*(i+KEEP-m.trace.length)/(KEEP-1))+' '+S.f(y(m.trace[i]));
  // One point is not a line: a short stroke at the right end shows where the trace starts.
  if(m.trace.length===1)pts+='L'+S.f(TW-6)+' '+S.f(y(m.trace[0]));
  trLine.setAttribute('d',pts);
 }
 function draw(){
  var left=share(m);
  drawTokens();drawTrace();
  $('vals').textContent='Left: '+Math.round(left*100)+'% · Right: '+Math.round((1-left)*100)+'%';
  $('n-out').textContent=sN.value;
  sN.setAttribute('aria-valuetext',sN.value+' tokens');
 }
 function words(){
  var n=m.tokens.length,pct=Math.round(share(m)*100),head='Left half: '+pct+'% of '+n+' tokens. ';
  if(m.steps===0)return head+'All start on the left.';
  if(n<=12)return head+'Small groups jump around.';
  if(Math.abs(share(m)-0.5)<=0.08)return head+'Spread out, and it stays that way on average.';
  return head+'Still spreading out.';
 }
 // The far half's marbles sit outside the Tokens part (under the wall), so a tap on them picks it too.
 far.addEventListener('click',function(){S.pick('tokens');});
 sN.addEventListener('input',restart);$('again').addEventListener('click',again);
 m=fresh();
 S.start();
