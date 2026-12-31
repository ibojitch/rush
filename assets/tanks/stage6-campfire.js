/* Stage 6 ending vignette. Canvas only: existing night landscape and character
 * sprites, original animated campfire, timed dialogue. No video asset. */
const TANK6_CAMPFIRE_FADE=850;
const TANK6_CAMPFIRE_LINES=[
 {who:"いぼじっち",text:["どうしてたすけてくれたの？"],ms:6000},
 {who:"きれじっち",text:["……呼ばれたから……"],ms:5200},
 {who:"いぼじっち",text:["なんでいままで僕の敵だったの？"],ms:6400},
 {who:"きれじっち",text:["……紫でいぼいぼ、きもい……"],ms:6000},
 {who:"いぼじっち",text:["…。言うよね…。","でも、たすけてくれたんだから、","仲間になってくれる？"],ms:11600},
 {who:"きれじっち",text:["……いいよ……"],ms:5000},
 {who:"いぼじっち",text:["やったー！ぼくといっしょに ぼじろう！"],ms:6800,joy:true},
 {who:"きれじっち",text:["……。"],ms:4000}
];
const TANK6_CAMPFIRE_DIALOG_MS=TANK6_CAMPFIRE_LINES.reduce((n,l)=>n+l.ms,0);
const TANK6_CAMPFIRE_TOTAL=TANK6_CAMPFIRE_DIALOG_MS+2*TANK6_CAMPFIRE_FADE;
function startTank6Campfire(){
 if(!tank6On()||tank6.campfire)return;
 tank6.campfire={age:0,finished:false};setMode("campfire");
}
function advanceTank6Campfire(dt){
 const c=tank6?.campfire;if(!c||c.finished||mode!=="campfire")return;
 c.age=Math.min(TANK6_CAMPFIRE_TOTAL,c.age+dt);
 if(c.age>=TANK6_CAMPFIRE_TOTAL){c.finished=true;sfx.clear();setMode("clear");}
}
function skipTank6CampfireLine(){
 const c=tank6?.campfire;if(mode!=="campfire"||!c||c.finished)return;
 if(c.age<TANK6_CAMPFIRE_FADE){c.age=TANK6_CAMPFIRE_FADE;return;}
 let boundary=TANK6_CAMPFIRE_FADE;
 for(const line of TANK6_CAMPFIRE_LINES){
   boundary+=line.ms;
   if(c.age<boundary){c.age=boundary;return;}
 }
 // The final fade is not skipped, and the clear dialog gets its own guard.
}
function tank6CampfireLineInfo(age){
 let t=age-TANK6_CAMPFIRE_FADE;
 if(t<0||t>=TANK6_CAMPFIRE_DIALOG_MS)return null;
 for(const line of TANK6_CAMPFIRE_LINES){if(t<line.ms)return {line,elapsed:t};t-=line.ms;}
 return null;
}
function tank6CampfireLine(age){return tank6CampfireLineInfo(age)?.line??null;}
function tank6CampfireJoy(elapsed){
 // Four cheerful hops; then settle before Kire's deadpan response.
 if(elapsed<0||elapsed>=2800)return 0;
 return 32*Math.abs(Math.sin(Math.PI*elapsed/700));
}
function drawTank6CampfireArt(x,y,t){
 ctx.save();ctx.translate(x,y);
 const pulse=.9+.1*Math.sin(t*7.7);
 const glow=ctx.createRadialGradient(0,-36,6,0,-36,225*pulse);
 glow.addColorStop(0,"#ffb65e88");glow.addColorStop(.30,"#ff943c45");glow.addColorStop(1,"#ff812000");
 ctx.fillStyle=glow;ctx.fillRect(-240,-275,480,300);
 // Stone ring and crossed charred logs.
 ctx.fillStyle="#ffb35b28";ctx.beginPath();ctx.ellipse(0,5,102,20,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ctx.fillStyle=i%2?"#626068":"#858085";ctx.strokeStyle="#282e37";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(Math.cos(a)*53,Math.sin(a)*12,13,7,a,0,Math.PI*2);ctx.fill();ctx.stroke();}
 for(const ang of [-.4,.34]){ctx.save();ctx.rotate(ang);ctx.fillStyle="#65442f";ctx.strokeStyle="#28202a";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-46,-9,91,18,6);ctx.fill();ctx.stroke();ctx.strokeStyle="#a76a44";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-35,-3);ctx.lineTo(29,-2);ctx.stroke();ctx.restore();}
 const hot=ctx.createRadialGradient(0,-7,2,0,-7,35);hot.addColorStop(0,"#fff4a4");hot.addColorStop(.5,"#ff672e");hot.addColorStop(1,"#d82e1800");ctx.fillStyle=hot;ctx.beginPath();ctx.ellipse(0,-7,37,13,0,0,Math.PI*2);ctx.fill();
 // Curved, independently flickering flame tongues and luminous center.
 for(let n=0;n<5;n++){
   const xx=(n-2)*12,tipX=xx+Math.sin(t*5+n*1.9)*13,top=-54-(n===2?30:0)-12*Math.sin(t*7+n);
   const g=ctx.createLinearGradient(0,0,0,top);g.addColorStop(0,"#ffffbd");g.addColorStop(.28,"#ffd345");g.addColorStop(.77,"#ff7a32");g.addColorStop(1,"#e34d27b0");
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(xx-16,-3);ctx.bezierCurveTo(xx-24,-26,tipX-10,top+14,tipX,top);
   ctx.bezierCurveTo(tipX+5,top+21,xx+20,-30,xx+14,-3);ctx.closePath();ctx.fill();
 }
 ctx.fillStyle="#fff6b4";ctx.beginPath();ctx.moveTo(-12,-4);ctx.quadraticCurveTo(-18,-22,Math.sin(t*9)*4,-44);ctx.quadraticCurveTo(14,-20,11,-4);ctx.closePath();ctx.fill();
 for(let i=0;i<15;i++){const u=(t*.62+i*.173)%1,px=Math.sin(i*2.7+u*4.3)*(9+u*48),py=-18-u*132;ctx.globalAlpha=(1-u)*.84;ctx.fillStyle=i%3?"#ffce71":"#fff4b9";ctx.beginPath();ctx.arc(px,py,1.2+(i%3)*.55,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function drawTank6CampfireCharacter(x,y,enemy,t,hop=0){
 const frame=SPRITE_TILES[enemy?1:0][Math.floor(t*1.7)%2],h=174,w=h*frame.w/frame.h;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle="#090c175f";ctx.beginPath();ctx.ellipse(0,2,48,9,0,0,Math.PI*2);ctx.fill();
 ctx.translate(0,-hop);
 // Native idle sprites face one another, at identical apparent height.
 if(atlasReady){ctx.filter="brightness(.87) sepia(.12) saturate(1.08)";ctx.drawImage(atlas,frame.x,frame.y,frame.w,frame.h,-w/2,-h,w,h);ctx.filter="none";}
 else{ctx.fillStyle=enemy?"#c7a268":"#b673ff";ctx.fillRect(-35,-h,70,h);}
 ctx.restore();
}
function renderTank6Campfire(){
 const c=tank6.campfire,age=c.age,t=age/1000;
 // Reuse the existing '星あかりの森' night backdrop. Temporary render-only
 // palette selection does not change the active stage, map, HP or audio.
 const savedStage=stageIndex,savedCamera=cameraX;
 try{stageIndex=2;cameraX=580;drawBackground();}finally{stageIndex=savedStage;cameraX=savedCamera;}
 const shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,"#070c28a0");shade.addColorStop(.65,"#101a2c24");shade.addColorStop(1,"#070c26a0");ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 const ground=ctx.createLinearGradient(0,405,0,H);ground.addColorStop(0,"#263a47");ground.addColorStop(1,"#121b2b");ctx.fillStyle=ground;
 ctx.beginPath();ctx.moveTo(0,420);ctx.quadraticCurveTo(W*.25,403,W*.5,422);ctx.quadraticCurveTo(W*.77,409,W,419);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 const info=tank6CampfireLineInfo(age),line=info?.line,hop=line?.joy?tank6CampfireJoy(info.elapsed):0;
 const y=450;drawTank6CampfireArt(W/2,y,t);drawTank6CampfireCharacter(W*.30,y,false,t,hop);drawTank6CampfireCharacter(W*.70,y,true,t);
 if(line){
   ctx.save();ctx.fillStyle="#10192ce3";ctx.strokeStyle="#d8b98980";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(38,25,W-76,174,15);ctx.fill();ctx.stroke();
   const kire=line.who==="きれじっち";
   ctx.textAlign=kire?"right":"left";ctx.font="bold 28px RushText,sans-serif";ctx.fillStyle=kire?"#ffe1a5":"#d1aeff";ctx.fillText(line.who,kire?W-68:68,65);
   ctx.font="bold 32px RushText,sans-serif";ctx.fillStyle=kire?"#fff0ab":"#fff6e9";ctx.textAlign="center";ctx.textBaseline="middle";
   const start=132-(line.text.length-1)*21;for(const [i,str] of line.text.entries())ctx.fillText(str,W/2,start+i*42);
   ctx.restore();
 }
 if(line){ctx.save();ctx.textAlign="right";ctx.font="16px RushText,sans-serif";ctx.fillStyle="#d6d8e5";ctx.fillText("決定／タップで次へ",W-28,H-21);ctx.restore();}
 const fade=age<TANK6_CAMPFIRE_FADE?1-age/TANK6_CAMPFIRE_FADE:age>TANK6_CAMPFIRE_TOTAL-TANK6_CAMPFIRE_FADE?(age-(TANK6_CAMPFIRE_TOTAL-TANK6_CAMPFIRE_FADE))/TANK6_CAMPFIRE_FADE:0;
 if(fade>0){ctx.fillStyle="rgba(0,0,0,"+clamp(fade,0,1)+")";ctx.fillRect(0,0,W,H);}
}
