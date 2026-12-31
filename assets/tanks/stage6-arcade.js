
/* Stage 6: fictional, screen-space arcade minigame. All values are game pixels
 * and game timers. No realistic vehicle, projectile, or guidance model. */
const TANK6_LAYOUT = {"stage":6,"worldWidth":5200,"floorY":455,"playerStart":160,"arenaStart":3300,"enemyStart":4590,"goalX":5050,"gateX":4980,"ground":[[0,455],[400,455],[600,405],[850,337],[1030,425],[1300,505],[1450,455],[1650,365],[1850,325],[2070,425],[2280,510],[2440,455],[2610,365],[2780,330],[2940,435],[3160,455],[3560,455],[3760,392],[3990,285],[4210,400],[4410,455],[4760,455],[4910,396],[5050,455],[5200,455]],"breakablePlatforms":[],"recoveries":[],"camera":{"approachZoom":0.78,"arenaZoom":0.58},"notes":"Stage 6 rolling terrain and decorative scenery. Stage 7 resumes normal play.","scenery":{"trees":[340,720,1080,1410,1890,2330,2810,3150,3650,4340,4830],"rocks":[480,920,1265,1660,2130,2420,2680,3030,3350,3860,4250,4760]}};
let tank6=null,tank6JumpLabel=null;
const TANK6_SCALE=.86,TANK6_SHOT_COOLDOWN=1000,TANK6_SAM_COOLDOWN=1200;
function tank6On(){return stageIndex===5&&tank6!==null;}
function tank6Level(){
 const m=TANK6_LAYOUT;
 const ground={x:0,y:FLOOR_Y,w:m.worldWidth,h:85,profile:m.ground};
 const base=Array.from({length:m.worldWidth/20+1},(_,i)=>[i*20,surfaceY(ground,i*20)]);
 return {platforms:[{x:0,y:FLOOR_Y,w:m.worldWidth,h:85,profile:base.map(p=>p.slice()),base}],
 coins:m.recoveries.map(([x])=>({x,y:surfaceY(ground,x)-40,r:10,taken:false})),hearts:[],enemySpawns:[],goalX:m.goalX,bossGate:m.gateX};
}
function resetTank6(){
 tank6=null;
 document.getElementById("screen").setAttribute("data-tank6",stageIndex===5?"1":"0");
 const jumpButton=document.getElementById("jump");if(tank6JumpLabel===null)tank6JumpLabel=jumpButton.textContent;jumpButton.textContent=tank6JumpLabel;jumpButton.hidden=false;
 if(stageIndex!==5)return;
 tank6={energy:100,energyDistance:0,supplies:[],elapsed:0,zoom:.78,angle:30,travel:0,duck:0,shotWait:0,airWait:0,shotHeld:false,started:false,goal:false,bossHp:100,bossX:TANK6_LAYOUT.enemyStart,enemyArtTilt:.45,flash:0,enemyClock:0,arcs:[],effects:[],droneClock:0,frontWave:false,drones:[],hazards:[],airCues:[],nextDrone:0,fxSeed:0,eruptionAt:4000,eruptionTime:-10000,eruptionNo:0,fallingRocks:[],groundRocks:TANK6_LAYOUT.scenery.rocks.map((x,i)=>({x,seed:71+i*13,scale:.50+(i%4)*.08,hot:false})),dust:[],wrecks:[],soilPatches:[]};
 resetTank6Ally(tank6);player.x=TANK6_LAYOUT.playerStart;player.y=tank6Pose(player.x).y;player.safeX=player.x;player.safeY=player.y;player.onGround=true;
 // Equipped magic is retained for the next normal stage; no magic pickups or input here.

 jumpButton.hidden=true;
}
// Decorative 2D terrain edits: a small fixed, shallow notch in the game surface.
 // The same sampled surface is used for drawing and vehicle placement.
