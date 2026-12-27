// Fixed 120 Hz single-contact model adapted from VEGA-004-B parameters and LVL-01-01 anchors.
// Coordinates in source reference pixels, positive Y down. No direct input to Vega.
class LibraPhysics {
 constructor(){this.reset()}
 reset(){this.s={angle:0,omega:0,x:-420,v:0,roll:0,mass:210,target:210,t:0,won:false,activation:0,phase:'roll',balance:0};this.history=[{...this.s}];this.steps=0}
 setTarget(v){if(!this.s.won)this.s.target=Math.max(-480,Math.min(480,v))}
 step(dt=1/120){let s=this.s;if(s.won){s.activation+=dt;return;}
 s.mass+=Math.max(-260*dt,Math.min(260*dt,s.target-s.mass));
 // 1:2 mass ratio, spring 105 / inertia 138.67, damping 30; exact opening moment cancels.
 let torque=9.81*(s.x+2*s.mass)/100;
 s.omega+=(torque-(s.phase==='dock'?190:105)*s.angle-(s.phase==='dock'?150:30)*s.omega-.35*Math.tanh(s.omega/.015))/(s.phase==='dock'?80:138.67)*dt;
 s.angle+=s.omega*dt;let cap=Math.PI/12;if(Math.abs(s.angle)>cap){s.angle=Math.sign(s.angle)*cap;s.omega=0}
 // rolling sphere effective acceleration (5/7 g sin(theta)); bounded deck contact with recoverable left stop.
 if(s.phase==='dock'){s.v=0;if(Math.abs(s.angle)<.065&&Math.abs(s.omega)<.07&&Math.abs(s.x+2*s.mass)<=75&&Math.abs(s.x+2*s.target)<=75)s.balance+=dt;else s.balance=0;if(s.balance>=.65){s.won=true;s.activation=0}}else{
 let a=981*5/7*Math.sin(s.angle)-.014*981*Math.tanh(s.v/7)-.14*s.v;
 s.v=Math.max(-340,Math.min(340,s.v+a*dt));let old=s.x;
 s.x+=s.v*dt;if(s.x< -650){s.x=-650;s.v=Math.max(0,s.v)}
 if(s.x>=540){s.x=540;s.v=0;s.phase='dock';s.balance=0}
 s.roll+=(s.x-old)/60;}s.t+=dt;
 if(++this.steps%6===0){this.history.push({...s});if(this.history.length>601)this.history.shift()}
 }
 rewind(seconds=2){let i=this.history.findLastIndex(x=>x.t<=this.s.t-seconds);if(i<0)i=0;this.s={...this.history[i]};this.history.splice(i+1);this.steps=Math.round(this.s.t*120)}
}
if(typeof module!=='undefined')module.exports=LibraPhysics;

// LVL-01-02: two independent pivots, a free launch and forgiving constrained transfer.
// The second pivot is lower so both decks can descend toward the right while their tips align.
const TRANSFER={centers:[520,1400],heights:[440,600],half:440,surface:-50,radius:55,limit:400};
class SecondPulsePhysics {
 constructor(){this.reset()}
 reset(){this.s={angle:[0,0],omega:[0,0],mass:[160,-160],target:[160,-160],x:-320,v:0,roll:0,phase:'launch',t:0,won:false,activation:0,balance:0,transfer:0,from:null,to:null};this.history=[this.copy()];this.steps=0}
 copy(){return JSON.parse(JSON.stringify(this.s))}
 setTarget(i,v){if(!this.s.won&&Number.isFinite(v))this.s.target[i]=Math.max(-480,Math.min(480,v))}
 point(i,x,y){let a=this.s.angle[i];return {x:TRANSFER.centers[i]+x*Math.cos(a)-y*Math.sin(a),y:TRANSFER.heights[i]+x*Math.sin(a)+y*Math.cos(a)}}
 alignment(){let a=this.point(0,440,TRANSFER.surface),b=this.point(1,-440,TRANSFER.surface);return {gap:b.x-a.x,delta:b.y-a.y,ready:Math.abs(b.y-a.y)<=40&&Math.abs(b.x-a.x)<=65&&this.s.angle[0]>.065&&this.s.angle[1]>.065}}
 step(dt=1/120){let s=this.s;if(s.won){s.activation+=dt;return}
 for(let i=0;i<2;i++){s.mass[i]+=Math.max(-340*dt,Math.min(340*dt,s.target[i]-s.mass[i]));if(s.phase==='crossing')continue;
 let load=((i===0&&['launch','waiting'].includes(s.phase))||(i===1&&['receive','dock'].includes(s.phase)))?s.x:0;
 let torque=9.81*(load+2*s.mass[i])/100;
 s.omega[i]+=(torque-(s.phase==='dock'?190:150)*s.angle[i]-(s.phase==='dock'?150:56)*s.omega[i])/(s.phase==='dock'?80:125)*dt;
 s.angle[i]+=s.omega[i]*dt;let cap=.22;if(Math.abs(s.angle[i])>cap){s.angle[i]=Math.sign(s.angle[i])*cap;s.omega[i]=0}}
 if(s.phase==='launch'||s.phase==='receive'){let i=s.phase==='launch'?0:1,old=s.x;
 let a=981*5/7*Math.sin(s.angle[i])-13.7*Math.tanh(s.v/7)-.32*s.v;
 s.v=Math.max(-260,Math.min(260,s.v+a*dt));s.x+=s.v*dt;
 if(s.x< -400){s.x=-400;s.v=Math.max(0,s.v)}
 if(s.x>=400){s.x=400;s.v=0;if(i===0)s.phase='waiting';else{s.phase='dock';s.balance=0}}
 s.roll+=(s.x-old)/55}
 if(s.phase==='waiting'&&this.alignment().ready){s.phase='crossing';s.transfer=0;s.from=this.point(0,400,TRANSFER.surface-TRANSFER.radius);s.to=this.point(1,-400,TRANSFER.surface-TRANSFER.radius)}
 if(s.phase==='waiting'&&s.angle[0]<-.05){s.phase='launch'}
 if(s.phase==='dock'){const balanced=[0,1].every(i=>Math.abs(s.angle[i])<.065&&Math.abs(s.omega[i])<.07&&Math.abs((i===1?s.x:0)+2*s.mass[i])<=75&&Math.abs((i===1?s.x:0)+2*s.target[i])<=75);s.balance=balanced?s.balance+dt:0;if(s.balance>=.65){s.won=true;s.activation=0}}
 if(s.phase==='crossing'){s.transfer=Math.min(1,s.transfer+dt/.6);s.roll+=dt*2;if(s.transfer>=1){s.phase='receive';s.x=-400;s.v=70}}
 s.t+=dt;if(++this.steps%6===0){this.history.push(this.copy());if(this.history.length>601)this.history.shift()}}
 rewind(seconds=2){let i=this.history.findLastIndex(x=>x.t<=this.s.t-seconds);if(i<0)i=0;this.s=JSON.parse(JSON.stringify(this.history[i]));this.history.splice(i+1);this.steps=Math.round(this.s.t*120)}
}
if(typeof module!=='undefined')module.exports.SecondPulsePhysics=SecondPulsePhysics;
