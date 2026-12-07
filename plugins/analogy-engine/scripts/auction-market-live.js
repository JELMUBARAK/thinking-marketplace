 // The auction market, live. Drawn once by scripts/build_auction_market.mjs; this script runs the bidding.
 // Model: the price level heads for where the money in bidders' hands and the goods on the table balance,
 // 100 x (money / 5) / (goods / 4), so the start (5 and 4) is steady at 100. It closes a share of the gap each second
 // (one second is one year on the clock); "Expect higher prices" makes bidders bid early, so a rise runs three times
 // faster. The IOU's printed amount never changes: its bar shows what that fixed 100 still buys (100 / price).
 // The switch is a button with aria-pressed, built here: the shared kit has sliders and buttons but no switch.
 /*CONSTS*/
 var NAMES={bidders:'Bidders',money:'Cash',goods:'Lots on the table',bids:'Paddle bids',board:'Price board',debt:'IOU note'},
  RATE=0.45,FAST=3,KEEP=48,GAP=0.25,MAXP=400,price=100,time=0,sinceSample=0,history=[],expect=false,
  S=sceneKit({p:'a',dataId:'/*DATA_ID*/',parts:['bidders','money','goods','bids','board','debt'],names:NAMES,
   inObject:'In the auction room: ',draw:draw,say:words,advance:advance,atRest:atRest,settle:settle}),
  $=S.$,f=S.f,sMoney=$('money'),sGoods=$('goods'),bExp=$('expect'),chart=$('chart'),dot=$('dot'),base=$('base'),
  buys=$('buys'),cash=$('cash'),gUp=$('gu'),gDown=$('gd'),lots=[],pads=[],i;
 for(i=0;i<G.LOTS;i++)lots.push($('lot'+i));
 for(i=0;i<G.BIDDERS;i++)pads.push($('pd'+i));
 // ---- Model ----
 function target(){return 100*(+sMoney.value/5)/(+sGoods.value/4);}
 function rate(){return RATE*(expect&&target()>price?FAST:1);}
 function atRest(){return Math.abs(price-target())/target()<0.01;}
 function step(dt){
  var t=target();
  price=t+(price-t)*Math.exp(-rate()*dt);
  sinceSample+=dt;
  while(sinceSample>=GAP){sinceSample-=GAP;history.push(price);if(history.length>KEEP)history.shift();}
 }
 function advance(dt){time+=dt;step(dt);}
 // Show result (reduced motion): the price where money and goods balance, and the board's line drawn to it. The clock
 // moves on by the years that line covers, so it never says "Year 0" under a finished curve.
 function settle(){for(var j=0;j<KEEP;j++)step(GAP);time+=KEEP*GAP;price=target();history[history.length-1]=price;}
 // ---- Drawing ----
 function boardZ(v){return G.BOARD[3]+(G.BOARD[4]-G.BOARD[3])*Math.min(1,v/MAXP);}
 function boardY(j){return G.BOARD[1]+(G.BOARD[2]-G.BOARD[1])*j/(KEEP-1);}
 function drawBoard(){
  var pts=[],n=history.length,j,last;
  for(j=0;j<n;j++)pts.push([G.BOARD[0],boardY(j+KEEP-n),boardZ(history[j])]);
  chart.setAttribute('d',n>1?S.poly(pts,false):'');
  base.setAttribute('d',S.poly([[G.BOARD[0],G.BOARD[1],boardZ(100)],[G.BOARD[0],G.BOARD[2],boardZ(100)]],false));
  base.setAttribute('stroke-dasharray','4 4');
  last=pts.length?pts[pts.length-1]:[G.BOARD[0],G.BOARD[2],boardZ(price)];
  dot.setAttribute('d',S.ring(last[0],last[1],0.0001,last[2],4));
  dot.setAttribute('stroke-width',f(2.4*G.K));
 }
 // A box of notes, drawn from its visible faces only: the top and the two sides that face the viewer. Each stack's
 // paths are made once (createElementNS) and only their d changes: nothing here is ever parsed as markup.
 var STACK=['k1','k2','cs','kx','km','kl'],stacks=[],cashShown=-1;
 for(i=0;i<G.CASH.length;i++){
  stacks.push(STACK.map(function(c){var el=document.createElementNS(cash.namespaceURI,'path');el.setAttribute('class',c);cash.appendChild(el);return el;}));
 }
 function stack(els,c,h){
  var x0=c[0]-2.6,x1=c[0]+2.6,y0=c[1]-3.2,y1=c[1]+3.2,xf=G.FX>0?x1:x0,yf=G.FY>0?y1:y0,j,bands='',
   top=S.poly([[x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]],true),
   sx=S.poly([[xf,y0,0],[xf,y1,0],[xf,y1,h],[xf,y0,h]],true),
   sy=S.poly([[x0,yf,0],[x1,yf,0],[x1,yf,h],[x0,yf,h]],true);
  for(j=0.8;j<h-0.2;j+=0.8)bands+=S.poly([[xf,y0,j],[xf,y1,j]],false)+S.poly([[x0,yf,j],[x1,yf,j]],false);
  els[0].setAttribute('d',sx);els[1].setAttribute('d',sy);els[2].setAttribute('d',top);els[3].setAttribute('d',bands);
  els[4].setAttribute('d',sx+sy+top);
  // A paper band round the middle of the stack.
  els[5].setAttribute('d',S.poly([[c[0]-0.5,y0,h],[c[0]-0.5,y1,h]],false)+S.poly([[c[0]+0.5,y0,h],[c[0]+0.5,y1,h]],false));
 }
 function drawCash(){
  var m=+sMoney.value,j;
  if(m===cashShown)return;
  cashShown=m;
  for(j=0;j<G.CASH.length;j++)stack(stacks[j],G.CASH[j],1.1*m);
 }
 // Paddles go up in turn; how many are up at once grows with how hard bidders compete: more money for each lot
 // pushes them up, and so does expecting higher prices.
 function eager(){
  var t=target(),press=Math.max(0,Math.min(1,(t-price)/price*2)),crowd=Math.max(0,Math.min(1,(t/100-0.5)/3));
  return Math.min(0.9,0.3+0.3*crowd+0.35*press+(expect?0.2:0));
 }
 function drawBids(){
  var e=eager(),j,ph,up;
  // A lowered paddle takes no tap. Some paddle is always up, so the part itself stays.
  for(j=0;j<pads.length;j++){ph=(time*0.55+j*0.381)%1;up=ph<e;pads[j].style.opacity=up?'1':'0';pads[j].style.pointerEvents=up?'':'none';}
  var strike=S.still()?false:(time%1.6)<0.18&&time>0.1;
  gUp.style.display=strike?'none':'';gDown.style.display=strike?'':'none';
 }
 function draw(){
  var g=+sGoods.value,shown=atRest()?target():price,ratio=100/shown;
  for(i=0;i<lots.length;i++){lots[i].style.opacity=i<g?'1':'0';lots[i].style.pointerEvents=i<g?'':'none';}
  drawCash();drawBoard();drawBids();
  buys.setAttribute('d',S.poly([[G.BUYS[0],G.BUYS[1],G.BUYS[3]],[G.BUYS[0],G.BUYS[1]+(G.BUYS[2]-G.BUYS[1])*Math.min(1,ratio),G.BUYS[3]]],false));
  buys.setAttribute('data-share',f(Math.min(1,ratio)));
  $('vals').textContent='Board '+Math.round(shown)+(shown>MAXP?' (off the top)':'')+'; the IOU still says 100 and buys '+Math.round(ratio*100)+'% of what it did';
  $('clock').textContent='Year '+Math.floor(time);
  $('money-out').textContent=sMoney.value;$('goods-out').textContent=sGoods.value;
  sMoney.setAttribute('aria-valuetext',sMoney.value+' of 10');
  sGoods.setAttribute('aria-valuetext',sGoods.value+' lots');
 }
 // The result line changes on a control, a button or on settling, never on each frame.
 function words(){
  // At rest the line names the settled price (the target), as the board settles there: within 1% it would
  // otherwise say 178 while the board's line reads 180.
  // With the switch on and prices at rest (or in reduced motion, which jumps to rest), the line says what the switch
  // does and does not do, so pressing it is never silent: it speeds a rise, it does not move where prices settle.
  var t=target(),pct=Math.round(100*100/t),early=expect?' Expecting rises makes bidders bid early: it speeds a rise, not where prices settle.':'';
  if(atRest()){
   if(Math.round(t)===100)return 'Prices steady at 100: money and goods are in balance.'+early;
   return 'Prices settled at '+Math.round(t)+'. The IOU still says 100, so it buys '+pct+'% of what it did.'+early;
  }
  if(t>price)return expect?'Prices rising fast: bidders expect more rises and bid early.':'Prices rising: more money is chasing each lot.';
  return 'Prices falling: less money is chasing each lot.';
 }
 function toggle(){
  expect=!expect;
  bExp.setAttribute('aria-pressed',expect?'true':'false');
  S.mark(bExp,expect);
  S.moved();
 }
 sMoney.addEventListener('input',S.moved);sGoods.addEventListener('input',S.moved);
 bExp.setAttribute('aria-pressed','false');
 bExp.addEventListener('click',toggle);
 for(i=0;i<KEEP;i++)history.push(price);
 S.start();
