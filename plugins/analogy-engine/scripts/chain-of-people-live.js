 // The chain of people, live. Drawn once by scripts/build_chain_of_people.mjs; this script runs the office.
 // Model (08e/08f, unchanged): a job of size n goes to the first desk; each clerk passes a job one smaller to the next
 // desk and waits, until a clerk gets size 1 and answers at once. The answers then come back, last clerk first. With
 // more clerks than desks the office calls the job off and no answer comes back. One hop takes 0.6 s; a run holds for
 // 1.5 s at its end and starts again.
 // New in 14b: each clerk's notepad is written on while they wait and ticked when the answer reaches them.
 /*CONSTS*/
 var NAMES={clerk:'Clerks',notepad:'Notepads',slip:'Job slip',answer:'Answer',desks:'Desks',board:'Desk board'},
  HOP=0.6,HOLD=1.5,t=0,reversed=false,
  S=sceneKit({p:'cop',dataId:'/*DATA_ID*/',parts:['clerk','notepad','slip','answer','desks','board'],names:NAMES,
   inObject:'In the office: ',draw:draw,say:words,advance:advance,atRest:function(){return true;},settle:settle}),
  $=S.$,sN=$('n'),slip=$('slip'),ans=$('ans'),gap=$('gap'),clerks=[],writing=[],ticks=[],i;
 for(i=0;i<=G.DESKS;i++)clerks.push($('c'+i));
 for(i=0;i<G.DESKS;i++){writing.push($('w'+i));ticks.push($('k'+i));}
 // ---- Model ----
 function plan(){
  var n=+sN.value,shown=Math.min(n,G.DESKS+1),over=n>G.DESKS,down=shown-1,back=over?0:shown-1;
  return {n:n,shown:shown,over:over,down:down,back:back,end:(down+back)*HOP};
 }
 function where(p){
  if(t<=0||t>=p.end)return null;
  var hops=Math.floor(t/HOP),frac=t/HOP-hops;
  return hops<p.down?{going:'down',hop:hops,frac:frac}:{going:'back',hop:p.down-1-(hops-p.down),frac:frac};
 }
 function advance(dt){
  var p=plan();
  t+=dt;
  if(t>=p.end&&p.back>0&&!reversed){reversed=true;S.say();}
  if(t>=p.end+HOLD)t=0;
 }
 // Show result (reduced motion): the end of the run.
 function settle(){var p=plan();t=p.end;reversed=p.back>0;}
 // ---- Drawing ----
 // A flat card lying over the desk tops, a share u of the way from desk a to desk b, lifted in a hop; size s.
 function card(a,b,u,s,dx){
  var y=G.ST[a]+(G.ST[b]-G.ST[a])*u,z=G.DZ+2.5+9*Math.sin(Math.PI*u),x=G.HX+dx;
  return S.poly([[x-s*0.6,y-s/2,z],[x+s*0.6,y-s/2,z],[x+s*0.6,y+s/2,z],[x-s*0.6,y+s/2,z]],true);
 }
 function draw(){
  var p=plan(),at=where(p),pos=t/HOP,size;
  // Every clerk the job needs is at their desk; with too big a job the last one stands where no desk is.
  for(i=0;i<=G.DESKS;i++){clerks[i].style.opacity=i<p.shown?'1':'0';clerks[i].style.pointerEvents=i<p.shown?'':'none';}
  gap.style.display=p.over?'':'none';
  for(i=0;i<G.DESKS;i++){
   var used=i<p.shown,reached=used&&(t>0||p.end===0)&&i<=Math.min(p.down,Math.floor(pos)),
    answered=used&&!p.over&&(t>0||p.end===0)&&pos>=p.down+(p.down-i)-1e-9;
   writing[i].style.display=reached&&!answered?'':'none';
   ticks[i].style.display=answered?'':'none';
  }
  // The slip going down is the smaller job: size n-1 leaving the first desk, n-2 the second, and so on.
  if(at&&at.going==='down'){size=p.n-at.hop-1;slip.setAttribute('d',card(at.hop,at.hop+1,at.frac,3.4+size*1.0,0));}else slip.setAttribute('d','');
  ans.setAttribute('d',at&&at.going==='back'?card(at.hop+1,at.hop,at.frac,4.2,2.5):'');
  // Between hops there is no slip or answer to tap or tab to.
  S.hide('slip',!(at&&at.going==='down'));
  S.hide('answer',!(at&&at.going==='back'));
  var sizes=[];for(i=0;i<p.shown;i++)sizes.push(p.n-i);
  $('sizes').textContent='Job size at each desk: '+sizes.join(', ')+(p.over?' (no desk for the last)':'');
  $('vals').textContent=state(p,at);
  $('n-out').textContent=sN.value;
  sN.setAttribute('aria-valuetext','size '+sN.value);
 }
 function state(p,at){
  if(at&&at.going==='down')return 'Desk '+(at.hop+1)+' passes a size '+(p.n-at.hop-1)+' job '+(at.hop+1>=G.DESKS?'to a clerk with no desk':'to desk '+(at.hop+2));
  if(at)return 'Desk '+(at.hop+2)+' hands its answer back to desk '+(at.hop+1);
  if(t<=0&&p.end>0)return 'A size '+p.n+' job is ready at desk 1';
  return p.over?'Called off: there is no desk for clerk '+(G.DESKS+1):'The answer is back at desk 1';
 }
 // The result line changes on a slider move, a button press or the end of the first run, never on each frame.
 function words(){
  var p=plan();
  var said=p.over
   ?'The job needs '+p.n+' clerks but there are only '+G.DESKS+' desks, so the office calls it off.'
   :p.n+' clerks each keep their own notepad; the answer travels back up the line, last clerk first.';
  if(reversed&&!p.over)said+=' Answers came back in reverse order.';
  return said;
 }
 sN.addEventListener('input',function(){t=0;reversed=false;S.moved();});
 S.start();
