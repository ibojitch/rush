/**
 * IBO-06 / DR-06 "Wisp" — Canvas 2D enemy drone. Zero dependencies.
 * IboDroneMia.draw(ctx, x, y, options)
 * (x,y) = body center, local y down; right facing (+1), left (-1).
 * time = elapsed seconds (continuous), phase = per-instance radians
 * scale = world scaling, facing = +/-1, hover = false when game owns bobbing
 * destroyedFor = elapsed seconds since destruction, null = alive
 *   0..0.85: burst and sparks, >=0.85: invisible. No collision/game state mutation.
 * Nominal body 86x60, rotor visual envelope 116x94. Exported collision bounds
 * exclude rotor, hover and sparks. Renderer uses save/restore and no timers.
 */
(function(root){
'use strict';
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const bounds=Object.freeze({left:-43,right:43,top:-28,bottom:30});
function grad(c,x,y,X,Y,s){const g=c.createLinearGradient(x,y,X,Y);for(const [p,col] of s)g.addColorStop(p,col);return g}
function ell(c,x,y,rx,ry,f,s=null,w=1.5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function rr(c,x,y,w,h,r,f,s=null,l=1.5){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}}
function poly(c,p,f,s=null,w=1.5){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function line(c,p,s,w=1.5){c.beginPath();c.moveTo(...p[0]);p.slice(1).forEach(q=>c.lineTo(...q));c.strokeStyle=s;c.lineWidth=w;c.stroke()}
function rivet(c,x,y){ell(c,x,y,2,2,'#555a73','#1a1a2e',.8);ell(c,x-.55,y-.6,.65,.65,'#d6d8e5')}
function rotor(c,t,phase){
 const a=t*TAU*4.2+phase;
 // Foreshortened horizontal duct. Rear lip, rotating blades, foreground lip.
 rr(c,-9,-35,18,15,4,'#56536f','#1a192e',2);
 ell(c,0,-33,48,12,'#272a40','#141527',2.5);
 ell(c,0,-36,46,10,grad(c,0,-46,0,-25,[[0,'#b9b3d5'],[.45,'#706c99'],[1,'#46425f']]),'#23243b',1.6);
 ell(c,0,-35,39,7.4,'#181d32','#141527',1);
 c.save();c.translate(0,-35);c.scale(1,.19);
 // Four broad blades rotate in their actual plane; faint opposite streaks.
 for(let j=0;j<4;j++){
   c.save();c.rotate(a+j*PI/2);
   poly(c,[[5,-3],[35,-8],[39,0],[31,7],[5,4]],j%2?'#777ba5':'#b4c7de','#30364b',1.2);
   line(c,[[23,-4],[35,-5]],'#e1e7f0',1);c.restore();
 }
 c.restore();
 ell(c,0,-35,7,3,'#c3a35e','#2d2b3b',1);
 c.beginPath();c.ellipse(0,-34,45,10,0,0,PI);c.strokeStyle='#a29bc5';c.lineWidth=2;c.stroke();
 rr(c,-42,-36,7,3,1,'#75f3df');rr(c,35,-36,7,3,1,'#75f3df');
}
function body(c,t,phase){
 // Rear tail fin / stabilizer: establishes rightward direction at small scale.
 poly(c,[[-29,-10],[-52,-22],[-56,-17],[-46,3],[-52,12],[-42,19],[-24,11]],grad(c,-50,-23,-40,19,[[0,'#b1a6d1'],[.35,'#69638e'],[1,'#34334e']]),'#181a2d',2.2);
 line(c,[[-49,-15],[-38,-7]],'#c6bce5',1.5);
 rr(c,-47,5,10,5,2,'#eaa064','#2d2337',1);
 // Rounded shell with violet armor and segmented lower belly.
 const shell=grad(c,0,-32,0,31,[[0,'#beb3e0'],[.15,'#9085bf'],[.44,'#6a60a2'],[.72,'#49436e'],[1,'#292b48']]);
 c.beginPath();c.moveTo(-38,-7);c.bezierCurveTo(-35,-28,-10,-33,11,-27);c.bezierCurveTo(35,-26,45,-9,44,5);c.bezierCurveTo(40,26,17,32,-4,30);c.bezierCurveTo(-32,30,-45,13,-38,-7);c.closePath();c.fillStyle=shell;c.fill();c.lineWidth=2.8;c.strokeStyle='#151629';c.stroke();
 // crown highlight and armor seam
 c.beginPath();c.moveTo(-32,-11);c.bezierCurveTo(-23,-28,5,-30,22,-21);c.strokeStyle='#d3c7ed';c.lineWidth=2;c.stroke();
 c.beginPath();c.moveTo(-37,12);c.bezierCurveTo(-13,24,18,24,37,14);c.strokeStyle='#26263e';c.lineWidth=2;c.stroke();
 poly(c,[[-27,15],[-13,20],[-10,27],[-23,23]],'#7d76a7','#27243d',1.3);
 poly(c,[[1,23],[17,22],[19,27],[0,29]],'#726a9b','#27243d',1.2);
 // golden armor band and central glowing turquoise core
 ell(c,-5,0,23,21,'#35314d','#1b1a30',2);
 ell(c,-5,0,18.5,17.5,grad(c,-5,-19,-5,18,[[0,'#f2d893'],[.42,'#c7a15d'],[1,'#73583c']]),'#4b3e42',1.6);
 ell(c,-5,0,13.6,13,'#173e55','#1e263b',1.4);
 const core=c.createRadialGradient(-8,-5,.5,-5,0,13);
 core.addColorStop(0,'#f6ffff');core.addColorStop(.28,'#a3faeb');core.addColorStop(.65,'#4fd3cd');core.addColorStop(1,'#2c829a');
 ell(c,-5,0,11.8,11.3,core,'#245f70',1);
 line(c,[[-8,-7],[-3,-2],[-6,2],[-1,7]],'#e5fffe',1.8);
 for(const p of [[-26,-14],[-24,15],[11,-16],[10,17]])rivet(c,...p);
 // Right-front visor, larger than decorative rivets for clear facing.
 poly(c,[[17,-16],[31,-13],[40,-4],[39,7],[30,13],[17,8],[15,-3]],'#292a45','#181a2e',2);
 poly(c,[[20,-10],[32,-8],[36,-3],[35,4],[28,7],[20,4]],'#152d47','#8886b1',1.2);
 const pulse=.82+.18*Math.sin(t*4.6+phase);c.save();c.globalAlpha*=pulse;
 poly(c,[[22,-7],[32,-5],[34,-1],[28,2],[22,1]],'#a3fff0');c.restore();
 rr(c,29,11,8,4,1,'#d2ac68','#40323f',1);
 // Ventral antigravity unit
 rr(c,-15,26,28,9,4,'#31334d','#171a2c',2);
 rr(c,-10,30,18,3,1,'#83e6e0','#1c5265',.8);
}
function sparks(c,age,phase){
 const u=age/.85;if(u<0||u>=1)return;
 c.save();c.globalAlpha*=Math.max(0,1-u);
 // Inner flash, shock ring, fragments and short luminous trails.
 if(age<.2){const r=12+age*115;const flash=c.createRadialGradient(0,0,1,0,0,r);flash.addColorStop(0,'#fff9d7');flash.addColorStop(.3,'#fbd68d');flash.addColorStop(1,'#ff9c5500');ell(c,0,0,r,r,flash);}
 c.beginPath();c.arc(0,0,8+age*75,0,TAU);c.strokeStyle='#f6c57b';c.lineWidth=2.4*(1-u)+.3;c.stroke();
 for(let i=0;i<17;i++){
    const a=i*2.399963+phase*.2,v=37+(i*17%61);
    const xx=Math.cos(a)*v*age, yy=Math.sin(a)*v*age+32*age*age;
    const hue=i%3===0?'#7ff4e5':i%3===1?'#ffd58e':'#ff975a';
    line(c,[[xx-Math.cos(a)*7*(1-u),yy-Math.sin(a)*7*(1-u)],[xx,yy]],hue,2.2*(1-u)+.5);
    if(i%3===0){c.save();c.translate(xx,yy);c.rotate(a+age*4);poly(c,[[-3,-2],[3,-2],[2,2],[-2,3]],'#a39ac7','#342d49',.7);c.restore()}
 }
 c.restore();
}
function draw(ctx,x,y,opts={}){
 const {time=0,phase=0,scale=1,facing=1,hover=true,destroyedFor=null}=opts;
 const dead=destroyedFor!==null&&destroyedFor>=0;
 if(dead&&destroyedFor>=.85)return;
 ctx.save();ctx.translate(x,y);ctx.scale((facing<0?-1:1)*scale,scale);
 const bob=hover&&!dead?Math.sin(time*3.5+phase)*3:0;
 ctx.translate(0,bob);ctx.lineCap='round';ctx.lineJoin='round';
 if(!dead||destroyedFor<.16){
  ctx.save();
  if(dead){ctx.globalAlpha*=1-clamp(destroyedFor/.16,0,1);ctx.rotate(destroyedFor*1.2)}
  rotor(ctx,time,phase);body(ctx,time,phase);ctx.restore();
 }
 if(dead)sparks(ctx,destroyedFor,phase);
 ctx.restore();
}
root.IboDroneMia=Object.freeze({draw,bounds,destructionDuration:.85,visualBounds:Object.freeze({left:-57,right:49,top:-48,bottom:37})});
if(typeof module!=='undefined'&&module.exports)module.exports=root.IboDroneMia;
})(typeof window!=='undefined'?window:globalThis);
