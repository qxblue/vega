'use strict';
const p=new LibraPhysics(), second=new SecondPulsePhysics(),c=document.getElementById('canvas'),W=1920,H=1080,slider=document.getElementById('mass'),hint=document.getElementById('hint'),status=document.getElementById('status'),stage=document.getElementById('stage');
let ctx=c.getContext('2d',{alpha:false});
const names=['scenery/second-pulse-distant.png','scenery/first-pulse-distant.png','scenery/first-pulse-left-terrace.png','scenery/first-pulse-right-terrace.png','scenery/parallax/mist-valley-repeat.webp','scenery/parallax/aqueduct-waterfalls-repeat.webp','sprites/beam-deck.png','sprites/axle.png','sprites/refined-deck.png','sprites/refined-vega.png','sprites/refined-pivot.png','sprites/refined-mass.png','sprites/refined-cradle.png','sprites/stone-arch.png','sprites/stone-tile.png','sprites/column.png','sprites/libra-banner.png','sprites/flower-cluster.png','sprites/crystal.png','sprites/observatory.png','effects/contact-shadow.png','effects/blue-glow.png','effects/gold-glow.png',...['reset','rewind','pause','play','fullscreen'].map(n=>'ui/'+n+'.svg'),...['00','03','06','09'].map(n=>'animations/vega-activate/'+n+'.png')];
let screen=1,selected=0,transition=null,lastUi='',images={},paused=false,drag=false,last=0,acc=0,loaded=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,frames=0,totalFrame=0,loadStart=performance.now(),dragPid=null,dragOffset=0,uiWon=false;
function url(n){return ASSETS[n]||'../../assets/libra/'+n}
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
function levelIndicator(x,y,angle,moment){
 const ok=Math.abs(angle)<.065&&Math.abs(moment)<=75;
 ctx.save();ctx.translate(x,y);ctx.strokeStyle=ok?'#73efff':'#eec37a';ctx.lineWidth=4;ctx.lineCap='round';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;
 ctx.beginPath();ctx.moveTo(-44,0);ctx.lineTo(44,0);ctx.stroke();
 ctx.rotate(angle);ctx.fillStyle=ok?'#73efff':'#fff0c7';ctx.fillRect(-34,-3,68,6);ctx.restore();
}
function renderFirst(hideVega=false){if(!loaded)return;const s=p.s,par=reduced?0:(s.x+420)*.035;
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
 if(!hideVega){shadow(s.x-72,-48,144,26,.8);
 const f= s.won?Math.min(3,Math.floor(s.activation*3)):Math.round(((s.roll/(2*Math.PI)%1+1)%1)*8)%8;
 if(s.won){glow('gold-glow',s.x-120,-215,240,240,.42);glow('blue-glow',s.x-120,-215,240,240,.65);draw('animations/vega-activate/'+['00','03','06','09'][f]+'.png',s.x-79,-100-79,158,158)}
 else if(Math.abs(s.roll)<.01){sprite('refined-vega',s.x-64,-160,128,120)}
 else { // continuous sprite rotation preserves visual identity and physical contact (frame samples retained for comparison).
 ctx.save();ctx.translate(s.x,-100);ctx.rotate(s.roll);sprite('refined-vega',-64,-60,128,120);ctx.restore();}}
 ctx.restore();
 // Fixed hub face overlays the beam below its rolling surface only.
 ctx.save();ctx.beginPath();ctx.arc(960,580,39,0,Math.PI*2);ctx.clip();sprite('refined-pivot',744,476,345,250);ctx.restore();
 if(s.phase==='dock'&&!s.won)levelIndicator(960,535,s.angle,s.x+2*s.mass);
 // Small functional sapphire beacon; never a fake moving component.
 shadow(1650,725,100,35);sprite('crystal',1676,646,46,74);if(s.won)glow('blue-glow',1630,603,140,140,.9);
 // Gentle guide over draggable mass, only before first adjustment.
 if(s.t<.15||s.target===210&&Math.abs(s.x+420)<2){let m=local(s.mass,177);ctx.save();ctx.fillStyle='#fff0c5';ctx.font='600 25px system-ui';ctx.textAlign='center';ctx.shadowColor='#17202c';ctx.shadowBlur=6;ctx.fillText('‹  DRAG WEIGHT  ›',m.x,m.y+79);ctx.restore()}
}
function current(){return screen===1?p.s:second.s}
function target(){return screen===1?p.s.target:second.s.target[selected]}
function change(v){if(transition)return;if(screen===1)p.setTarget(v);else second.setTarget(selected,v);slider.value=target()}
function select(i){selected=i;refresh()}
function enterSecond(){if(screen!==1||!p.s.won||transition)return;drag=false;dragPid=null;paused=false;second.reset();if(reduced){screen=2;selected=0;acc=0;refresh()}else{transition={t:0};refresh()}}
function refresh(){let s=current(),is2=screen===2;slider.value=target();slider.disabled=s.won||!!transition;
 document.getElementById('left').disabled=slider.disabled;document.getElementById('right').disabled=slider.disabled;
 document.getElementById('subtitle').textContent=is2?'♎ Libra · The Gentle Transfer':'♎ Libra · The First Pulse';
 document.getElementById('selects').hidden=!is2;document.getElementById('a').setAttribute('aria-pressed',String(selected===0));document.getElementById('b').setAttribute('aria-pressed',String(selected===1));
 stage.setAttribute('data-screen',String(screen));const action=document.getElementById('action');action.hidden=true;action.disabled=true;
 if(transition){hint.textContent=paused?'Paused · resume to continue':'The restored mechanism carries Vega onward…';status.classList.toggle('show',false)}
 else if(!is2&&s.won){hint.textContent='“Hello? I thought I was alone.”';status.textContent='✦ First Pulse restored';status.classList.add('show')}
 else if(is2&&s.won){hint.textContent='The two mechanisms are in harmony.';status.textContent='✦ Second Pulse restored';status.classList.add('show')}
 else {hint.textContent=paused?'Paused · resume to continue':!is2?(s.phase==='dock'?'Vega is in the cradle. Move the weight LEFT until the beam is level.':'Tilt the beam to roll Vega into the cradle.'):s.phase==='waiting'?'Vega is safe. Align the receiving lip to continue.':s.phase==='dock'?'Balance BOTH beams: center A and counterbalance Vega on B.':s.phase==='receive'?'Tilt B toward the right cradle.':'Tilt A to roll Vega; adjust B to align the glowing ends.';status.classList.toggle('show',paused);status.textContent='Paused'}
 document.getElementById('pause').innerHTML='<img alt="" src="'+url('ui/'+(paused?'play':'pause')+'.svg')+'">';document.getElementById('pause').setAttribute('aria-label',paused?'Resume':'Pause')}
 function reset(){if(transition)transition=null;(screen===1?p:second).reset();paused=false;acc=0;refresh()}
 function rewind(){if(transition)transition=null;(screen===1?p:second).rewind();paused=true;acc=0;refresh()}
 function toggle(){paused=!paused;acc=0;refresh()}
