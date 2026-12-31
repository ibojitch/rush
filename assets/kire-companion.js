/* Story companion on stages 7–10. Separate from enemies and player resources. */
let kireCompanion=null;
function resetKireCompanion(){
 kireCompanion=stageIndex>=6?{type:"companion",x:Math.max(35,player.x-95),y:player.y,vx:0,vy:0,w:42,h:72,onGround:false,facing:1,beamWait:4200,beam:null}:null;
}
function stunKireCompanion(duration){
 const k=kireCompanion;if(stageIndex<6||!k)return false;
 k.stun=Math.max(k.stun||0,duration);k.beam=null;k.vx=0;return true;
}
function stunKireOnOverlap(rect,duration=1000){
 const k=kireCompanion;
 return stageIndex>=6&&!!k&&intersect(rect,standingRect(k))&&stunKireCompanion(duration);
}
function kireSafeGround(x){
 const floor=level.platforms.filter(p=>p.y===FLOOR_Y&&p.w>=80);
 if(!floor.length)return clamp(player.safeX,35,WORLD_W-35);
 const points=floor.map(p=>clamp(x,p.x+35,p.x+p.w-35));
 return points.reduce((best,v)=>Math.abs(v-x)<Math.abs(best-x)?v:best,points[0]);
}
function updateKireCompanion(dt,f){
 const k=kireCompanion;if(!k||player.dead)return;
 if(k.stun>0){k.stun=Math.max(0,k.stun-dt);k.vx=0;k.beam=null;moveAndCollide(k,f,level.platforms);return;}
 if(k.beam){k.beam.age+=dt;if(k.beam.age>=280)k.beam=null;}
 const desired=clamp(player.x-player.facing*115,35,WORLD_W-35),gap=desired-k.x;
 const dir=Math.sign(gap);k.vx=Math.abs(gap)>18?dir*Math.min(9,Math.max(2,Math.abs(gap)*.035)):0;
 if(k.vx!==0)k.facing=Math.sign(k.vx);else k.facing=player.facing;
 // Hop before the edge of a supporting platform. Use normal game collision and
 // the ordinary character jump animation; respawn above safe ground if needed.
 if(k.onGround&&dir){
   const support=level.platforms.find(p=>k.x>=p.x&&k.x<=p.x+p.w&&Math.abs(surfaceY(p,k.x)-k.y)<8);
   const edge=support&&(dir>0?support.x+support.w-k.x:k.x-support.x);
   const stepUp=player.y<k.y-36&&Math.abs(player.x-k.x)<240;
   if((support&&edge<52)||stepUp){k.vy=Math.min(-14.5,player.jump);k.onGround=false;}
 }
 moveAndCollide(k,f,level.platforms);
 k.x=clamp(k.x,25,WORLD_W-25);
 if(k.y>H+100){k.x=kireSafeGround(desired);k.y=-95;k.vx=0;k.vy=0;k.onGround=false;k.beam=null;}
 k.beamWait=Math.max(0,k.beamWait-dt);
 if(k.beamWait===0&&Math.abs(k.x-player.x)<320&&!k.beam){
   // Short, magical game-only horizontal flash; a single enemy overlap per cast.
   const direction=player.facing,y=k.y-63,x=k.x+direction*13,length=300;
   const area={x:direction>0?x:x-length,y:y-18,w:length,h:36};
   const targets=enemies.filter(e=>canDamageEnemy(e)&&intersect(area,standingRect(e)));
   targets.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
   if(targets.length){
     const e=targets[0],end=clamp(e.x,x+(direction<0?-length:0),x+(direction>0?length:0));
     k.beam={x,y,end,age:0};k.beamWait=5500+Math.random()*2000;
     damageEnemy(e,"ally");sfx.voiceAttack?.("s");spawnRing(end,y,"#ffcf73",19);
   }
 }
}
function kireStunStars(remaining){
 const t=(3000-remaining)*Math.PI*2/850;
 return Array.from({length:3},(_,i)=>{const a=t+i*Math.PI*2/3;return {x:Math.cos(a)*26,y:Math.sin(a)*8,alpha:.75+.25*(Math.sin(a)+1)/2};});
}
function drawKireCompanion(){
 const k=kireCompanion;if(!k)return;
 drawSprite(k,true);
 if(k.stun>0){
   ctx.save();ctx.translate(k.x-cameraX,k.y-k.h-10);ctx.font="bold 15px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
   for(const star of kireStunStars(k.stun)){ctx.globalAlpha=star.alpha;ctx.fillStyle="#fff5a0";ctx.strokeStyle="#8b591b";ctx.lineWidth=1.6;ctx.strokeText("★",star.x,star.y);ctx.fillText("★",star.x,star.y);}
   ctx.restore();
 }
 if(k.beam){
   const b=k.beam,u=clamp(b.age/280,0,1);ctx.save();ctx.globalAlpha=1-u;
   ctx.lineCap="round";ctx.strokeStyle="#ffb955";ctx.shadowColor="#ffd975";ctx.shadowBlur=15;ctx.lineWidth=13*(1-u)+2;
   ctx.beginPath();ctx.moveTo(b.x-cameraX,b.y);ctx.lineTo(b.end-cameraX,b.y);ctx.stroke();
   ctx.shadowBlur=0;ctx.strokeStyle="#fff9c8";ctx.lineWidth=5*(1-u)+1;ctx.stroke();ctx.restore();
 }
}
function drawPebbleEnemy(e){
 const x=e.x-cameraX,y=e.y,hop=e.skin==="rockHopper",bob=e.onGround?Math.sin(e.phase*4)*2:0;
 ctx.save();ctx.translate(x,y);ctx.fillStyle="#171a2860";ctx.beginPath();ctx.ellipse(0,0,24,5,0,0,Math.PI*2);ctx.fill();ctx.translate(0,bob);
 // Distinct new stone creature, reusing the existing walking/hopping behavior.
 const g=ctx.createLinearGradient(-25,-65,25,-6);g.addColorStop(0,hop?"#a48ec5":"#7d999b");g.addColorStop(.48,hop?"#665679":"#435a65");g.addColorStop(1,"#262e40");
 ctx.fillStyle=g;ctx.strokeStyle="#171c27";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-25,-13);ctx.lineTo(-29,-42);ctx.lineTo(-12,-68);ctx.lineTo(12,-72);ctx.lineTo(29,-46);ctx.lineTo(27,-15);ctx.lineTo(12,-5);ctx.lineTo(-15,-5);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#c0d5d23a";ctx.beginPath();ctx.moveTo(-12,-63);ctx.lineTo(9,-67);ctx.lineTo(-4,-48);ctx.lineTo(-25,-40);ctx.closePath();ctx.fill();
 const shift=e.facing*4;for(const ex of [-10,10]){ctx.fillStyle="#111923";ctx.beginPath();ctx.ellipse(ex+shift,-38,8,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=hop?"#ffcc70":"#b4ffe8";ctx.beginPath();ctx.ellipse(ex+shift+e.facing*1.7,-38,3.3,5,0,0,Math.PI*2);ctx.fill();}
 ctx.strokeStyle="#111923";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8+shift,-22);ctx.lineTo(7+shift,-21);ctx.stroke();
 for(let i=0;i<2;i++){const foot=(i?1:-1)*12,step=e.onGround?Math.sin(e.phase*8+i*Math.PI)*3:0;ctx.fillStyle="#24313d";ctx.strokeStyle="#111923";ctx.beginPath();ctx.ellipse(foot+step,-4,10,5,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
 if(hop){ctx.fillStyle="#ffbc6b";ctx.strokeStyle="#352b3c";ctx.beginPath();ctx.moveTo(-12,-67);ctx.lineTo(-4,-79);ctx.lineTo(0,-70);ctx.lineTo(8,-84);ctx.lineTo(15,-67);ctx.closePath();ctx.fill();ctx.stroke();}
 ctx.restore();
}
