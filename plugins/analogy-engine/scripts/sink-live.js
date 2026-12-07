 // The sink, live. Drawn once by scripts/build_sink.mjs; this script moves the water, the swirl and the cork.
 // Model: the level rises by what the tap lets in and falls by what the drain lets out (faster when fuller, as a
 // square root of the depth). The swirl turns faster near the drain (speed grows as 1/r), and a floating cork is
 // carried round and in until it crosses the drain lip; then nothing brings it back.
 /*CONSTS*/
 var NAMES={tap:'Tap',inflow:'Water coming in',basin:'Basin',swirl:'Swirl','drain-lip':'Drain lip',drain:'Drain'},
  HOLE_REAL={tap:'Gas pulled off a nearby star',inflow:'Matter falling in',basin:'Curved space around the hole',
   swirl:'Accretion disc: hot gas in orbit','drain-lip':'Event horizon: the point of no return',drain:'The hole itself: what is inside is unknown'},
  C=0.25/Math.sqrt(0.85),level=0,phase=0,flowed=0,cork=null,overNote=false,gl=null,glTime=0,glOk=null,
  S=sceneKit({p:'sink',dataId:'/*DATA_ID*/',parts:['tap','inflow','basin','swirl','drain-lip','drain'],names:NAMES,
   drawnNames:HOLE_REAL,inObject:'In the sink: ',draw:draw,say:words,advance:advance,atRest:atRest,settle:settle,
   resized:resized,layered:layered,picked:picked}),
  $=S.$,iso=S.iso,f=S.f,root=S.root,fig=S.fig,back=$('back'),cv=$('gl'),sIn=$('in'),drop=$('drop'),
  water=$('water'),swirl=$('swirl'),dimple=$('dimple'),stream=$('stream'),sheen=$('sheen'),stream2=$('stream2'),
  splash=$('splash'),corkG=$('cork'),corkRest=$('cork-rest'),still=$('still'),ghost=$('ghost'),breaks=$('breaks'),
  spout=$('spout');
 // ---- Model ----
 function inflow(){return (+sIn.value)/10*0.25;}
 function outflow(l){return C*Math.sqrt(Math.max(0,l));}
 function target(){var r=inflow()/C;return Math.min(0.95,r*r);}
 function atRest(){return Math.abs(level-target())<0.004;}
 function zw(){return -G.DEPTH+0.6+level*(G.DEPTH-8);}
 function rAt(z){return G.FLOOR_R+(G.RIM-G.FLOOR_R)*(z+G.DEPTH)/(G.ZR+G.DEPTH);}
 function step(dt){level=Math.max(0,Math.min(0.95,level+(inflow()-outflow(level))*dt*0.7));}
 // ---- Drawing ----
 function ring(r,z,n){return S.ring(G.BX,G.BY,r,z,n);}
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
  // Over the black hole the swirl part is where the disc is tapped, so it stays even with the basin dry.
  S.hide('swirl',!s&&!showsHole());
  // A sheen: short light streaks running along the arms toward the drain.
  sheen.setAttribute('d',s);
  sheen.setAttribute('stroke-dasharray','5 23');
  sheen.setAttribute('stroke-dashoffset',f(-flowed*(10+80*q)%28));
  dimple.setAttribute('d',level>0.02&&q>0.01?ring(2+6*q/0.25,z+0.2,32):'');
  var w=inflow(),top=iso(G.AER[0]+1,G.AER[1],G.AER[2]-7),bot=iso(G.AER[0]+1,G.AER[1],z);
  S.hide('inflow',!(w>0));
  if(w>0){
   var sw=(1.2+w*22)*G.K*0.5,sd='M'+f(top[0])+' '+f(top[1])+'L'+f(bot[0])+' '+f(bot[1]);
   stream.setAttribute('d',sd);stream.setAttribute('stroke-width',f(sw));
   stream2.setAttribute('d',sd);stream2.setAttribute('stroke-width',f(Math.max(0.6,sw*0.3)));
   stream2.setAttribute('stroke-dasharray','6 14');stream2.setAttribute('stroke-dashoffset',f(-flowed*70%20));
   splash.setAttribute('d',level>0.01?S.ring(G.AER[0]+1,G.AER[1],4+2.4*((flowed*2)%1),z+0.3,24):'');
  }else{stream.setAttribute('d','');stream2.setAttribute('d','');splash.setAttribute('d','');}
  drawCork();
 }
 function drawCork(){
  if(!cork){corkG.style.display='none';return;}
  // Over the black hole the cork orbits in the opening's plane, round the hole's centre.
  var o=iso(0,0,0),p=iso(G.BX+cork.r*Math.cos(cork.a),G.BY+cork.r*Math.sin(cork.a),showsHole()?G.ZR+0.4:cork.z);
  corkG.style.display=cork.gone?'none':'';
  corkG.setAttribute('transform','translate('+f(p[0]-o[0])+' '+f(p[1]-o[1])+')');
  corkG.style.opacity=cork.fade.toFixed(2);
 }
 // The black hole's window follows the view (wide: the whole counter; narrow: the bowl and the tap).
 function resized(Wd,v){
  var b=G.BOX;
  cv.style.left=((b.x-v.x)/v.w*100)+'%';cv.style.top=((b.y-v.y)/v.h*100)+'%';
  cv.style.width=(b.w/v.w*100)+'%';cv.style.height=(b.h/v.h*100)+'%';
  cv.style.clipPath='ellipse(50% 50% at 50% 50%)';
  if(gl){var s=Math.min(window.devicePixelRatio||1,1.5),px=Wd/v.w;cv.width=Math.max(2,Math.round(b.w*px*s));cv.height=Math.max(2,Math.round(b.h*px*s));}
 }
 // ---- The cork ----
 function dropCork(){
  var z=zw();
  cork={r:Math.max(G.LIP+6,rAt(z)-9),a:0.35,z:level>0.01?z:-G.DEPTH+1.4,fade:1,gone:false,over:false,t:0};
  corkRest.style.display='none';
  root.removeAttribute('data-lip-lit');fig.removeAttribute('data-lip-lit');
  drop.textContent='Drop another cork';
  overNote=false;
  // Reduced motion shows the outcome at once, but only water carries a cork: in a dry basin it rests.
  if(S.still()&&level>0.01){cork.over=true;cork.gone=true;overNote=true;fig.setAttribute('data-lip-lit','');}
 }
 function corkStep(dt){
  if(!cork||cork.gone)return;
  var q=outflow(level),z=zw();
  if(!cork.over){
   cork.z=level>0.01?z:-G.DEPTH+1.4;
   // Only water carries the cork: with the basin dry it stays where it lies. It keeps moving while water remains,
   // including after the tap closes and the basin drains.
   if(level>0.01){
    cork.a+=dt*(260+5200*q)/(cork.r*cork.r);
    cork.r-=dt*(1.5+520*q)/cork.r*4;
   }
   cork.r=Math.min(cork.r,rAt(cork.z)-6);
   if(cork.r<=G.LIP){cork.r=G.LIP*0.55;cork.over=true;cork.t=0;overNote=true;fig.setAttribute('data-lip-lit','');S.say();}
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
  glOk=true;S.size();return true;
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
 function showsHole(){return S.drawn&&S.layer!=='every';}
 // ---- Layers, parts and words ----
 function layered(){
  var hole=showsHole(),useGl=hole&&glInit();
  cv.style.display=useGl?'block':'none';
  still.style.display=hole&&!useGl?'':'none';
  back.style.opacity=hole&&S.layer==='real'?'0.55':'';
  spout.style.opacity=hole&&S.layer==='real'?'0.55':'';
  breaks.style.display=hole?'block':'none';
 }
 function picked(sel){
  S.mark(spout,sel==='tap');
  ghost.setAttribute('d',sel&&showsHole()&&G.GHOST[sel]?G.GHOST[sel]:'');
 }
 function words(){
  var hole=showsHole();
  if(overNote)return hole?'Past the event horizon: nothing comes back, not even light.':'Over the drain lip: nothing comes back.';
  if(cork&&!cork.gone&&!cork.over&&level<=0.01)return 'The cork rests in the dry basin: only water carries it.';
  if(cork&&!cork.gone)return 'The cork circles faster as it nears the drain lip.';
  if(inflow()===0&&level<0.01)return 'Empty: no water in, nothing to swirl.';
  if(atRest())return 'Water in '+sIn.value+': the level holds at '+Math.round(level/0.95*100)+'%, as much drains out as comes in.';
  return 'Level '+(level<target()?'rising':'falling')+': the swirl carries water round and down the drain.';
 }
 function draw(){
  drawWater();$('in-out').textContent=sIn.value;sIn.setAttribute('aria-valuetext','Water in '+sIn.value+' of 10');
  if(showsHole()&&gl)glDraw();
 }
 // ---- Loop ----
 function advance(dt){step(dt);flowed+=dt;phase+=dt*(0.4+6*outflow(level));glTime+=dt;corkStep(dt);}
 function settle(){
  for(var i=0;i<800&&!atRest();i++)step(0.1);
  // Reduced motion: a cork that was resting when water arrives is carried over the lip, as one dropped into water is.
  if(S.still()&&cork&&!cork.gone&&level>0.01){cork.over=true;cork.gone=true;overNote=true;fig.setAttribute('data-lip-lit','');}
 }
 // A lost WebGL context (a busy or sleeping device) shows the still picture; a restored one draws the hole again.
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;glOk=false;layered();});
 cv.addEventListener('webglcontextrestored',function(){glOk=null;layered();S.draw();});
 drop.addEventListener('click',function(){dropCork();if(!S.still())S.play();S.draw();S.say();});
 sIn.addEventListener('input',function(){overNote=false;S.moved();});
 spout.addEventListener('click',function(){S.pick('tap');});
 spout.style.pointerEvents='auto';
 level=target();
 (function(){var o=iso(0,0,0),p=iso(G.REST[0],G.REST[1],0);corkRest.setAttribute('transform','translate('+f(p[0]-o[0])+' '+f(p[1]-o[1])+')');})();
 S.start();