async function fullscreen(){try{if(document.fullscreenElement){await document.exitFullscreen()}else if(document.getElementById('game').requestFullscreen){await document.getElementById('game').requestFullscreen()}else{status.textContent='Landscape mode · use browser fullscreen if available';status.classList.add('show')}}catch{status.textContent='Fullscreen unavailable in this browser';status.classList.add('show')}}
for(const n of ['reset','rewind','pause','fullscreen'])document.getElementById(n).innerHTML='<img alt="" src="'+url('ui/'+n+'.svg')+'">';
document.getElementById('reset').onclick=reset;document.getElementById('rewind').onclick=rewind;document.getElementById('pause').onclick=toggle;document.getElementById('fullscreen').onclick=fullscreen;
document.getElementById('a').onclick=()=>select(0);document.getElementById('b').onclick=()=>select(1);slider.oninput=()=>change(+slider.value);for(const [id,d] of [['left',-60],['right',60]])document.getElementById(id).onclick=()=>change(target()+d);
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;let k=e.key.toLowerCase();if(screen===2&&['1','2'].includes(k)){select(+k-1);return}if(['arrowleft','arrowright','a','d','p','z','r','f',' '].includes(k)){e.preventDefault();if(k==='arrowleft'||k==='a')change(target()-45);else if(k==='arrowright'||k==='d')change(target()+45);else if(k==='p'||k===' ')toggle();else if(k==='z')rewind();else if(k==='r')reset();else if(k==='f')fullscreen()}});
function inverseSecond(q,i){let a=second.s.angle[i],x=q.x-TRANSFER.centers[i],y=q.y-TRANSFER.heights[i];return {x:x*Math.cos(a)+y*Math.sin(a),y:-x*Math.sin(a)+y*Math.cos(a)}}
c.addEventListener('pointerdown',e=>{if(transition||current().won)return;let q=worldMouse(e),m;
 if(screen===1)m=inverse(q.x,q.y);else{let hits=[0,1].map(i=>({i,m:inverseSecond(q,i)})).filter(({m})=>Math.abs(m.x)<=500&&m.y>=65&&m.y<=228);if(!hits.length)return;hits.sort((a,b)=>Math.abs(a.m.x-second.s.mass[a.i])-Math.abs(b.m.x-second.s.mass[b.i]));select(hits[0].i);m=hits[0].m}
 if(Math.abs(m.x)<=565&&m.y>=65&&m.y<=265){drag=true;dragPid=e.pointerId;const mass=screen===1?p.s.mass:second.s.mass[selected];dragOffset=Math.abs(m.x-mass)<76?m.x-mass:0;c.setPointerCapture(e.pointerId);change(m.x-dragOffset);e.preventDefault()}});
