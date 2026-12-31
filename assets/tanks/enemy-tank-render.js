/* IBO TANK MIA – original Canvas2D artwork. No dependencies.
 * Local origin: center of vehicle at ground level; x forward, y up-negative.
 * angle is radians, positive elevates the gun; travel is pixels, recoil 0..1.
 * drawPilot(ctx, x, y, size) optionally draws the official game sprite,
 * centered at (x,y), size = recommended diameter. */
(function(root){
'use strict';
const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function path(c,p){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();}
function grad(c,x,y,X,Y,stops){let g=c.createLinearGradient(x,y,X,Y);stops.forEach(([p,v])=>g.addColorStop(p,v));return g}
function poly(c,p,f,s='#16162b',w=2){path(c,p);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function rr(c,x,y,w,h,r,f,s='#151526',lw=2){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}}
function circle(c,x,y,r,f,s=null,w=2){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function line(c,p,s,w=1){c.beginPath();c.moveTo(...p[0]);p.slice(1).forEach(q=>c.lineTo(...q));c.strokeStyle=s;c.lineWidth=w;c.stroke();}
function rivet(c,x,y){circle(c,x,y,2.4,'#25263b','#939bad',.7);circle(c,x-.65,y-.7,.7,'#d9dbd8')}
function pilot(c,x,y,size){c.save();c.translate(x,y);c.scale(size/64,size/64);let g=grad(c,0,-36,0,30,[[0,'#f5aaff'],[.43,'#ad64e8'],[1,'#6d32a9']]);c.beginPath();c.moveTo(-30,16);c.bezierCurveTo(-38,-3,-28,-18,-22,-21);c.bezierCurveTo(-30,-45,-10,-45,-10,-24);c.bezierCurveTo(-13,-51,5,-50,5,-24);c.bezierCurveTo(11,-46,25,-42,20,-21);c.bezierCurveTo(36,-28,39,-12,30,-7);c.bezierCurveTo(39,1,39,25,22,30);c.bezierCurveTo(-3,40,-29,30,-30,16);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#322045';c.lineWidth=3;c.stroke();circle(c,-12,1,7,'#211b30');circle(c,12,1,7,'#211b30');circle(c,-14,-2,2.5,'white');circle(c,10,-2,2.5,'white');circle(c,-23,14,4,'#f69fb8');circle(c,23,14,4,'#f69fb8');c.beginPath();c.ellipse(0,16,8,6,0,0,TAU);c.fillStyle='#481a52';c.fill();c.beginPath();c.ellipse(0,19,5,2.5,0,0,TAU);c.fillStyle='#f67eaa';c.fill();c.restore()}
function tracks(c,travel){
rr(c,-131,-48,262,48,24,grad(c,0,-48,0,0,[[0,'#596071'],[.34,'#191c29'],[.7,'#2d3140'],[1,'#11141f']]),'#0b0f1b',4);
c.save();c.beginPath();c.roundRect(-127,-44,254,40,20);c.clip();rr(c,-124,-42,248,36,18,'#161b25',null);
for(let i=0;i<6;i++){let x=-104+i*41.6,r=(i===0||i===5)?16.6:17.5;circle(c,x,-24,r,'#4b5161','#111522',2);circle(c,x,-24,r-3,grad(c,x,-42,x,-6,[[0,'#a0a7b3'],[.48,'#586074'],[1,'#303445']]),'#191b2d',1.4);
c.save();c.translate(x,-24);c.rotate(travel/r);for(let j=0;j<6;j++){c.rotate(TAU/6);rr(c,-2,-r+4,4,8,1,'#272c3a',null)}circle(c,0,0,6,'#b5a776','#1e2531',1.8);circle(c,0,0,2.4,'#353a44');c.restore()}
c.restore();
c.beginPath();c.roundRect(-129,-46,258,44,22);c.strokeStyle='#969baa';c.lineWidth=5;c.setLineDash([8,5]);c.lineDashOffset=-travel;c.stroke();c.setLineDash([]);
c.beginPath();c.roundRect(-131,-48,262,48,24);c.strokeStyle='#11141e';c.lineWidth=2;c.stroke();
}
function drawTank(c,x,y,opts={}){
let {scale=1,facing=1,angle=.18,travel=0,recoil=0,samRecoil=0,drawPilot=pilot,time=0,showPilot=true,coreColor=null}=opts;angle=clamp(angle,-.35,1.15);c.save();c.translate(x,y);c.scale(scale*(facing<0?-1:1),scale);c.lineCap='round';c.lineJoin='round';
tracks(c,travel);
let armor=grad(c,0,-92,0,-32,[[0,'#b8b0de'],[.17,'#756fac'],[.48,'#4e477a'],[.8,'#302d51'],[1,'#24243b']]);
let gunmetal=grad(c,0,-100,0,-34,[[0,'#a5a8bd'],[.18,'#666b86'],[.65,'#373951'],[1,'#24263d']]);
let gold=grad(c,0,-86,0,-35,[[0,'#f4d893'],[.4,'#c9a359'],[1,'#79613a']]);
// rear exhaust and engine grilles
rr(c,-122,-89,41,40,5,'#33334f','#161829',2.5);
for(let i=0;i<4;i++)rr(c,-117+i*8,-82,4,20,1,'#171b2b',null);
rr(c,-132,-73,12,19,4,'#71788b','#161829',2);
// chassis
poly(c,[[-134,-60],[-117,-88],[-81,-96],[84,-96],[120,-81],[137,-49],[112,-35],[-112,-35]],armor,'#17192d',3);
poly(c,[[-116,-85],[-80,-96],[83,-96],[117,-81],[-83,-81]],'#9d94c6','#38334f');
poly(c,[[-123,-62],[-111,-76],[-89,-79],[-75,-41],[-117,-41]],gunmetal);
poly(c,[[-67,-77],[62,-77],[78,-42],[-57,-42]],'#49436e','#171a2c',2);
poly(c,[[75,-76],[115,-78],[132,-52],[113,-41],[83,-42]],gunmetal);
line(c,[[-124,-61],[-110,-72],[-92,-73]],'#cfc6ea',2);
line(c,[[85,-72],[112,-72],[126,-52]],'#cfc6ea',2);
rr(c,-67,-76,126,7,2,'#222239',null);
rr(c,-62,-74,105,2,1,'#a8a9cc',null);
for(let i=0;i<3;i++){let xx=-65+i*44;poly(c,[[xx,-69],[xx+37,-69],[xx+43,-45],[xx+5,-45]],i===1?'#7463a5':'#5e5889','#282741',1.7);line(c,[[xx+4,-66],[xx+32,-66]],'#b1a6cf',1.4);}
for(let px of [-116,-91,-63,-23,20,62,90,116])rivet(c,px,-44);
rr(c,79,-62,28,10,4,'#151d2b','#26263c',1.5);rr(c,83,-59,20,4,2,'#9ff7f2',null);
rr(c,-118,-58,12,7,2,'#ff7862','#351f32',1);
// front ram with gold impact armor
poly(c,[[118,-75],[132,-68],[145,-51],[143,-35],[116,-35],[125,-48]],gold,'#302739',2.6);
for(let k=0;k<3;k++)poly(c,[[125+k*5,-55],[132+k*4,-55],[137+k*3,-46],[130+k*3,-46]],'#302c3e',null);
// portal emblem/core on side
circle(c,-2,-58,16,'#27253e','#181929',2);circle(c,-2,-58,12,gold,'#302a3e',1.3);
let glow=c.createRadialGradient(-3,-60,1,-2,-58,9);glow.addColorStop(0,'#f8fffa');glow.addColorStop(.4,coreColor||'#7bf5e3');glow.addColorStop(1,coreColor?'#31364b':'#288ba9');circle(c,-2,-58,8.8,glow,'#1d566d',1);
line(c,[[-5,-64],[-1,-60],[-3,-57],[1,-53]],'#faffff',1.7);
// turret ring & hatch
rr(c,-62,-102,112,13,5,'#27283e','#121827',2);
rr(c,-54,-106,94,9,4,gold,'#302939',1.5);
// SAM pod on rear, separately animated
c.save();c.translate(-81,-99);c.rotate(-.22);c.translate(-8*samRecoil,0);
poly(c,[[-28,0],[-27,-24],[24,-24],[31,-17],[31,-2],[23,3]],gunmetal,'#17182b',2.6);
rr(c,-23,-24,52,6,2,'#a19fbe','#29273e',1);
for(let i=0;i<3;i++){rr(c,-24+i*16,-18,12,13,2,'#1f2338','#999cc0',1);rr(c,-22+i*16,-16,7,8,1,i===0?'#ffb56d':'#5f89a5',null);}
rr(c,24,-22,8,21,2,gold,'#312d3d',1);c.restore();
// pilot appears behind foreground turret
rr(c,-51,-116,61,13,6,'#d9be78','#241f37',2.4);
if(showPilot)drawPilot(c,-22,-142,48);
// turret shell
poly(c,[[-57,-102],[-44,-123],[-12,-122],[12,-127],[57,-114],[70,-98],[41,-91],[-51,-91]],armor,'#17182b',3);
poly(c,[[-44,-123],[-11,-122],[12,-127],[55,-114],[16,-113]],'#ada2ce','#302b4c',1.8);
poly(c,[[-45,-114],[-23,-113],[-12,-98],[-51,-98]],'#383653','#211f36',1.3);
rr(c,-33,-109,20,4,1,'#7fffe6',null);
for(let px of [-43,-16,44,57])rivet(c,px,-99);
// independently pivoting cannon
c.save();c.translate(48,-110);c.rotate(-angle);c.translate(-recoil*10,0);
circle(c,0,0,16,'#292b45','#121728',2.5);
rr(c,-5,-12,42,24,5,grad(c,0,-12,0,12,[[0,'#aaa7c3'],[.4,'#5c587d'],[1,'#33344e']]),'#181a2c',2.8);
poly(c,[[31,-8],[99,-6],[99,6],[31,8]],grad(c,0,-8,0,8,[[0,'#ced0df'],[.3,'#8589a4'],[.55,'#555a72'],[1,'#242a3e']]),'#171a2c',2);
rr(c,90,-11,26,22,3,gold,'#24253a',2.5);
rr(c,109,-8,10,16,2,'#252a3a','#111523',2);
line(c,[[39,-5],[87,-4]],'#e2e1f1',1.7);rr(c,18,-7,7,14,1,'#b9a06e','#42344b',1);c.restore();
c.restore();
}
function muzzle(x,y,{scale=1,facing=1,angle=.18,recoil=0}={}){angle=clamp(angle,-.35,1.15);let d=119-10*recoil;return {x:x+scale*facing*(48+d*Math.cos(angle)),y:y+scale*(-110-d*Math.sin(angle))}}
root.IboTankMia={drawTank,drawPilot:pilot,muzzle,bounds:{left:-145,right:170,top:-225,bottom:0},ram:{left:118,right:145,top:-75,bottom:-35}};
})(typeof window!=='undefined'?window:globalThis);
