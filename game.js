'use strict';
const p=new LibraPhysics(),c=document.getElementById('canvas'),ctx=c.getContext('2d',{alpha:false}),W=1920,H=1080,slider=document.getElementById('mass'),hint=document.getElementById('hint'),status=document.getElementById('status'),stage=document.getElementById('stage');
const names=['scenery/first-pulse-distant.png','scenery/first-pulse-left-terrace.png','scenery/first-pulse-right-terrace.png','scenery/parallax/mist-valley-repeat.webp','scenery/parallax/aqueduct-waterfalls-repeat.webp','sprites/beam-deck.png','sprites/axle.png','sprites/refined-deck.png','sprites/refined-vega.png','sprites/refined-pivot.png','sprites/refined-mass.png','sprites/refined-cradle.png','sprites/stone-arch.png','sprites/stone-tile.png','sprites/column.png','sprites/libra-banner.png','sprites/flower-cluster.png','sprites/crystal.png','sprites/observatory.png','effects/contact-shadow.png','effects/blue-glow.png','effects/gold-glow.png',...['reset','rewind','pause','play','fullscreen'].map(n=>'ui/'+n+'.svg'),...['00','03','06','09'].map(n=>'animations/vega-activate/'+n+'.png')];
let images={},paused=false,drag=false,last=0,acc=0,loaded=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,frames=0,totalFrame=0,loadStart=performance.now(),dragPid=null,dragOffset=0,uiWon=false;
function url(n){return ASSETS[n]||'assets/libra/'+n}
const img=(n)=>new Promise((resolve,reject)=>{let i=new Image;i.onload=()=>{images[n]=i;resolve()};i.onerror=()=>reject(Error(n));i.src=url(n)});
function draw(n,x,y,w,h){ctx.drawImage(images[n],x,y,w,h)}
function sprite(n,x,y,w,h){draw('sprites/'+n+'.png',x,y,w,h)}
function glow(n,x,y,w,h,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='screen';draw('effects/'+n+'.png',x,y,w,h);ctx.restore()}
function shadow(x,y,w,h,a=.75){ctx.save();ctx.globalAlpha=a;draw('effects/contact-shadow.png',x,y,w,h);ctx.restore()}
function fade(y1,y2,col1,col2){let g=ctx.createLinearGradient(0,y1,0,y2);g.addColorStop(0,col1);g.addColorStop(1,col2);ctx.fillStyle=g;ctx.fillRect(0,y1,W,y2-y1)}
function feather(n,sx,sy,sw,sh,x,y,w,h,top=0,bottom=0,left=0,right=0){const layer=feather.layers??=(new Map());let key=[n,sx,sy,sw,sh,w,h,top,bottom,left,right].join('|');let b=layer.get(key);if(!b){b=document.createElement('canvas');b.width=w;b.height=h;let g=b.getContext('2d');g.drawImage(images[n],sx,sy,sw,sh,0,0,w,h);g.globalCompositeOperation='destination-in';let a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,top?'#fff0':'#fff');if(top)a.addColorStop(top/h,'#fff');if(bottom)a.addColorStop(1-bottom/h,'#fff');a.addColorStop(1,bottom?'#fff0':'#fff');g.fillStyle=a;g.fillRect(0,0,w,h);if(left||right){let q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,left?'#fff0':'#fff');if(left)q.addColorStop(left/w,'#fff');if(right)q.addColorStop(1-right/w,'#fff');q.addColorStop(1,right?'#fff0':'#fff');g.fillStyle=q;g.fillRect(0,0,w,h)}layer.set(key,b)}ctx.drawImage(b,x,y)}
function local(x,y){const a=p.s.angle;return {x:960+x*Math.cos(a)-y*Math.sin(a),y:580+x*Math.sin(a)+y*Math.cos(a)}}
function worldMouse(e){let r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function inverse(x,y){let a=p.s.angle;return {x:(x-960)*Math.cos(a)+(y-580)*Math.sin(a),y:-(x-960)*Math.sin(a)+(y-580)*Math.cos(a)}}
function render(){if(!loaded)return;const s=p.s,par=reduced?0:(s.x+420)*.035;
 // Original panorama crop: only sky, mountain and aqueduct, no foreground puzzle machinery.
 ctx.fillStyle='#809ba8';ctx.fillRect(0,0,W,H);
 const ref='scenery/first-pulse-distant.png';
 ctx.drawImage(images[ref],0,0,925,285,-par-20,0,W+80,620);
 fade(500,620,'#83a0af00','#83a0af');fade(620,1080,'#83a0af','#344e61');
 feather('scenery/parallax/aqueduct-waterfalls-repeat.webp',0,0,1092,60,-par*2-30,480,2050,390,125,155);
 feather('scenery/parallax/mist-valley-repeat.webp',0,0,1092,40,-par*.6-20,760,2050,330,100,50);
 // Stationary foreground portions of the approved panorama below the machinery.
 // Crops exclude all moving puzzle elements, with feathered boundaries.
 feather('scenery/first-pulse-left-terrace.png',0,0,690,218,-45,732,1000,348,24,0,0,180);
 feather('scenery/first-pulse-right-terrace.png',0,0,722,212,1000,720,945,360,35,0,180,0);
 sprite('stone-arch',790,775,345,266);sprite('stone-tile',778,727,369,116);
 sprite('column',50,338,115,390);sprite('libra-banner',132,246,90,205);
 sprite('observatory',1610,380,240,240);sprite('column',1728,610,100,132);
 sprite('stone-tile',1450,721,290,103);
 sprite('flower-cluster',760,864,155,132);
  // The axle/pivot is stationary; all rotating elements share a single origin (960,580).
 shadow(770,713,370,75);sprite('refined-pivot',744,476,345,250);
 ctx.save();ctx.translate(960,580);ctx.rotate(s.angle);
 // Underslung rail, visually from same approved beam strip.
 for(let x of [-520,520]){ctx.save();ctx.translate(x,61);ctx.rotate(Math.PI/2);sprite('axle',-47,-15,94,30);ctx.restore()}
 sprite('beam-deck',-560,86,560,38);sprite('beam-deck',0,86,560,38);shadow(-730,-30,1460,43,.48);
 for(let i=0;i<3;i++){ctx.save();ctx.translate(-720+i*475,-121);ctx.transform(1,.17,0,1,0,0);sprite('refined-deck',0,0,490,151);ctx.restore()}
 // Input carriage on the underslung rail, distinct sprite.
 sprite('refined-mass',s.mass-76,77,152,176);
 // Receiver is mounted on the right beam, its inner seat aligns with deck.
 sprite('refined-cradle',540-116,-100,232,146);
 // rolling sphere center and contact point are defined on deck; roll derives from displacement.
 shadow(s.x-72,-48,144,26,.8);
 const f= s.won?Math.min(3,Math.floor(s.activation*3)):Math.round(((s.roll/(2*Math.PI)%1+1)%1)*8)%8;
 if(s.won){glow('gold-glow',s.x-120,-215,240,240,.42);glow('blue-glow',s.x-120,-215,240,240,.65);draw('animations/vega-activate/'+['00','03','06','09'][f]+'.png',s.x-79,-100-79,158,158)}
 else if(Math.abs(s.roll)<.01){sprite('refined-vega',s.x-64,-160,128,120)}
 else { // continuous sprite rotation preserves visual identity and physical contact (frame samples retained for comparison).
 ctx.save();ctx.translate(s.x,-100);ctx.rotate(s.roll);sprite('refined-vega',-64,-60,128,120);ctx.restore();}
 ctx.restore();
 // Fixed hub face overlays the beam below its rolling surface only.
 ctx.save();ctx.beginPath();ctx.arc(960,580,39,0,Math.PI*2);ctx.clip();sprite('refined-pivot',744,476,345,250);ctx.restore();
 // Small functional sapphire beacon; never a fake moving component.
 shadow(1650,725,100,35);sprite('crystal',1676,646,46,74);if(s.won)glow('blue-glow',1630,603,140,140,.9);
 // Gentle guide over draggable mass, only before first adjustment.
 if(s.t<.15||s.target===210&&Math.abs(s.x+420)<2){let m=local(s.mass,177);ctx.save();ctx.fillStyle='#fff0c5';ctx.font='600 25px system-ui';ctx.textAlign='center';ctx.shadowColor='#17202c';ctx.shadowBlur=6;ctx.fillText('‹  DRAG WEIGHT  ›',m.x,m.y+79);ctx.restore()}
}
function change(v){p.setTarget(v);slider.value=p.s.target}
function refresh(){slider.value=p.s.target;slider.disabled=p.s.won;document.getElementById('left').disabled=p.s.won;document.getElementById('right').disabled=p.s.won;
 if(p.s.won){hint.textContent='“Hello? I thought I was alone.”';status.textContent='✦ First Pulse restored · onward unlocked';status.classList.add('show')}
 else{hint.textContent=paused?'Paused · resume to continue':'Move the counterweight across the pivot to balance the platform.';status.classList.toggle('show',paused);status.textContent='Paused'}
 document.getElementById('pause').innerHTML='<img alt="" src="'+url('ui/'+(paused?'play':'pause')+'.svg')+'">';document.getElementById('pause').setAttribute('aria-label',paused?'Resume':'Pause')}
function reset(){p.reset();paused=false;acc=0;refresh()}
function rewind(){p.rewind();paused=true;acc=0;refresh()}
function toggle(){paused=!paused;acc=0;refresh()}
async function fullscreen(){try{if(document.fullscreenElement){await document.exitFullscreen()}else if(document.getElementById('game').requestFullscreen){await document.getElementById('game').requestFullscreen()}else{status.textContent='Landscape mode · use browser fullscreen if available';status.classList.add('show')}}catch{status.textContent='Fullscreen unavailable in this browser';status.classList.add('show')}}
for(const n of ['reset','rewind','pause','fullscreen'])document.getElementById(n).innerHTML='<img alt="" src="'+url('ui/'+n+'.svg')+'">';
document.getElementById('reset').onclick=reset;document.getElementById('rewind').onclick=rewind;document.getElementById('pause').onclick=toggle;document.getElementById('fullscreen').onclick=fullscreen;
slider.oninput=()=>change(+slider.value);for(const [id,d] of [['left',-60],['right',60]])document.getElementById(id).onclick=()=>change(p.s.target+d);
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;let k=e.key.toLowerCase();if(['arrowleft','arrowright','a','d','p','z','r','f',' '].includes(k)){e.preventDefault();if(k==='arrowleft'||k==='a')change(p.s.target-45);else if(k==='arrowright'||k==='d')change(p.s.target+45);else if(k==='p'||k===' ')toggle();else if(k==='z')rewind();else if(k==='r')reset();else if(k==='f')fullscreen()}});
c.addEventListener('pointerdown',e=>{let q=worldMouse(e),m=inverse(q.x,q.y);if(!p.s.won&&m.x>=-565&&m.x<=565&&m.y>=65&&m.y<=265){drag=true;dragPid=e.pointerId;dragOffset=Math.abs(m.x-p.s.mass)<76&&m.y>=77&&m.y<=253?m.x-p.s.mass:0;c.setPointerCapture(e.pointerId);change(m.x-dragOffset);e.preventDefault()}});
c.addEventListener('pointermove',e=>{if(drag&&e.pointerId===dragPid){let q=worldMouse(e);change(inverse(q.x,q.y).x-dragOffset)}});
for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,e=>{if(e.pointerId===dragPid){drag=false;dragPid=null}});
function loop(t){let dt=last?Math.min(.1,(t-last)/1000):0;last=t;if(!paused){acc+=dt;while(acc>=1/120){p.step();acc-=1/120}}if(uiWon!==p.s.won){uiWon=p.s.won;refresh()}render();frames++;totalFrame+=dt;requestAnimationFrame(loop)}
window.vegaDebug={state:()=>({...p.s,paused,loaded,frames,totalFrame,loadMs:window.vegaDebug.loadMs}),point:local,loadMs:null};
Promise.all(names.map(img)).then(()=>{loaded=true;document.getElementById('loading').hidden=true;window.vegaDebug.loadMs=performance.now()-loadStart;refresh();requestAnimationFrame(loop)}).catch(e=>{document.getElementById('loading').textContent='Asset failed to load: '+e.message});
