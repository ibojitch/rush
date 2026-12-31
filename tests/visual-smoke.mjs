import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {pathToFileURL,fileURLToPath} from 'node:url';import {once} from 'node:events';import os from 'node:os';import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const review=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(os.tmpdir(),'rush-visual-'));
fs.mkdirSync(review,{recursive:true});const tag=process.argv[3]||'smoke';
const browser=process.env.RUSH_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';const profile=fs.mkdtempSync(path.join(review,'chrome-'));
const p=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let port;for(let i=0;i<100;i++){try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0];if(port)break}catch{}await sleep(100)}if(!port)throw Error('Chrome CDP did not start');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();const t=targets.find(x=>x.type==='page');
 ws=new WebSocket(t.webSocketDebuggerUrl);await once(ws,'open');let seq=0;const pending=new Map(),errors=[],external=[];
 ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id){const q=pending.get(m.id);if(q){pending.delete(m.id);m.error?q.reject(Error(JSON.stringify(m.error))):q.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+': '+m.params.exceptionDetails.exception?.description);else if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))external.push(m.params.request.url)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const image=async name=>{const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(review,tag+'-'+name+'.png'),Buffer.from(r.data,'base64'));};
 const center=id=>ev('(()=>{const r=document.getElementById('+JSON.stringify(id)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
 const click=async id=>{const a=await center(id);await send('Input.dispatchMouseEvent',{type:'mousePressed',...a,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...a,button:'left',clickCount:1});};
 const touch=async (type,points)=>send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const tap=async id=>{const a=await center(id);await touch('touchStart',[a]);await touch('touchEnd',[]);};
 const key=async (type,k,code)=>send('Input.dispatchKeyEvent',{type,key:k,code});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`(() => {const NativeAudio=window.Audio; window.__tracks=[];window.Audio=function(...args){const a=new NativeAudio(...args);window.__tracks.push(a);return a;};window.Audio.prototype=NativeAudio.prototype;})()`});

 const load=async (w,h,mobile)=>{await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile,screenOrientation:{type:w>h?'landscapePrimary':'portraitPrimary',angle:w>h?90:0}});await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1});await send('Page.navigate',{url:pathToFileURL(path.join(root,'index.html')).href});for(let i=0;i<80;i++){try{if(await ev('document.readyState==="complete" && typeof atlasReady!=="undefined" && atlasReady'))break}catch{}await sleep(100)}assert(await ev('atlasReady'));assert(await ev('Promise.all([atlas,dounkosAtlas,unpoAtlas,shieldAtlas,awakeningAtlas].map(i=>i.decode())).then(()=>atlas.naturalWidth===1024&&atlas.naturalHeight===576&&dounkosAtlas.naturalWidth===1536&&dounkosAtlas.naturalHeight===384&&unpoAtlas.naturalWidth===512&&unpoAtlas.naturalHeight===64&&shieldAtlas.naturalWidth===768&&shieldAtlas.naturalHeight===256&&awakeningAtlas.naturalWidth===1920&&awakeningAtlas.naturalHeight===160)'));await ev('document.fonts.ready.then(()=>true)');await sleep(250);};
 const startAwakening=async()=>{
   await ev('debugMode=true;debugStartStage(10,true);player.x=4460;player.y=FLOOR_Y;player.onGround=true;player.inv=100000;cameraX=Math.min(WORLD_W-W,Math.max(0,player.x-W*.36));const b=enemies.find(e=>e.dounkos);b.hp=7;b.onGround=true;b.hitCooldown=0;b.damageInv=0;shots=[{x:b.x,y:b.y-65,vx:0,vy:0,r:7,alive:true,travelX:0}];update(0);');
   assert(await ev('awakeningAtlas.complete && awakeningAtlas.naturalWidth===1920 && awakening && awakening.boss.hp===6 && awakening.boss.awakened'));
 };
 const seeAwakening=async(prefix,mobile)=>{
   // Mobile case intentionally mimics a stale cached audio.js exposing the old API.
   if(mobile)await ev('delete RushSound.sfx.awakenStart;delete RushSound.sfx.awakenReveal');
   await startAwakening();
   const frozen=await ev('player.x');
   await sleep(900);assert(await ev('awakening && awakening.revealed'));
   if(mobile){const a=await center('stick');await touch('touchStart',[a]);await touch('touchMove',[{x:a.x+40,y:a.y}]);await sleep(100);await touch('touchEnd',[]);}
   else{await key('keyDown','d','KeyD');await sleep(100);await key('keyUp','d','KeyD');}
   assert.equal(await ev('player.x'),frozen);await image(prefix+'-awakening');
   for(let i=0;i<60&&await ev('!!awakening');i++)await sleep(100);
   assert(await ev('!awakening && enemies.find(e=>e.dounkos).awakened && enemies.find(e=>e.dounkos).hp===6'));
   await image(prefix+'-phase2');
   await ev('var cb=enemies.find(e=>e.dounkos);player.x=cb.x-250;player.y=FLOOR_Y;player.inv=100000;cb.onGround=true;cb.castCd=0;magicShots=[];');
   for(let i=0;i<50&&!(await ev('cb.castKind==="cluster"&&cb.castTime!==null&&cb.castTime>=300'));i++)await sleep(50);
   assert(await ev('cb.castKind==="cluster"&&cb.castTime!==null&&!cb.castFired&&magicShots.length===0'));
   await image(prefix+'-cluster-rise');
   for(let i=0;i<50&&!(await ev('cb.castFired&&magicShots.filter(s=>s.cluster).length===7'));i++)await sleep(50);
   assert(await ev('cb.castFired&&magicShots.filter(s=>s.cluster).length===7&&cb.crystalRegen>0'));
   await image(prefix+'-cluster-burst');
   for(let i=0;i<60&&await ev('cb.crystalRegen>0');i++)await sleep(100);
   assert(await ev('cb.crystalRegen===0'));
   await image(prefix+'-cluster-regenerated');
 };
 const seeFX=async(prefix,mobile)=>{
   const prep='debugMode=true;debugStartStage(1,true);player.x=560;player.y=FLOOR_Y;player.onGround=true;player.inv=0;cameraX=Math.max(0,player.x-W*.36);impactFx=[];particles=[];rings=[];voiceFog=[];enemies=[];powerups=[];level.platforms=[{x:0,y:FLOOR_Y,w:WORLD_W,h:85}];';
   await ev(prep+'player.facing=-1;fireVoiceAttack("v");for(let i=0;i<14;i++)update(16.6667);mode="visual-snapshot";render()');
   assert(await ev('voiceAttacks.length===1 && voiceFog.length>4'));await image(prefix+'-fx-gas');
   await ev(prep+'player.y=FLOOR_Y-3;player.vy=14;player.onGround=false;player.airPeakY=250;update(16.6667);for(let i=0;i<5;i++)updateParticles(1,16.6667);mode="visual-snapshot";render()');
   assert(await ev('impactFx.some(f=>f.kind==="ground") && impactFx.some(f=>f.kind==="dust")'));await image(prefix+'-fx-landing');
   await ev(prep+'var fxEnemy=makeEnemy({x:710,y:FLOOR_Y,type:"walker"});enemies.push(fxEnemy);damageEnemy(fxEnemy);for(let i=0;i<5;i++)updateParticles(1,16.6667);mode="visual-snapshot";render()');
   assert(await ev('!fxEnemy.alive && impactFx.some(f=>f.kind==="spark") && impactFreeze>0'));await image(prefix+'-fx-defeat');
   await ev(prep+'hurtPlayer(false);for(let i=0;i<3;i++)updateParticles(1,16.6667);mode="visual-snapshot";render()');
   assert(await ev('player.hp===player.maxHp-1 && damageVignette>0'));await image(prefix+'-fx-hurt');
   // Confirm actual RAF hit-stop drains and ordinary movement resumes, no indefinite freeze.
   await ev(prep+'fxEnemy=makeEnemy({x:710,y:FLOOR_Y,type:"walker"});enemies.push(fxEnemy);damageEnemy(fxEnemy);');
   for(let i=0;i<40&&await ev('impactFreeze>0');i++)await sleep(50);
   assert.equal(await ev('impactFreeze'),0);const before=await ev('player.x');
   if(mobile){const a=await center('stick');await touch('touchStart',[a]);await touch('touchMove',[{x:a.x+40,y:a.y}]);await sleep(150);await touch('touchEnd',[]);}
   else{await key('keyDown','d','KeyD');await sleep(150);await key('keyUp','d','KeyD');}
   assert(await ev('player.x>'+before));
 };
 const seeSlope=async(prefix,mobile)=>{
   await ev('debugMode=true;debugStartStage(1,true);enemies=[];var slopeP=level.platforms.find(p=>p.profile);player.x=slopeP.profile[1][0]+8;player.y=surfaceY(slopeP,player.x);player.onGround=true;player.vy=0;cameraX=Math.max(0,player.x-W*.36);');
   const x0=await ev('player.x'),y0=await ev('player.y');
   // Stop the physical input after a measured displacement, not wall-clock duration:
   // varying RAF rates can otherwise send the player past the slope or into a gap.
   const walk=async(dir,target)=>{
     const k=dir>0?'d':'a',code=dir>0?'KeyD':'KeyA';
     if(mobile){const a=await center('stick');await touch('touchStart',[a]);await touch('touchMove',[{x:a.x+dir*42,y:a.y}]);}
     else await key('keyDown',k,code);
     let reached=false;
     try{for(let i=0;i<100;i++){if(await ev(dir>0?'player.x>='+target:'player.x<='+target)){reached=true;break;}await sleep(25);}}
     finally{if(mobile)await touch('touchEnd',[]);else await key('keyUp',k,code);}
     assert(reached,'slope movement did not reach position '+target);
   };
   await walk(1,x0+55);
   assert(await ev('player.x>'+x0+'+35 && player.y<'+y0+'-6 && player.onGround && Math.abs(player.y-groundSurfaceAt(level.platforms,player.x))<1'));
   await image(prefix+'-slope-walk');
   const x1=await ev('player.x');
   await walk(-1,x1-25);
   assert(await ev('player.x<'+x1+'-20 && player.onGround && Math.abs(player.y-groundSurfaceAt(level.platforms,player.x))<1'));
 };

 const seeFlowers=async(prefix,mobile)=>{
   // Enter stage one through the actual debug UI; keep the toggle independent of full loadout.
   await load(mobile?932:1280,mobile?430:800,mobile);
   const press=mobile?tap:click;
   await press('debugToggle');
   await ev('document.getElementById("debugStage").value="1";document.getElementById("debugLoadout").checked=false;');
   await press('debugSpells');
   assert(await ev('document.getElementById("debugSpells").checked'));
   await image(prefix+'-debug-spells');
   await press('debugLaunch');
   assert(await ev('stageIndex===0&&debugRun&&spellItems.length===3&&shotItemState==="pending"'));
   await image(prefix+'-debug-stage1-spells');
   await ev('debugStartStage(2,false);player.x=4415;player.y=FLOOR_Y;player.onGround=true;player.inv=0;cameraX=4200;mode="visual-snapshot";render()');
   assert(await ev('flowerAtlas.complete&&flowerAtlas.naturalWidth===576&&enemies.filter(e=>e.type==="flower"&&e.alive).length===6&&bossAlive()'));
   await image(prefix+'-flower-field');
   await ev('mode="playing";enemies=enemies.filter(e=>e.type==="flower");player.x=4500;player.y=FLOOR_Y;player.onGround=true;player.inv=0;player.hp=3;');
   // Real keyboard or touch movement causes horizontal contact damage (no attack from flowers).
   if(mobile){const b=await center('stick');await touch('touchStart',[b]);await touch('touchMove',[{x:b.x+42,y:b.y}]);await sleep(660);await touch('touchEnd',[]);}
   else{await key('keyDown','d','KeyD');await sleep(660);await key('keyUp','d','KeyD');}
   assert(await ev('player.hp<3&&enemyShots.length===0&&bossLasers.length===0&&bossAlive()'));
   // Hit every flower from above without using equipment. Fixed-step simulation verifies the actual collision pathway.
   await ev('debugStartStage(2,false);enemies=enemies.filter(e=>e.type==="flower");for(const e of enemies){player.x=e.x;player.y=e.y-e.h-5;player.vy=8;player.onGround=false;player.inv=0;update(16.6667);}mode="visual-snapshot";cameraX=4200;for(let n=0;n<30;n++)updateParticles(1,16.6667);player.x=4845;player.y=FLOOR_Y;player.vy=0;player.onGround=true;render()');
   assert(await ev('!bossAlive()&&player.hp===3&&spellItems.length===1&&spellItems[0].type==="dash"'));
   await image(prefix+'-flower-reward');
   await ev('mode="playing";for(let n=0;n<90&&!spellItems[0].drop.landed;n++)updateEnemyDrop(spellItems[0],1);player.x=spellItems[0].x;player.y=FLOOR_Y;player.vy=0;updateSpellItems();render()');
   assert(await ev('currentSpell==="dash"&&spellNotice>0'));
   await image(prefix+'-flower-dash');
   await ev('player.x=level.goalX+5;player.y=FLOOR_Y;update(0)');
   assert.equal(await ev('mode'),'clear');
 };
 const seePauseExit=async(prefix,mobile)=>{
   const press=mobile?tap:click;
   await ev('debugMode=true;debugStartStage(2,true);totalScore=42;player.hp=2;player.inv=100000;');
   assert(await ev('document.getElementById("titleBack").hidden&&!document.getElementById("quitConfirm").hidden===false'));
   await press('pause');assert(await ev('mode==="paused"&&!document.getElementById("titleBack").hidden'));
   const old=await center('titleBack');await press('titleBack');
   assert(await ev('quitConfirmOpen&&mode==="paused"&&document.getElementById("mast").inert'));
   const yes=await ev('(()=>{const r=document.getElementById("quitYes").getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}})()');
   assert(!(old.x>=yes.left&&old.x<=yes.right&&old.y>=yes.top&&old.y<=yes.bottom),'dangerous confirm location overlaps initial button');
   if(mobile){await touch('touchStart',[old]);await touch('touchEnd',[]);}
   else{await send('Input.dispatchMouseEvent',{type:'mousePressed',...old,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...old,button:'left',clickCount:1});}
   assert(await ev('mode==="paused"&&stageIndex===1&&totalScore===42'));
   if(!(await ev('quitConfirmOpen')))await press('titleBack');
   await image(prefix+'-quit-confirm');
   await press('quitCancel');assert(await ev('mode==="paused"&&!quitConfirmOpen&&stageIndex===1&&totalScore===42'));
   await press('action');assert(await ev('mode==="playing"&&stageIndex===1&&totalScore===42&&document.getElementById("titleBack").hidden'));
   await press('pause');await press('titleBack');await sleep(400);await press('quitYes');
   assert(await ev('mode==="title"&&!quitConfirmOpen&&document.getElementById("action").textContent==="あそぶ"&&document.querySelectorAll("#heading span").length===2'));
   await image(prefix+'-title-restored');await press('action');assert(await ev('mode==="playing"&&stageIndex===0&&totalScore===0&&player.maxHp===3'));
   await ev('debugMode=true;debugStartStage(3,true);player.x=4600;player.y=455;player.onGround=true;runMaxHp=8;player.maxHp=8;player.hp=7;voiceEnergy=100;equipSpell("unko");cameraX=4240;level.hearts=[{x:4740,y:390,taken:false}];powerups=[{type:"maxHeart",x:4820,y:390,alive:true}];mode="visual-snapshot";render()');
   await image(prefix+'-integrated-hud-heart');
   for(const [before,after] of [[3,3],[4,4],[5,4],[8,7]]){
     await ev('stageIndex=2;runMaxHp='+before+';setMode("dead")');assert(await ev('document.getElementById("message").textContent.includes("最大HP '+after+'")'));
     await press('retry');assert(await ev('mode==="playing"&&stageIndex===2&&player.maxHp==='+after+'&&player.hp==='+after));
   }

   assert(await ev('document.getElementById("controlsHelp").closest("header")!==null&&!document.querySelector("#hud")&&document.getElementById("status").hidden'));
   if(!mobile)assert(await ev('(()=>{const h=document.getElementById("controlsHelp").getBoundingClientRect(),b=document.querySelector(".brand").getBoundingClientRect(),t=document.querySelector(".tools").getBoundingClientRect();return h.width>0&&h.left>=b.right&&h.right<=t.left})()'));
   else assert(await ev('getComputedStyle(document.getElementById("controlsHelp")).display==="none"'));
   await ev('startFromStageOne()');
   console.log('PASS '+prefix+' header help, merged HUD, maximum HP art, modal click safety, cancel and title reset');
 };
 await load(1280,800,false);await image('desktop-title');
 assert(await ev('document.getElementById("action").textContent==="あそぶ"'));
 assert(await ev('document.fonts.check("20px RushDisplay") && document.fonts.check("20px RushText")'));
 await click('debugToggle');assert(await ev('!document.getElementById("debugPanel").hidden'));await click('debugToggle');
 await click('action');assert.equal(await ev('mode'),'playing');await sleep(450);const x0=await ev('player.x');
 const waitFor=async(expr)=>{for(let i=0;i<100;i++){if(await ev(expr))return true;await sleep(25);}return false;};
 await key('keyDown','d','KeyD');try{assert(await waitFor('player.x>'+x0+'+10'),'desktop movement did not respond');}finally{await key('keyUp','d','KeyD');}
 await key('keyDown',' ','Space');try{assert(await waitFor('player.vy<0'),'desktop jump did not respond');}finally{await key('keyUp',' ','Space');}
 await click('pause');assert.equal(await ev('mode'),'paused');await click('pause');assert.equal(await ev('mode'),'playing');await seePauseExit('desktop',false);
 for(let stage=1;stage<=10;stage++){await ev('debugMode=true;debugStartStage('+stage+',true);mode="visual-snapshot";player.y=FLOOR_Y;player.onGround=true;player.x='+(stage===5?4620:stage===10?4500:stage===1?280:580)+'; player.y=groundSurfaceAt(level.platforms,player.x);cameraX=Math.min(WORLD_W-W,Math.max(0,player.x-W*.36));render();');assert.equal(await ev('stageIndex'),stage-1);await sleep(80);await image('stage-'+String(stage).padStart(2,'0'))}
 await seeSlope('desktop',false);
 // Use actual game entry and the voice launch method on a representative vertical ledge.
 const seeSnake=async(prefix)=>{
   await ev('debugMode=true;debugStartStage(1,true);level.platforms=[{x:0,y:455,w:5200,h:85},{x:600,y:375,w:260,h:22}];enemies=[];level.coins=[];level.hearts=[];player.x=325;player.y=455;player.onGround=true;player.facing=-1;cameraX=0;');
   if(prefix==='mobile'){const a=await center('voice');await touch('touchStart',[a]);await sleep(620);await touch('touchEnd',[]);}
   else{await key('keyDown','v','KeyV');await key('keyUp','v','KeyV');}
   await sleep(40);
   assert(await ev('voiceAttacks.length===1 && voiceGlyphs(voiceAttacks[0]).length<6'));
   for(let n=0;n<45&&!(await ev('voiceGlyphs(voiceAttacks[0]).some(g=>Math.abs(g.angle)>1)'));n++)await sleep(40);
   assert(await ev('voiceAttacks.length===1 && voiceAttacks[0].grounded && voiceAttacks[0].text==="ヴリヴリブー" && voiceGlyphs(voiceAttacks[0]).some(g=>Math.abs(g.angle)>1)'));
   await image(prefix+'-snake-wall');
   const before=await ev('voiceAttacks[0].travel');await sleep(250);
   assert(await ev('voiceAttacks.length===1 && voiceAttacks[0].travel>'+before));
   await image(prefix+'-snake-after-wall');
   await ev('debugMode=true;debugStartStage(1,true);enemies=[];var sp=level.platforms.find(p=>p.profile);player.x=sp.profile[1][0]-25;player.y=surfaceY(sp,player.x);player.onGround=true;player.facing=-1;cameraX=0;fireVoiceAttack("v");voiceAttacks[0].travel=VOICE_SPACING*2;mode="visual-snapshot";render();');
   assert(await ev('voiceAttacks[0].grounded && voiceGlyphs(voiceAttacks[0]).some(g=>Math.abs(g.angle)>.12)'));
   await image(prefix+'-snake-slope');
   // Both voices launched in the air must visibly follow the same vertical wall.
   await ev('debugMode=true;debugStartStage(3,true);level.platforms=[{x:0,y:455,w:5200,h:85},{x:600,y:300,w:180,h:22}];enemies=[];player.x=350;player.y=355;player.onGround=false;player.facing=-1;cameraX=0;fireVoiceAttack("v");var airPlayer=voiceAttacks[0];var mockBoss=makeEnemy({x:850,y:355,type:"unkoBoss"});mockBoss.onGround=false;var airBoss=makeVoiceAttack(mockBoss,{...UNKO_VOICE_WORD,text:"デカうん◯",mouthLaunch:true,glyphWidth:1},-1,true);voiceAttacks.push(airBoss);for(const v of [airPlayer,airBoss]){const p=v.path.points.find((q,i,arr)=>i>2&&i<arr.length-2&&q.x===arr[i-2].x&&q.x===arr[i+2].x&&q.y<arr[i-1].y-1);if(!p)throw Error("no vertical path");v.travel=Math.max(0,p.d-(v.hostile&&!v.progressive?v.spacing*.5:0));}mode="visual-snapshot";render()');
   assert(await ev('!airPlayer.grounded&&!airBoss.grounded&&airPlayer.range===W*.7&&airBoss.range===W*1.5&&[airPlayer,airBoss].every(v=>voiceGlyphs(v).some(g=>Math.abs(g.angle)>.5))'));
   await image(prefix+'-air-wall-both');

 };
 const seeSpells=async(prefix,mobile)=>{
   await ev('debugMode=true;debugStartStage(9,false);enemies=[];mode="visual-snapshot";player.x=120;player.y=455;player.onGround=true;cameraX=0;render()');
   assert(await ev('Object.values(spellImages).every(i=>i.complete&&i.naturalWidth>0)&&spellItems.length===3'));await image(prefix+'-spell-pickups');
   await ev('mode="playing";player.x=spellItems[0].x;player.y=spellItems[0].y+player.h/2;updateSpellItems();render()');
   assert(await ev('currentSpell==="barrier"&&spellNotice>0&&mode==="playing"'));await image(prefix+'-spell-cutin');
   await ev('level.platforms=[{x:0,y:455,w:WORLD_W,h:85}];player.x=320;player.y=455;player.onGround=true;player.vy=0;voiceEnergy=100;');
   const hp=await ev('player.hp');
   if(mobile){const a=await center('voice');await touch('touchStart',[{...a,id:1}]);await sleep(720);
     assert(await ev('barrierLocked&&barrierActive&&voiceEnergy<100'));const x=await ev('player.x'),b=await center('stick');
     await touch('touchStart',[{...a,id:1},{x:b.x+40,y:b.y,id:2}]);await sleep(160);assert.equal(await ev('player.x'),x);
     await ev('hurtPlayer(false)');assert.equal(await ev('player.hp'),hp);await image(prefix+'-spell-barrier');await touch('touchEnd',[]);
   }else{await key('keyDown','v','KeyV');await sleep(720);assert(await ev('barrierLocked&&barrierActive&&voiceEnergy<100'));const x=await ev('player.x');
     await key('keyDown','d','KeyD');await sleep(160);assert.equal(await ev('player.x'),x);await ev('hurtPlayer(false)');assert.equal(await ev('player.hp'),hp);await image(prefix+'-spell-barrier');
     await key('keyUp','v','KeyV');await sleep(140);assert(await ev('player.x>'+x));await key('keyUp','d','KeyD');
   }
   assert(await ev('!barrierActive&&!barrierLocked'));
   await ev('equipSpell("unko");player.x=320;player.y=455;player.onGround=true;player.vy=0;voiceEnergy=100;spellItems=[];enemies=[makeEnemy({x:700,y:455,type:"walker"})];');
   assert.equal(await ev('document.getElementById("voice").textContent'),'うん◯');
   if(mobile){const a=await center('voice');await touch('touchStart',[a]);await sleep(680);await image(prefix+'-spell-charge');await touch('touchEnd',[]);}
   else{await key('keyDown','v','KeyV');await sleep(680);await image(prefix+'-spell-charge');await key('keyUp','v','KeyV');}
   await sleep(80);assert(await ev('spellShots.length===1&&voiceEnergy===70'));
    assert(await ev('(()=>{const saved=ctx.fillText,labels=[];ctx.fillText=function(t,...args){if(String(t).startsWith("ENERGY"))labels.push({text:t,width:this.measureText(t).width});return saved.call(this,t,...args)};try{drawUI()}finally{ctx.fillText=saved}return labels.length===1&&labels[0].text==="ENERGY 70"&&labels[0].width<100})()'));
    await image(prefix+'-spell-shot');
   await ev('equipSpell("dash");player.x=320;player.y=455;player.onGround=true;player.vy=0;enemies=[];spellShots=[];');
   if(mobile){const a=await center('shot'),b=await center('stick');await touch('touchStart',[{...a,id:1},{x:b.x+40,y:b.y,id:2}]);await sleep(700);assert(await ev('Math.abs(player.vx)>9.4'));await image(prefix+'-spell-dash');await touch('touchEnd',[]);}
   else{await key('keyDown','i','KeyI');await key('keyDown','d','KeyD');await sleep(700);assert(await ev('Math.abs(player.vx)>9.4'));await image(prefix+'-spell-dash');await key('keyUp','i','KeyI');await key('keyUp','d','KeyD');}
   await sleep(100);assert(await ev('Math.abs(player.vx)<=player.speed'));
 };
 await seeSnake('desktop');
 await seeSpells('desktop',false);
 await seeFX('desktop',false);
 await seeAwakening('desktop',false);
 for(let stage=1;stage<=10;stage++){await ev('debugMode=true;debugStartStage('+stage+',true);mode="visual-snapshot";var slopeP=level.platforms.find(p=>p.profile);player.x=slopeP.profile.reduce((a,b)=>Math.abs(b[1]-FLOOR_Y)>Math.abs(a[1]-FLOOR_Y)?b:a)[0];player.y=surfaceY(slopeP,player.x);player.onGround=true;cameraX=Math.max(0,Math.min(WORLD_W-W,player.x-W*.48));render()');assert(await ev('Math.abs(player.y-FLOOR_Y)>10'));await image('slope-stage-'+String(stage).padStart(2,'0'));}
 await ev('setMode("clear")');assert(await ev('document.getElementById("heading").textContent.includes("コンプリート")'));await image('desktop-clear');
 await ev('setMode("dead")');assert(await ev('!document.getElementById("overlay").hidden'));await image('desktop-dead');
 await load(932,430,true);await image('mobile-title');assert(await ev('matchMedia("(pointer: coarse)").matches'));
 await tap('debugToggle');assert(await ev('!document.getElementById("debugPanel").hidden'));assert(await ev('document.getElementById("debugPanel").getBoundingClientRect().bottom <= document.getElementById("screen").getBoundingClientRect().bottom'));await image('mobile-debug-panel');await tap('debugToggle');
 await tap('action');assert.equal(await ev('mode'),'playing');await sleep(450);
 const x1=await ev('player.x'),stick=await center('stick');await touch('touchStart',[stick]);await touch('touchMove',[{x:stick.x+42,y:stick.y}]);await sleep(230);await touch('touchEnd',[]);assert(await ev('player.x>'+x1));
 const j=await center('jump');await touch('touchStart',[j]);await sleep(100);assert(await ev('player.vy<0'));await touch('touchEnd',[]);
 await image('mobile-stage-01');assert(await ev('getComputedStyle(document.getElementById("mobile")).display!=="none"'));assert(await ev('document.getElementById("jump").getBoundingClientRect().right <= innerWidth+1'));await seePauseExit('mobile',true);
 await ev('debugMode=true;debugStartStage(10,true);mode="visual-snapshot";player.x=4500;player.y=FLOOR_Y;player.onGround=true;cameraX=Math.min(WORLD_W-W,Math.max(0,player.x-W*.36));render()');assert.equal(await ev('stageIndex'),9);await image('mobile-stage-10');
 await seeSlope('mobile',true);
 await seeSnake('mobile');
 await seeSpells('mobile',true);
 await seeFX('mobile',true);
 await seeAwakening('mobile',true);
 await seeFlowers('desktop',false);await seeFlowers('mobile',true);
 const seeUnkoBoss=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   const press=mobile?tap:click;
   await press('debugToggle');await ev('document.getElementById("debugStage").value="3";document.getElementById("debugLoadout").checked=false;');await press('debugLaunch');
   assert(await ev('stageIndex===2 && spellItems.length===0 && unkoBossAtlas.complete && unkoBossAtlas.naturalWidth===112'));
   await ev('enemies=enemies.filter(e=>e.type==="unkoBoss");var ub3=enemies[0];player.x=4550;player.y=455;player.onGround=true;player.vy=0;player.inv=0;player.hp=3;cameraX=4240;ub3.hopTimer=2000;ub3.voiceCd=3000;mode="visual-snapshot";render()');
   await image(prefix+'-unko-boss');
   await ev('fireUnkoBossVoice(ub3);render()');assert(await ev('voiceAttacks.length===1&&voiceAttacks[0].hostile&&voiceAttacks[0].grounded&&voiceAttacks[0].text==="ｳﾝｺｰ"&&voiceAttacks[0].scale===1'));
   await image(prefix+'-unko-voice');await ev('mode="playing"');
   for(let i=0;i<50&&await ev('player.hp===3');i++)await sleep(50);
   assert(await ev('player.hp===2&&ub3.hp===16'));await image(prefix+'-unko-hit');
   await ev('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub3=enemies[0];player.x=4760;player.y=300;player.onGround=true;player.vy=0;player.inv=0;player.hp=3;cameraX=4240;ub3.hopTimer=2000;ub3.voiceCd=3000;');
   if(mobile){const a=await center('stick');await touch('touchStart',[a]);await touch('touchMove',[{x:a.x+42,y:a.y}]);await sleep(430);await touch('touchEnd',[]);}
   else {await key('keyDown','d','KeyD');await sleep(430);await key('keyUp','d','KeyD');}
   assert(await ev('player.x>4840'));
   await ev('for(let i=0;i<16;i++){ub3.hitCooldown=0;player.x=ub3.x;player.y=ub3.y-ub3.h-4;player.vy=8;player.onGround=false;player.inv=0;update(16.6667);}mode="visual-snapshot";render()');
   assert(await ev('!bossAlive()&&spellItems.length===1&&spellItems[0].type==="unko"'));await image(prefix+'-unko-reward');
   await ev('mode="playing";for(let n=0;n<90&&!spellItems[0].drop.landed;n++)updateEnemyDrop(spellItems[0],1);player.x=spellItems[0].x;player.y=455;updateSpellItems();render()');
   assert(await ev('currentSpell==="unko"&&document.getElementById("voice").textContent==="うん◯"'));
   await image(prefix+'-unko-equipped');
 };
 await seeUnkoBoss('desktop',false);await seeUnkoBoss('mobile',true);
 const seeStage3Music=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   const press=mobile?tap:click;
   assert.equal(await ev('__tracks.length'),0);
   await press('action');await sleep(100);assert.equal(await ev('__tracks.length'),0);
   await ev('setMode("title");debugPanelOpen=false;syncDebugPanel()');await press('debugToggle');await ev('document.getElementById("debugStage").value="3";document.getElementById("debugLoadout").checked=false;');await press('debugLaunch');
   for(let i=0;i<80&&!(await ev('__tracks.length===1&&__tracks[0].currentTime>.1'));i++)await sleep(100);
   assert(await ev('__tracks.length===1&&!__tracks[0].paused&&__tracks[0].loop&&__tracks[0].error===null&&Math.abs(__tracks[0].duration-263.56)<.2'));
   await press('pause');assert(await ev('__tracks[0].paused'));const a=await ev('__tracks[0].currentTime');await sleep(220);
   assert(await ev('__tracks[0].paused'));assert(await ev('__tracks[0].currentTime')<a+.02);
   await press('pause');for(let i=0;i<30&&!(await ev('__tracks[0].currentTime>'+String(a+.05)));i++)await sleep(100);
   assert(await ev('__tracks[0].currentTime>'+String(a+.05)));
   await press('sound');assert(await ev('!__tracks[0].paused&&__tracks[0].muted'));await press('sound');
   for(let i=0;i<30&&await ev('__tracks[0].paused');i++)await sleep(100);
   assert(await ev('!__tracks[0].paused&&!__tracks[0].muted'));
   await ev('player.starTime=600;update(16.6667)');assert(await ev('__tracks[0].paused'));
   for(let i=0;i<30&&await ev('__tracks[0].paused');i++)await sleep(100);
   assert(await ev('!__tracks[0].paused'));
   await ev('__tracks[0].currentTime=__tracks[0].duration-.15');
   for(let i=0;i<30&&!(await ev('__tracks[0].currentTime<2&&!__tracks[0].paused'));i++)await sleep(100);
   assert(await ev('__tracks[0].currentTime<2&&!__tracks[0].paused'));
   // Use real playback around three separate lines, including an early verse.
   await ev('enemies=enemies.filter(e=>e.type==="unkoBoss");var songBoss=enemies[0];player.x=4460;player.y=455;player.inv=100000;cameraX=4240;songBoss.hopTimer=100000;voiceAttacks=[];__tracks[0].currentTime=13.0');
   for(let i=0;i<65&&!(await ev('voiceAttacks.some(v=>v.text==="小さな頃の"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.filter(v=>v.text==="小さな頃の"&&v.hostile&&v.scale===1&&v.h===52&&v.progressive&&voiceGlyphs(v).length>=1&&voiceGlyphs(v).length<5).length===1'));
   assert(await ev('Math.abs(__tracks[0].currentTime-13.874)<.5&&RushLyrics.mouth(RushSound.stage3Clock())>0'));
   await image(prefix+'-unko-singing-verse1');
   for(let i=0;i<100&&!(await ev('voiceAttacks.some(v=>v.text==="日曜日"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.some(v=>v.text==="日曜日"&&v.hostile&&v.glyphWidth===1)'));
   await ev('voiceAttacks=[];__tracks[0].currentTime=93.0');
   for(let i=0;i<65&&!(await ev('voiceAttacks.some(v=>v.text==="ありがとう"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.filter(v=>v.text==="ありがとう"&&v.hostile).length===1'));
   assert(await ev('Math.abs(__tracks[0].currentTime-93.849)<.5'));
   await image(prefix+'-unko-singing');
   for(let i=0;i<100&&!(await ev('voiceAttacks.some(v=>v.text==="君のことは"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.some(v=>v.text==="君のことは"&&v.hostile&&v.scale===1)'));
   await image(prefix+'-unko-singing-second');
   await ev('voiceAttacks=[];__tracks[0].currentTime=126.5');
   for(let i=0;i<65&&!(await ev('voiceAttacks.some(v=>v.text==="出そうで出ない"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.some(v=>v.text==="出そうで出ない"&&v.hostile)'));
   await image(prefix+'-unko-singing-verse2');
   await ev('voiceAttacks=[];__tracks[0].currentTime=219.6');
   for(let i=0;i<65&&!(await ev('voiceAttacks.some(v=>v.text==="ウンコー"&&v.hostile)'));i++)await sleep(50);
   assert(await ev('voiceAttacks.some(v=>v.text==="ウンコー"&&v.hostile&&v.scale===1)'));
   await image(prefix+'-unko-singing-outro');
   await ev('defeatEnemy(songBoss)');assert(await ev('voiceAttacks.every(v=>!v.hostile||!v.alive)'));
   await ev('setMode("clear")');assert(await ev('__tracks[0].paused'));await press('action');assert(await ev('stageIndex===3&&__tracks[0].paused'));
   for(let i=0;i<30&&!(await ev('__tracks.length===2&&!__tracks[1].paused'));i++)await sleep(100);
   assert(await ev('__tracks.length===2&&!__tracks[1].paused&&__tracks[1].src.includes("stage04-bgm.ogg")'));
   await ev('debugStartStage(3,false)');for(let i=0;i<30&&!(await ev('__tracks.length===3&&!__tracks[2].paused'));i++)await sleep(100);
   assert(await ev('__tracks.length===3&&!__tracks[2].paused&&__tracks[2].currentTime<2'));
   await ev('setMode("dead")');assert(await ev('__tracks[2].paused'));
   console.log('PASS '+prefix+' real Opus playback, loop, lazy load, pause/resume, mute, star, transition, retry');
 };
 await seeStage3Music('desktop',false);await seeStage3Music('mobile',true);
 const seeChase=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   const press=mobile?tap:click;
   await press('debugToggle');await ev('document.getElementById("debugStage").value="4";document.getElementById("debugLoadout").checked=true');await press('debugLaunch');
   assert(await ev('stageIndex===3&&bossAlive()&&Promise.all([runnerAtlas.decode(),toiletAtlas.decode()]).then(()=>runnerAtlas.naturalWidth===1536&&runnerAtlas.naturalHeight===1280&&toiletAtlas.naturalWidth===2160&&toiletAtlas.naturalHeight===180)'));
   for(let i=0;i<50&&!(await ev('__tracks.some(t=>t.src.includes("stage04-bgm.ogg")&&!t.paused&&t.currentTime>0)'));i++)await sleep(100);
   assert(await ev('__tracks.some(t=>t.src.includes("stage04-bgm.ogg")&&!t.paused&&t.currentTime>0)'));
   await ev('enemies=enemies.filter(isChaseBoss);var cbRunner=enemies.find(e=>e.type==="runnerBoss"),cbToilet=enemies.find(e=>e.type==="toiletBoss");player.x=4680;player.y=455;player.inv=10000;cameraX=4240;chaseStarted=true;cbRunner.x=4810;cbToilet.x=4950;cbRunner.y=cbToilet.y=455;cbRunner.onGround=cbToilet.onGround=true;mode="visual-snapshot";render()');
   await image(prefix+'-stage4-pair');
   await ev('mode="playing";damageEnemy(cbRunner);for(let i=0;i<22;i++)updateChaseBoss(cbRunner,16.6667,1);mode="visual-snapshot";render()');
   assert(await ev('cbRunner.hp===9&&chasePapers.length===1&&chaseFrame(cbRunner)===27'));
   await image(prefix+'-stage4-paper');
   await ev('voiceEnergy=3;chasePapers[0].x=player.x;chasePapers[0].y=player.y-30;updateChasePapers(0)');
   assert(await ev('voiceEnergy===0&&chasePapers.length===0&&player.hp===player.maxHp'));
   await ev('cbRunner.x=41;cbRunner.y=455;cbToilet.hp=1;damageEnemy(cbToilet);var frozenX=player.x,frozenY=player.y,frozenEnergy=voiceEnergy;mode="playing"');
   assert(await ev('bossAlive()&&chaseDefeatPhase()==="pan"&&!cbRunner.alive&&!cbToilet.alive&&!spellItems.some(i=>i.type==="barrier")'));
   // Real keyboard and touch input, plus an emulated pad held throughout the pan.
   await ev('window.__chasePad={connected:true,mapping:"standard",id:"cutscene",index:0,axes:[1,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===0||i===1||i===2,value:0}))};Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[window.__chasePad]})');
   if(mobile){const a=await center("stick"),b=await center("voice");await touch("touchStart",[{x:a.x+40,y:a.y,id:1},{...b,id:2}]);}
   else{await key("keyDown","d","KeyD");await key("keyDown","v","KeyV");await key("keyDown"," ","Space");}
   await sleep(100);
   assert(await ev('player.x===frozenX&&player.y===frozenY&&voiceEnergy===frozenEnergy&&voiceOwner===null&&Object.values(keys).every(v=>!v)'));
   if(mobile)await touch("touchEnd",[]);else{await key("keyUp","d","KeyD");await key("keyUp","v","KeyV");await key("keyUp"," ","Space");}
   await ev('updateChaseDefeat(chaseDefeat.panMs-chaseDefeat.elapsed);mode="visual-snapshot";render()');
   assert(await ev('chaseDefeatFrame()===24&&Math.abs(chaseDefeat.runner.x-cameraX-W/2)<.01&&Math.abs(chaseDefeat.runner.y-chaseDefeat.runner.h/2+chaseDefeat.offsetY-H/2)<.01'));
   await image(prefix+'-stage4-accident');
   await ev('mode="playing";updateChaseDefeat(CHASE_ACCIDENT_MS);mode="visual-snapshot";render()');
   assert(await ev('chaseDefeatFrame()===25&&bossAlive()'));
   await image(prefix+'-stage4-soul');
   await ev('mode="playing";updateChaseDefeat(CHASE_DEFEAT_MS-CHASE_ACCIDENT_MS);mode="visual-snapshot";render()');
   assert(await ev('bossAlive()&&chaseDefeatPhase()==="reward"&&spellItems.some(i=>i.type==="barrier")&&powerups.some(i=>i.type==="maxHeart")'));
   await image(prefix+'-stage4-rewards');
   await ev('mode="playing";updateChaseDefeat(chaseDefeatTotal()-chaseDefeat.elapsed);mode="visual-snapshot";render()');
   assert(await ev('!bossAlive()&&cameraX===clamp(player.x-W*.36,0,WORLD_W-W)&&player.x===frozenX&&player.y===frozenY&&Object.values(keys).every(v=>!v)'));
   await image(prefix+'-stage4-return');
   await ev('delete navigator.getGamepads;');
   await ev('setMode("dead")');assert(await ev('__tracks.every(t=>t.paused)'));
   console.log('PASS '+prefix+' stage 4 actual sprite decoding, Opus playback, linked pair, paper and rewards');
 };
 await seeChase('desktop',false);await seeChase('mobile',true);

 const seePotatoDrop=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   const press=mobile?tap:click;
   await press('debugToggle');await ev('document.getElementById("debugStage").value="2";document.getElementById("debugLoadout").checked=true;');await press('debugLaunch');
   assert(await ev('level.coins.length===7&&level.coins.every(c=>!c.dropped)'));
   await ev('enemies=[makeEnemy({x:550,y:groundSurfaceAt(level.platforms,550),type:"walker"})];var potatoEnemy=enemies[0];potatoEnemy.vx=0;player.x=potatoEnemy.x;player.y=potatoEnemy.y-potatoEnemy.h-5;player.vy=8;player.onGround=false;player.inv=0;cameraX=160;voiceEnergy=30;update(16.6667);mode="visual-snapshot";render()');
   assert(await ev('!potatoEnemy.alive&&level.coins.filter(c=>c.dropped&&!c.taken).length===1&&voiceEnergy===30'));await image(prefix+'-potato-drop');
   await ev('var potato=level.coins.find(c=>c.dropped);var oldScore=totalScore,oldIbo=totalIbo,oldVoice=voiceEnergy;mode="playing"');
   for(let i=0;i<50&&!(await ev('potato.taken'));i++)await sleep(50);
   assert(await ev('potato.taken&&totalScore===oldScore+2&&totalIbo===oldIbo+1&&voiceEnergy===oldVoice+5'));await image(prefix+'-potato-collected');
   console.log('PASS '+prefix+' stage 2 seven potatoes, stomp drop and actual falling pickup');
 };
 await seePotatoDrop('desktop',false);await seePotatoDrop('mobile',true);
 const seeHeartDrop=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   await ev('debugMode=true;debugStartStage(1,true);level.platforms=[{x:0,y:455,w:5200,h:85}];enemies=[];level.hearts=[];level.coins=[];player.x=150;cameraX=0;var oldRng=Math.random;Math.random=()=>.0499;defeatEnemy({x:470,y:300,h:72,w:42,type:"flyer",alive:true});Math.random=oldRng;var heart=level.hearts[0];updateEnemyDrops(4);mode="visual-snapshot";render()');
   assert(await ev('heart.x===470&&!heart.drop.landed&&heart.y>264&&level.coins.length===1'));await image(prefix+'-heart-fall');
   await ev('for(let i=0;i<100;i++)updateEnemyDrops(1);render()');assert(await ev('heart.drop.landed&&heart.y+heart.drop.halfH===455'));await image(prefix+'-heart-land');
   await ev('mode="playing";player.x=heart.x;player.y=455;player.vy=0;player.hp=player.maxHp;update(0)');assert(await ev('!heart.taken'));
   await ev('player.hp=player.maxHp-2;var hp0=player.hp;update(0)');assert(await ev('heart.taken&&player.hp===hp0+1'));console.log('PASS '+prefix+' rare healing heart fall, full HP protection and +1');
 };
 await seeHeartDrop('desktop',false);await seeHeartDrop('mobile',true);

 const seeDeathDelay=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   await ev('debugMode=true;debugStartStage(2,true);level.platforms=[{x:0,y:455,w:5200,h:85}];enemies=[];level.coins=[];level.hearts=[];player.hp=1;player.inv=0;player.starTime=0;player.x=400;player.y=455;player.onGround=true;totalScore=42;var deathObserved=null;var deathObserver=new MutationObserver(()=>{if(mode==="dead"&&deathObserved===null)deathObserved=performance.now()});deathObserver.observe(document.getElementById("overlay"),{attributes:true,attributeFilter:["hidden"]});');
   await ev(mobile?'player.y=H+110;player.onGround=false;update(0)':'hurtPlayer(false)');
   assert(await ev('mode==="dying"&&player.dead&&player.hp===0&&document.getElementById("overlay").hidden&&document.getElementById("pause").disabled'));
   const deadline=await ev('deathDeadline');await image(prefix+'-death-delay');
   await key('keyDown','c','KeyC');await key('keyUp','c','KeyC');
   await key('keyDown','Escape','Escape');await key('keyUp','Escape','Escape');
   await ev('hurtPlayer(true);document.getElementById("action").click();document.getElementById("retry").click()');
   assert(await ev('mode==="dying"&&player.hp===0&&totalScore===42&&deathDeadline==='+deadline));
   const remaining=await ev('deathDeadline-performance.now()');
   if(remaining>150){await sleep(Math.max(0,remaining-150));assert(await ev('mode==="dying"&&document.getElementById("overlay").hidden'));}
   for(let i=0;i<30&&!(await ev('mode==="dead"'));i++)await sleep(50);
   assert(await ev('mode==="dead"&&!document.getElementById("overlay").hidden&&!document.getElementById("pause").disabled&&deathObserved!==null'));
   const delay=await ev('deathObserved-('+deadline+'-1500)');assert(delay>=1490&&delay<1750,'death delay '+delay);
   await image(prefix+'-game-over');await (mobile?tap:click)('retry');assert(await ev('mode==="playing"&&!player.dead&&player.hp===player.maxHp&&deathDeadline===null'));
   await sleep(150);assert(await ev('mode==="playing"'));console.log('PASS '+prefix+' death to game-over '+delay.toFixed(1)+' ms, blocked inputs, retry');
 };
 await seeDeathDelay('desktop',false);await seeDeathDelay('mobile',true);






 const seeHopperHorn=async(prefix,mobile)=>{
   await load(mobile?932:1280,mobile?430:800,mobile);
   await ev('debugMode=true;debugStartStage(1,true);mode="visual-snapshot";cameraX=0;screenShake=0;level.coins=[];level.hearts=[];powerups=[];player.x=-2000;enemies=[];var originalFrame=spriteFrame;var originalHorn=drawHopperHorn;var hornCalls=[];spriteFrame=(o,isEnemy)=>o.testFrame??originalFrame(o,isEnemy);drawHopperHorn=function(frame,scale){const anchor=hopperHornAnchor(frame,scale),m=ctx.getTransform();hornCalls.push({name:frame.name,x:m.e,y:m.f,flip:m.a,anchor});originalHorn(frame,scale);};for(const direction of [-1,1])for(let i=0;i<8;i++){const e=makeEnemy({x:76+i*116,y:direction===-1?255:420,type:"hopper"});e.testFrame=i;e.facing=direction;e.alive=true;enemies.push(e);}enemies.push(makeEnemy({x:480,y:530}));render()');
   const calls=await ev('hornCalls.slice(-16)');assert.equal(calls.length,16);
   for(let i=0;i<calls.length;i++){const c=calls[i];assert(c.name.startsWith('enemy_')&&Math.abs(c.flip)==1);assert(Math.abs(c.x-(76+(i%8)*116))<.001);assert.equal(c.y,i<8?255:420);assert.equal(c.flip,i<8?1:-1);assert(c.anchor.y<0&&c.anchor.scale>0);}
   assert.equal(new Set(calls.slice(0,8).map(c=>c.anchor.y)).size>=6,true);
   await image(prefix+'-hopper-horn-frames');console.log('PASS '+prefix+' hopper horn attached across eight frames and both facing directions');
 };
 await seeHopperHorn('desktop',false);await seeHopperHorn('mobile',true);

 await load(430,932,true);assert(await ev('getComputedStyle(document.getElementById("rotate")).display==="grid"'));await image('mobile-portrait');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 // Goal and gate art on every stage. Test both boss-locked and unlocked snapshots.
 await load(1280,800,false);
 for(let stage=1;stage<=10;stage++){
   await ev('debugMode=true;debugStartStage('+stage+',true);mode="visual-snapshot";player.x=level.goalX-245;player.y=FLOOR_Y;cameraX=clamp(player.x-W*.36,0,WORLD_W-W);goalPulse=720;render()');
   const locked=[2,3,4,5,6,7,10].includes(stage);
   assert(await ev('bossAlive()==='+locked+'&&(level.bossGate!==null)==='+locked+'&&level.goalX===5050'));
   if(stage===1||stage===10)await image('goal-stage'+stage+(locked?'-locked':'-open'));
   if(locked){await ev('enemies.forEach(e=>e.alive=false);if(tank6On())tank6.bossHp=0;render()');assert(await ev('!bossAlive()&&level.bossGate===level.goalX-70'));if(stage===10)await image('goal-stage10-open');}
 }
 await load(932,430,true);
 await ev('debugMode=true;debugStartStage(10,true);mode="visual-snapshot";player.x=level.goalX-245;player.y=FLOOR_Y;cameraX=clamp(player.x-W*.36,0,WORLD_W-W);goalPulse=720;render()');
 await image('goal-mobile-locked');
 console.log('PASS: goal art all ten stages, lock/unlock coordinates, desktop/mobile snapshots');
 // New procedural bat silhouettes and actual dive states, on desktop and mobile.
 for(const mobile of [false,true]){
   await load(mobile?932:1280,mobile?430:800,mobile);
   const prefix=mobile?"mobile":"desktop";
   await ev('debugMode=true;debugStartStage(7,true);var sb=enemies.find(e=>e.type==="screwBat"),fly=enemies.find(e=>e.type==="flyer");enemies=[sb,fly];fly.x=sb.homeX-145;fly.y=FLOOR_Y-105;player.x=sb.homeX-220;player.y=FLOOR_Y;player.onGround=true;player.inv=100000;sb.diveCooldown=0;cameraX=clamp(player.x-W*.36,0,WORLD_W-W);mode="visual-snapshot";drawSprite(fly,true);render()');
   await image(prefix+'-bat-hover');
   await ev('mode="playing";updateScrewBat(sb,0);mode="visual-snapshot";render()');assert(await ev('sb.diveState==="warn"&&sb.diveX<sb.x'));await image(prefix+'-bat-warn');
   await ev('updateScrewBat(sb,SCREW_WARN_MS);updateScrewBat(sb,SCREW_DIVE_MS*.5);render()');assert(await ev('sb.diveState==="fall"&&sb.y>sb.diveFromY'));await image(prefix+'-bat-spin');
   await ev('updateScrewBat(sb,SCREW_DIVE_MS*.5);render()');assert(await ev('sb.diveState==="rest"&&sb.y===sb.diveGround-1'));await image(prefix+'-bat-rest');
 }
 console.log('PASS: bat hover, fixed shadow, spin, rest desktop/mobile');
 // The vehicle map is a separate screen mode; check real assets and all viewport sizes.
 for(const [width,height,mobile] of [[1280,800,false],[932,430,true],[480,270,true]]){
   await load(width,height,mobile);
   await ev('debugMode=true;debugStartStage(6,true);player.x=3490;player.y=groundSurfaceAt(level.platforms,player.x);tank6.started=true;tank6.zoom=.58;cameraX=3200;tank6.drones=[{x:3960,y:150,phase:0,age:0,dead:null,mark:0}];mode="visual-snapshot";render()');
   assert(await ev('tank6On()&&typeof drawBojigenTank==="function"&&typeof IboDroneMia.draw==="function"&&typeof IboTankMia.drawTank==="function"&&typeof Stage6Scenery.drawTree==="function"'));
   await image('tank6-'+width);
   // Real Canvas regression for the new cartoon spark art, including the warning and in-flight frame.
   for(const age of [100,500,900]){
     assert(await ev('tank6.hazards=[{x:3960,y:455,fromY:150,age:'+age+',hit:false,kind:"wisp",spark:true}];renderTank6();true'));
   }
   await image('tank6-spark-'+width);await ev('tank6.hazards=[]');

   await ev('mode="playing";clearKeys();tank6AirAction();mode="visual-snapshot";render()');
   assert(await ev('tank6.duck>0&&tank6.airCues.length===1&&tank6.drones[0].dead===null'));await image('tank6-air-'+width);
   await ev('debugMode=true;debugStartStage(7,true);mode="visual-snapshot";render()');assert(await ev('!tank6On()&&tank6===null&&stageIndex===6'));
 }
 console.log('PASS: stage 6 vehicle rendering, Wisp, crouch animation, 480px/932px/desktop viewports, stage 7 restoration');


 console.log('PASS Chrome: desktop real click/key movement/jump/pause; all 10 stages; clear/dead; mobile real touch movement/jump, debug panel bounds, boss awakening (actual collision, freeze and phase II; legacy audio API on mobile), portrait orientation; gas/landing/defeat/hurt, RAF hit-stop recovery, desktop/mobile slope traversal, 10 slope snapshots, terrain voice wall glyphs; three spell pickups, cut-in, keyboard/touch barrier/charge/dash; fonts; 0 JS errors and 0 external requests');
}finally{if(ws)ws.close();p.kill();}
