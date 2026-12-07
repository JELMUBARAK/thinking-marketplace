 // The scene kit: what every scene with parts repeats (14b E2). The builder (scripts/scene-build.mjs) puts it, then
 // the scene's own model and drawing, inside the one plain script element of the scene, and fills in the placeholders
 // (constants G, prefix, data id). Labels are read as data with textContent and JSON.parse, and written with
 // textContent only: a hostile label is shown as text and runs nothing.
 function sceneKit(o){
  var P=o.p,$=function(s){return document.getElementById(P+'-'+s);},
   root=document.getElementById(P),fig=$('fig'),panel=$('panel'),layersBox=$('layers'),btn=$('play'),
   reduce=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null,
   K={$:$,root:root,fig:fig,layer:'every',sel:null,playing:false,data:null,rows:{},drawn:false},
   visible=true,raf=0,last=0,lastW=-1,wasRest=true;
  try{var d=document.getElementById(o.dataId);if(d)K.data=JSON.parse(d.textContent);}catch(e){K.data=null;}
  if(!K.data||typeof K.data!=='object')K.data=null;
  K.drawn=!!(K.data&&K.data.drawn);
  if(K.data&&K.data.parts&&K.data.parts.forEach)K.data.parts.forEach(function(r){if(r&&o.parts.indexOf(r.part)>=0)K.rows[r.part]=r;});
  function str(v){return typeof v==='string'?v:'';}
  K.everyday=function(p){return str(K.rows[p]&&K.rows[p].everyday)||o.names[p];};
  K.real=function(p){return str(K.rows[p]&&K.rows[p].real)||(K.drawn&&o.drawnNames?o.drawnNames[p]||'':'');};
  K.concept=function(){return str(K.data&&K.data.concept)||'the real thing';};
  K.still=function(){return !!(reduce&&reduce.matches);};
  // ---- Drawing helpers: the build's projection, numbers to 0.1, a ring on a level plane ----
  K.iso=function(x,y,z){return [G.O[0]+(x*G.SA-y*G.CA)*G.K,G.O[1]+((x*G.CA+y*G.SA)*G.SE-z*G.CE)*G.K];};
  K.f=function(v){return Math.round(v*10)/10;};
  K.pt=function(x,y,z){var p=K.iso(x,y,z);return K.f(p[0])+' '+K.f(p[1]);};
  K.ring=function(cx,cy,r,z,n){var s='',i,a;for(i=0;i<n;i++){a=i/n*Math.PI*2;s+=(i?'L':'M')+K.pt(cx+r*Math.cos(a),cy+r*Math.sin(a),z);}return s+'Z';};
  K.poly=function(pts,closed){var s='',i;for(i=0;i<pts.length;i++)s+=(i?'L':'M')+K.pt(pts[i][0],pts[i][1],pts[i][2]);return s+(closed?'Z':'');};
  K.mark=function(el,on,name){if(!el)return;if(on)el.setAttribute(name||'data-on','');else el.removeAttribute(name||'data-on');};
  // A part not drawn right now takes no tap and no tab stop and is not read out; its chip still works. A part that
  // holds the focus is not hidden from screen readers while it does (browsers refuse that).
  K.hide=function(p,on){
   var g=$('p-'+p);
   g.style.pointerEvents=on?'none':'';
   g.setAttribute('tabindex',on?'-1':'0');
   if(on&&g!==document.activeElement)g.setAttribute('aria-hidden','true');else g.removeAttribute('aria-hidden');
  };
  // ---- Size: wide shows the whole drawing; narrow (a phone) may close in on a box the build names ----
  function view(Wd){
   if(Wd>=560||!G.NARROW)return {x:0,y:0,w:G.W,h:G.H};
   var b=G.NARROW;return {x:b[0],y:b[1],w:b[2],h:b[3]};
  }
  K.size=function(){
   var Wd=fig.clientWidth||600,v=view(Wd);lastW=Wd;
   [].forEach.call(fig.querySelectorAll('svg[data-view]'),function(s){s.setAttribute('viewBox',K.f(v.x)+' '+K.f(v.y)+' '+K.f(v.w)+' '+K.f(v.h));});
   var back=$('back');back.setAttribute('width',K.f(v.w));back.setAttribute('height',K.f(v.h));
   back.setAttribute('data-layout',Wd>=560?'wide':'narrow');
   K.view=v;
   if(o.resized)o.resized(Wd,v);
   K.tags();K.chips();
  };
  // ---- Tags: in "Real thing" and "Both", each mapped part is named on the picture, next to the point the build
  // gives it (G.TAG: [x, y, side] in drawing units; side l, r, b or c). Placed in pixels and kept inside the figure.
  K.tags=function(){
   var Wd=fig.clientWidth||600,v=K.view,show=K.layer!=='every';
   if(!v||!G.TAG)return;
   var sc=Wd/v.w,Hd=v.h*sc,placed=[],small=Wd<560,num=0;
   K.mark(fig,small&&show,'data-numbered');
   o.parts.forEach(function(p){
    var t=$('t-'+p),a=G.TAG[p],r=K.real(p),bad=!!(K.rows[p]&&K.rows[p].holds===false);
    if(!t)return;
    if(!show||!r||!a){t.style.display='none';return;}
    num++; // counted before the view test, so badge numbers always match the chips'
    var x=(a[0]-v.x)*sc,y=(a[1]-v.y)*sc;
    if(x<0||x>Wd||y<0||y>Hd){t.style.display='none';return;}
    // A part that does not hold is named as such, not with words that suggest it matches. On a phone six word tags
    // would cover the picture, so each part gets a numbered badge and its chip below carries the same number.
    t.textContent=small?String(num):bad?"Doesn't fit here":r.length>44?r.slice(0,43)+'…':r;
    K.mark(t,small,'data-num');
    t.style.maxWidth=small?'':Math.round(Math.max(120,Wd*0.42))+'px';
    t.style.display='block';
    var w=t.offsetWidth,h=t.offsetHeight,side=a[2],l=side==='l'?x-w-6:side==='r'?x+6:x-w/2,tp=side==='b'?y+6:y-h/2,
     hit=function(top){return placed.some(function(q){return l<q.l+q.w+3&&l+w+3>q.l&&top<q.t+q.h+3&&top+h+3>q.t;});},
     want,tries;
    // No room on its side (near the picture's edge): the tag goes on the other side rather than over its part.
    if(side==='r'&&l+w>Wd-2&&x-w-6>=2)l=x-w-6;else if(side==='l'&&l<2&&x+6+w<=Wd-2)l=x+6;
    l=Math.max(2,Math.min(Wd-w-2,l));tp=Math.max(2,Math.min(Hd-h-2,tp));want=tp;
    // Tags never cover each other: of the free slots (where it wants to be, or just above or below a placed tag),
    // take the one nearest the part.
    tries=[want];placed.forEach(function(q){tries.push(q.t+q.h+3,q.t-h-3);});
    tries=tries.filter(function(top){return top>=2&&top<=Hd-h-2&&!hit(top);}).sort(function(m,n){return Math.abs(m-want)-Math.abs(n-want);});
    if(tries.length)tp=tries[0];
    placed.push({l:l,t:tp,w:w,h:h});
    t.style.left=Math.round(l)+'px';t.style.top=Math.round(tp)+'px';
    K.mark(t,p===K.sel);
    K.mark(t,bad,'data-bad');
   });
  };
  // ---- Layers and parts ----
  K.applyLayer=function(){
   fig.setAttribute('data-layer',K.layer);
   if(K.drawn)fig.setAttribute('data-drawn','');
   // One tab stop for the switch: the checked radio; the arrow keys move between them (see start).
   [].forEach.call(layersBox.querySelectorAll('button'),function(b){var on=b.getAttribute('data-layer')===K.layer;b.setAttribute('aria-checked',on?'true':'false');b.setAttribute('tabindex',on?'0':'-1');});
   if(o.layered)o.layered();
   K.chips();K.showPart();K.draw();
  };
  // Chip words: the everyday name, or in "Real thing" the real one; on a phone, with the badge's number in front.
  K.chips=function(){
   var small=(fig.clientWidth||600)<560,num=0;
   o.parts.forEach(function(p){
    var t=o.names[p],r=K.real(p);
    if(K.layer==='real'&&r)t=r.length>30?r.slice(0,29)+'…':r;
    if(r&&G.TAG&&G.TAG[p])num++;
    $('c-'+p).textContent=small&&K.layer!=='every'&&r&&G.TAG&&G.TAG[p]?num+' · '+t:t;
   });
  };
  K.showPart=function(){
   o.parts.forEach(function(p){var on=p===K.sel,c=$('c-'+p);K.mark($('p-'+p),on);K.mark(c,on);c.setAttribute('aria-pressed',on?'true':'false');});
   if(o.picked)o.picked(K.sel);
   K.mark(fig,!!K.sel,'data-dim');
   K.tags();
   if(!K.sel){panel.style.display='none';return;}
   panel.style.display='block';
   var r=K.real(K.sel),row=K.rows[K.sel];
   $('pn').textContent=o.names[K.sel];
   $('pe').textContent=K.layer==='real'&&r?'':o.inObject+K.everyday(K.sel);
   $('pr').textContent=K.layer!=='every'&&r?K.concept().charAt(0).toUpperCase()+K.concept().slice(1)+': '+r:'';
   $('ph').textContent=row&&row.holds===false?'This part does not hold.':'';
  };
  K.pick=function(p){K.sel=K.sel===p?null:p;K.showPart();};
  // ---- Words and frames: the result line changes on a control, a button or on settling, never each frame ----
  K.say=function(){var s=o.say(),el=$('read');if(el.textContent!==s)el.textContent=s;};
  K.draw=function(){o.draw();};
  function running(){return K.playing&&visible&&!document.hidden;}
  function frame(now){
   raf=0;if(!running())return;
   var dt=last?Math.min((now-last)/1000,0.1):0;
   last=now;o.advance(dt);
   var rest=o.atRest();if(rest&&!wasRest)K.say();wasRest=rest;
   K.draw();raf=requestAnimationFrame(frame);
  }
  K.sync=function(){
   if(running()){if(!raf){last=0;raf=requestAnimationFrame(frame);}}
   else if(raf){cancelAnimationFrame(raf);raf=0;}
   root.setAttribute('data-running',running()?'yes':'no');
  };
  K.label=function(){btn.textContent=K.still()?'Show result':K.playing?'Pause':'Play';};
  K.settle=function(){o.settle();wasRest=true;};
  // A control moved: words now; in reduced motion, jump straight to the result; paused, a scene with o.preview
  // redraws its picture for the new settings without starting to play.
  K.moved=function(){wasRest=o.atRest();if(K.still())K.settle();else if(!K.playing&&o.preview)o.preview();K.draw();K.say();};
  K.play=function(){K.playing=true;K.label();K.sync();};
  K.start=function(){
   btn.addEventListener('click',function(){if(K.still())K.settle();else K.playing=!K.playing;K.label();K.sync();K.draw();K.say();});
   var radios=[].slice.call(layersBox.querySelectorAll('button')),
    choose=function(b){K.layer=b.getAttribute('data-layer');K.applyLayer();K.say();};
   radios.forEach(function(b,i){
    b.addEventListener('click',function(){choose(b);});
    // The radio group's keys: arrows move and select, wrapping; Home and End go to the first and last.
    b.addEventListener('keydown',function(e){
     var n=radios.length,k=e.key,j=k==='ArrowRight'||k==='ArrowDown'?(i+1)%n:k==='ArrowLeft'||k==='ArrowUp'?(i+n-1)%n:k==='Home'?0:k==='End'?n-1:-1;
     if(j<0||e.altKey||e.ctrlKey||e.metaKey)return;
     e.preventDefault();radios[j].focus();choose(radios[j]);
    });
   });
   o.parts.forEach(function(p){
    var g=$('p-'+p);
    g.addEventListener('click',function(){K.pick(p);});
    g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();K.pick(p);}});
    $('c-'+p).addEventListener('click',function(){K.pick(p);});
   });
   if(!K.data||(!K.drawn&&!Object.keys(K.rows).length))layersBox.style.display='none';
   if(reduce&&reduce.addEventListener)reduce.addEventListener('change',function(){if(K.still())K.playing=false;K.label();K.sync();K.draw();});
   if(window.IntersectionObserver)new IntersectionObserver(function(e){visible=e[e.length-1].isIntersecting;K.sync();}).observe(root);
   document.addEventListener('visibilitychange',K.sync);
   K.size();K.label();K.applyLayer();K.sync();K.say();
   if(window.ResizeObserver)new ResizeObserver(function(){if(fig.clientWidth!==lastW){K.size();K.draw();}}).observe(fig);
  };
  return K;
 }
