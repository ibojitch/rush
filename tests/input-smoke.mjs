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

 const pause=()=>sleep(100);
 const setupPad=async()=>{await ev('window.__pad={connected:true,mapping:"standard",id:"Mock Standard",index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[window.__pad]});');await pause();};
 const padButton=async(i,on)=>{await ev('__pad.buttons['+i+'].pressed='+on);await pause();};
 const axis=async n=>{await ev('__pad.axes[0]='+n);await pause();};
 const state=expr=>ev('!!('+expr+')');
 const check=async(expr,msg)=>{if(!await state(expr))throw Error(msg+' '+JSON.stringify(await ev('({mode,stageIndex,now:performance.now(),clearInputUnlockAt,padMenuHeld,padUpperHeld,padIdentity,pad:window.__pad?.buttons.map(b=>b.pressed)})')));};
 await load(932,430,true);await tap('action');
 await ev('debugMode=true;debugStartStage(1,true);enemies=[];level.platforms=[{x:0,y:455,w:5200,h:85}];player.x=1500;player.y=455;player.onGround=true;player.inv=100000;');
 await check('stage6SupportInterval()===1500','touch support default');
 await key('keyDown','ArrowRight','ArrowRight');await pause();await check('stage6SupportInterval()===2016','physical keyboard normal support');
 await key('keyUp','ArrowRight','ArrowRight');await pause();await check('stage6SupportInterval()===2016','keyboard mode persists while neutral');
 const aidStick=await center('stick');await touch('touchStart',[{x:aidStick.x-30,y:aidStick.y,id:1}]);await pause();await touch('touchEnd',[]);await pause();await check('stage6SupportInterval()===1500','touch resumes assist');
 await setupPad();await check('stage6SupportInterval()===2016','connected neutral gamepad normal support');
 console.log('PASS Stage 6 touch assistance input classification');
 // Actual browser touch and keyboard events plus a simulated Standard Gamepad API.
 const a=await center('stick'), left={x:a.x-30,y:a.y,id:1},right={x:a.x+30,y:a.y,id:1};
 await touch('touchStart',[left]);await pause();await check('keys.arrowleft&&!keys.arrowright','touch left');
 await key('keyDown','ArrowRight','ArrowRight');await pause();await check('keys.arrowright&&!keys.arrowleft','keyboard beats touch');
 await touch('touchEnd',[]);await pause();await check('keys.arrowright','touch release cannot clear keyboard');
 await touch('touchStart',[left]);await axis(-1);await check('keys.arrowleft&&!keys.arrowright','pad beats keyboard');
 await axis(0);await check('keys.arrowright&&!keys.arrowleft','keyboard resumes after neutral pad');
 await key('keyUp','ArrowRight','ArrowRight');await pause();await check('keys.arrowleft&&!keys.arrowright','touch resumes');
 await touch('touchEnd',[]);await pause();await check('!keys.arrowleft&&!keys.arrowright','all release');
 await axis(-.15);await check('!keys.arrowleft&&!keys.arrowright','dead zone');
 await padButton(15,true);await check('keys.arrowright','dpad');
 await padButton(15,false);await axis(0);
 await key('keyDown','ArrowLeft','ArrowLeft');await padButton(0,true);await check('keys.arrowleft&&keys[" "]','nonconflicting actions merge');
 await padButton(0,false);await key('keyUp','ArrowLeft','ArrowLeft');
 await padButton(2,true);await check('keys.i','pad shot');await padButton(2,false);
 // Pause resets capture, repeat, and voice without firing.
 await touch('touchStart',[right]);await axis(1);await padButton(0,true);
 await padButton(9,true);await check('mode==="paused"&&!keys.arrowright&&!keys[" "]&&document.getElementById("stick").getAttribute("aria-valuenow")==="0"','pause clears all');
 await touch('touchMove',[left]);await key('keyDown','ArrowLeft','ArrowLeft');await key('keyUp','ArrowLeft','ArrowLeft');await check('!keys.arrowleft&&!keys.arrowright','paused input ignored');
 await padButton(9,false);await padButton(9,true);await check('mode==="playing"&&!keys.arrowright&&!keys[" "]','pause resume blocks held controls');
 await touch('touchMove',[left]);await touch('touchEnd',[]);await check('!keys.arrowleft&&!keys.arrowright','old capture cannot revive');
 await padButton(9,false);await axis(0);await padButton(0,false);
 await axis(-1);await check('keys.arrowleft','pad releases then rearms');
 await ev('__pad.connected=false');await pause();await check('!keys.arrowleft','disconnect clears pad only');
 await setupPad();
 // Charge priority and no ghost voice attack after pause or preemption.
 await ev('equipSpell("unko");voiceEnergy=100;spellShots=[];player.x=1500;player.y=455;player.onGround=true;');
 const v=await center('voice');await touch('touchStart',[{...v,id:2}]);await pause();await check('voiceOwner==="touch"&&!!spellHold','touch charge');
 await key('keyDown','v','KeyV');await pause();await check('voiceOwner==="keyboard"&&!!spellHold','keyboard preempts touch');
 await padButton(1,true);await check('voiceOwner==="pad"&&!!spellHold','pad preempts keyboard');
 await touch('touchEnd',[]);await key('keyUp','v','KeyV');await check('voiceOwner==="pad"&&spellShots.length===0','lower release no fire');
 await padButton(1,false);await check('!voiceOwner&&!spellHold&&spellShots.length===1','pad release fires once');
 await ev('spellShots=[];voiceEnergy=100;');await padButton(1,true);await padButton(9,true);await check('mode==="paused"&&!voiceOwner&&!spellHold&&spellShots.length===0','charged pause cancels');
 await padButton(9,false);await padButton(9,true);await padButton(9,false);await padButton(1,false);await check('mode==="playing"&&spellShots.length===0','release after pause no fire');
 // Stale key repeat must not resurrect keyboard state after resume.
 await key('keyDown','ArrowRight','ArrowRight');await key('keyDown','Escape','Escape');await key('keyUp','Escape','Escape');
 await key('keyDown','Escape','Escape');await key('keyUp','Escape','Escape');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',autoRepeat:true});await pause();await check('mode==="playing"&&!keys.arrowright','stale repeat blocked');await key('keyUp','ArrowRight','ArrowRight');
 // Title modal and keyboard focus.
 await key('keyDown','Escape','Escape');await key('keyUp','Escape','Escape');await tap('titleBack');await sleep(400);await tap('quitYes');await check('mode==="title"&&document.activeElement.id==="action"','title focus restored');
 await padButton(9,true);await check('mode==="playing"','pad starts game');await padButton(9,false);

 // Verify gamepad ordinary voice uses the same charge tiers, and rejects unrecognised mappings.
 await ev('currentSpell=null;koeItemState="collected";syncVoiceUI();voiceEnergy=100;voiceAttacks=[];');
 await padButton(1,true);await sleep(520);await padButton(1,false);await check('voiceEnergy===70&&voiceAttacks.filter(v=>!v.hostile).length===1','normal pad charge tier');
 await ev('voiceAttacks=[];voiceEnergy=100;koeItemState="pending";syncVoiceUI();');await padButton(1,true);await check('!voiceOwner&&!spellHold','locked voice cannot begin');await padButton(1,false);await check('voiceEnergy===100&&voiceAttacks.length===0','locked voice cannot fire');
 await ev('__pad.mapping=""');await pause();await axis(1);await check('!keys.arrowright','nonstandard controller ignored');await axis(0);
 await setupPad();await ev('equipSpell("barrier");voiceEnergy=100;');await padButton(1,true);await sleep(600);await check('barrierActive&&barrierLocked','gamepad barrier hold');await padButton(1,false);await check('!barrierActive&&!barrierLocked','gamepad barrier release');

 // Clear-screen real keyboard, touch and simulated gamepad: early presses are dropped, not queued.
 const clear=async()=>{await ev('debugMode=true;debugStartStage(1,true);enemies=[];player.x=level.goalX+10;player.y=455;player.inv=100000;update(0)');await check('mode==="clear"&&stageIndex===0&&document.getElementById("retry").hidden&&document.getElementById("retry").getClientRects().length===0&&document.activeElement.id==="action"','clear single visible action');};
 const tapKey=async(k,code)=>{await key('keyDown',k,code);await key('keyUp',k,code);};
 await clear();await padButton(3,true);await padButton(9,true);await check('mode==="clear"&&stageIndex===0','early upper and Start ignored');
 await sleep(1100);await check('mode==="clear"&&stageIndex===0','held buttons do not queue a transition');
 await padButton(3,false);await padButton(9,false);await padButton(0,true);await padButton(0,false);await check('mode==="clear"','jump cannot advance');await padButton(3,true);await check('mode==="playing"&&stageIndex===1','upper advances after guard');await padButton(3,false);
 await clear();await padButton(9,true);await padButton(9,false);await sleep(1100);await check('mode==="clear"','early Start released still ignored');await padButton(9,true);await check('mode==="playing"&&stageIndex===1','fresh Start advances');await padButton(9,false);
 for(const [k,c] of [['z','KeyZ'],['x','KeyX'],[' ','Space'],['i','KeyI']]){
   await clear();await tapKey(k,c);await check('mode==="clear"&&stageIndex===0','early '+c+' ignored');await sleep(1050);
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:c,autoRepeat:true});await key('keyUp',k,c);await check('mode==="clear"','repeat '+c+' ignored');
   await tapKey(k,c);await check('mode==="playing"&&stageIndex===1','fresh '+c+' advances');
 }
 await clear();await tapKey('Enter','Enter');await check('mode==="playing"&&stageIndex===1','Enter immediate');
 await clear();await tap('action');await check('mode==="playing"&&stageIndex===1','touch immediate');
 await ev('debugStartStage(10,true);setMode("clear")');await check('document.getElementById("retry").hidden&&stageIndex===9','final stage single action');await tapKey('Enter','Enter');await check('mode==="playing"&&stageIndex===0','completion starts new run');
 console.log('PASS clear screen: keyboard, immediate Enter/touch, upper/Start guard, held/repeated presses, final clear');

 // Game-over menu: real focus/visible selection, keyboard and pad navigation.
 const dead=async(n=3)=>{await ev('debugMode=true;debugStartStage('+n+',true);runMaxHp=5;setMode("dead")');await check('mode==="dead"&&stageIndex==='+ (n-1),'game-over stage');};
 const choice=async(id)=>await check('deadMenuChoice==="'+id+'"&&document.activeElement.id==="'+id+'"&&document.getElementById("overlay").getAttribute("data-dead-choice")==="'+id+'"&&getComputedStyle(document.getElementById("'+id+'")).outlineStyle==="solid"','visible selected '+id);
 await dead();await choice('retry');await image('continue-default');
 await tapKey('ArrowLeft','ArrowLeft');await choice('action');
 await tapKey('ArrowDown','ArrowDown');await choice('retry');await tapKey(' ','Space');await check('mode==="playing"&&stageIndex===2&&runMaxHp===4','keyboard continue');
 await dead();await tapKey('ArrowUp','ArrowUp');await choice('action');await tapKey('x','KeyX');await check('mode==="playing"&&stageIndex===0&&runMaxHp===3','keyboard selected restart');
 await dead();await axis(-1);await choice('action');await sleep(350);await choice('action');await axis(0);await axis(1);await choice('retry');await axis(0);await padButton(9,true);await check('mode==="playing"&&stageIndex===2&&runMaxHp===4','Start selected continue');await padButton(9,false);
 await dead();await ev('__pad.axes[1]=-1');await pause();await choice('action');await ev('__pad.axes[1]=0');await pause();await padButton(13,true);await choice('retry');await padButton(13,false);
 await padButton(14,true);await choice('action');await padButton(14,false);await padButton(3,true);await check('mode==="playing"&&stageIndex===0','upper selected restart');await padButton(3,false);
 await ev('debugMode=true;debugStartStage(3,true)');await axis(-1);await ev('setMode("dead")');await pause();await choice('retry');await axis(0);await axis(-1);await choice('action');await axis(0);
 await dead(1);await choice('action');await axis(1);await choice('action');await axis(0);await tapKey('Enter','Enter');await check('mode==="playing"&&stageIndex===0','stage-one only');
 console.log('PASS game over: default continue focus and outline, arrows, horizontal/vertical stick, d-pad, held stick guard, selected keyboard/pad confirm, stage-one only');

 // Read actual canvas pixel from red HUD; no gradient/white outline in interior.
 const red=await ev('(()=>{const c=document.createElement("canvas").getContext("2d");new Function("ctx","return ("+drawHudHeart.toString()+")")(c)(64,34,true);return Array.from(c.getImageData(64,33,1,1).data)})()');assert.deepEqual(red,[255,0,0,255]);await image('red-hud');
 // Real mobile HUD bounds, touch-control rectangles and airborne sprite artwork.
 for(const [width,height,mobile] of [[932,430,true],[480,270,true],[1280,800,false]]){
   await load(width,height,mobile);
   if(!mobile)await check('stage6SupportInterval()===2016','desktop normal support');
   for(const zoom of [.78,.58]){
     const r=await ev(`(()=>{debugMode=true;debugStartStage(6,true);mode="visual-snapshot";tank6.zoom=${zoom};cameraX=1000;player.x=1450;player.y=tank6Pose(player.x).y;tank6.drones=[{x:1250,y:55,kind:"ufo",hp:6,phase:0,age:0,dead:null,mark:0},{x:1450,y:155,kind:"wisp",hp:1,phase:0,age:0,dead:null,mark:0},{x:1650,y:243,kind:"ufo",hp:6,phase:0,age:0,dead:null,mark:0}];
       const panels=[],old=hudPanel;try{hudPanel=(x,y,w,h,accent)=>{const m=ctx.getTransform();panels.push({x:m.a*x+m.e,y:m.d*y+m.f,w:m.a*w,h:m.d*h});old(x,y,w,h,accent);};renderTank6();}finally{hudPanel=old;}
       const b=canvas.getBoundingClientRect(),controls=["stick","shot","voice"].map(id=>document.getElementById(id)).filter(e=>!e.hidden&&getComputedStyle(e).visibility!=="hidden").map(e=>{const c=e.getBoundingClientRect();return{x:(c.left-b.left)*W/b.width,y:(c.top-b.top)*H/b.height,w:c.width*W/b.width,h:c.height*H/b.height};}).filter(c=>c.w>0&&c.h>0);
       const sky=tank6.drones.map(d=>({top:tank6ViewY(tank6.zoom)+(d.y-45)*tank6.zoom,bottom:tank6ViewY(tank6.zoom)+(d.y+45)*tank6.zoom}));return {panels,controls,sky};})()`);
     assert.equal(r.panels.length,2);
     if(mobile){
       assert(r.controls.length>=2,JSON.stringify(r));
       assert(r.panels.every(p=>p.x>=269&&p.x+p.w<=691&&p.y>=379&&p.y+p.h<=540),JSON.stringify(r));
       const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
       assert(r.panels.every(p=>r.controls.every(c=>!overlap(p,c))),JSON.stringify(r));
       assert(r.sky.every(g=>g.top>=0&&g.bottom<380),JSON.stringify(r));
       await image('stage6-hud-'+width+'-'+String(zoom).replace('.',''));
     }else assert(r.panels[0].x===13&&r.panels[0].y===12&&r.panels[1].x===646&&r.panels[1].y===12,JSON.stringify(r));
   }
 }
 console.log('PASS Stage 6 HUD: mobile control gap / visible three sky rows at both zooms, desktop HUD unchanged');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS Chrome mobile-equivalent: priority, multi-input releases, dead zone, d-pad, jump/shot, pause/capture, disconnect, voice preemption, stale key, title focus, gamepad title entry, pure-red HP');
}finally{if(ws)ws.close();p.kill();}
