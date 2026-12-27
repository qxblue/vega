// Fixed 120 Hz single-contact model adapted from VEGA-004-B parameters and LVL-01-01 anchors.
// Coordinates in source reference pixels, positive Y down. No direct input to Vega.
class LibraPhysics {
 constructor(){this.reset()}
 reset(){this.s={angle:0,omega:0,x:-420,v:0,roll:0,mass:210,target:210,t:0,won:false,activation:0};this.history=[{...this.s}];this.steps=0}
 setTarget(v){if(!this.s.won)this.s.target=Math.max(-480,Math.min(480,v))}
 step(dt=1/120){let s=this.s;if(s.won){s.activation+=dt;return;}
 s.mass+=Math.max(-260*dt,Math.min(260*dt,s.target-s.mass));
 // 1:2 mass ratio, spring 105 / inertia 138.67, damping 30; exact opening moment cancels.
 let torque=9.81*(s.x+2*s.mass)/100;
 s.omega+=(torque-105*s.angle-30*s.omega-.35*Math.tanh(s.omega/.015))/138.67*dt;
 s.angle+=s.omega*dt;let cap=Math.PI/12;if(Math.abs(s.angle)>cap){s.angle=Math.sign(s.angle)*cap;s.omega=0}
 // rolling sphere effective acceleration (5/7 g sin(theta)); bounded deck contact with recoverable left stop.
 let a=981*5/7*Math.sin(s.angle)-.014*981*Math.tanh(s.v/7)-.14*s.v;
 s.v=Math.max(-340,Math.min(340,s.v+a*dt));let old=s.x;
 s.x+=s.v*dt;if(s.x< -650){s.x=-650;s.v=Math.max(0,s.v)}
 if(s.x>=540){s.x=540;s.v=0;s.won=true;s.activation=0}
 s.roll+=(s.x-old)/60;s.t+=dt;
 if(++this.steps%6===0){this.history.push({...s});if(this.history.length>601)this.history.shift()}
 }
 rewind(seconds=2){let i=this.history.findLastIndex(x=>x.t<=this.s.t-seconds);if(i<0)i=0;this.s={...this.history[i]};this.history.splice(i+1);this.steps=Math.round(this.s.t*120)}
}
if(typeof module!=='undefined')module.exports=LibraPhysics;
