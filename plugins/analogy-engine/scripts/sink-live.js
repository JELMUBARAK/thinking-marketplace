(function(){
 // The sink, live. Drawn once by scripts/build_sink.mjs; this script moves the water, the swirl and the cork.
 // Model: the level rises by what the tap lets in and falls by what the drain lets out (faster when fuller, as a
 // square root of the depth). The swirl turns faster near the drain (speed grows as 1/r), and a floating cork is
 // carried round and in until it crosses the drain lip; then nothing brings it back.
 /*CONSTS*/
 var root=document.getElementById('sink'),fig=document.getElementById('sink-fig'),
  back=document.getElementById('sink-back'),front=document.getElementById('sink-front'),
  cv=document.getElementById('sink-gl'),sIn=document.getElementById('sink-in'),
  btn=document.getElementById('sink-play'),drop=document.getElementById('sink-drop'),
  water=document.getElementById('sink-water'),swirl=document.getElementById('sink-swirl'),
  dimple=document.getElementById('sink-dimple'),stream=document.getElementById('sink-stream'),
  sheen=document.getElementById('sink-sheen'),stream2=document.getElementById('sink-stream2'),
  splash=document.getElementById('sink-splash'),corkG=document.getElementById('sink-cork'),
  corkRest=document.getElementById('sink-cork-rest'),still=document.getElementById('sink-still'),
  ghost=document.getElementById('sink-ghost'),panel=document.getElementById('sink-panel'),
  breaks=document.getElementById('sink-breaks'),layersBox=document.getElementById('sink-layers'),
  reduce=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null,
  PARTS=['tap','inflow','basin','swirl','drain-lip','drain'],
  NAMES={tap:'Tap',inflow:'Water coming in',basin:'Basin',swirl:'Swirl','drain-lip':'Drain lip',drain:'Drain'},
  HOLE_REAL={tap:'Gas pulled off a nearby star',inflow:'Matter falling in',basin:'Curved space around the hole',
   swirl:'Accretion disc: hot gas in orbit',  'drain-lip':'Event horizon: the point of no return',drain:'The hole itself: what is inside is unknown'},
  C=0.25/Math.sqrt(0.85),level=0,phase=0,flowed=0,playing=false,visible=true,raf=0,last=0,lastW=-1,
  layer='every',sel=null,cork=null,overNote=false,gl=null,glTime=0,glOk=null,data=null;
 try{var d=document.getElementById('sink-data');if(d)data=JSON.parse(d.textContent);}catch(e){data=null;}
 if(!data||typeof data!=='object')data=null;
 var drawn=!!(data&&data.drawn),rows={};
 if(data&&data.parts&&data.parts.forEach)data.parts.forEach(function(p){if(p&&PARTS.indexOf(p.part)>=0)rows[p.part]=p;});
 function str(v){return typeof v==='string'?v:'';}
 function everyday(p){return str(rows[p]&&rows[p].everyday)||NAMES[p];}
 function real(p){return str(rows[p]&&rows[p].real)||(drawn?HOLE_REAL[p]:'');}
 function concept(){return str(data&&data.concept)||'the real thing';}
 function upper(t){return t.charAt(0).toUpperCase()+t.slice(1);}
 function stillMode(){return !!(reduce&&reduce.matches);}
 // ---- Model ----
 function inflow(){return (+sIn.value)/10*0.25;}
 function outflow(l){return C*Math.sqrt(Math.max(0,l));}
 function target(){var r=inflow()/C;return Math.min(0.95,r*r);}
 function atRest(){return Math.abs(level-target())<0.004;}
 function zw(){return -G.DEPTH+0.6+level*(G.DEPTH-8);}
 function rAt(z){return G.FLOOR_R+(G.RIM-G.FLOOR_R)*(z+G.DEPTH)/(G.ZR+G.DEPTH);}
 function step(dt){level=Math.max(0,Math.min(0.95,level+(inflow()-outflow(level))*dt*0.7));}
 // ---- Drawing ----
 function iso(x,y,z){return [G.O[0]+(x*G.SA-y*G.CA)*G.K,G.O[1]+((x*G.CA+y*G.SA)*G.SE-z*G.CE)*G.K];}
 function f(v){return Math.round(v*10)/10;}
 function ring(r,z,n){var s='',i,a,p;for(i=0;i<n;i++){a=i/n*Math.PI*2;p=iso(G.BX+r*Math.cos(a),G.BY+r*Math.sin(a),z);s+=(i?'L':'M')+f(p[0])+' '+f(p[1]);}return s+'Z';}
 function drawWater(){
  var z=zw(),rw=rAt(z),q=outflow(level),i,j,s='',r,a,p,rOut,n=26;
  water.setAttribute('d',level>0.01?ring(rw,z,72):'');
  rOut=rw*0.92;
  if(level>0.02&&q>0.01){
   for(j=0;j<5;j++){
    for(i=0;i<=n;i++){
     r=rOut-(rOut-G.LIP-1)*i/n;
     a=phase+j*Math.PI*2/5+2.1*Math.log(rOut/r);
     p=iso(G.BX+r*Math.cos(a),G.BY+r*Math.sin(a),z);
     s+=(i?'L':'M')+f(p[0])+' '+f(p[1]);
    }
   }
  }
  swirl.setAttribute('d',s);
  // A sheen: short light streaks running along the arms toward the drain.
  sheen.setAttribute('d',s);
  sheen.setAttribute('stroke-dasharray','5 23');
  sheen.setAttribute('stroke-dashoffset',f(-flowed*(10+80*q)%28));
  dimple.setAttribute('d',level>0.02&&q>0.01?ring(2+6*q/0.25,z+0.2,32):'');
  var w=inflow(),top=iso(G.AER[0]+1,G.AER[1],G.AER[2]-7),bot=iso(G.AER[0]+1,G.AER[1],z);
  if(w>0){
   stream.setAttribute('d','M'+f(top[0])+' '+f(top[1])+'L'+f(bot[0])+' '+f(bot[1]));
   var sw=(1.2+w*22)*G.K*0.5,sd='M'+f(top[0])+' '+f(top[1])+'L'+f(bot[0])+' '+f(bot[1]);
   stream.setAttribute('stroke-width',f(sw));
   stream2.setAttribute('d',sd);stream2.setAttribute('stroke-width',f(Math.max(0.6,sw*0.3)));
   stream2.setAttribute('stroke-dasharray','6 14');stream2.setAttribute('stroke-dashoffset',f(-flowed*70%20));
   splash.setAttribute('d',level>0.01?ringAt(G.AER[0]+1,G.AER[1],4+2.4*((flowed*2)%1),z+0.3):'');
  }else{stream.setAttribute('d','');stream2.setAttribute('d','');splash.setAttribute('d','');}
  drawCork();
 }
 function ringAt(cx,cy,r,z){var s='',i,a,p;for(i=0;i<24;i++){a=i/24*Math.PI*2;p=iso(cx+r*Math.cos(a),cy+r*Math.sin(a),z);s+=(i?'L':'M')+f(p[0])+' '+f(p[1]);}return s+'Z';}
 function drawCork(){
  if(!cork){corkG.style.display='none';return;}
  // Over the black hole the cork orbits in the opening's plane, round the hole's centre.
  var o=iso(0,0,0),p=iso(G.BX+cork.r*Math.cos(cork.a),G.BY+cork.r*Math.sin(cork.a),showsHole()?G.ZR+0.4:cork.z);
  corkG.style.display=cork.gone?'none':'';
  corkG.setAttribute('transform','translate('+f(p[0]-o[0])+' '+f(p[1]-o[1])+')');
  corkG.style.opacity=cork.fade.toFixed(2);
 }
 // Wide: the whole counter. Narrow (a phone): the view closes in on the bowl and the tap, so the parts stay big.
 function view(Wd){
  if(Wd>=560)return {x:0,y:0,w:G.W,h:G.H};
  var b=G.BOX,w=Math.min(G.W,b.w*1.75),h=Math.min(G.H,w*0.86),
   x=Math.max(0,Math.min(G.W-w,b.x+b.w/2-w/2)),y=Math.max(0,Math.min(G.H-h,b.y+b.h*0.12-h/2));
  return {x:x,y:y,w:w,h:h};
 }
 function size(){
  var Wd=fig.clientWidth||600,v=view(Wd),b=G.BOX;lastW=Wd;
  [back,front].forEach(function(s){s.setAttribute('viewBox',f(v.x)+' '+f(v.y)+' '+f(v.w)+' '+f(v.h));});
  back.setAttribute('width',f(v.w));back.setAttribute('height',f(v.h));
  back.setAttribute('data-layout',Wd>=560?'wide':'narrow');
  cv.style.left=((b.x-v.x)/v.w*100)+'%';cv.style.top=((b.y-v.y)/v.h*100)+'%';
  cv.style.width=(b.w/v.w*100)+'%';cv.style.height=(b.h/v.h*100)+'%';
  cv.style.clipPath='ellipse(50% 50% at 50% 50%)';
  if(gl){var s=Math.min(window.devicePixelRatio||1,1.5),px=Wd/v.w;cv.width=Math.max(2,Math.round(b.w*px*s));cv.height=Math.max(2,Math.round(b.h*px*s));}
 }
 // ---- The cork ----
 function dropCork(){
  var z=zw();
  cork={r:Math.max(G.LIP+6,rAt(z)-9),a:0.35,z:z,fade:1,gone:false,over:false,t:0};
  corkRest.style.display='none';
  root.removeAttribute('data-lip-lit');fig.removeAttribute('data-lip-lit');
  drop.textContent='Drop another cork';
  overNote=false;
  if(stillMode()){cork.over=true;cork.gone=true;overNote=true;fig.setAttribute('data-lip-lit','');}
 }
 function corkStep(dt){
  if(!cork||cork.gone)return;
  var q=outflow(level),z=zw();
  if(!cork.over){
   cork.z=level>0.01?z:-G.DEPTH+1.4;
   cork.a+=dt*(260+5200*q)/(cork.r*cork.r);
   cork.r-=dt*(1.5+520*q)/cork.r*4;
   cork.r=Math.min(cork.r,rAt(cork.z)-6);
   if(cork.r<=G.LIP){cork.r=G.LIP*0.55;cork.over=true;cork.t=0;overNote=true;fig.setAttribute('data-lip-lit','');say();}
  }else{
   cork.t+=dt;cork.a+=dt*3;cork.r=Math.max(0,cork.r-dt*6);
   cork.z-=dt*18;cork.fade=Math.max(0,1-cork.t/0.9);
   if(cork.fade<=0)cork.gone=true;
  }
 }
 // ---- Black hole (shader from github.com/kartikkabadi/blackhole, MIT; trimmed: no page, no drag or zoom,
 // 80 steps instead of 160, centred on the drain) ----
 var FRAG=['precision highp float;','uniform vec2 uRes;','uniform vec2 uC;','uniform float uTime;','uniform vec3 uCamPos;',
  'uniform vec3 uRight;','uniform vec3 uUp;','uniform vec3 uFwd;','#define RIN 2.6','#define ROUT 7.2',
  'float hash13(vec3 p){p=fract(p*0.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}',
  'float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);float a=hash21(i),b=hash21(i+vec2(1.0,0.0)),c=hash21(i+vec2(0.0,1.0)),d=hash21(i+vec2(1.0,1.0));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}',
  'float fbm(vec2 p){float v=0.0,a=0.55;for(int i=0;i<4;i++){v+=a*vnoise(p);p=p*2.03+11.7;a*=0.5;}return v;}',
  'vec3 stars(vec3 d){vec3 col=vec3(0.0);for(int i=0;i<2;i++){float n=24.0+float(i)*52.0;vec3 p=d*n;vec3 id=floor(p);vec3 f=fract(p)-0.5;float h=hash13(id);',
  'vec3 o=(vec3(hash13(id+7.1),hash13(id+3.7),hash13(id+9.3))-0.5)*0.7;float dst=length(f-o);float m=smoothstep(0.10,0.02,dst);float thr=(i==0)?0.994:0.988;',
  'float b=step(thr,h)*m;b*=0.55+0.45*sin(uTime*(0.6+h*2.4)+h*40.0);col+=b*mix(vec3(0.72,0.8,1.0),vec3(1.0,0.86,0.7),h)*1.3;}',
  'float band=pow(max(dot(d,normalize(vec3(0.3,1.0,0.2))),0.0),6.0);col+=vec3(0.035,0.045,0.08)*band;return col;}',
  'vec3 diskCol(vec3 pos,vec3 rd,out float alpha){float r=length(pos.xz);float om=1.4/pow(r,1.5);float ca=cos(uTime*om),sa=sin(uTime*om);',
  'vec2 q=mat2(ca,-sa,sa,ca)*pos.xz;float n=fbm(q*1.1);n=n*n;float dens=smoothstep(RIN,RIN+0.7,r)*smoothstep(ROUT,ROUT-3.0,r)*(0.3+0.9*n);',
  'float t=clamp((ROUT-r)/(ROUT-RIN),0.0,1.0);vec3 c=mix(vec3(1.0,0.22,0.04),vec3(1.0,0.62,0.25),t);c=mix(c,vec3(1.0,0.93,0.80),t*t*t);',
  'vec3 tang=normalize(vec3(-pos.z,0.0,pos.x));float dop=clamp(1.0+0.75*dot(tang,-rd),0.4,1.8);c*=dop*dop*dop;c.b*=0.9+0.15*dop;',
  'alpha=clamp(dens*1.4,0.0,1.0);return c*dens*2.2;}',
  'void main(){vec2 uv=(gl_FragCoord.xy*2.0-uC*2.0)/uRes.y;vec3 rd=normalize(uv.x*uRight+uv.y*uUp+1.7*uFwd);',
  'vec3 p=uCamPos;vec3 v=rd;vec3 hv=cross(p,v);float h2=dot(hv,hv);vec3 col=vec3(0.0);float T=1.0;float glow=0.0;bool captured=false;',
  'for(int i=0;i<80;i++){float r2=dot(p,p);float r=sqrt(r2);if(r<1.0){captured=true;break;}if(r>28.0&&dot(p,v)>0.0){break;}',
  'float dt=clamp(r*0.12,0.04,0.8);vec3 a=-1.5*h2*p/(r2*r2*r);v+=a*dt;vec3 np=p+v*dt;',
  'if(p.y*np.y<0.0){float t=p.y/(p.y-np.y);vec3 hp=mix(p,np,t);float hr=length(hp.xz);',
  'if(hr>RIN&&hr<ROUT){float alpha;vec3 dc=diskCol(hp,normalize(v),alpha);col+=T*dc*alpha;T*=1.0-alpha;}}',
  'glow+=dt*exp(-3.5*abs(r-1.5))*0.22;p=np;}',
  'if(!captured){col+=T*stars(normalize(v));}glow=min(glow,1.6);col+=glow*vec3(1.0,0.75,0.45)*T*(captured?0.10:0.30);',
  'col*=1.3;col=1.0-exp(-col);col=pow(col,vec3(0.4545));gl_FragColor=vec4(col,1.0);}'].join('\n');
 var U={};
 function glInit(){
  if(glOk!==null)return glOk;
  glOk=false;
  try{gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true});}catch(e){gl=null;}
  if(!gl)return false;
  function sh(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;}
  var vs=sh(gl.VERTEX_SHADER,'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}'),fs=sh(gl.FRAGMENT_SHADER,FRAG);
  if(!vs||!fs){gl=null;return false;}
  var pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){gl=null;return false;}
  gl.useProgram(pr);
  var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var ap=gl.getAttribLocation(pr,'aPos');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
  ['uRes','uC','uTime','uCamPos','uRight','uUp','uFwd'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n);});
  glOk=true;size();return true;
 }
 function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
 function glDraw(){
  if(!gl)return;
  var pitch=Math.asin(G.SE),yaw=0.6,dist=G.DIST,
   cp=[dist*Math.cos(pitch)*Math.sin(yaw),dist*Math.sin(pitch),dist*Math.cos(pitch)*Math.cos(yaw)],
   fw=norm([-cp[0],-cp[1],-cp[2]]),rt=norm(cross(fw,[0,1,0])),up=cross(rt,fw),b=G.BOX;
  gl.viewport(0,0,cv.width,cv.height);
  gl.uniform2f(U.uRes,cv.width,cv.height);
  gl.uniform2f(U.uC,(G.BOX.dx-b.x)/b.w*cv.width,(1-(G.BOX.dy-b.y)/b.h)*cv.height);
  gl.uniform1f(U.uTime,glTime);
  gl.uniform3fv(U.uCamPos,cp);gl.uniform3fv(U.uRight,rt);gl.uniform3fv(U.uUp,up);gl.uniform3fv(U.uFwd,fw);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 function showsHole(){return drawn&&layer!=='every';}
 // ---- Layers, parts and words ----
 function applyLayer(){
  fig.setAttribute('data-layer',layer);
  if(drawn)fig.setAttribute('data-drawn','');
  [].forEach.call(layersBox.querySelectorAll('button'),function(b){b.setAttribute('aria-checked',b.getAttribute('data-layer')===layer?'true':'false');});
  var hole=showsHole(),useGl=hole&&glInit();
  cv.style.display=useGl?'block':'none';
  still.style.display=hole&&!useGl?'':'none';
  back.style.opacity=hole&&layer==='real'?'0.55':'';
  document.getElementById('sink-spout').style.opacity=hole&&layer==='real'?'0.55':'';
  breaks.style.display=hole?'block':'none';
  PARTS.forEach(function(p){
   var c=document.getElementById('sink-c-'+p),t=NAMES[p],r=real(p);
   if(layer==='real'&&r)t=r.length>30?r.slice(0,29)+'…':r;
   c.textContent=t;
  });
  if(useGl)glDraw();
  showPart();draw();
 }
 function showPart(){
  PARTS.forEach(function(p){
   var on=p===sel,g=document.getElementById('sink-p-'+p),c=document.getElementById('sink-c-'+p);
   [g,c].forEach(function(el){if(on)el.setAttribute('data-on','');else el.removeAttribute('data-on');});
  });
  var sp=document.getElementById('sink-spout');if(sel==='tap')sp.setAttribute('data-on','');else sp.removeAttribute('data-on');
  if(sel)fig.setAttribute('data-dim','');else fig.removeAttribute('data-dim');
  ghost.setAttribute('d',sel&&showsHole()&&G.GHOST[sel]?G.GHOST[sel]:'');
  if(!sel){panel.style.display='none';return;}
  panel.style.display='block';
  var r=real(sel),row=rows[sel];
  document.getElementById('sink-pn').textContent=NAMES[sel];
  document.getElementById('sink-pe').textContent=layer==='real'&&r?'':'In the sink: '+everyday(sel);
  document.getElementById('sink-pr').textContent=layer!=='every'&&r?upper(concept())+': '+r:'';
  document.getElementById('sink-ph').textContent=row&&row.holds===false?'This part does not hold.':'';
 }
 function pick(p){sel=sel===p?null:p;showPart();}
 function say(){
  var s,hole=showsHole();
  if(overNote)s=hole?'Past the event horizon: nothing comes back, not even light.':'Over the drain lip: nothing comes back.';
  else if(cork&&!cork.gone)s='The cork circles faster as it nears the drain lip.';
  else if(inflow()===0&&level<0.01)s='Empty: no water in, nothing to swirl.';
  else if(atRest())s='Water in '+sIn.value+': the level holds at '+Math.round(level/0.95*100)+'%, as much drains out as comes in.';
  else s='Level '+(level<target()?'rising':'falling')+': the swirl carries water round and down the drain.';
  var el=document.getElementById('sink-read');if(el.textContent!==s)el.textContent=s;
 }
 function draw(){drawWater();document.getElementById('sink-in-out').textContent=sIn.value;sIn.setAttribute('aria-valuetext','Water in '+sIn.value+' of 10');}
 // ---- Loop ----
 var wasRest=true;
 function advance(dt){
  step(dt);flowed+=dt;phase+=dt*(0.4+6*outflow(level));glTime+=dt;corkStep(dt);
  var rest=atRest();if(rest&&!wasRest)say();wasRest=rest;
 }
 function settle(){for(var i=0;i<800&&!atRest();i++)step(0.1);wasRest=true;}
 function running(){return playing&&visible&&!document.hidden;}
 function frame(now){
  raf=0;if(!running())return;
  var dt=last?Math.min((now-last)/1000,0.1):0;
  last=now;advance(dt);draw();if(showsHole()&&gl)glDraw();
  raf=requestAnimationFrame(frame);
 }
 function sync(){
  if(running()){if(!raf){last=0;raf=requestAnimationFrame(frame);}}
  else if(raf){cancelAnimationFrame(raf);raf=0;}
  root.setAttribute('data-running',running()?'yes':'no');
 }
 function label(){btn.textContent=stillMode()?'Show result':playing?'Pause':'Play';}
 btn.addEventListener('click',function(){if(stillMode())settle();else playing=!playing;label();sync();draw();say();});
 drop.addEventListener('click',function(){dropCork();if(!stillMode())playing=true;label();sync();draw();say();});
 sIn.addEventListener('input',function(){overNote=false;wasRest=atRest();if(stillMode())settle();draw();say();});
 [].forEach.call(layersBox.querySelectorAll('button'),function(b){b.addEventListener('click',function(){layer=b.getAttribute('data-layer');applyLayer();say();});});
 PARTS.forEach(function(p){
  var g=document.getElementById('sink-p-'+p);
  g.addEventListener('click',function(){pick(p);});
  g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(p);}});
  g.setAttribute('aria-label',NAMES[p]);
  document.getElementById('sink-c-'+p).addEventListener('click',function(){pick(p);});
 });
 document.getElementById('sink-spout').addEventListener('click',function(){pick('tap');});
 document.getElementById('sink-spout').style.pointerEvents='auto';
 document.getElementById('sink-p-inflow').style.pointerEvents='auto';
 if(!data||(!drawn&&!Object.keys(rows).length))layersBox.style.display='none';
 if(reduce&&reduce.addEventListener)reduce.addEventListener('change',function(){if(stillMode())playing=false;label();sync();draw();});
 if(window.IntersectionObserver)new IntersectionObserver(function(e){visible=e[e.length-1].isIntersecting;sync();}).observe(root);
 document.addEventListener('visibilitychange',sync);
 level=target();
 (function(){var o=iso(0,0,0),p=iso(G.REST[0],G.REST[1],0);corkRest.setAttribute('transform','translate('+f(p[0]-o[0])+' '+f(p[1]-o[1])+')');})();
 size();label();applyLayer();sync();say();
 if(window.ResizeObserver)new ResizeObserver(function(){if(fig.clientWidth!==lastW){size();if(showsHole()&&gl)glDraw();}}).observe(fig);
})();