c.addEventListener('pointermove',e=>{if(drag&&e.pointerId===dragPid){let q=worldMouse(e);change((screen===1?inverse(q.x,q.y):inverseSecond(q,selected)).x-dragOffset)}});
for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,e=>{if(e.pointerId===dragPid){drag=false;dragPid=null}});
function renderSecond(hideVega=false){const s=second.s,ref='scenery/second-pulse-distant.png',par=reduced?0:((['receive','dock'].includes(s.phase)?880:0)+s.x+400)*.012;
 ctx.fillStyle='#809ba8';ctx.fillRect(0,0,W,H);
 ctx.drawImage(images[ref],0,0,800,230,-par-20,0,W+80,590);
 fade(475,620,'#83a0af00','#83a0af');fade(620,1080,'#83a0af','#344e61');
 feather('scenery/parallax/aqueduct-waterfalls-repeat.webp',0,0,1092,60,-par-30,480,2050,390,125,155);
 feather('scenery/parallax/mist-valley-repeat.webp',0,0,1092,40,-20,760,2050,330,100,50);
 feather('scenery/first-pulse-left-terrace.png',0,0,690,218,-45,732,1000,348,24,0,0,180);
 feather('scenery/first-pulse-right-terrace.png',0,0,722,212,1000,720,945,360,35,0,180,0);
 sprite('column',20,330,112,400);sprite('libra-banner',70,210,95,215);
 for(let i=0;i<2;i++){let x=TRANSFER.centers[i],y=TRANSFER.heights[i];
 sprite('stone-arch',x-170,y+180,340,265);sprite('stone-tile',x-185,y+136,370,74);shadow(x-150,y+135,300,55);sprite('refined-pivot',x-172,y-104,345,250);
 ctx.save();ctx.translate(x,y);ctx.rotate(s.angle[i]);
 sprite('beam-deck',-480,82,960,34);
 shadow(-440,-40,880,34,.5);
 for(let j=0;j<2;j++){ctx.save();ctx.translate(-440+j*440,-91);ctx.transform(1,.08,0,1,0,0);sprite('refined-deck',0,0,450,125);ctx.restore()}
 if(i===1)sprite('refined-cradle',400-100,-126,200,132);
 shadow(s.mass[i]-65,177,130,22,.55);sprite('refined-mass',s.mass[i]-65,75,130,151);
 ctx.restore();ctx.save();ctx.beginPath();ctx.arc(x,y,33,0,Math.PI*2);ctx.clip();sprite('refined-pivot',x-172,y-104,345,250);ctx.restore();
 if(s.phase==='dock'&&!s.won)levelIndicator(x,y-48,s.angle[i],(i===1?s.x:0)+2*s.mass[i]);
 let m=second.point(i,s.mass[i],176);ctx.save();ctx.font='600 25px system-ui';ctx.textAlign='center';ctx.fillStyle=selected===i?'#ffe8a7':'#d6e5ec';ctx.shadowColor='#17202c';ctx.shadowBlur=6;ctx.fillText(i===0?'A · Launch':'B · Receiver',m.x,m.y+67);ctx.restore();
 }
 let aligned=second.alignment();for(let i=0;i<2;i++){let q=second.point(i,i===0?440:-440,TRANSFER.surface);glow(aligned.ready?'blue-glow':'gold-glow',q.x-43,q.y-43,86,86,.85);ctx.save();ctx.fillStyle=aligned.ready?'#78edff':'#ffce75';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=15;ctx.beginPath();ctx.arc(q.x,q.y-7,7,0,Math.PI*2);ctx.fill();ctx.restore()}
 let pos;if(s.phase==='crossing'){let t=s.transfer;pos={x:s.from.x+(s.to.x-s.from.x)*t,y:s.from.y+(s.to.y-s.from.y)*t-12*Math.sin(Math.PI*t)}}else pos=second.point(['receive','dock'].includes(s.phase)?1:0,s.x,TRANSFER.surface-TRANSFER.radius);
 if(!hideVega){shadow(pos.x-65,pos.y+43,130,24,.7);
 if(s.won){glow('gold-glow',pos.x-100,pos.y-100,200,200,.55);glow('blue-glow',pos.x-100,pos.y-100,200,200,.6);draw('animations/vega-activate/'+['00','03','06','09'][Math.min(3,Math.floor(s.activation*3))]+'.png',pos.x-74,pos.y-74,148,148)}
 else{ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(s.roll);sprite('refined-vega',-59,-55,118,110);ctx.restore()}}
 sprite('crystal',1860,720,36,58);if(s.won)glow('blue-glow',1814,678,125,125,.9)
}
// A short powered transfer rail becomes visible when balance restores the mechanism.
// The character traverses a continuous world-space contact path, with camera following.
function transitGeometry(t){
 const a=local(p.s.x,-100),b=second.point(0,second.s.x,TRANSFER.surface-TRANSFER.radius);
 const points=[a,{x:1665,y:a.y},{x:W+80,y:b.y},{x:W+b.x,y:b.y}];
 const lengths=points.slice(1).map((v,i)=>Math.hypot(v.x-points[i].x,v.y-points[i].y));
 const total=lengths.reduce((x,y)=>x+y,0),e=t*t*(3-2*t);
 let remaining=e*total,position=points[0];for(let i=0;i<lengths.length;i++){let f=Math.min(1,remaining/lengths[i]);position={x:points[i].x+(points[i+1].x-points[i].x)*f,y:points[i].y+(points[i+1].y-points[i].y)*f};if(remaining<=lengths[i])break;remaining-=lengths[i]}
 return {points,position,camera:W*e,distance:e*total};
}
function transitFrames(){
 if(transition.frames)return transition.frames;
 const main=ctx,make=()=>{const b=document.createElement('canvas');b.width=W;b.height=H;return b};
 const first=make(),next=make(),soft=make();
 try{ctx=first.getContext('2d');renderFirst(true);ctx=next.getContext('2d');renderSecond(true);const mask=soft.getContext('2d');mask.drawImage(next,0,0);mask.globalCompositeOperation='destination-in';const gradient=mask.createLinearGradient(0,0,128,0);gradient.addColorStop(0,'#fff0');gradient.addColorStop(1,'#fff');mask.fillStyle=gradient;mask.fillRect(0,0,W,H)}finally{ctx=main}
 return transition.frames={first,next,soft};
}
function render(){if(!loaded)return;if(transition){
 const g=transitGeometry(transition.t),cam=g.camera,f=transitFrames();
 ctx.drawImage(f.first,-cam,0);
 // Extend the distant scenery/foliage at the join and blend the next gallery's edge.
 ctx.save();ctx.translate(W-cam+128,0);ctx.scale(-1,1);ctx.drawImage(f.first,W-128,0,128,H,0,0,128,H);ctx.restore();
 ctx.drawImage(f.soft,W-cam,0);ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(transition.t-.8)/.18));ctx.drawImage(f.next,W-cam,0);ctx.restore();
 const a=g.points[1],b=g.points[2];ctx.save();ctx.translate(a.x-cam,a.y+55);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));sprite('beam-deck',-8,0,Math.hypot(b.x-a.x,b.y-a.y)+16,42);ctx.restore();
 const pos=g.position;shadow(pos.x-cam-55,pos.y+48,110,24,.75);ctx.save();ctx.translate(pos.x-cam,pos.y);ctx.rotate(g.distance/60);sprite('refined-vega',-60,-57,120,114);ctx.restore();
 }else if(screen===1)renderFirst();else renderSecond()}
function loop(t){let dt=last?Math.min(.1,(t-last)/1000):0;last=t;if(transition){if(!paused)transition.t=Math.min(1,transition.t+dt/3.0);if(transition.t===1){transition=null;screen=2;selected=0;acc=0;refresh()}}else if(!paused){acc+=dt;while(acc>=1/120){(screen===1?p:second).step();acc-=1/120}if(screen===1&&p.s.won&&p.s.activation>=.25)enterSecond()}let s=current(),ui=[screen,s.won,s.phase,screen===2&&second.alignment().ready,!!transition].join('|');if(lastUi!==ui){lastUi=ui;refresh()}render();frames++;totalFrame+=dt;requestAnimationFrame(loop)}
window.vegaDebug={state:()=>({...current(),screen,selected,transition:transition?.t??null,transit:transition?transitGeometry(transition.t):null,paused,loaded,frames,totalFrame,loadMs:window.vegaDebug.loadMs}),point:local,loadMs:null};
Promise.all(names.map(img)).then(()=>{loaded=true;document.getElementById('loading').hidden=true;window.vegaDebug.loadMs=performance.now()-loadStart;refresh();requestAnimationFrame(loop)}).catch(e=>{document.getElementById('loading').textContent='Asset failed to load: '+e.message});