function tank6StampTerrain(x,raise=false){
 const p=level.platforms[0];if(!tank6On()||!p?.base||!Number.isFinite(x))return;
 for(let i=1;i<p.profile.length-1;i++){
   const radius=raise?92:70,dist=Math.abs(p.profile[i][0]-x);if(dist>=radius)continue;
   const amount=raise==="wreck"?5:raise?16:8,step=amount*(1-dist/radius)**2;
   p.profile[i][1]=clamp(p.profile[i][1]+(raise?-step:step),p.base[i][1]-32,p.base[i][1]+32);
 }
 for(const c of [...level.coins,...level.hearts])if(!c.taken)c.y=surfaceY(p,c.x)-40;
 for(const item of spellItems)item.y=surfaceY(p,item.x)-player.h/2;
}
function tank6Pose(x,s=TANK6_SCALE){
 const d=82*s,left=groundSurfaceAt(level.platforms,x-d),right=groundSurfaceAt(level.platforms,x+d),middle=groundSurfaceAt(level.platforms,x);
 return {x,y:Math.min((left+right)/2,middle),pitch:Math.atan2(right-left,2*d)};
}
function tank6RotatedBox(p,x,y,w,h){
 const cs=Math.cos(p.pitch),sn=Math.sin(p.pitch);
 const pts=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>[p.x+u*cs-v*sn,p.y+u*sn+v*cs]);
 const xx=pts.map(q=>q[0]),yy=pts.map(q=>q[1]);return {x:Math.min(...xx),y:Math.min(...yy),w:Math.max(...xx)-Math.min(...xx),h:Math.max(...yy)-Math.min(...yy)};
}
function tank6CoreColor(hp){
 const t=clamp((100-hp)/100,0,1)*3,colors=[[74,222,247],[67,224,118],[255,220,40],[255,44,48]],i=Math.min(2,Math.floor(t)),u=t-i;
 return "rgb("+colors[i].map((v,k)=>Math.round(v+(colors[i+1][k]-v)*u)).join(",")+")";
}
function tank6PilotBox(){
 return tank6RotatedBox(tank6Pose(player.x),-player.facing*23-15,-(tank6.duck>0?110:130)*TANK6_SCALE,30,(tank6.duck>0?20:36)*TANK6_SCALE);
}
function tank6Zones(){
 const pose=tank6Pose(tank6.bossX),s=TANK6_SCALE;
 // These are cartoon sprite regions, not physical component models.
 const zones=[{kind:"core",damage:10,...tank6RotatedBox(pose,-58*s,-130*s,110*s,41*s)},{kind:"pod",damage:5,...tank6RotatedBox(pose,47*s,-133*s,66*s,45*s)},{kind:"body",damage:3,...tank6RotatedBox(pose,-141*s,-98*s,282*s,98*s)}];
 // Include the decorative protruding silhouette in the ordinary arcade sprite overlap.
 const art=tank6ArtworkTip(true),q=art.pivot;
 for(let n=1;n<=8;n++){
   const u=n/8,x=q.x+(art.x-q.x)*u,y=q.y+(art.y-q.y)*u,r=11*s;
   zones.push({kind:"barrel",damage:3,x:x-r,y:y-r,w:r*2,h:r*2});
 }
 return zones;
}
function tank6Effect(x,y,color,type="pop"){tank6.effects.push({x,y,color,type,age:0,seed:++tank6.fxSeed});}
function tank6UseEnergy(amount){
 if(player.dead||!tank6)return;
 tank6.energy=Math.max(0,Math.round((tank6.energy-amount)*10)/10);
 if(tank6.energy===0){
   tank6Effect(player.x,player.y-56,"#ffbd85","playerBig");
   sfx.hit();player.dead=true;player.vx=0;deathDeadline=performance.now()+DEATH_DELAY_MS;setMode("dying");
 }
}
function tank6MoveEnergy(distance){
 const a=tank6;a.energyDistance+=Math.abs(distance)*a.zoom/(W*.5);
 const units=Math.floor(a.energyDistance+1e-9);if(units>0){a.energyDistance=Math.max(0,a.energyDistance-units);tank6UseEnergy(units);}
}
function tank6Harm(amount=5){
 if(player.inv>0||player.starTime>0||player.dead)return;
 player.inv=1200;sfx.hit();tank6Effect(player.x,player.y-90,"#ff7398");tank6UseEnergy(stage6TouchAssist()?amount/1.25:amount);
}
function tank6MaybeSupply(x,y){
 if(!tank6||Math.random()>=.10)return false;
 x=clamp(x,45,TANK6_LAYOUT.worldWidth-45);
 const floor=groundSurfaceAt(level.platforms,x)-14;
 tank6.supplies.push({x,y:Math.min(y,floor),vy:0,landed:y>=floor});return true;
}
function tank6UpdateSupplies(dt){
 if(player.dead)return;
 const a=tank6;
 for(const p of a.supplies){
   const floor=groundSurfaceAt(level.platforms,p.x)-14;
   if(!p.landed){p.vy=Math.min(13,p.vy+.45*dt/16.6667);p.y+=p.vy*dt/16.6667;if(p.y>=floor){p.y=floor;p.vy=0;p.landed=true;}}
   else p.y=floor;
   if(p.landed&&a.energy<100&&Math.abs(player.x-p.x)<70){a.energy=Math.min(100,a.energy+10);p.taken=true;sfx.heal();a.dust.push({x:p.x,age:0});}
 }
 a.supplies=a.supplies.filter(p=>!p.taken);
}
function tank6DrawSupply(p){
 const x=p.x,y=p.y;ctx.save();ctx.translate(x,y);
 ctx.fillStyle="#101e2688";ctx.beginPath();ctx.ellipse(0,14,22,5,0,0,Math.PI*2);ctx.fill();
 const metal=ctx.createLinearGradient(0,-15,0,15);metal.addColorStop(0,"#e3e8d7");metal.addColorStop(.35,"#9ca8a4");metal.addColorStop(1,"#52616a");
 ctx.strokeStyle="#253742";ctx.lineWidth=3;ctx.fillStyle=metal;ctx.beginPath();ctx.roundRect(-20,-13,40,27,4);ctx.fill();ctx.stroke();
 ctx.fillStyle="#424c57";ctx.beginPath();ctx.roundRect(-8,-19,16,6,2);ctx.fill();ctx.stroke();
 ctx.fillStyle="#4d6370";ctx.fillRect(-20,-2,5,13);ctx.fillRect(15,-2,5,13);ctx.strokeStyle="#d6dacb";ctx.lineWidth=1.5;ctx.strokeRect(-13,-10,26,21);
 ctx.fillStyle="#d52f39";ctx.fillRect(-4,-8,8,18);ctx.fillRect(-9,-3,18,8);
 ctx.fillStyle="#f8d19a";for(const bx of [-16,16])for(const by of [-9,9]){ctx.beginPath();ctx.arc(bx,by,1.7,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function tank6DroneDamage(d,points,art="samHit"){
 if(!d||d.dead!==null)return false;
 const hp=d.hp??(d.kind==="ufo"?6:1);
 d.hp=Math.max(0,hp-points);d.flashUntil=tank6.elapsed+160;
 tank6Effect(d.x,d.y,"#c6feff",art);
 if(d.hp===0){d.dead=tank6.elapsed;awardScore(6);}
 return true;
}
function tank6Damage(n,x,y){
 if(tank6.bossHp<=0)return;
 tank6.bossHp=Math.max(0,tank6.bossHp-n);tank6.flash=180;sfx.hit();tank6Effect(x,y,"#ffe4a3","impact");
 if(!tank6.bossHp){awardScore(60);tank6MaybeSupply(tank6.bossX,groundSurfaceAt(level.platforms,tank6.bossX)-60);tank6Effect(tank6.bossX,groundSurfaceAt(level.platforms,tank6.bossX)-70,"#ffe1ab","big");for(const d of tank6.drones)if(d.dead===null){d.dead=tank6.elapsed;d.cleanup=true;}tank6.hazards=[];tank6.airCues=[];tank6.arcs=tank6.arcs.filter(a=>!a.hostile);}
}
// These are pixel anchors of the two existing Canvas illustrations only.
 // Transform the image's tip and a nearby point just like the sprite is drawn.
function tank6ArtworkTip(hostile=false){
 const pose=tank6Pose(hostile?tank6.bossX:player.x),facing=hostile?-1:player.facing;
 const artAngle=hostile?-(tank6.enemyArtTilt??.45):-tank6.angle*Math.PI/180;
 const pivotX=hostile?48:52,pivotY=hostile?-110:-94,length=hostile?119:101;
 const point=d=>{
   const u=facing*(pivotX+d*Math.cos(artAngle))*TANK6_SCALE,v=(pivotY+d*Math.sin(artAngle))*TANK6_SCALE;
   return {x:pose.x+u*Math.cos(pose.pitch)-v*Math.sin(pose.pitch),y:pose.y+u*Math.sin(pose.pitch)+v*Math.cos(pose.pitch)};
 };
 const p=point(length),q=point(0); // Canvas artwork: tip and pivot in the same world drawing coordinates.
 return {...p,pivot:q,angle:Math.atan2(p.y-q.y,p.x-q.x)};
}
 // A reusable screen-space falling-sprite animation. Its control points are
 // authored pixel artwork offsets; no real-world units or predicted destination.
 function tank6FreeArtFrame(p,angle,u){
   const c=Math.cos(angle),d=Math.sin(angle);
   const a={x:p.x+c*400,y:p.y+d*400};
   const b={x:p.x+c*800,y:p.y+d*800+440};
   const e={x:p.x+c*1200,y:p.y+d*1200+1320};
   const t=1-u;
   return {x:t*t*t*p.x+3*t*t*u*a.x+3*t*u*u*b.x+u*u*u*e.x,y:t*t*t*p.y+3*t*t*u*a.y+3*t*u*u*b.y+u*u*u*e.y};
 }
 function tank6ArcFrame(s,u){
   if(s.freeArt&&s.tip)return tank6FreeArtFrame(s.tip,s.tip.angle,u);
 // Authored Canvas animation: an entry keyframe aligned with the existing
 // illustration, then a smoothly curved game-art pose and exit keyframe.
 // No physical units, aiming solution, or ballistic simulation.
 if(!s.tip)return {x:s.fromX+s.dir*s.span*u,y:s.fromY-s.arch*4*u*(1-u)+80*u};
 const p=s.tip,end={x:s.fromX+s.dir*s.span,y:s.fromY+80};
 // Give every animation the same initial artwork handle length so that
 // presets do not change the first visual step or disconnect it from the art.
 const intro=120*(s.duration??1250)/1250;
 const first={x:p.x+Math.cos(p.angle)*intro,y:p.y+Math.sin(p.angle)*intro};
 const second={x:p.x+(end.x-p.x)*.67,y:p.y+(end.y-p.y)*.67-s.arch*1.7};
 const t=1-u;
 return {x:t*t*t*p.x+3*t*t*u*first.x+3*t*u*u*second.x+u*u*u*end.x,y:t*t*t*p.y+3*t*t*u*first.y+3*t*u*u*second.y+u*u*u*end.y};
}
function tank6NewArc(hostile=false){
 const a=tank6,angle=a.angle,base=hostile?a.bossX:player.x,y=groundSurfaceAt(level.platforms,base)-90;
 // Authored arcade paths: seven visual height/range options, with an eased arch.
 // They are intentionally not a physical trajectory or aiming calculation.
 const presets=[[0,380,55],[15,650,115],[30,880,180],[45,990,270],[60,780,345],[75,480,400]];
 let i=0;while(i<presets.length-2&&angle>presets[i+1][0])i++;
 const p=presets[i],q=presets[i+1],v=clamp((angle-p[0])/(q[0]-p[0]),0,1);
 const span=hostile?970:p[1]+(q[1]-p[1])*v,arc=hostile?230:p[2]+(q[2]-p[2])*v;
 const dir=hostile?-1:player.facing;
 const tip=tank6ArtworkTip(hostile),duration=hostile?1250:1450;a.arcs.push({hostile,freeArt:!hostile,x:tip.x,y:tip.y,tip,artAngle:tip.angle,fromX:base+dir*115,fromY:y,age:0,duration,span,arch:arc,dir});
 sfx.shot();
}
// This is a fixed, authored Canvas animation to a selected game sprite.
// It is not an adaptive flight, interception, or real guidance model.
function tank6AirAction(){
 if(!tank6On()||mode!=="playing"||tank6.airWait>0||player.dead)return;
 const a=tank6;a.airWait=TANK6_SAM_COOLDOWN;a.duck=650;
 const x0=player.x-player.facing*63,y0=player.y-115,limit=W/a.zoom,rise=H*.46/a.zoom;
 const target=a.drones.filter(d=>d.dead===null&&Math.hypot(d.x-x0,d.y-y0)<=limit)
    .sort((d,e)=>Math.hypot(d.x-x0,d.y-y0)-Math.hypot(e.x-x0,e.y-y0))[0]||null;
 const x1=target?.x??x0+player.facing*limit*.85,y1=target?.y??y0-limit*.53,side=Math.sign(x1-x0)||player.facing;
 a.airCues.push({x:x0,y:y0,x0,y0,x1,y1,c1x:x0+player.facing*rise*.364,c1y:y0-rise,c2x:x1-side*rise,c2y:y1-rise*.35,angle:-Math.PI/2+player.facing*Math.PI/9,target,age:0,travel:0,limit,seed:++a.fxSeed});
 sfx.shot();
}
function tank6AirFrame(c,t){
 // Standard illustration tween; the control points never update after launch.
 const u=1-t;return {x:u*u*u*c.x0+3*u*u*t*c.c1x+3*u*t*t*c.c2x+t*t*t*c.x1,
 y:u*u*u*c.y0+3*u*u*t*c.c1y+3*u*t*t*c.c2y+t*t*t*c.y1};
}
function updateTank6AirCues(dt){
 const a=tank6;
 for(const c of a.airCues){
   c.age+=dt;const t=clamp(c.age/1800,0,1),q=tank6AirFrame(c,t),dx=q.x-c.x,dy=q.y-c.y,step=Math.hypot(dx,dy),remain=c.limit-c.travel;
   if(step>.0001)c.angle=Math.atan2(dy,dx);
   const f=step?Math.min(1,Math.max(0,remain/step)):1;c.x+=dx*f;c.y+=dy*f;c.travel+=step*f;
   if(t===1||c.travel>=c.limit-.01){
     c.done=true;const d=c.target;
     if(t===1&&d&&d.dead===null&&Math.hypot(d.x-c.x,d.y-c.y)<65){tank6DroneDamage(d,1);}
     else tank6Effect(c.x,c.y,"#c6feff","samHit");
   }
 }
 a.airCues=a.airCues.filter(c=>!c.done);
}
// Arcade obstacle interaction only: overlap of existing cartoon sprites.
// No change to their movement, selection, or other gameplay rules.
function tank6BreakRockOnOverlap(a,r,box){
 for(const sprites of [a.arcs??[],a.airCues??[]]){
   const i=sprites.findIndex(s=>!s.dead&&!s.done&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&intersect(box,{x:s.x-8,y:s.y-8,w:16,h:16}));
   if(i<0)continue;
   sprites.splice(i,1);r.done=true;tank6Effect(r.x,r.y,"#ffe4a3","impact");return true;
 }
 return false;
}
function tank6RockHazards(dt,previousX){
 const a=tank6;
 // A natural-disaster stage gimmick; unrelated to vehicle combat.
 if(a.elapsed>=a.eruptionAt){
   a.eruptionTime=a.elapsed;a.eruptionAt+=12000;const n=a.eruptionNo++,view=W/a.zoom;
   const lanes=[[.12,.28,.56,.82],[.16,.40,.63,.88],[.14,.38,.64,.90],[.10,.34,.56,.74]][n%4];
   for(const [i,f] of lanes.entries()){
     if(a.groundRocks.length+a.fallingRocks.length>=24)break;
     const x=clamp(cameraX+view*f,90,TANK6_LAYOUT.worldWidth-90);
     a.fallingRocks.push({x,y:-420,age:0,delay:2700+i*650,seed:n*41+i+900,hit:false});
   }
 }
 for(const r of a.fallingRocks){
   r.age+=dt;const floor=groundSurfaceAt(level.platforms,r.x)-13;
   if(r.age<r.delay)continue;
   const prev=r.y,u=clamp((r.age-r.delay)/900,0,1);
   r.y=-420+(floor+420)*u*u;
   const span={x:r.x-13,y:Math.min(prev,r.y)-13,w:26,h:Math.abs(r.y-prev)+26};
   if(tank6BreakRockOnOverlap(a,r,span))continue;
   if(!r.harmless&&!r.supportPending){
     if(!r.hit&&intersect(span,tank6PilotBox())){r.hit=true;tank6Harm();if(player.dead)return;}
     // Natural falling debris affects every cartoon actor it overlaps, once per actor.
     const touched=r.actorsHit??(r.actorsHit=new Set());
     for(const d of a.drones){
       if(d.dead!==null||touched.has(d))continue;
       if(intersect(span,{x:d.x-36,y:d.y-25,w:72,h:50})){touched.add(d);tank6DroneDamage(d,1);}
     }
     const boss=tank6Pose(a.bossX);
     if(a.bossHp>0&&!r.bossHit&&intersect(span,{x:boss.x-110,y:boss.y-112,w:220,h:112})){
       r.bossHit=true;tank6Damage(5,boss.x,boss.y-65);
     }
   }
   if(u===1){r.done=true;a.groundRocks.push({x:r.x,seed:r.seed,scale:.9,hot:!r.harmless&&!r.supportPending});a.dust.push({x:r.x,age:0,hot:!r.harmless&&!r.supportPending});}
 }
 a.fallingRocks=a.fallingRocks.filter(r=>!r.done);
 if(Math.abs(player.x-previousX)>.01){
   const lo=Math.min(previousX,player.x)-84*TANK6_SCALE,hi=Math.max(previousX,player.x)+84*TANK6_SCALE;
   a.groundRocks=a.groundRocks.filter(r=>{
     if(r.x<lo||r.x>hi)return true;
     tank6StampTerrain(r.x,r.wreck?"wreck":true);a.dust.push({x:r.x,age:0,hot:false,grey:!!r.wreck});if(r.wreck){a.soilPatches.push(r.x);if(a.soilPatches.length>48)a.soilPatches.shift();}return false;
   });
 }
 a.dust=a.dust.filter(d=>(d.age+=dt)<650);
 player.y=tank6Pose(player.x).y;
}
function tank6DrawVolcano(a){
 const x=W*.56-cameraX*.015,y=319,age=a.elapsed-a.eruptionTime,erupting=age>=0&&age<2600;
 ctx.save();ctx.translate(x,y);
 const shape=[[-322,61],[-271,33],[-230,18],[-202,-8],[-170,-17],[-150,-46],[-116,-72],[-96,-104],[-72,-127],[-65,-152],[-42,-174],[-22,-180],[-5,-174],[12,-181],[35,-174],[53,-156],[67,-129],[88,-105],[105,-78],[130,-56],[151,-35],[178,-18],[206,10],[258,33],[300,61]];
 const path=pts=>{ctx.beginPath();ctx.moveTo(...pts[0]);for(const v of pts.slice(1))ctx.lineTo(...v);ctx.closePath();};
 const poly=(pts,fill)=>{path(pts);ctx.fillStyle=fill;ctx.fill();};
 const grad=ctx.createLinearGradient(-140,-175,110,75);grad.addColorStop(0,"#6a6a70");grad.addColorStop(.45,"#514751");grad.addColorStop(1,"#536b71");
 path(shape);ctx.fillStyle=grad;ctx.fill();
 ctx.save();ctx.clip();
 // Deep overlapping ridges and chipped strata, lit by the hazy sky on the left.
 poly([[-60,-168],[-86,-139],[-113,-99],[-128,-69],[-174,-30],[-191,15],[-255,60],[-84,60],[-66,-4],[-51,-50],[-44,-96],[-32,-150]],"#898084");
 poly([[-21,-174],[-37,-132],[-40,-91],[-65,-64],[-77,-35],[-99,12],[-166,61],[-40,61],[-17,12],[-2,-50],[-7,-87],[2,-151]],"#5a535c");
 poly([[11,-177],[21,-145],[32,-100],[57,-70],[62,-24],[99,27],[104,62],[185,62],[159,15],[121,-37],[101,-75],[65,-130],[38,-166]],"#383a45");
 poly([[30,-166],[51,-136],[60,-114],[76,-90],[83,-68],[122,-32],[132,-5],[192,42],[254,59],[184,60],[144,26],[114,4],[93,-28],[78,-66],[52,-106]],"#65616b");
 poly([[-12,-172],[-5,-100],[8,-66],[-4,-30],[17,4],[8,34],[27,65],[51,65],[32,8],[20,-36],[26,-70],[12,-112],[8,-174]],"#3c3b48");
 for(let i=0;i<13;i++){
   const yy=-141+i*15,xx=(i%2?-1:1)*(19+i*13);
   ctx.strokeStyle=i%3===0?"#9c8b8244":"#2729333b";ctx.lineWidth=2+i%3;
   ctx.beginPath();ctx.moveTo(xx-19,yy);ctx.lineTo(xx+9,yy-6);ctx.lineTo(xx+25,yy-1);ctx.lineTo(xx+39,yy-7);ctx.stroke();
 }
 // Warm glow in the active fissures; muted red mineral deposits when dormant.
 for(const trail of [[[-18,-170],[-26,-142],[-18,-123],[-32,-94],[-22,-71],[-41,-43]],[ [13,-174],[28,-143],[24,-119],[44,-93],[42,-68],[60,-45],[48,-12] ]]){
   ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();ctx.moveTo(...trail[0]);for(let n=1;n<trail.length-1;n++){const a=trail[n],b=trail[n+1];ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}ctx.lineTo(...trail[trail.length-1]);
   ctx.strokeStyle=erupting?"#b64236":"#794b4f";ctx.lineWidth=erupting?13:4;ctx.stroke();
   if(erupting){ctx.strokeStyle="#ff8c4d";ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle="#ffd490";ctx.lineWidth=2;ctx.stroke();}
 }
 ctx.restore();
 // Broken volcanic rim embedded directly in the summit, not a separate ellipse.
 poly([[-43,-174],[-25,-180],[-14,-172],[-2,-175],[12,-181],[27,-174],[37,-170],[28,-158],[7,-155],[-6,-158],[-23,-157],[-37,-165]],"#332c37");
 poly([[-29,-169],[-18,-171],[-9,-165],[3,-167],[15,-170],[24,-166],[31,-162],[18,-158],[6,-160],[-5,-157],[-21,-160]],erupting?"#f77b39":"#6f4548");
 if(erupting)poly([[-18,-164],[-8,-167],[2,-163],[12,-165],[17,-161],[4,-158],[-8,-161]],"#ffbc65");
 poly([[-43,-174],[-35,-166],[-28,-161],[-14,-157],[-5,-160],[7,-156],[17,-158],[28,-164],[37,-170],[31,-155],[17,-151],[3,-154],[-8,-152],[-23,-156],[-36,-161]],"#675a64");
 poly([[-43,-174],[-25,-180],[-14,-172],[-24,-175],[-34,-170]],"#9b8e86");
 poly([[12,-181],[27,-174],[37,-170],[25,-175],[17,-176]],"#80716d");
 // Broad translucent ash clouds: layered puffs with soft lighting and drift.
 const smokeCount=erupting?24:10;
 for(let i=smokeCount-1;i>=0;i--){
   const phase=(a.elapsed/(erupting?1750:2600)+i/smokeCount)%1;
   const px=-8+phase*(erupting?57:33)+Math.sin(i*2.17+phase*5)*(9+phase*22),py=-188-phase*(erupting?148:73);
   const r=14+phase*(erupting?44:24),opacity=(1-phase)*(erupting?.87:.35);
   const puff=ctx.createRadialGradient(px-r*.25,py-r*.35,r*.08,px,py,r);
   puff.addColorStop(0,erupting?"#b3988b":"#a6aaa9");puff.addColorStop(.6,erupting?"#66535b":"#7d8388");puff.addColorStop(1,"#4f444800");
   ctx.globalAlpha=opacity;ctx.fillStyle=puff;ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
 }
 if(erupting){
   const hot=ctx.createRadialGradient(-8,-177,4,-8,-177,96);hot.addColorStop(0,"#ffd37185");hot.addColorStop(.35,"#ff7b4140");hot.addColorStop(1,"#ff754000");
   ctx.globalAlpha=.82;ctx.fillStyle=hot;ctx.beginPath();ctx.arc(-8,-177,96,0,Math.PI*2);ctx.fill();
   for(let i=0;i<20;i++){
     const u=clamp((age-i*62)/1450,0,1);if(u<=0||u>=1)continue;
     const xx=-8+(i%2?-1:1)*(16+i*7)*u,yy=-181-Math.sin(u*Math.PI)*(65+i%5*12)+u*38;
     ctx.globalAlpha=(1-u)*.92;ctx.strokeStyle="#ff8b4e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx-(i%2?-1:1)*9,yy+10);ctx.lineTo(xx,yy);ctx.stroke();
     ctx.fillStyle=i%3?"#ffac58":"#fff2a4";ctx.beginPath();ctx.arc(xx,yy,2.4+i%3,0,Math.PI*2);ctx.fill();
   }
 }
 ctx.restore();
}
function tank6PaintWreck(x,y,angle=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle="#353841";ctx.lineWidth=3;
 ctx.fillStyle="#565367";ctx.beginPath();ctx.moveTo(-29,-6);ctx.lineTo(-15,-22);ctx.lineTo(4,-17);ctx.lineTo(15,-5);ctx.lineTo(33,-8);ctx.lineTo(26,0);ctx.lineTo(-31,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle="#9993a8";ctx.beginPath();ctx.moveTo(-18,-8);ctx.lineTo(-8,-18);ctx.lineTo(3,-14);ctx.stroke();ctx.fillStyle="#8c795a";ctx.fillRect(-27,-6,11,4);ctx.fillStyle="#3c4649";ctx.fillRect(5,-10,10,5);ctx.restore();
}
function tank6PaintRock(r,x,y){
 if(r.wreck){tank6PaintWreck(x,y);return;}
 const s=r.scale??.9;
 if(window.Stage6Scenery?.drawRock)window.Stage6Scenery.drawRock(ctx,x,y,s,r.seed);
 else{ctx.fillStyle="#768883";ctx.beginPath();ctx.moveTo(x-20*s,y);ctx.lineTo(x-15*s,y-18*s);ctx.lineTo(x+5*s,y-24*s);ctx.lineTo(x+21*s,y-10*s);ctx.closePath();ctx.fill();}
 if(r.hot){ctx.save();ctx.strokeStyle="#fb985c";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-8*s,y-5*s);ctx.lineTo(x+2*s,y-16*s);ctx.lineTo(x+10*s,y-9*s);ctx.stroke();ctx.restore();}
}
// Keep the cartoon flying sprites in a scrolling visual formation.
// 120 game pixels covers the widest drawn silhouette (about 100px) plus its margin.
function tank6LayoutAirSprites(sprites,sceneCenter,dt,worldWidth){
 const formation=sprites.filter(s=>s.dead===null),live=formation.slice().sort((a,b)=>a.x-b.x);
 // The crowded artwork splits into rows, at most five sprites per row.
 const rows=Math.max(1,Math.ceil(formation.length/5));
 for(let i=0;i<formation.length;i++){
  const sprite=formation[i],row=i%rows;
  const desiredY=155+(row-(rows-1)/2)*88;
  const previous=sprite.spriteBandY??155;
  sprite.spriteBandY=previous+clamp(desiredY-previous,-dt*.16,dt*.16);
 }
 if(!live.length)return;
 const gap=120,half=(live.length-1)*gap/2;
 const center=clamp(sceneCenter,60+half,worldWidth-60-half);
 const step=dt*.24;
 for(let i=0;i<live.length;i++){
  const s=live[i];
  if(s.homeX===undefined)s.x+=clamp(center-half+i*gap-s.x,-step,step);
 }
 // Resolve overcrowding before drawing; keep the order stable.
 // Off-screen entering sprites are included, so new waves cannot stack up.
 for(let i=1;i<live.length;i++)live[i].x=Math.max(live[i].x,live[i-1].x+gap);
 const over=Math.max(0,live[live.length-1].x-(worldWidth-60));
 if(over)for(const s of live)s.x-=over;
 const under=Math.max(0,60-live[0].x);
 if(under)for(const s of live)s.x+=under;
}
function updateTank6(dt){
 const a=tank6;a.elapsed+=dt;
 a.duck=Math.max(0,a.duck-dt);a.shotWait=Math.max(0,a.shotWait-dt);a.airWait=Math.max(0,a.airWait-dt);a.flash=Math.max(0,a.flash-dt);
 player.inv=Math.max(0,player.inv-dt);player.starTime=Math.max(0,player.starTime-dt);
 updateMusic(dt);spellNotice=Math.max(0,spellNotice-dt);
 const direction=Number(!!keys.arrowright)-Number(!!keys.arrowleft);
 const previousX=player.x;player.vx=direction*5.4;player.x=clamp(player.x+player.vx*dt/16.6667,100,a.bossHp>0?TANK6_LAYOUT.gateX:TANK6_LAYOUT.worldWidth-40);
 // Ordinary game character collision: two solid vehicle silhouettes, no contact damage.
 if(a.bossHp>0){
   const gap=228;
   if(previousX<=a.bossX)player.x=Math.min(player.x,a.bossX-gap);
   else player.x=Math.max(player.x,a.bossX+gap);
   if(player.x===previousX)player.vx=0;
 }
 if(direction)player.facing=direction;
 a.travel+=player.x-previousX;player.y=tank6Pose(player.x).y;player.onGround=true;tank6MoveEnergy(player.x-previousX);if(player.dead)return;updateTank6Ally(dt);tank6RockHazards(dt,previousX);if(player.dead)return;tank6UpdateSupplies(dt);
 const aim=Number(!!keys.arrowup)-Number(!!keys.arrowdown);
 a.angle=clamp(a.angle+aim*dt*.05,0,75);
 if(keys.i&&!a.shotHeld&&a.shotWait===0){tank6NewArc();a.shotWait=TANK6_SHOT_COOLDOWN;}a.shotHeld=!!keys.i;
 for(const c of level.coins)if(!c.taken&&Math.abs(player.x-c.x)<75){c.taken=true;awardScore(2);totalIbo++;voiceEnergy=Math.min(VOICE_ENERGY_MAX,voiceEnergy+5);sfx.coin();}


 if(player.x>=TANK6_LAYOUT.arenaStart)a.started=true;
 // A few authored cosmetic turret poses react to the player's relative height
 // on the cartoon map. This is presentation, not an aiming or fire-control model.
 if(a.bossHp>0){
   const height=player.y-tank6Pose(a.bossX).y;
   const pose=height<-35?.72:height>35?-.13:.28;
   a.enemyArtTilt+=clamp(pose-a.enemyArtTilt,-dt*.0011,dt*.0011);
 }
 if(a.started&&a.bossHp>0){
  tank6BossEncore(a);
  a.enemyClock+=dt;a.droneClock+=dt;
  if(a.enemyClock>=3100){a.enemyClock=0;tank6NewArc(true);}
  if(a.rescue.joined&&a.droneClock>=2200&&a.drones.filter(d=>d.dead===null).length<2){a.droneClock=0;const n=a.nextDrone++,homeX=3540+(n%2)*700,top=-(tank6ViewY(a.zoom))/a.zoom-115;const fromX=n%2?Math.max(homeX+160,cameraX+W/a.zoom+125):homeX;const fromY=n%2?100:Math.min(-115,top);a.drones.push({x:fromX,y:fromY,homeX,fromX,fromY,phase:n*.9,age:0,dead:null,mark:-1400,kind:n%2?"ufo":"wisp",spark:n%4===2,hp:n%2?6:1});}
 }
 for(const d of a.drones){
  if(d.dead!==null)continue;
  d.age+=dt;const entry=clamp(d.age/900,0,1);if(entry<1&&d.homeX!==undefined){const ease=entry*entry*(3-2*entry);d.x=d.fromX+(d.homeX-d.fromX)*ease;d.y=d.fromY+((d.spriteBandY??155)+12*Math.sin(d.age/900+d.phase)-d.fromY)*ease;}else{if(d.homeX!==undefined){d.x=d.homeX;delete d.homeX;}d.y=(d.spriteBandY??155)+12*Math.sin(d.age/900+d.phase);}
  // Scripted, telegraphed arcade hazards occupy fixed arena lanes.
  if(d.age-d.mark>(d.kind==="ufo"?3300:2600)){
    d.mark=d.age;
    const isUfo=d.kind==="ufo";
    if(isUfo){
      // All three existing fantasy light lanes appear on the same animation beat.
      for(const fraction of [.34,.50,.66]){
        const x=clamp(cameraX+W/a.zoom*fraction,30,TANK6_LAYOUT.worldWidth-30);
        a.hazards.push({x,y:groundSurfaceAt(level.platforms,x),artFromX:d.x,drawX:d.x,fromY:d.y+28,drawY:d.y+28,age:0,hit:false,kind:"redDrop"});
      }
    }else if(d.spark){
      // Three pre-authored, glowing arcade danger zones, with separate warning pulses.
      // They are decorative fantasy effects with no player aiming or physical model.
      for(let j=0;j<3;j++){
        const lane=clamp(d.x+(j-1)*38,30,TANK6_LAYOUT.worldWidth-30);
        a.hazards.push({x:lane,y:groundSurfaceAt(level.platforms,lane),fromY:d.y+28,age:-j*150,hit:false,kind:"wisp",spark:true});
      }
    }else a.hazards.push({x:d.x,y:groundSurfaceAt(level.platforms,d.x),artFromX:d.x,drawX:d.x,fromY:d.y+28,drawY:d.y+28,age:0,hit:false,kind:"wisp"});
  }
 }
 updateTank6AirCues(dt);
  for(const d of a.drones)if(d.dead!==null&&!d.wrecked){d.wrecked=true;if(!d.cleanup)tank6MaybeSupply(d.x,d.y);if(a.wrecks.length+a.groundRocks.length<60)a.wrecks.push({x:d.x,y:d.y,startY:d.y,age:0,seed:++a.fxSeed,ufo:d.kind==="ufo"});}
 for(const w of a.wrecks){
   w.age+=dt;const u=clamp(w.age/900,0,1),floor=groundSurfaceAt(level.platforms,w.x);
   w.y=w.startY+(floor-w.startY)*u*u;if(w.ufo&&!w.touched&&intersect({x:w.x-38,y:w.y-25,w:76,h:50},tank6PilotBox())){w.touched=true;tank6Harm();if(player.dead)return;}
   if(u===1){w.done=true;a.groundRocks.push({x:w.x,seed:w.seed,scale:1,wreck:true});a.dust.push({x:w.x,age:0,grey:true});}
 }
 a.wrecks=a.wrecks.filter(w=>!w.done);
 // Cartoon scene composition: when a UFO is on screen, frame the sprite group
 // above the avatar rather than the fixed center of the scrolling background.
 const airArtCenter=a.drones.some(d=>d.dead===null&&d.kind==="ufo")?player.x:cameraX+W/a.zoom*.55;
 tank6LayoutAirSprites(a.drones,airArtCenter,dt,TANK6_LAYOUT.worldWidth);
 a.drones=a.drones.filter(d=>d.dead===null||a.elapsed-d.dead<850);
 for(const h of a.hazards){
   h.age+=dt;
   if(h.kind==="redDrop"){
     // Fixed cartoon obstacle: a telegraphed straight visual lane, not a tracking model.
     const u=clamp((h.age-300)/1650,0,1),fromX=h.artFromX??h.x;
     h.drawX=fromX+(h.x-fromX)*u;h.drawY=h.fromY+(h.y-h.fromY)*u;
     if(h.age>=300&&!h.hit){
       const box={x:h.drawX-9,y:h.drawY-12,w:18,h:24};
       const cue=a.airCues.find(c=>!c.done&&intersect(box,{x:c.x-8,y:c.y-8,w:16,h:16}));
       if(cue){cue.done=true;h.hit=true;tank6Effect(h.drawX,h.drawY,"#c6feff","samHit");}
       else if(!h.supportPending&&intersect(box,tank6PilotBox())){h.hit=true;tank6Harm(8);tank6Effect(h.drawX,h.drawY,"#ffb599");if(player.dead)return;}
       else if(u===1){h.hit=true;tank6Effect(h.x,h.y-10,"#ffb599");}
     }
   }else if(h.age>=950&&!h.hit){h.hit=true;const half=h.spark?16:58;if(intersect({x:h.x-half,y:100,w:half*2,h:h.y-100},tank6PilotBox())){tank6Harm();if(player.dead)return;}tank6Effect(h.x,h.y-25,h.spark?"#ffe393":"#d1a2ff");if(!h.spark)tank6StampTerrain(h.x);}
 }
 a.airCues=a.airCues.filter(c=>!c.done);
 a.hazards=a.hazards.filter(h=>h.kind==="redDrop"?!h.hit&&h.age<2000:h.age<1170);
 for(const s of a.arcs){
  if(s.dead)continue;
  s.age+=dt;const u=clamp(s.age/(s.duration??1250),0,1);
  const q=tank6ArcFrame(s,u),prev=tank6ArcFrame(s,Math.max(0,u-.002));s.x=q.x;s.y=q.y;if(Math.hypot(q.x-prev.x,q.y-prev.y)>.0001)s.artAngle=Math.atan2(q.y-prev.y,q.x-prev.x);
  const box={x:s.x-7,y:s.y-7,w:14,h:14};
  if(s.hostile){if(intersect(box,tank6PilotBox())){tank6Harm();tank6Effect(s.x,s.y,"#ffe4a3","impact");s.dead=true;if(player.dead)return;}}
   else{
   // Ordinary arcade sprite overlap, shared with other game objects.
   const sprite=a.drones.find(d=>d.dead===null&&intersect(box,{x:d.x-35,y:d.y-26,w:70,h:52}));
   if(sprite){tank6DroneDamage(sprite,2,"impact");s.dead=true;}
   else if(a.bossHp>0){const zone=tank6Zones().find(z=>intersect(box,z));if(zone){tank6Damage(zone.damage,s.x,s.y);s.dead=true;}}
 }
  if(!s.dead&&level.platforms.some(p=>intersectsTerrain(box,p))){tank6Effect(s.x,s.y,"#e8d5ae","impact");tank6StampTerrain(s.x);s.dead=true;}
  if(!s.dead&&u===1&&s.x>0&&s.x<WORLD_W){const y=groundSurfaceAt(level.platforms,s.x);tank6Effect(s.x,y,"#e8d5ae","impact");tank6StampTerrain(s.x);s.dead=true;}
  if(s.x<0||s.x>WORLD_W)s.dead=true;
 }
 a.arcs=a.arcs.filter(s=>!s.dead);
 a.effects=a.effects.filter(e=>(e.age+=dt)<((e.type==="big"||e.type==="playerBig")?1450:e.type==="air"?750:480));
 const targetZoom=a.started&&a.bossHp>0?.58:.78;
 a.zoom+=(targetZoom-a.zoom)*Math.min(1,dt*.004);
 const vw=W/a.zoom,focus=a.started&&a.bossHp>0?(player.x+a.bossX)/2:player.x+vw*.16;
 cameraX+=(clamp(focus-vw/2,0,WORLD_W-vw)-cameraX)*Math.min(1,dt*.005);
 // Show both characters if possible; otherwise keep the player sprite in view.
 const cameraMax=Math.max(0,TANK6_LAYOUT.worldWidth-vw),margin=150;
 const minCamera=clamp(player.x-vw+margin,0,cameraMax);
 const maxCamera=clamp(player.x-margin,0,cameraMax);
 cameraX=clamp(cameraX,minCamera,maxCamera);
 if(player.x>level.goalX&&a.bossHp===0&&!player.dead&&!player.clear){player.clear=true;awardScore(10);startTank6Campfire();}
}
function tank6DrawAtmosphere(a){
 const sky=ctx.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,"#263d58");sky.addColorStop(.35,"#617d83");sky.addColorStop(.7,"#b2a78d");sky.addColorStop(1,"#dcae78");
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const sunX=W*.79-cameraX*.012,sunY=179;
 const aura=ctx.createRadialGradient(sunX,sunY,8,sunX,sunY,195);
 aura.addColorStop(0,"#fff1ba72");aura.addColorStop(.31,"#ffc67c36");aura.addColorStop(1,"#ffd8a400");
 ctx.fillStyle=aura;ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#f4d9a3c7";ctx.beginPath();ctx.arc(sunX,sunY,35,0,Math.PI*2);ctx.fill();
 // Layered high clouds, soft warm undersides, gently drifting with camera and time.
 for(let n=0;n<10;n++){
   const x=((n*196+sceneryNoise(n+180)*80-cameraX*(.018+n%3*.008)-a.elapsed*.003)%1550+1550)%1550-245;
   const y=44+n%5*27+sceneryNoise(n+65)*21,span=110+sceneryNoise(n+42)*125;
   const h=17+sceneryNoise(n+48)*18;
   const cloud=ctx.createLinearGradient(0,y-h,0,y+18);cloud.addColorStop(0,"#e5e2d85b");cloud.addColorStop(.38,"#d7d9d360");cloud.addColorStop(1,"#d8c9ad10");
   ctx.fillStyle=cloud;ctx.beginPath();ctx.moveTo(x-span*.12,y+9);
   ctx.bezierCurveTo(x-span*.1,y+2,x,y-7,x+span*.13,y-6);
   ctx.bezierCurveTo(x+span*.18,y-h*.9,x+span*.29,y-h,x+span*.36,y-h*.64);
   ctx.bezierCurveTo(x+span*.43,y-h*1.19,x+span*.55,y-h*.92,x+span*.61,y-h*.45);
   ctx.bezierCurveTo(x+span*.68,y-h*.61,x+span*.77,y-h*.38,x+span*.82,y-2);
   ctx.bezierCurveTo(x+span*.93,y-3,x+span*1.08,y+8,x+span*1.05,y+12);
   ctx.bezierCurveTo(x+span*.8,y+17,x+span*.22,y+15,x-span*.12,y+9);ctx.fill();
 }
 // A distant, atmospheric rocky ridge behind the separate animated volcano.
 for(let layer=0;layer<2;layer++){
   const points=[],base=layer?341:281,left=-80,right=W+80;
   for(let x=left;x<=right;x+=15){
     const q=x+cameraX*(layer?.025:.012),peak=Math.pow(Math.abs(Math.sin(q*.009+layer*1.2)),1.8);
     points.push([x,base-peak*(layer?55:88)-12*Math.sin(q*.024)-6*Math.cos(q*.048)]);
   }
   const ridge=ctx.createLinearGradient(0,160,0,420);ridge.addColorStop(0,layer?"#879795":"#919d9b");ridge.addColorStop(1,layer?"#939b96":"#aba99d");
   ctx.beginPath();ctx.moveTo(left,H);for(const p of points)ctx.lineTo(...p);ctx.lineTo(right,H);ctx.closePath();ctx.fillStyle=ridge;ctx.fill();
   ctx.save();ctx.clip();
   for(let n=2;n<points.length;n+=8){
     const [x,y]=points[n];ctx.fillStyle=layer?"#647a7a22":"#faf0d52c";
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+26,y+46);ctx.lineTo(x+42,y+105);ctx.lineTo(x-22,y+118);ctx.closePath();ctx.fill();
   }
   ctx.restore();
 }
 const mist=ctx.createLinearGradient(0,245,0,390);mist.addColorStop(0,"#e5d1aa00");mist.addColorStop(.7,"#e6d1ad49");mist.addColorStop(1,"#e6d1ad00");ctx.fillStyle=mist;ctx.fillRect(0,245,W,145);
}
function tank6DrawGoal(a){
 const x=level.goalX,y=groundSurfaceAt(level.platforms,x),locked=a.bossHp>0;
 const accent=locked?"#e95970":"#68e4a8",wave=Math.sin(a.elapsed/330)*5;
 ctx.save();ctx.translate(x,y);
 // Large illuminated finish sign, anchored to the actual ground profile.
 ctx.save();ctx.globalAlpha=.75;ctx.shadowColor=accent;ctx.shadowBlur=17;ctx.strokeStyle=accent;ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(25,-136,43,0,Math.PI*2);ctx.stroke();ctx.restore();
 ctx.strokeStyle="#23303a";ctx.lineWidth=3;
 const metal=ctx.createLinearGradient(-8,0,8,0);metal.addColorStop(0,"#725846");metal.addColorStop(.4,"#ffe2a5");metal.addColorStop(.8,"#a08257");metal.addColorStop(1,"#4d484c");
 ctx.fillStyle="#293a3e";ctx.beginPath();ctx.moveTo(-28,0);ctx.lineTo(-19,-15);ctx.lineTo(19,-15);ctx.lineTo(28,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#e3c28e";ctx.fillRect(-18,-13,36,4);ctx.fillStyle=metal;ctx.fillRect(-5,-202,10,189);ctx.strokeRect(-5,-202,10,189);
 ctx.fillStyle="#fff0bc";ctx.beginPath();ctx.arc(0,-207,8,0,Math.PI*2);ctx.fill();ctx.stroke();
 const cloth=ctx.createLinearGradient(7,-194,106,-135);cloth.addColorStop(0,"#fff2ce");cloth.addColorStop(.18,accent);cloth.addColorStop(.72,locked?"#a52d50":"#237f66");cloth.addColorStop(1,"#263a42");
 ctx.fillStyle=cloth;ctx.strokeStyle="#202b39";ctx.lineWidth=3.5;
 ctx.beginPath();ctx.moveTo(7,-196);ctx.bezierCurveTo(34,-209,66,-185+wave,103,-196+wave);
 ctx.lineTo(83,-166+wave);ctx.lineTo(104,-138+wave);ctx.bezierCurveTo(70,-128+wave,39,-153,7,-139);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.save();ctx.clip();ctx.strokeStyle="#fff4d7b0";ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(10,-191);ctx.bezierCurveTo(36,-203,65,-180+wave,100,-191+wave);ctx.stroke();
 ctx.beginPath();ctx.moveTo(10,-144);ctx.bezierCurveTo(35,-155,66,-130+wave,100,-143+wave);ctx.stroke();
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 21px RushDisplay, sans-serif";ctx.strokeStyle="#23303a";ctx.lineWidth=5;ctx.strokeText("GOAL",48,-166+wave*.35);ctx.fillStyle="#fff6de";ctx.fillText("GOAL",48,-166+wave*.35);ctx.restore();
 ctx.fillStyle="#243239";ctx.strokeStyle=accent;ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(-44,-73,88,28,7);ctx.fill();ctx.stroke();
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 17px RushText,sans-serif";ctx.fillStyle=accent;ctx.fillText(locked?"LOCKED":"OPEN",0,-59);
 ctx.restore();
}
// Shared vertical projection for the Stage 6 scene and off-screen sprite entrances.
function tank6ViewY(zoom,touch=isTouchInterface()){return H*(1-zoom)-(touch?120:0);}
function renderTank6(){
 const a=tank6,zoom=a.zoom,vy=tank6ViewY(zoom);
 tank6DrawAtmosphere(a);tank6DrawVolcano(a);
 ctx.save();ctx.translate(-cameraX*zoom,vy);ctx.scale(zoom,zoom);
 const view=W/zoom;
 // Layered, smoothly sampled distant hills; different scroll rates create depth.
 const layers=[
   {base:242,amp:36,freq:.004,shift:.72,phase:1.8,light:"#a6b5aa",deep:"#a6afa0",fog:.55},
   {base:282,amp:48,freq:.0058,shift:.48,phase:4.3,light:"#7e9b8f",deep:"#82998b",fog:.32},
   {base:335,amp:38,freq:.007,shift:.22,phase:2.1,light:"#426e60",deep:"#344f50",fog:.12}
 ];
 for(const [n,m] of layers.entries()){
   const height=x=>{const q=x-cameraX*m.shift;return m.base+Math.sin(q*m.freq+m.phase)*m.amp+Math.sin(q*m.freq*2.1+.9)*m.amp*.27+Math.cos(q*m.freq*.45+2)*m.amp*.31};
   const left=Math.floor(cameraX/25)*25-75,right=cameraX+view+100;
   const ridge=ctx.createLinearGradient(0,m.base-90,0,780);ridge.addColorStop(0,m.light);ridge.addColorStop(1,m.deep);
   ctx.beginPath();ctx.moveTo(left,900);ctx.lineTo(left,height(left));
   for(let x=left+25;x<=right;x+=25)ctx.lineTo(x,height(x));
   ctx.lineTo(right,900);ctx.closePath();ctx.fillStyle=ridge;ctx.fill();
   // Fog affects only this distance layer, concentrated in the valleys.
   ctx.save();ctx.clip();
   const haze=ctx.createLinearGradient(0,m.base-35,0,m.base+170);
   haze.addColorStop(0,"rgba(228,220,197,0)");
   haze.addColorStop(.62,"rgba(228,220,197,"+m.fog+")");
   haze.addColorStop(1,"rgba(228,220,197,"+(m.fog*.85)+")");
   ctx.fillStyle=haze;ctx.fillRect(left,m.base-35,right-left,210);ctx.restore();
   if(n===2){
     const shift=cameraX*m.shift;
     for(let cell=Math.floor((cameraX-shift)/23)-4;cell<(right-shift)/23+3;cell++){
       const q=cell*23+sceneryNoise(cell+615)*14,x=q+shift,yy=height(x)+5;
       const h=9+sceneryNoise(cell*7+63)*26,w=h*(.26+sceneryNoise(cell+35)*.11);
       ctx.fillStyle="#3c6157";ctx.fillRect(x-1,yy-h*.3,2,h*.4);
       ctx.beginPath();ctx.moveTo(x,yy-h);ctx.lineTo(x-w*.78,yy-h*.46);ctx.lineTo(x-w*.44,yy-h*.46);ctx.lineTo(x-w,yy+h*.05);ctx.lineTo(x+w,yy+h*.05);ctx.lineTo(x+w*.42,yy-h*.46);ctx.lineTo(x+w*.75,yy-h*.46);ctx.closePath();ctx.fill();
       ctx.fillStyle="#74908035";ctx.beginPath();ctx.moveTo(x,yy-h);ctx.lineTo(x-w*.66,yy-h*.42);ctx.lineTo(x,yy-h*.27);ctx.closePath();ctx.fill();
     }
   }
 }
 const inView=x=>x>cameraX-180&&x<cameraX+view+180;
 for(const [i,x] of TANK6_LAYOUT.scenery.trees.entries())if(inView(x)){
   const y=groundSurfaceAt(level.platforms,x),s=.64+(i%3)*.16;
   if(window.Stage6Scenery?.drawTree)window.Stage6Scenery.drawTree(ctx,x,y,s,17+i*23);
   else drawSceneryTree(x,y,s,17+i*23,5,a.elapsed/1000);
 }
 for(const p of level.platforms){
  if(p.x+p.w<cameraX||p.x>cameraX+view)continue;
  if(p.profile){ctx.beginPath();ctx.moveTo(...p.profile[0]);for(const xy of p.profile.slice(1))ctx.lineTo(...xy);ctx.lineTo(p.x+p.w,1200);ctx.lineTo(p.x,1200);ctx.closePath();const g=ctx.createLinearGradient(0,330,0,740);g.addColorStop(0,"#7d916a");g.addColorStop(.38,"#536b55");g.addColorStop(1,"#253b39");ctx.fillStyle=g;ctx.fill();ctx.save();ctx.clip();
    for(let x=Math.floor(cameraX/42)*42;x<cameraX+view;x+=42){
      const y=groundSurfaceAt(level.platforms,x)+17+sceneryNoise(x*3)*25;
      ctx.fillStyle="#c5b18a24";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+15,y-4);ctx.lineTo(x+28,y+2);ctx.lineTo(x+12,y+5);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#53625155";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+3,y+27);ctx.lineTo(x+30,y+24);ctx.stroke();
    }
    ctx.restore();ctx.beginPath();ctx.moveTo(...p.profile[0]);for(const xy of p.profile.slice(1))ctx.lineTo(...xy);ctx.strokeStyle="#a5d29a";ctx.lineWidth=8;ctx.stroke();
    if(p.base){for(let i=1;i<p.profile.length;i++){
      const [x,y]=p.profile[i],before=p.base[i][1];if(y-before<.7&&p.profile[i-1][1]-p.base[i-1][1]<.7)continue;
      const [px,py]=p.profile[i-1];ctx.strokeStyle="#765d49";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke();
    }}
  }
  else{ctx.fillStyle="#819c9c";ctx.fillRect(p.x,p.y,p.w,p.h);ctx.strokeStyle="#d2e2cc";ctx.lineWidth=3;ctx.strokeRect(p.x,p.y,p.w,p.h);}
 }
  for(const x of a.soilPatches)if(inView(x)){ctx.fillStyle="#92959a";ctx.beginPath();ctx.moveTo(x-22,groundSurfaceAt(level.platforms,x-22));ctx.lineTo(x,groundSurfaceAt(level.platforms,x)-1);ctx.lineTo(x+22,groundSurfaceAt(level.platforms,x+22));ctx.lineTo(x+17,groundSurfaceAt(level.platforms,x+17)+5);ctx.lineTo(x-17,groundSurfaceAt(level.platforms,x-17)+5);ctx.closePath();ctx.fill();}
 for(const r of a.groundRocks)if(inView(r.x))tank6PaintRock(r,r.x,groundSurfaceAt(level.platforms,r.x));
  for(const w of a.wrecks)if(inView(w.x)){
   if(w.ufo&&window.MiaUFO){
     ctx.save();for(let i=1;i<=5;i++){ctx.fillStyle=i<3?"#ed9d5b":"#5e536966";ctx.beginPath();ctx.arc(w.x+8*Math.sin(i+w.age*.02),w.y-i*10,4+i,0,Math.PI*2);ctx.fill();}ctx.restore();
     window.MiaUFO.art(ctx,w.x,w.y-14,a.elapsed/1000,Math.sin(w.age/210)*.65,0,true,.85);
   }else tank6PaintWreck(w.x,w.y,Math.sin(w.age/180)*.9);
 }
 for(const r of a.fallingRocks)if(inView(r.x)){
   const y=groundSurfaceAt(level.platforms,r.x);
   ctx.save();ctx.strokeStyle="#ffb45e";ctx.globalAlpha=.65;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(r.x,y-2,22,5,0,0,Math.PI*2);ctx.stroke();ctx.restore();
   if(r.age>=r.delay){ctx.save();ctx.strokeStyle="#e7975944";ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(r.x,r.y-50);ctx.lineTo(r.x,r.y);ctx.stroke();ctx.restore();tank6PaintRock({...r,hot:!r.harmless},r.x,r.y+12);}
 }
 for(const d of a.dust)if(inView(d.x)){const u=d.age/650,y=groundSurfaceAt(level.platforms,d.x);ctx.save();ctx.globalAlpha=1-u;ctx.fillStyle=d.grey?"#92959a":d.hot?"#db9675":"#bda380";for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(d.x+(i-3)*14*u,y-8-Math.sin(u*Math.PI)*(10+i%3*7),3+u*4,0,Math.PI*2);ctx.fill();}ctx.restore();}
 for(let x=Math.floor(cameraX/75)*75;x<cameraX+view;x+=75){if(window.Stage6Scenery?.drawGrass)window.Stage6Scenery.drawGrass(ctx,x,groundSurfaceAt(level.platforms,x),.55,x);}
 for(const c of level.coins)if(!c.taken){ctx.fillStyle="#ffda90";ctx.beginPath();ctx.ellipse(c.x,c.y,11,7,.2,0,Math.PI*2);ctx.fill();}
 for(const p of a.supplies)if(inView(p.x))tank6DrawSupply(p);

 if(inView(level.goalX))tank6DrawGoal(a);
 if(a.bossHp>0){ctx.strokeStyle="#ff8291";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(level.bossGate,455);ctx.lineTo(level.bossGate,290);ctx.stroke();}
 if(a.bossHp>0){
 const pose=tank6Pose(a.bossX);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.pitch);window.IboTankMia?.drawTank(ctx,0,0,{scale:TANK6_SCALE,facing:-1,showPilot:false,angle:a.enemyArtTilt,coreColor:tank6CoreColor(a.bossHp)});
 ctx.restore();
 }
  for(const d of a.drones){
   if(d.kind==="ufo"&&window.MiaUFO){
     if(d.dead===null){
       ctx.save();if((d.flashUntil??0)>a.elapsed)ctx.globalAlpha=.65;
       window.MiaUFO.art(ctx,d.x,d.y,a.elapsed/1000,.06*Math.sin(d.age/360),clamp((d.age-d.mark-2600)/700,0,1),false,.85);ctx.restore();
       const hp=d.hp??6;ctx.fillStyle="#202433";ctx.fillRect(d.x-28,d.y-45,56,5);ctx.fillStyle=hp>3?"#80e3ad":hp>1?"#f9d36d":"#ff6268";ctx.fillRect(d.x-28,d.y-45,56*hp/6,5);
     }
   }
   else {window.IboDroneMia?.draw(ctx,d.x,d.y,{time:a.elapsed/1000,phase:d.phase,scale:.85,facing:-1,hover:false,destroyedFor:d.dead===null?null:(a.elapsed-d.dead)/1000});
     if(d.spark&&d.dead===null){ctx.save();ctx.strokeStyle="#382437";ctx.fillStyle="#ffbc50";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(d.x-27,d.y+5,54,9,4);ctx.fill();ctx.stroke();for(const dx of [-15,0,15]){ctx.fillStyle="#fff5b8";ctx.beginPath();ctx.arc(d.x+dx,d.y+9,2.6,0,Math.PI*2);ctx.fill();}ctx.restore();}
   }
 }
  for(const h of a.hazards)if(!h.hit&&h.age>=0){
   if(h.kind==="redDrop"){
     if(h.age<300){ctx.save();ctx.strokeStyle="#ff9e85";ctx.lineWidth=2;ctx.setLineDash([6,8]);ctx.beginPath();ctx.moveTo(h.artFromX??h.x,h.fromY);ctx.lineTo(h.x,h.y);ctx.stroke();ctx.restore();}
     else window.MiaUFO?.missile(ctx,{x:h.drawX??h.x,y:h.drawY,vx:Math.sign(h.x-(h.artFromX??h.x))*.45,vy:1},a.elapsed/1000);
     continue;
   }
   if(h.spark){
     ctx.save();ctx.strokeStyle="#ffd76c";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(h.x,h.y-3,16,5,0,0,Math.PI*2);ctx.stroke();
     const u=clamp((h.age-250)/700,0,1),py=h.fromY+(h.y-h.fromY)*u;
     ctx.shadowColor="#ffba33";ctx.shadowBlur=8;ctx.fillStyle="#ffe58c";
     for(let k=0;k<3;k++){const y=py-14*k;if(y>=h.fromY){ctx.beginPath();ctx.ellipse(h.x,y,4,7,0,0,Math.PI*2);ctx.fill();}}
     ctx.restore();continue;
   }
   // Animated purple cartoon droplet in its pre-scripted vertical lane.
   ctx.strokeStyle="#f9c2ff";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(h.x,h.y-3,58,9,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffd6ff44";ctx.fill();
   const u=clamp((h.age-250)/700,0,1),y=(h.fromY??155)+(h.y-(h.fromY??155))*u;
   ctx.save();ctx.fillStyle="#e3a5ff";ctx.shadowColor="#d88bff";ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(h.x,y,8,13,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#fff0ff";ctx.beginPath();ctx.ellipse(h.x-2,y-3,3,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 for(const c of a.airCues){if(window.IboStage6FXMia)window.IboStage6FXMia.drawSAM(ctx,c.x,c.y,{angle:c.angle,scale:.65,time:a.elapsed/1000,trail:true});}
 for(const s of a.arcs){const art=s;if(window.IboStage6FXMia)window.IboStage6FXMia.drawShell(ctx,art.x,art.y,{angle:art.artAngle||0,scale:.65,time:a.elapsed/1000,enemy:s.hostile,trail:true});else{ctx.fillStyle=s.hostile?"#f4a1f3":"#ffe7a6";ctx.beginPath();ctx.arc(art.x,art.y,8,0,Math.PI*2);ctx.fill();}}
 drawTank6AllyWorld(a);drawTank6AllyLaunch(a);if(!player.dead){ctx.save();if(player.inv>0&&Math.floor(player.inv/100)%2)ctx.globalAlpha=.5;const pose=tank6Pose(player.x);ctx.translate(pose.x,pose.y);ctx.rotate(pose.pitch);drawBojigenTank(ctx,0,0,{scale:TANK6_SCALE,facing:player.facing,angle:-a.angle,phase:a.travel,atlas,pilot:true,duck:a.duck>0,flashAge:a.shotWait>0?(TANK6_SHOT_COOLDOWN-a.shotWait)/1000:null});ctx.restore();}
 for(const e of a.effects){const fx=window.IboStage6FXMia;
   if(fx&&(e.type==="big"||e.type==="playerBig")){fx.drawVehicleExplosion(ctx,e.x,e.y,e.age/1000,{scale:1.2,seed:e.seed,armor:e.type==="playerBig"?"green":"purple"});continue;}
   if(fx&&e.type!=="air"){fx.drawImpact(ctx,e.x,e.y,e.age/1000,{scale:e.type==="impact"?1.35:.8,seed:e.seed,kind:e.type==="samHit"?"sam":"shell"});continue;}
   const u=clamp(e.age/750,0,1);ctx.save();ctx.globalAlpha=1-u;ctx.strokeStyle=e.color;ctx.lineWidth=4;ctx.beginPath();ctx.arc(e.x,e.y,150*u+4,0,Math.PI*2);ctx.stroke();
   if(fx&&e.type==="air")fx.drawSAM(ctx,e.x,e.y-140*u,{angle:-Math.PI/2,scale:.65,time:a.elapsed/1000,trail:true});ctx.restore();
 }
 ctx.restore();
 const touchHud=isTouchInterface();
 // Keep the mobile sky clear: the center-bottom gap between physical-size touch controls is reserved for status.
 ctx.save();if(touchHud)ctx.translate(257,409);
 hudPanel(13,12,420,101,"#82e3b6");ctx.fillStyle="#f4fff8";ctx.font="14px RushText,sans-serif";ctx.fillText("ENERGY  "+Math.ceil(a.energy)+" / 100",25,33);
 ctx.fillStyle="#263943";ctx.fillRect(25,40,393,12);ctx.fillStyle=a.energy>50?"#72e5b1":a.energy>20?"#ffd15c":"#ff5960";ctx.fillRect(25,40,393*a.energy/100,12);
 ctx.fillText("SCORE "+totalScore+"  |  IBO-06     "+Math.round(a.angle)+"°",25,67);
 // Both player cooldown gauges belong with the player's ENERGY, not enemy HP.
 for(const [label,wait,max,x,barX] of [["SHOT",a.shotWait,TANK6_SHOT_COOLDOWN,25,78],["SAM",a.airWait,TANK6_SAM_COOLDOWN,221,265]]){
   const charge=clamp(1-wait/max,0,1),w=130;
   ctx.fillStyle="#d9e8ff";ctx.font="14px RushText,sans-serif";ctx.fillText(label,x,94);
   ctx.fillStyle="#302a46";ctx.fillRect(barX,81,w,14);
   ctx.fillStyle=charge>=1?"#83efac":"#ff243e";ctx.fillRect(barX,81,w*charge,14);
   ctx.strokeStyle="#bea9d9";ctx.lineWidth=1;ctx.strokeRect(barX,81,w,14);
 }
 ctx.restore();
 if(touchHud){
   hudPanel(270,380,420,38,"#c8a2ff");ctx.font="14px RushText,sans-serif";ctx.fillStyle="#eef0ff";
   ctx.fillText("STAGE 06  "+themes[stageIndex].name,282,397);ctx.fillText("ENEMY "+a.bossHp+" / 100",548,397);
   ctx.fillStyle="#4c3a62";ctx.fillRect(282,403,396,8);ctx.fillStyle=tank6CoreColor(a.bossHp);ctx.fillRect(282,403,396*a.bossHp/100,8);
 }else{
   hudPanel(646,12,301,60,"#c8a2ff");ctx.font="14px RushText,sans-serif";ctx.fillStyle="#eef0ff";
   ctx.fillText("STAGE 06  "+themes[stageIndex].name,658,28);ctx.fillText("ENEMY "+a.bossHp+" / 100",658,44);
   ctx.fillStyle="#4c3a62";ctx.fillRect(658,50,277,11);ctx.fillStyle=tank6CoreColor(a.bossHp);ctx.fillRect(658,50,277*a.bossHp/100,11);
 }
 drawTank6AllyOverlay(a,vy);
}
