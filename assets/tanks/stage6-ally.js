/* Stage 6 cartoon companion event. Uses a scripted arcade support bonus, not a
   real flight or guidance model. All animation coordinates are game pixels. */
function resetTank6Ally(a){
 a.rescue={startedAt:null,reinforcedAt:null,calledAt:null,voiceEndAt:null,joinedAt:null,joined:false};
 a.ally=null;
 a.bossEncore=false;
}
// Scripted enemy sprite waves for the staged rescue cut-in. All positions
// are fixed screen-art slots; no actual drone behavior or flight model.
function tank6RescueWave(a,count,offset=0,leftEntry=false){
 const top=-(tank6ViewY(a.zoom))/a.zoom-115,view=W/a.zoom;
 for(let i=0;i<count;i++){
   const homeX=clamp(cameraX+view*(leftEntry ? .10+.40*(i+.5)/count : .25+.58*(i+.5)/count),90,TANK6_LAYOUT.worldWidth-90);
   const fromX=leftEntry?cameraX-125-i*75:homeX;
   const fromY=leftEntry?100+i*18:Math.min(-115,top)-((i+offset)%5)*28,kind=(i+offset)%2?"ufo":"wisp";
   a.drones.push({x:fromX,y:fromY,homeX,fromX,fromY,phase:(i+offset)*.9,age:0,dead:null,mark:-500,kind,spark:kind==="wisp"&&i===Math.min(count-1,2-offset%2),hp:kind==="ufo"?6:1});
 }
}
// One-shot second-half game event. Reusing the existing sprite entrance animation.
function tank6BossEncore(a){
 if(a.bossEncore||!a.started||a.bossHp<=0||a.bossHp>50)return;
 a.bossEncore=true;
 if(!stage6TouchAssist())tank6RescueWave(a,2,20,true);
}
function updateTank6Ally(dt){
 const a=tank6,r=a.rescue;if(!r||player.dead)return;
 if(r.startedAt===null&&player.x>=1150){
   r.startedAt=a.elapsed;a.frontWave=true;tank6RescueWave(a,5,0);
 }
 if(r.startedAt===null)return;
 if(r.reinforcedAt===null&&a.elapsed-r.startedAt>=1000){
   tank6RescueWave(a,5,5);r.reinforcedAt=a.elapsed;
 }
 if(r.reinforcedAt!==null&&r.calledAt===null&&a.elapsed-r.reinforcedAt>=2000){
   r.calledAt=a.elapsed;sfx.helpCall?.();
 }
 // Use the actual media end when available. The known clip duration is a
 // fail-safe for unsupported or muted playback; a broken stream cannot stall play.
 if(r.calledAt!==null&&r.voiceEndAt===null&&a.elapsed-r.calledAt>=2700&&
    (!RushSound.isHelpCallPlaying?.()||a.elapsed-r.calledAt>=8000)){
   r.voiceEndAt=a.elapsed;
 }
 if(!r.joined&&r.voiceEndAt!==null&&a.elapsed-r.voiceEndAt>=5000){
   r.joined=true;r.joinedAt=a.elapsed;
   if(a.drones.filter(d=>d.dead===null).length<10)tank6RescueWave(a,3,10);
   a.ally={x:cameraX-75,facing:1,distance:0,moving:true,pose:"run",joinedAt:a.elapsed,nextSupport:a.elapsed+2000,showUntil:0};
   RushSound.setStage6Ally?.(true);
 }
 const k=a.ally;if(!k)return;
 const desired=clamp(player.x-player.facing*155,35,TANK6_LAYOUT.worldWidth-35);
 const gap=desired-k.x,step=clamp(gap,-dt*.46,dt*.46);
 if(Math.abs(gap)>12&&a.elapsed>=k.showUntil){k.x+=step;k.facing=Math.sign(step)||k.facing;k.distance+=Math.abs(step);k.moving=true;}
 else{k.moving=false;k.facing=player.facing;}
 k.pose=k.moving?"run":"idle";
 // A fixed, occasional game bonus removes one currently visible airborne obstacle.
 // The visual action is an authored sprite pose; there is no flight/aiming calculation.
 if(a.elapsed>=k.nextSupport){
   const left=cameraX,right=cameraX+W/a.zoom;
   const visible=o=>o.x>=left&&o.x<=right&&o.y>-200&&o.y<groundSurfaceAt(level.platforms,o.x)-35;
   // Only living flying enemy game characters are eligible for this bonus.
   // Never trigger on scenery, loose rocks, wrecks or lingering obstacle art.
   const enemy=a.drones.find(o=>o.dead===null&&(o.kind==="wisp"||o.kind==="ufo")&&visible(o));
   if(enemy){
     k.nextSupport=a.elapsed+stage6SupportInterval();k.showUntil=a.elapsed+520;k.launchAt=a.elapsed+260;k.effectAt=a.elapsed+720;k.launchArt=null;k.effect={kind:"wisp",sprite:enemy};
   }
 }
 if(k.effect&&(k.effect.sprite.dead!==null||!a.drones.includes(k.effect.sprite))){k.effect=null;k.launchArt=null;k.showUntil=0;}
 if(k.effect&&a.elapsed>=k.launchAt&&!k.launchArt){const foot=groundSurfaceAt(level.platforms,k.x),art=window.KirejitchManpadMia?.muzzle(k.x,foot,{scale:.86,facing:k.facing,mode:"fire",fireAge:0,time:a.elapsed/1000});k.launchArt={x:art?.x??k.x,y:art?.y??foot-30,facing:k.facing,angle:art?.angle??-1.05,at:a.elapsed};sfx.shot();}
 if(k.effect&&a.elapsed>=k.effectAt){
   const e=k.effect,o=e.sprite;k.effect=null;k.launchArt=null;
   if(e.kind==="wisp"&&o.dead===null){tank6DroneDamage(o,3);}
 }
 if(k.showUntil>a.elapsed)k.pose=k.showUntil-a.elapsed>260?"aim":"fire";
}
function drawTank6AllyWorld(a){
 const k=a.ally;if(!k)return;
 const y=groundSurfaceAt(level.platforms,k.x),fireAge=clamp((a.elapsed-(k.showUntil-260))/1000,0,.3);
 window.KirejitchManpadMia?.draw(ctx,k.x,y,{scale:.86,facing:k.facing,mode:k.pose,fireAge,distance:k.distance/.86,time:a.elapsed/1000});
 // Short celebratory animation layered above the ally, independent of game hits.
 if(k.pose==="fire"){const u=clamp(fireAge/.26,0,1);ctx.save();ctx.globalAlpha=1-u;ctx.strokeStyle="#d4fff4";ctx.lineWidth=4;ctx.beginPath();ctx.arc(k.x,y-95-100*u,8+22*u,0,Math.PI*2);ctx.stroke();ctx.restore();}
}
// Decorative sprite-to-sprite transition. Endpoints are canvas artwork positions.
// The separate timed arcade bonus does not use the drawing for collision or guidance.
function drawTank6AllyLaunch(a){
 const k=a.ally,art=k?.launchArt,e=k?.effect;if(!art||!e)return;
 const u=clamp((a.elapsed-art.at)/Math.max(1,k.effectAt-art.at),0,1);
 const end=e.kind==="redDrop"?{x:e.sprite.x,y:e.sprite.drawY}:e.sprite,top=Math.min(art.y,end.y)-42;
 const x=art.x+(end.x-art.x)*u,y=(1-u)*(1-u)*art.y+2*(1-u)*u*top+u*u*end.y;
 const direction=Math.atan2(2*(1-u)*(top-art.y)+2*u*(end.y-top),end.x-art.x);
 ctx.save();ctx.globalAlpha=.98;ctx.shadowColor="#a8fff0";ctx.shadowBlur=10;
 window.IboStage6FXMia?.drawSAM(ctx,x,y,{angle:u<.05?art.angle:direction,scale:1.0,time:a.elapsed/1000,trail:true});ctx.restore();
}
function drawTank6AllyOverlay(a,vy){
 const r=a.rescue;if(!r||r.calledAt===null)return;
 const elapsed=a.elapsed-r.calledAt;
 ctx.save();ctx.font="bold 22px RushText,sans-serif";ctx.textAlign="center";ctx.lineJoin="round";
 if(elapsed<2700){
   const x=clamp((player.x-cameraX)*a.zoom,175,W-175),y=clamp(vy+(player.y-145)*a.zoom,128,H-80);
   ctx.strokeStyle="#1e2930";ctx.lineWidth=6;ctx.strokeText("たすけて、ぼじぼじしちゃう",x,y);ctx.fillStyle="#ffffff";ctx.fillText("たすけて、ぼじぼじしちゃう",x,y);
 }
 if(r.joinedAt!==null&&a.elapsed-r.joinedAt<4000){
   const u=clamp((a.elapsed-r.joinedAt)/4000,0,1),x=W+125-(W+250)*u,y=143;
   ctx.fillStyle="#172930dc";ctx.fillRect(0,115,W,39);ctx.fillStyle="#b6ffe0";ctx.fillText("ＯＫ、いぼじっち！",x,y);
 }
 ctx.restore();
}