/**
 * IBO JIGEN RUSH / STAGE 6 — Canvas2D visual assets only.
 * All coordinates are world coordinates; x/y = center; angle radians in
 * Canvas convention (+x right, +y down, positive clockwise). Default scale 1.
 * projectile sizes at scale 1: shell 26x12, SAM 39x19 (body/fins, no trail).
 * Functions are stateless; time and age in seconds; no game physics or audio.
 * For rotation from velocity use Math.atan2(vy,vx).
 * drawImpact(ctx,x,y,age,{scale,kind:'shell'|'sam',seed})
 * drawVehicleExplosion(ctx,x,y,age,{scale,seed,armor:'purple'|'green'})
 * age >= duration => no drawing. Use a unique constant seed per explosion.
 */
(function(root){
'use strict';
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const durations=Object.freeze({impact:.48,vehicle:1.45});
function linear(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [p,s] of stops)g.addColorStop(p,s);return g}
function radial(c,x,y,r,stops){const g=c.createRadialGradient(x,y,0,x,y,r);for(const [p,s] of stops)g.addColorStop(p,s);return g}
function poly(c,p,f,s=null,w=1.4){c.beginPath();c.moveTo(...p[0]);p.slice(1).forEach(a=>c.lineTo(...a));c.closePath();c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function ell(c,x,y,rx,ry,f,s=null,w=1.3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function rr(c,x,y,w,h,r,f,s=null,lw=1.3){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}}
function line(c,x,y,X,Y,s,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=s;c.lineWidth=w;c.stroke()}
function ray(c,x,y,r1,r2,a,col,w){line(c,x+Math.cos(a)*r1,y+Math.sin(a)*r1,x+Math.cos(a)*r2,y+Math.sin(a)*r2,col,w)}
function ring(c,x,y,r,col,w){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function rand(i,seed){let k=(Math.imul((i+1)|0,0x9e3779b1)^((seed|0)+0x27d4eb2d))|0;k=Math.imul(k^(k>>>15),0x85ebca6b);k=Math.imul(k^(k>>>13),0xc2b2ae35);return ((k^(k>>>16))>>>0)/4294967296;}
function transform(c,x,y,scale,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round'}
function drawShell(c,x,y,{angle=0,scale=1,time=0,trail=true,enemy=false}={}){
 transform(c,x,y,scale,angle);
 if(trail){
  const hue=enemy?'#df9cff':'#ffe5a0';c.save();c.globalAlpha*=.70;
  poly(c,[[-12,-3],[-32,0],[-12,3]],linear(c,-32,0,-12,0,[[0,'#ffffff00'],[1,hue]]));c.restore();
 }
 const color=enemy?['#eacbff','#b080d6','#624481']:['#ffeb99','#d5a247','#8f612f'];
 const metal=linear(c,0,-6,0,6,[[0,color[0]],[.4,color[1]],[1,color[2]]]);
 poly(c,[[-13,-5],[3,-5],[13,-1],[14,0],[13,1],[3,5],[-13,5]],metal,'#1c1c2c',1.5);
 rr(c,-11,-5,4,10,1,'#514760','#262638',1);
 rr(c,-6,-5,3,10,.8,enemy?'#c7a5e9':'#f4d788','#76523c',.8);
 line(c,-1,-3,6,-2,enemy?'#f4d9ff':'#fff1b4',1.4);
 c.restore();
}
function drawSAM(c,x,y,{angle=0,scale=1,time=0,trail=true}={}){
 transform(c,x,y,scale,angle);
 if(trail){
   const wave=.5+.5*Math.sin(time*43);
   const back=-26-8*wave;
   poly(c,[[-18,-4],[back-9,-2],[back-14,0],[back-9,2],[-18,4]],linear(c,back-14,0,-18,0,[[0,'#4ae4f000'],[.45,'#55ddd6'],[1,'#effff6']]));
   poly(c,[[-18,-2.4],[back,0],[-18,2.4]],'#f6fff0');
 }
 const gun=linear(c,0,-6,0,6,[[0,'#f2f2e8'],[.28,'#becad7'],[.68,'#818ca8'],[1,'#4c536b']]);
 // far and near fins occupy a distinctive, asymmetric silhouette
 poly(c,[[-15,-4],[-20,-10],[-10,-8],[-5,-4]],'#62567f','#171b2b',1.2);
 poly(c,[[-15,4],[-20,10],[-10,8],[-5,4]],'#9585b7','#171b2b',1.2);
 poly(c,[[-19,-5],[9,-5],[18,-2.4],[20,0],[18,2.4],[9,5],[-19,5]],gun,'#1b2033',1.5);
 poly(c,[[9,-5],[18,-2.4],[20,0],[18,2.4],[9,5],[6,0]],linear(c,0,-5,0,5,[[0,'#a9fff0'],[.45,'#70d1d2'],[1,'#327b91']]),'#29566a',.9);
 rr(c,-16,-5,4,10,1,'#d9b76f','#5f5548',.8);
 rr(c,-22,-4,5,8,1,'#393e55','#191d30',1);
 line(c,-10,-3,6,-3,'#fffef1',1.2);
 rr(c,-8,-1.7,5,3.4,.7,'#234d65');
 c.restore();
}
function cloud(c,x,y,r,opacity,heat){if(r<=0||opacity<=0)return;c.save();c.globalAlpha*=opacity;
 const colors=heat?[[0,'#ffefbe'],[.24,'#ffc76d'],[.6,'#f37c3b'],[.86,'#b44934'],[1,'#84304000']]:[[0,'#67657b'],[.48,'#53515e'],[.82,'#363747'],[1,'#36374700']];
 ell(c,x,y,r,r,radial(c,x,y,r,colors));c.restore()}
function drawImpact(c,x,y,age,{scale=1,kind='shell',seed=1}={}){
 if(!(age>=0&&age<durations.impact))return;
 transform(c,x,y,scale);const u=age/durations.impact;
 // flash, individual fire petals, rim and short sparks
 let bright=Math.max(0,1-u*2.1);let radius=5+u*41;
 if(bright>0){c.save();c.globalAlpha*=bright;ell(c,0,0,radius,radius,radial(c,0,0,radius,(kind==='goldenFlash'?[[0,'#fffff7'],[.22,'#ffffb6'],[.6,'#ffd957'],[1,'#ffc53000']]:[[0,'#ffffed'],[.22,'#fff1a2'],[.6,'#ffb547'],[1,'#ff713800']])));c.restore()}
 for(let i=0;i<7;i++){const a=i*TAU/7+seed*.27,r=(5+rand(i,seed)*8)*u;cloud(c,Math.cos(a)*r,Math.sin(a)*r,5+u*9,(1-u)*.83,u<.55);}
 c.save();c.globalAlpha*=1-u;ring(c,0,0,5+u*32,kind==='goldenFlash'?'#ffe575':kind==='sam'?'#99ffeb':'#ffcf72',Math.max(.8,2.5*(1-u)));
 for(let i=0;i<14;i++){const a=rand(i+17,seed)*TAU,dist=(12+rand(i+36,seed)*55)*u;
 ray(c,0,0,Math.max(0,dist-9*(1-u)),dist,a,i%4===0&&kind==='sam'?'#a4fdef':kind==='goldenFlash'?'#fff09a':i%2===0?'#ffe7a5':'#ff9d55',1+2*(1-u));}
 c.restore();c.restore();
}
function drawVehicleExplosion(c,x,y,age,{scale=1,seed=1,armor='purple'}={}){
 if(!(age>=0&&age<durations.vehicle))return;
 transform(c,x,y,scale);const u=age/durations.vehicle;
 // Lingering gray-violet smoke behind the core; expands and drifts upward.
 for(let i=0;i<13;i++){const a=rand(i,seed)*TAU;const spread=(22+rand(i+20,seed)*43)*Math.min(1,age*.95);const xx=Math.cos(a)*spread,yy=Math.sin(a)*spread*.58-age*(20+rand(i+40,seed)*30);
 const alpha=Math.min(1,age*7)*(1-u)*.82;cloud(c,xx,yy,17+age*(19+rand(i+80,seed)*12),alpha,false)}
 // Overlapping billowing hot cells, short secondary bursts.
 for(let i=0;i<12;i++){const delay=rand(i+120,seed)*.24,t=age-delay;if(t<0||t>.80)continue;
 const p=t/.80,a=rand(i+145,seed)*TAU,spread=(8+rand(i+165,seed)*49)*(1-Math.exp(-t*7)),xx=Math.cos(a)*spread,yy=Math.sin(a)*spread*.65-t*12;
 cloud(c,xx,yy,10+(1-Math.exp(-t*9))*27,Math.min(1,t*24)*(1-p),true)}
 if(age<.24){const flash=1-age/.24,r=14+age*150;c.save();c.globalAlpha*=flash;ell(c,0,0,r,r,radial(c,0,0,r,[[0,'#fffef0'],[.3,'#fff3a6'],[.7,'#fcba63'],[1,'#fc953e00']]));c.restore();}
 // Transparent expanding shockwave
 if(age<.7){c.save();c.globalAlpha*=1-age/.7;ring(c,0,0,10+age*130,'#ffd593',4*(1-age/.7)+.9);c.restore()}
 // Debris parcels follow artwork-only curves; no game objects or hitboxes.
 c.save();c.globalAlpha*=Math.min(1,(1-u)*2.2);
 for(let i=0;i<23;i++){const a=rand(i+200,seed)*TAU,v=38+rand(i+230,seed)*95;
 const xx=Math.cos(a)*v*age, yy=Math.sin(a)*v*age+37*age*age;const r=3+rand(i+260,seed)*5;
 line(c,xx-Math.cos(a)*12*(1-u),yy-Math.sin(a)*12*(1-u),xx,yy,i%3===0?'#7be6dd':i%2===0?'#ffd78f':'#ff9157',Math.max(.7,2*(1-u)));
 if(i%3===0){c.save();c.translate(xx,yy);c.rotate(a+age*(2+i*.27));poly(c,[[-r,-r*.5],[r,-r*.7],[r*.7,r*.6],[-r*.6,r]],armor==='green'?'#83a99b':'#9487c2','#333047',.9);line(c,-r*.6,-r*.4,r*.4,-r*.45,'#c9c7da',.8);c.restore()}
 else ell(c,xx,yy,1.8*(1-u)+.5,1.8*(1-u)+.5,i%2?'#ffe49d':'#ff9d5f');
 }
 c.restore();c.restore();
}
const api=Object.freeze({drawShell,drawSAM,drawImpact,drawVehicleExplosion,durations,sizes:Object.freeze({shell:{w:28,h:12},sam:{w:42,h:21}})});
root.IboStage6FXMia=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
