const fs=require('fs'),vm=require('vm'),assert=require('assert');
const manualClears=new Set((process.env.RUSH_MANUAL_CLEAR_STAGES||'').split(',').filter(Boolean).map(Number));
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const audioCode=fs.readFileSync(process.env.RUSH_LEGACY_AUDIO||require('path').join(__dirname,'..','audio.js'),'utf8');
function losslessWebpSize(file){
  const b=fs.readFileSync(file);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,16),'WEBPVP8L');assert.equal(b[20],0x2f);
  const bits=b.readUInt32LE(21);assert.equal((bits>>>28)&1,1);assert.equal(bits>>>29,0);return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];
}
const atlasSize=losslessWebpSize(require('path').join(__dirname,'..','ibojigen_sprite_atlas.webp'));
const gameCode=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const lyricsCode=fs.readFileSync(require('path').join(__dirname,'..','assets','stage03-lyrics.js'),'utf8');
const companionCode=fs.readFileSync(require("path").join(__dirname,"..","assets","kire-companion.js"),"utf8");
const tankCode=["player-tank-render.js","enemy-tank-render.js","drone-render.js","stage6-scenery.js","stage6-fx-mia.js","mia-ufo-art.js","kire-v2.js","stage6-ally.js","stage6-campfire.js","stage6-arcade.js"].map(n=>fs.readFileSync(require("path").join(__dirname,"..","assets","tanks",n),"utf8")).join("\n");
const code=audioCode+"\n"+lyricsCode+"\n"+companionCode+"\n"+tankCode+"\n"+gameCode;
const elements=new Map(),handlers={},storage=new Map();const gradient={addColorStop(){}};
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>k in o?o[k]:()=>{}});
const audioStats={oscillators:0};
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}),node=()=>({connect(){}});
class FakeAudioContext{
 constructor(){this.currentTime=0;this.sampleRate=44100;this.state="running";this.destination=node();}
 createGain(){return {...node(),gain:param()}} createDynamicsCompressor(){return node()} createDelay(){return {...node(),delayTime:param()}}
 createOscillator(){audioStats.oscillators++;return {...node(),detune:param(),frequency:param(),start(){},stop(){}}} createBiquadFilter(){return {...node(),frequency:param()}}
 createBuffer(channels,length){return {getChannelData:()=>new Float32Array(length)}} createBufferSource(){return {...node(),start(){}}} resume(){}
}
function el(id){if(!elements.has(id))elements.set(id,{width:960,height:540,hidden:false,textContent:'',classList:{add(){},remove(){}},addEventListener(){},setAttribute(){},setPointerCapture(){},getContext:()=>ctx,click(){this.onclick?.()}});return elements.get(id)}
const sandbox={console,Math,AudioContext:FakeAudioContext,performance:{now:()=>1000},setTimeout:()=>0,requestAnimationFrame:()=>0,Image:class{},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},addEventListener(type,fn){(handlers[type]??=[]).push(fn)},document:{getElementById:el,addEventListener(){},querySelectorAll:()=>[]},window:{}};
vm.createContext(sandbox);vm.runInContext(code,sandbox);
function run(code){return vm.runInContext(code,sandbox)}
run('atlasReady=true;atlas.naturalWidth=1024;atlas.naturalHeight=576;mode="playing";');
assert.equal(run('SPRITE_TILES.flat().length'),16);
assert.equal(run('new Set(SPRITE_TILES.flat().map(f=>f.name)).size'),16);
assert.deepEqual(atlasSize,[1024,576]);
for(const [ms,key] of [[0,'p'],[100,'p'],[100.01,'s'],[250,'s'],[250.01,'b'],[500,'b'],[500.01,'v']])assert.equal(run('chargeKey('+ms+')'),key);
assert(run('SPRITE_TILES[1].every(frame=>{const scale=86/SPRITE_TILES[1][0].h,a=hopperHornAnchor(frame,scale);return Number.isFinite(a.x)&&a.scale>0&&Math.abs((a.y+frame.h*scale)-frame.w*scale*.085)<1e-8})'));
assert(run('new Set(SPRITE_TILES[1].map(f=>hopperHornAnchor(f,86/SPRITE_TILES[1][0].h).y)).size>=6'));
console.log('PASS: hopper horn anchor follows each of eight tight sprite frame bounds');
assert.equal(run('SPRITE_ATLAS.width'),1024);assert.equal(run('SPRITE_ATLAS.height'),576);run('render()');
assert.deepEqual(run('({...SHOT_RANGE_TILE})'),{x:134,y:386,w:116,h:188});assert.deepEqual(run('({...JUMP_UP_TILE})'),{x:258,y:487,w:124,h:87});
assert.deepEqual(run('({...DRIED_POTATO_TILE})'),{x:386,y:476,w:124,h:89});
const actualTiles=run('SPRITE_TILES.flat().map(({x,y,w,h})=>({x,y,w,h}))').concat([run('({...KOE_TILE})'),run('({...SHOT_RANGE_TILE})'),run('({...JUMP_UP_TILE})'),run('({...DRIED_POTATO_TILE})')]);
for(const tile of actualTiles){assert(tile.x>=0&&tile.y>=0);assert(tile.x+tile.w<=1024&&tile.y+tile.h<=576)}
assert.deepEqual(run('overlapCenter({x:10,y:20,w:30,h:20},{x:25,y:25,w:20,h:30})'),{x:32.5,y:32.5});
assert(run('shotTrailEndpoints({x:500,y:200,vx:7,vy:0}).tailX<500'));assert(run('shotTrailEndpoints({x:500,y:200,vx:-7,vy:0}).tailX>500'));
assert.equal(run('shotItemState'),'pending');run('resetLevel();mode="playing";keys.i=true;update(16.6667);keys.i=false');assert.equal(run('shots.length'),0);assert.equal(el('shot').hidden,true);assert(!el('controlsHelp').textContent.includes('ミサイル'));assert(!el('controlsHelp').textContent.includes('コンティニュー')&&!el('controlsHelp').textContent.includes('ステージ1へ'));assert(el('controlsHelp').textContent.includes('Esc 一時停止'));run('shotItemState="collected";syncShotUI();syncControlsHelp()');assert(el('controlsHelp').textContent.includes('I / Z ミサイル'));
assert.equal(run('typeof sfx.shotUnlock'),'function');
assert.equal(run('typeof sfx.voiceAttack'),'function');
assert.equal(run('typeof RushSound.resetMusic'),'function');
assert(html.includes('<script src="audio.js?v=0.98"></script>'));assert(!gameCode.includes('createOscillator'));assert(!gameCode.includes('createBufferSource'));
run('audio();sfx.shot();RushSound.updateMusic({dt:200,player:{starTime:0},theme:{notes:[261.63,329.63,392,523.25,440]},stageIndex:0})');assert(audioStats.oscillators>0);const audioCount=audioStats.oscillators;run('RushSound.setMuted(true);sfx.jump()');assert.equal(audioStats.oscillators,audioCount);run('RushSound.setMuted(false)');
run('stompKills=0;koeItemState="pending";shotItemState="pending"');assert(run('gameOverHintCandidates(false)').includes('敵は 上からふみつけて たおすことができるぞ'));assert(!run('gameOverHintCandidates(false)').some(h=>h.includes('ボタンをおす長さ')));assert(run('gameOverHintCandidates(false)').some(h=>h.includes('芋')));
run('stompKills=1;koeItemState="collected";shotItemState="collected"');assert(!run('gameOverHintCandidates(true)').some(h=>h.includes('ふみつけて')));assert(run('gameOverHintCandidates(true)').some(h=>h.includes('ボタンをおす長さ')));assert(run('gameOverHintCandidates(true)').some(h=>h.includes('強い声')));
for(const facing of [-1,1]){
 run(`resetLevel();level.platforms=[{x:0,y:455,w:5200,h:85}];enemies=[];mode="playing";player.x=500;player.y=455;player.onGround=true;player.facing=${facing};keys.i=true;update(16.6667);keys.i=false;var bullet=shots[0];var origin=bullet.x-bullet.vx;var launchVy=bullet.vy;var n=0;while(bullet.alive&&n++<160)update(16.6667);`);
 assert(run('Math.sign(launchVy)')===-1);assert(run('Math.abs(bullet.vx)<8.5'));assert(run('Math.abs(bullet.x-origin)>180'));assert.equal(run('bullet.alive'),false);
}
assert(!code.includes('remainingX=600'));assert(!code.includes('travelX>=600'));assert(code.includes('s.vy+=currentShotGravity()*f'));
assert(!code.includes('previousY+s.r<=FLOOR_Y'));
run('resetLevel();mode="playing";player.y=455;player.onGround=false;player.coyote=90;keys[" "]=true;update(16.6667)');assert(run('player.vy<0'));run('clearKeys()');
run('resetLevel();mode="playing";player.y=455;player.onGround=false;player.coyote=90;keys.x=true;update(16.6667)');assert(run('player.vy<0'));run('clearKeys()');
run('resetLevel();mode="playing";player.x=500;player.y=455;player.onGround=true;keys.z=true;update(16.6667)');assert.equal(run('shots.length'),1);run('clearKeys()');
run('resetLevel();player.safeX=500;player.safeY=455;player.x=900;player.y=700;hurtPlayer(true)');assert.equal(run('player.x'),500);assert.equal(run('player.hp'),2);
run('player.hp=1;hurtPlayer(true)');assert.equal(run('mode'),'dying');assert(run('player.dead&&player.hp===0&&deathDeadline===2500'));assert.equal(el('overlay').hidden,true);assert.equal(el('pause').disabled,true);
run('var death0=deathDeadline;hurtPlayer(true);advanceDeath(deathDeadline-1,16.6667)');assert(run('mode==="dying"&&deathDeadline===death0&&player.hp===0'));
handlers.keydown.forEach(fn=>fn({key:'c',repeat:false,preventDefault(){}}));el('action').click();assert.equal(run('mode'),'dying');
run('advanceDeath(deathDeadline,16.6667)');assert.equal(run('mode'),'dead');assert.equal(el('overlay').hidden,false);assert.equal(el('pause').disabled,false);el('action').click();assert.equal(run('mode'),'playing');assert.equal(run('player.hp'),3);
assert.equal(run('STAGE_COUNT'),10);assert.equal(run('themes.length'),10);
assert.equal(run('stageLayouts.length'),10);
assert.equal(run('buildLevel(0).platforms.length'),14);assert.equal(run('buildLevel(0).enemySpawns.every(e=>!e.type)'),true);
for(let stage=0;stage<10;stage++)assert.equal(run(`buildLevel(${stage}).coins.length`),stage===0?14:stage===5?0:7,`stage ${stage+1} has incorrect map potato count`);
assert.equal(run('buildLevel(4).platforms.filter(p=>p.y<FLOOR_Y&&p.x>=4340).length'),1);
assert(run('buildLevel(4).platforms.some(p=>p.x===4480&&p.y===380&&p.w===210)'),"stage 5 needs a single boss-shot ledge");
assert(run('buildLevel(4).platforms.filter(p=>p.y<FLOOR_Y).every(p=>p.x+p.w<=4690)'),"stage 5 boss ledges must end before the boss");
assert.equal(run('buildLevel(4).enemySpawns.filter(e=>e.type!=="boss"&&e.x>=4400).length'),2);
for(let stage=1;stage<10;stage++){
 const gaps=run(`buildLevel(${stage}).platforms.filter(p=>p.y===FLOOR_Y).sort((a,b)=>a.x-b.x).slice(1).map((p,i)=>p.x-buildLevel(${stage}).platforms.filter(q=>q.y===FLOOR_Y).sort((a,b)=>a.x-b.x)[i].x-buildLevel(${stage}).platforms.filter(q=>q.y===FLOOR_Y).sort((a,b)=>a.x-b.x)[i].w)`);
 assert(gaps.every(gap=>gap<=150),`stage ${stage+1} has an overlong required floor gap`);
 assert(run(`buildLevel(${stage}).platforms.every(p=>p.w>=140)`));
 assert(run(`(()=>{const l=buildLevel(${stage});return l.coins.every(c=>l.platforms.some(p=>c.x>=p.x&&c.x<=p.x+p.w&&Math.abs(surfaceY(p,c.x)-player.h/2-c.y)<28))})()`),`stage ${stage+1} has an unsupported dried-potato pickup`);
 assert(run(`(()=>{const l=buildLevel(${stage});return l.hearts.every(h=>l.platforms.some(p=>h.x>=p.x&&h.x<=p.x+p.w&&Math.abs(surfaceY(p,h.x)-player.h/2-h.y)<28))})()`),`stage ${stage+1} has an unsupported heart`);
 assert(run(`(()=>{const l=buildLevel(${stage});return l.enemySpawns.filter(e=>!["flyer","screwBat"].includes(e.type)).every(e=>l.platforms.some(p=>e.x>=p.x&&e.x<=p.x+p.w&&Math.abs(surfaceY(p,e.x)-e.y)<.001))})()`),`stage ${stage+1} has an unsupported ground enemy`);
}
// Verify the actual shared terrain on every stage: slopes must stay shallow,
 // continuous, clear of ledges, and passable in both directions for walkers.
for(let stage=0;stage<10;stage++){
  if(stage===5)continue; // separate vehicle terrain tests below
  const result=run(`(()=>{const l=buildLevel(${stage}),src=${stage}===0?baseLevel:stageLayouts[${stage}],pf=l.platforms.filter(p=>p.profile),slopes=pf.flatMap(p=>p.profile.slice(1).map((b,i)=>(b[1]-p.profile[i][1])/(b[0]-p.profile[i][0])));
    if(!pf.length||!slopes.some(s=>s>0)||!slopes.some(s=>s<0)||slopes.some(s=>!Number.isFinite(s)||Math.abs(s)>Math.tan(Math.PI/12)))return "invalid gradient";
    if(l.platforms.length!==src.platforms.length||l.platforms.some((p,i)=>p.x!==src.platforms[i].x||p.y!==src.platforms[i].y||p.w!==src.platforms[i].w))return "changed layout";
    for(const p of pf){
      if(surfaceY(p,p.x)!==FLOOR_Y||surfaceY(p,p.x+p.w)!==FLOOR_Y||surfaceY(p,p.x+50)!==FLOOR_Y||surfaceY(p,p.x+p.w-50)!==FLOOR_Y)return "nonflat gap approach";
      for(const [x,y] of p.profile){if(y!==FLOOR_Y&&l.platforms.some(q=>q.y<FLOOR_Y&&x>=q.x-25&&x<=q.x+q.w+25))return "ledge overlap";}
      for(const direction of [1,-1])for(const speed of [1,4.8]){
        const x=direction>0?p.x+32:p.x+p.w-32;
        const obj={x,y:surfaceY(p,x),w:42,h:78,vx:direction*speed,vy:0,onGround:true};
        for(let n=0;n<3000;n++){
          moveAndCollide(obj,1,l.platforms);
          if(!obj.onGround||Math.abs(obj.y-surfaceY(p,obj.x))>.001)return "walk lost contact";
          if(direction>0?obj.x>=p.x+p.w-32:obj.x<=p.x+32)break;
          if(n===2999)return "walk stalled";
        }
      }
      const peak=p.profile.find(q=>q[1]!==FLOOR_Y),x=peak[0],y=surfaceY(p,x);
      let obj={x,y:y-95,w:42,h:78,vx:0,vy:0,onGround:false};
      for(let n=0;n<90&&!obj.onGround;n++)moveAndCollide(obj,1,l.platforms);
      if(!obj.onGround||Math.abs(obj.y-y)>.001)return "landing";
      obj.vy=-14.5;obj.onGround=false;moveAndCollide(obj,1,l.platforms);
      if(obj.onGround||obj.y>=y)return "jump";
      for(let n=0;n<100&&!obj.onGround;n++)moveAndCollide(obj,1,l.platforms);
      if(!obj.onGround||Math.abs(obj.y-y)>.001)return "jump landing";
      if(intersectsTerrain({x:x-1,y:y-7,w:2,h:3},p)||!intersectsTerrain({x:x-1,y:y-1,w:2,h:5},p))return "projectile boundary";
    }
    if(!l.coins.every(c=>l.platforms.some(p=>c.x>=p.x&&c.x<=p.x+p.w&&Math.abs(surfaceY(p,c.x)-player.h/2-c.y)<28)))return "coin unsupported";
    return "PASS";
  })()`);
  assert.equal(result,"PASS",`stage ${stage+1} slope regression: ${result}`);
}
console.log("PASS: 9 platform stages, both directions, two walking speeds, slope landing/jump, projectile boundaries, gap/ledge/item geometry");
assert.equal(run('enemyAttackOriginY({y:500,h:100})'),415);
run('debugMode=false;stageIndex=2;resetLevel();mode="playing";player.hp=1;voiceEnergy=4;shotItemState="pending";koeItemState="pending";shotRangeItemState="pending";jumpUpItemState="pending";syncShotUI();syncVoiceUI()');
handlers.keydown.forEach(fn=>fn({key:'d',ctrlKey:true,repeat:false,preventDefault(){}}));assert.equal(run('debugMode'),true);
handlers.keydown.forEach(fn=>fn({key:'f',ctrlKey:false,repeat:false,preventDefault(){}}));assert.equal(run('shotItemState'),'collected');assert.equal(run('koeItemState'),'collected');assert.equal(run('shotRangeItemState'),'collected');assert.equal(run('jumpUpItemState'),'collected');assert.equal(run('currentShotGravity()'),.15);assert(Math.abs(run('player.jump')-(-17.4))<1e-9);assert.equal(run('player.hp'),run('player.maxHp'));assert.equal(run('voiceEnergy'),run('VOICE_ENERGY_MAX'));
handlers.keydown.forEach(fn=>fn({key:'f',ctrlKey:false,repeat:false,preventDefault(){}}));assert.equal(run('currentShotGravity()'),.15);assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
handlers.keydown.forEach(fn=>fn({key:'5',ctrlKey:false,repeat:false,preventDefault(){}}));assert.equal(run('stageIndex'),4);assert.equal(run('mode'),'playing');assert.equal(run('shotItemState'),'pending');assert.equal(run('koeItemState'),'pending');assert.equal(run('shotRangeItemState'),'pending');assert.equal(run('jumpUpItemState'),'pending');assert.equal(run('currentShotGravity()'),.20);assert.equal(run('player.jump'),-14.5);
handlers.keydown.forEach(fn=>fn({key:'d',ctrlKey:true,repeat:false,preventDefault(){}}));assert.equal(run('debugMode'),false);
run('stageIndex=4;resetLevel();mode="playing";var boss=enemies.find(e=>e.type==="boss")');assert(run('boss'));assert.equal(run('boss.hp'),3);assert(run('bossAlive()'));assert.equal(run('level.bossGate'),run('level.goalX-70'));
run('player.x=level.goalX+1;update(16.6667)');assert.equal(run('mode'),'playing');
run('stageIndex=4;resetLevel();mode="playing";clearKeys();shotItemState="collected";enemies=enemies.filter(e=>e.type==="boss");var ledgeBoss=enemies[0];player.x=4620;player.y=380;player.onGround=true;player.facing=1;keys.i=true;update(16.6667);keys.i=false;for(let n=0;n<80&&ledgeBoss.hp===3;n++)update(16.6667)');assert.equal(run('ledgeBoss.hp'),2);
run('stageIndex=4;resetLevel();mode="playing";boss=enemies.find(e=>e.type==="boss")');
run('boss.hitCooldown=0;damageEnemy(boss)');assert.equal(run('boss.hp'),2);assert(run('boss.damageInv>0'));run('damageEnemy(boss)');assert.equal(run('boss.hp'),2);
run('boss.hitCooldown=0;boss.damageInv=0;damageEnemy(boss);boss.hitCooldown=0;boss.damageInv=0;damageEnemy(boss)');assert.equal(run('bossAlive()'),false);
run('player.x=level.goalX+1;update(16.6667)');assert.equal(run('mode'),'clear');
run('stageIndex=4;resetLevel();mode="playing";var contactBoss=enemies.find(e=>e.type==="boss");player.x=contactBoss.x;player.y=contactBoss.y;player.hp=3;player.starTime=0;update(0)');assert.equal(run('contactBoss.hp'),3);assert.equal(run('player.hp'),2);assert.notEqual(run('player.x'),run('contactBoss.x'));
run('stageIndex=4;resetLevel();mode="playing";var starBoss=enemies.find(e=>e.type==="boss");player.x=starBoss.x;player.y=starBoss.y;player.starTime=8000;const hpBeforeBossContact=player.hp;update(0)');assert.equal(run('starBoss.hp'),3);assert.equal(run('player.hp'),run('hpBeforeBossContact'));assert.notEqual(run('player.x'),run('starBoss.x'));
const enterClear=()=>run('stageIndex=0;resetLevel();mode="playing";player.x=level.goalX+1;player.y=455;update(16.6667)');
 const clearKey=(key,repeat=false)=>{let prevented=false;handlers.keydown.forEach(fn=>fn({key,repeat,preventDefault(){prevented=true}}));assert(prevented);};
 enterClear();assert.equal(run('mode'),'clear');assert(el('retry').hidden);assert.equal(run('clearInputUnlockAt-performance.now()'),1000);
 el('retry').click();assert.equal(run('mode'),'clear');
 for(const key of ['z','i','x',' ']){clearKey(key);assert.equal(run('stageIndex'),0);}
 clearKey('Enter',true);assert.equal(run('mode'),'clear');clearKey('Enter');assert.equal(run('mode'),'playing');assert.equal(run('stageIndex'),1);
 for(const key of ['z','i','x',' ']){enterClear();run('clearInputUnlockAt=performance.now()+1');clearKey(key);assert.equal(run('mode'),'clear');run('clearInputUnlockAt=performance.now()');clearKey(key,true);assert.equal(run('mode'),'clear');clearKey(key);assert.equal(run('mode'),'playing');assert.equal(run('stageIndex'),1);}
 console.log('PASS: clear menu single action, 1000ms guard, no key repeats, immediate Enter, Z/I/X/Space, hidden retry inert');
run('stageIndex=0;totalIbo=0;stageStartIbo=0;resetLevel();mode="playing"');
for(let i=0;i<10;i++){if(i===1)run('enemies.filter(e=>e.type==="flower").forEach(e=>defeatEnemy(e))');if(i===2)run('defeatEnemy(enemies.find(e=>e.type==="unkoBoss"))');if(i===3)run('defeatEnemy(enemies.find(isChaseBoss));updateChaseDefeat(chaseDefeatTotal())');if(i===4||i===9)run('enemies.find(e=>e.type==="boss").alive=false');if(i===5)run('tank6.bossHp=0');if(i===6)run('defeatEnemy(enemies.find(e=>e.type==="copterBoss"))');run('player.x=level.goalX+1;player.y=455;update(16.6667)');if(i===5)run('advanceTank6Campfire(TANK6_CAMPFIRE_TOTAL);clearInputUnlockAt=0');assert.equal(run('mode'),'clear');el('action').click();assert.equal(run('stageIndex'),(i+1)%10);run('render()');}
run('muted=true;stageIndex=0;resetLevel();player.x=level.goalX+1;mode="playing";update(16.6667)');el('action').click();assert.equal(run('muted'),true);
run('muted=false;stageIndex=0;resetLevel();player.x=level.goalX+1;mode="playing";update(16.6667)');el('action').click();assert.equal(run('muted'),false);
run('togglePause()');assert.equal(run('mode'),'paused');const x=run('player.x');run('keys.arrowright=true;update(16.6667)');assert.equal(run('player.x'),x);el('action').click();assert.equal(run('mode'),'playing');
for(let i=0;i<10;i++){run(`stageIndex=${i};resetLevel();mode="playing";player.inv=100000;for(let n=0;n<600;n++)update(16.6667);render()`);assert(run('enemies.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y))'));}
assert.equal(run('enemyCanShoot("walker",0)'),false);assert.equal(run('enemyCanShoot("hopper",1)'),true);assert.equal(run('enemyCanShoot("flyer",1)'),false);assert.equal(run('enemyCanShoot("hopper",2)'),true);assert.equal(run('enemyCanShoot("flyer",2)'),true);assert.equal(run('enemyCanShoot("walker",2)'),false);assert.equal(run('enemyCanShoot("walker",3)'),true);assert.equal(run('beamTuning(3).speed<beamTuning(4).speed'),true);assert.equal(run('beamTuning(3).cooldown>beamTuning(4).cooldown'),true);
run('stageIndex=1;resetLevel();mode="playing";const horned=enemies.find(e=>e.type==="hopper");player.x=horned.x;player.y=horned.y-player.h+12;player.vy=5;player.inv=0;update(0)');assert.equal(run('horned.alive'),true);assert.equal(run('player.hp'),2);
run('stageIndex=1;resetLevel();mode="playing";const starHorned=enemies.find(e=>e.type==="hopper");player.x=starHorned.x;player.y=starHorned.y;player.starTime=8000;const starHp=player.hp;update(0)');assert.equal(run('starHorned.alive'),false);assert.equal(run('player.hp'),run('starHp'));
run('muted=true;stageIndex=1;resetLevel();mode="playing";const shooter=enemies.find(e=>e.type==="hopper");player.x=700;player.y=455;shooter.x=400;shooter.y=455;shooter.onGround=true;shooter.beamCd=0;update(16.6667)');assert(run('enemyShots.length>0'));
// The first enemy drops KOE. A Stage 2 firing enemy drops the normal-shot unlock.
run('startFromStageOne();mode="playing";const firstEnemy=enemies[0];dropKoeItem(firstEnemy)');assert.equal(run('koeItemState'),'dropped');assert.equal(run('powerups.filter(p=>p.type==="koe").length'),1);
run('const koe=powerups.find(p=>p.type==="koe");player.x=koe.x;player.y=koe.y+player.h/2;update(0)');assert.equal(run('koeItemState'),'collected');assert.equal(run('voiceEnergy'),50);
assert(el('controlsHelp').textContent.includes('P / S / B / V 声攻撃'));
run('stageIndex=1;resetLevel();mode="playing";const shotEnemy=enemies.find(e=>e.type==="hopper");dropShotItem(shotEnemy)');assert.equal(run('shotItemState'),'dropped');assert.equal(run('powerups.filter(p=>p.type==="shot").length'),1);
run('const shotItem=powerups.find(p=>p.type==="shot");player.x=shotItem.x;player.y=shotItem.y+player.h/2;update(0)');assert.equal(run('shotItemState'),'collected');assert.equal(el('shot').hidden,false);
run('stageIndex=1;koeItemState="pending";shotItemState="pending";resetLevel();mode="playing";var fallbackWalker=enemies.find(e=>e.type==="walker");var unlockHopper=enemies.find(e=>e.type==="hopper");dropKoeItem(fallbackWalker)');assert.equal(run('koeItemState'),'dropped');assert(run('fallbackWalker.x<unlockHopper.x'));run('koeItemState="collected";dropShotItem(unlockHopper)');assert.equal(run('shotItemState'),'dropped');assert.equal(run('shotDropPosition.x'),run('unlockHopper.x'));run('shotItemState="collected"');
run('stageIndex=2;resetLevel()');assert.equal(run('koeItemState'),'collected');assert.equal(run('shotItemState'),'collected');
run('restartCurrentStage()');assert.equal(run('koeItemState'),'collected');assert.equal(run('shotItemState'),'collected');
// Stage 3: the first defeated enemy drops one permanent shot-range upgrade.
run('stageIndex=2;koeItemState="collected";shotItemState="collected";shotRangeItemState="pending";shotRangeDropPosition=null;shotRangeDropStage=null;resetLevel();mode="playing";var rangeEnemy=enemies.find(e=>e.type==="walker")||enemies[0];var rangeSecond=enemies.find(e=>e!==rangeEnemy);defeatEnemy(rangeEnemy);var savedRangeX=shotRangeDropPosition.x;var savedRangeY=shotRangeDropPosition.y;defeatEnemy(rangeSecond)');
assert.equal(run('shotRangeItemState'),'dropped');assert.equal(run('powerups.filter(p=>p.type==="shotRange").length'),1);
run('resetLevel()');assert.equal(run('powerups.filter(p=>p.type==="shotRange"&&p.x===savedRangeX&&p.y===savedRangeY).length'),1);
run('mode="playing";var rangeItem=powerups.find(p=>p.type==="shotRange");player.x=rangeItem.x;player.y=rangeItem.y+player.h/2;update(0)');assert.equal(run('shotRangeItemState'),'collected');assert.equal(run('currentShotGravity()'),.15);assert.equal(run('GRAVITY'),.75);
run('shots=[{x:500,y:200,vx:1,vy:0,r:7,alive:true,travelX:0}];enemies=[];level.platforms=[];update(16.6667)');assert(Math.abs(run('shots[0].vy')-.15)<1e-6);
run('powerups=[{type:"shotRange",x:player.x,y:player.y-player.h/2,alive:true}];update(0)');assert.equal(run('currentShotGravity()'),.15);
// Stage 4: the first defeated enemy drops one permanent jump upgrade.
run('stageIndex=3;jumpUpItemState="pending";jumpUpDropPosition=null;jumpUpDropStage=null;resetLevel();mode="playing";var jumpEnemy=enemies[0];var jumpSecond=enemies.find(e=>e!==jumpEnemy);defeatEnemy(jumpEnemy);var savedJumpX=jumpUpDropPosition.x;var savedJumpY=jumpUpDropPosition.y;defeatEnemy(jumpSecond)');
assert.equal(run('jumpUpItemState'),'dropped');assert.equal(run('powerups.filter(p=>p.type==="jumpUp").length'),1);
run('resetLevel()');assert.equal(run('powerups.filter(p=>p.type==="jumpUp"&&p.x===savedJumpX&&p.y===savedJumpY).length'),1);
run('mode="playing";var jumpItem=powerups.find(p=>p.type==="jumpUp");player.x=jumpItem.x;player.y=jumpItem.y+player.h/2;update(0)');assert.equal(run('jumpUpItemState'),'collected');assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
run('powerups=[{type:"jumpUp",x:player.x,y:player.y-player.h/2,alive:true}];update(0)');assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
run('stageIndex=4;resetLevel()');assert.equal(run('shotRangeItemState'),'collected');assert.equal(run('jumpUpItemState'),'collected');assert.equal(run('currentShotGravity()'),.15);assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
run('restartCurrentStage()');assert.equal(run('shotRangeItemState'),'collected');assert.equal(run('jumpUpItemState'),'collected');assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
run('mode="playing";player.facing=1;voiceEnergy=VOICE_ENERGY_MAX;voiceAttacks=[];voiceFog=[];fireVoiceAttack("p");var shortVoice=voiceAttacks[0];fireVoiceAttack("v")');assert.equal(run('shortVoice.text'),'プ');assert(run('shortVoice.vx<0'));assert.equal(run('shortVoice.range'),run('W*.30'));assert.equal(run('voiceEnergy'),92);assert.equal(run('voiceAttacks.length'),1);assert.equal(run('voiceFog.length'),4);
run('voiceAttacks=[];fireVoiceAttack("v");var longVoice=voiceAttacks[0]');assert.equal(run('longVoice.text'),'ヴリヴリブー');assert(run('Math.abs(longVoice.vx)<Math.abs(shortVoice.vx)'));assert.equal(run('longVoice.range'),run('W*.70'));
run('mode="playing";koeItemState="collected";voiceEnergy=7;voiceAttacks=[];voiceFog=[];fireVoiceAttack("p")');assert.equal(run('voiceAttacks.length'),0);assert.equal(run('voiceFog.length'),4);assert.equal(run('voiceFog[0].color'),'#ffffff');assert.equal(el('voice').disabled,false);
run('voiceAttacks=[];level.platforms=[{x:0,y:300,w:5200,h:85}];player.x=500;player.y=307;player.facing=1;voiceEnergy=VOICE_ENERGY_MAX;fireVoiceAttack("p");update(0)');assert.equal(run('voiceAttacks.length'),1);
// Ground voice paths: rising and descending slopes, 90-degree walls,
 // flat gap crossing, excessive downward slopes, obstruction, and airborne collision.
const voicePathChecks=run(`(()=>{
 const flat={x:0,y:455,w:1200,h:85},ramp={...flat,profile:[[0,455],[120,455],[320,415],[520,455],[1200,455]]};
 const paths={ramp:buildVoicePath([ramp],80,455,1,700,ramp),rampLeft:buildVoicePath([ramp],650,455,-1,600,ramp)};
 if(Object.values(paths).some(p=>p.blocked||!p.points.some(q=>q.y<390)))return "ramp";
 const sample=paths.ramp.points.find(p=>p.x>=319&&p.x<=324);
 if(!sample||Math.abs(sample.y-(surfaceY(ramp,sample.x)-VOICE_HEIGHT))>.01)return "surface mismatch";
 const wall={x:300,y:370,w:180,h:22},right=buildVoicePath([flat,wall],100,455,1,700,flat),left=buildVoicePath([flat,wall],700,455,-1,600,flat);
 for(const [p,dir,edge] of [[right,1,272],[left,-1,508]]){
   if(p.blocked||!p.points.some((q,i)=>i&&Math.abs(q.x-edge)<.01&&Math.abs(p.points[i-1].x-q.x)<.01&&q.y<p.points[i-1].y))return "vertical climb";
   if(!p.points.some(q=>q.y===wall.y-VOICE_HEIGHT&&q.x>wall.x&&q.x<wall.x+wall.w))return "wall top";
   const vertical=p.points.find(q=>Math.abs(q.x-edge)<.01&&q.y<390&&q.y>350);
   const glyph=voiceGlyphs({text:"プ",direction:dir,travel:vertical.d-26,path:p})[0];
   if(!glyph||Math.abs(glyph.angle+dir*Math.PI/2)>.03)return "glyph angle";
 }
 const a={x:0,y:455,w:250,h:85},b={x:390,y:455,w:810,h:85},gap=buildVoicePath([a,b],150,455,1,550,a);
 if(gap.blocked||gap.points.some(q=>Math.abs(q.y-413)>.001))return "gap";
 const downhill=(angle)=>({...flat,profile:[[0,455],[100,455],[200,455+100*Math.tan(angle*Math.PI/180)],[500,455+100*Math.tan(angle*Math.PI/180)],[1200,455]]});
 const down19=downhill(19),down21=downhill(21),p19=buildVoicePath([down19],80,455,1,330,down19),p21=buildVoicePath([down21],80,455,1,330,down21);
 if(p19.blocked||!p19.points.some(q=>q.y>440)||p21.blocked||p21.points.some(q=>q.y>413.01))return "20 degree limit";
 const ceiling={x:220,y:270,w:260,h:88},blocked=buildVoicePath([flat,wall,ceiling],100,455,1,700,flat);
 if(!blocked.blocked||blocked.length>=700)return "blocked underside";
 for(let stage=0;stage<10;stage++){
   const l=buildLevel(stage);
   for(const p of l.platforms.filter(p=>p.profile))for(const [x,y] of p.profile.filter(q=>q[1]!==FLOOR_Y))for(const dir of [-1,1]){
     const path=buildVoicePath(l.platforms,x,y,dir,900,p);
     if(path.points.some((q,i)=>!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.d)||i&&(q.d<=path.points[i-1].d||q.y-path.points[i-1].y>Math.abs(q.x-path.points[i-1].x)*VOICE_MAX_DOWN+.01)))return "bad path "+stage;
   }
 }
 return "PASS";
})()`);
assert.equal(voicePathChecks,"PASS");
run('stageIndex=0;resetLevel();mode="playing";enemies=[];level.platforms=[{x:0,y:455,w:1200,h:85},{x:400,y:330,w:120,h:120}];level.coins=[];level.hearts=[];player.x=200;player.y=400;player.onGround=false;player.inv=100000;player.facing=-1;koeItemState="collected";voiceEnergy=100;fireVoiceAttack("p");var airborneVoice=voiceAttacks[0],airY=airborneVoice.y;');
assert.equal(run('airborneVoice.grounded'),false);
 assert(run('airborneVoice.path&&!airborneVoice.path.blocked&&airborneVoice.path.points.some(q=>q.y===330-VOICE_HEIGHT)&&airborneVoice.path.points[0].y===airY-VOICE_HALF&&airborneVoice.range===W*.3'));
run('for(let n=0;n<60&&airborneVoice.alive;n++)update(16.6667)');
assert(run('airborneVoice.y<airY&&!airborneVoice.alive&&Math.abs(airborneVoice.travel-W*.3)<1e-6'));
run('resetLevel();mode="playing";level.platforms=[{x:0,y:455,w:1200,h:85}];player.x=200;player.y=455;player.onGround=true;player.facing=-1;koeItemState="collected";voiceEnergy=100;enemies=[makeEnemy({x:330,y:455,type:"walker"}),makeEnemy({x:380,y:455,type:"walker"})];fireVoiceAttack("v");var snake=voiceAttacks[0];');
assert.equal(run('snake.grounded'),true);assert.equal(run('voiceGlyphs(snake).length'),1);assert.equal(run('voiceGlyphs(snake)[0].text'),'ヴ');assert.equal(run('voiceGlyphs({...snake,travel:VOICE_SPACING}).length'),2);assert.equal(run('voiceEnergy'),70);
run('for(let n=0;n<60&&snake.alive;n++)updateGroundVoice(snake,1);render()');assert.equal(run('snake.alive'),false);assert.equal(run('enemies.filter(e=>!e.alive).length'),1);
console.log("PASS: ground voice ramp, both wall directions, individual glyph angle, gap, -20deg limit, obstructed climb, airborne wall climb, single hit");
run('impactFx=[];fxImpact("landing",400,455,1.8);fxImpact("defeat",430,410,1);fxImpact("hurt",500,400,1.15);render()');
assert(run('impactFx.some(f=>f.kind==="ground")&&impactFx.some(f=>f.kind==="dust")&&impactFx.some(f=>f.kind==="spark")&&impactFx.some(f=>f.kind==="pulse")'));
assert.equal(run('impactFreeze'),42);assert.equal(run('damageVignette'),250);
run('for(let n=0;n<100;n++)fxImpact("defeat",500,400,1);for(let n=0;n<100;n++)spawnVoiceFog(500,400,1,true);render()');assert(run('impactFx.length<=FX_MAX&&voiceFog.length<=48'));
run('updateParticles(1,1000)');assert.equal(run('impactFx.length'),0);assert.equal(run('damageVignette'),0);assert.equal(run('voiceFog.length'),0);
run('startFromStageOne()');assert.equal(run('impactFreeze'),0);assert.equal(run('koeItemState'),'pending');assert.equal(run('shotItemState'),'pending');assert.equal(run('shotRangeItemState'),'pending');assert.equal(run('jumpUpItemState'),'pending');assert.equal(run('currentShotGravity()'),.20);assert.equal(run('player.jump'),-14.5);assert.equal(el('shot').hidden,true);
run('stageIndex=0;resetLevel();mode="playing";enemies=[];player.hp=2;player.x=level.hearts[0].x;player.y=level.hearts[0].y+player.h/2;update(0)');assert.equal(run('player.hp'),3);assert(run('level.hearts[0].taken'));
// Touching only the potato's upper half must not collect it; lower-half contact does.
assert(run('driedPotatoDrawRect({x:500,y:300}).h>24&&driedPotatoDrawRect({x:500,y:300}).h<25'));
assert(run('driedPotatoDrawRect({x:500,y:300}).w>33&&driedPotatoDrawRect({x:500,y:300}).w<35'));
assert.equal(run('driedPotatoPickupRect({x:500,y:300}).y'),300);
assert.equal(run('driedPotatoPickupRect({x:500,y:300}).h'),run('driedPotatoDrawRect({x:500,y:300}).h/2'));
run('stageIndex=0;stageStartScore=0;resetLevel();mode="playing";enemies=[];powerups=[];level.platforms=[];level.hearts=[];level.coins=[{x:500,y:300,taken:false}];totalIbo=0;koeItemState="collected";voiceEnergy=43;player.x=500;player.y=299;player.vy=0;update(0)');
assert.equal(run('level.coins[0].taken'),false);assert.equal(run('voiceEnergy'),43);
run('player.y=301;player.x=500+driedPotatoPickupRect(level.coins[0]).w/2+player.w/2+1;update(0)');
assert.equal(run('level.coins[0].taken'),false);
run('player.x=500;update(0)');assert.equal(run('level.coins[0].taken'),true);assert.equal(run('totalIbo'),1);assert.equal(run('totalScore'),2);assert.equal(run('voiceEnergy'),48);
run('update(0)');assert.equal(run('voiceEnergy'),48);assert.equal(run('totalIbo'),1);
run('level.coins[0].taken=false;voiceEnergy=98;update(0)');assert.equal(run('voiceEnergy'),100);
run('level.coins[0].taken=false;koeItemState="pending";voiceEnergy=43;update(0)');assert.equal(run('voiceEnergy'),43);
run('debugRun=false;highScore=0;stageIndex=0;stageStartScore=9;resetLevel();mode="playing";enemies=[];totalIbo=9;Math.random=()=>0;const coin=level.coins[0];player.x=coin.x;player.y=coin.y+player.h/2;update(0)');assert.equal(run('totalIbo'),10);assert.equal(run('totalScore'),11);assert.equal(run('highScore'),11);assert.equal(storage.get('ibojigen-rush-high-score'),'11');assert.equal(run('powerups.filter(p=>p.type==="star").length'),1);assert.equal(run('powerups.filter(p=>p.type==="maxHeart").length'),1);
run('const star=powerups.find(p=>p.type==="star");player.x=star.x;player.y=star.y+player.h/2;update(0)');assert.equal(run('player.starTime'),8000);const hp=run('player.hp');run('hurtPlayer(false)');assert.equal(run('player.hp'),hp);run('player.starTime=975');assert.equal(run('playerIsGold()'),false);run('player.starTime=925');assert.equal(run('playerIsGold()'),true);
run('const bigHeart=powerups.find(p=>p.type==="maxHeart");player.hp=1;player.x=bigHeart.x;player.y=bigHeart.y+player.h/2;update(0)');assert.equal(run('player.maxHp'),4);assert.equal(run('player.hp'),4);assert.equal(run('runMaxHp'),4);
run('stageIndex=3;totalScore=27;stageStartScore=20;totalIbo=27;stageStartIbo=20;runMaxHp=4;mode="dead"');handlers.keydown.forEach(fn=>fn({key:'c',repeat:false,preventDefault(){}}));assert.equal(run('stageIndex'),3);assert.equal(run('totalScore'),0);assert.equal(run('totalIbo'),0);assert.equal(run('player.maxHp'),4);assert.equal(run('player.hp'),4);
run('stageIndex=2;runMaxHp=5;setMode("dead")');assert.equal(run('deadMenuChoice'),'retry');
 const deadKey=(key,repeat=false)=>{let prevented=false;handlers.keydown.forEach(fn=>fn({key,repeat,preventDefault(){prevented=true}}));assert(prevented);};
 deadKey('ArrowLeft');assert.equal(run('deadMenuChoice'),'action');deadKey('ArrowRight',true);assert.equal(run('deadMenuChoice'),'action');
 deadKey('ArrowDown');assert.equal(run('deadMenuChoice'),'retry');deadKey('Enter');assert(run('mode==="playing"&&stageIndex===2&&runMaxHp===4'));
 run('stageIndex=2;runMaxHp=5;setMode("dead")');deadKey('ArrowUp');assert.equal(run('deadMenuChoice'),'action');deadKey('Enter');assert(run('mode==="playing"&&stageIndex===0&&runMaxHp===3'));
 run('stageIndex=0;setMode("dead")');deadKey('ArrowRight');assert.equal(run('deadMenuChoice'),'action');deadKey('Enter');assert(run('mode==="playing"&&stageIndex===0'));
 console.log('PASS: game-over defaults, keyboard directions, selected confirmation, continue HP, stage-1 only');
 run('stageIndex=0;mode="dead";setMode("dead")');assert.equal(el('retry').hidden,true);
 run('stageIndex=2;runMaxHp=3;setMode("dead")');assert.match(el('message').textContent,/最大HP 3/);el('retry').click();assert(run('player.maxHp===3&&player.hp===3&&stageIndex===2'));
 for(const [before,after] of [[3,3],[4,4],[5,4],[6,5],[7,6],[8,7]]){run("runMaxHp="+before);assert.equal(run("continueMaxHp()"),after);}
// Go through the actual game-over routes, not just resetLevel.
run('stageIndex=4;totalScore=18;stageStartScore=12;totalIbo=18;stageStartIbo=12;runMaxHp=5;koeItemState="collected";shotItemState="collected";shotRangeItemState="collected";jumpUpItemState="collected";mode="dead";setMode("dead")');
assert.equal(el('retry').hidden,false);assert.equal(el('retry').textContent,'コンティニュー');assert.match(el('message').textContent,/最大HP 4/);
el('retry').click();assert.equal(run('stageIndex'),4);assert.equal(run('totalScore'),0);assert.equal(run('totalIbo'),0);assert.equal(run('mode'),'playing');
assert.equal(run('player.maxHp'),4);assert.equal(run('player.hp'),4);
assert.equal(run('koeItemState'),'collected');assert.equal(run('shotItemState'),'collected');assert(!el('shot').hidden&&!el('voice').hidden);
assert.equal(run('currentShotGravity()'),.15);assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
for(let i=0;i<2;i++){
 run('player.hp=1;player.inv=0;player.starTime=0;hurtPlayer(false)');assert.equal(run('mode'),'dying');run('advanceDeath(deathDeadline,16.6667)');assert.equal(run('mode'),'dead');
 handlers.keydown.forEach(fn=>fn({key:'c',repeat:false,preventDefault(){}}));
 assert.equal(run('stageIndex'),4);assert.equal(run('player.maxHp'),4);assert.equal(run('player.hp'),4);
 assert.equal(run('currentShotGravity()'),.15);assert(Math.abs(run('player.jump')-(-17.4))<1e-9);
}
run('stageIndex=3;totalScore=27;stageStartScore=20;totalIbo=27;stageStartIbo=20;runMaxHp=4;setMode("playing")');
 handlers.keydown.forEach(fn=>fn({key:'r',repeat:false,preventDefault(){}}));
 assert.equal(run('stageIndex'),3);assert.equal(run('totalScore'),27);
 assert.equal(el('titleBack').hidden,true);el('titleBack').click();assert(!run('quitConfirmOpen'));
 run('togglePause()');assert.equal(el('titleBack').hidden,false);el('titleBack').click();
 assert(run('quitConfirmOpen&&mode==="paused"'));assert(!el('quitConfirm').hidden&&el('mast').inert&&el('overlay').inert);
 el('titleBack').click();el('quitYes').click();el('action').click();assert(run('quitConfirmOpen&&mode==="paused"&&stageIndex===3&&totalScore===27'));
 handlers.keydown.forEach(fn=>fn({key:'Escape',repeat:false,preventDefault(){}}));assert(run('!quitConfirmOpen&&mode==="paused"'));
 el('titleBack').click();el('quitCancel').click();assert(run('!quitConfirmOpen&&mode==="paused"&&stageIndex===3'));
 const keptBest=run('highScore');el('titleBack').click();run('quitConfirmOpened=performance.now()-400');el('quitYes').click();
 assert(run('mode==="title"&&!quitConfirmOpen&&!debugRun'));assert(el('quitConfirm').hidden&&el('titleBack').hidden&&!el('mast').inert&&!el('overlay').inert);assert.equal(el('action').textContent,'あそぶ');assert(el('heading').innerHTML.includes('<span>ラッシュ</span>'));assert.equal(run('highScore'),keptBest);
 el('quitYes').click();assert.equal(run('mode'),'title');el('action').click();assert.equal(run('stageIndex'),0);assert.equal(run('totalScore'),0);assert.equal(run('totalIbo'),0);assert.equal(run('player.maxHp'),3);
 run('totalScore=5');el('action').click();assert.equal(run('totalScore'),5);run('totalScore=0');
 console.log('PASS: safe title exit, double click protection, Escape cancel, R no-op, preserved progress, title restored, new run reset');
assert.equal(run('VOICE_ENERGY_MAX'),100);assert.equal(run('KOE_PICKUP_ENERGY'),50);assert.equal(run('enemyScore({type:"walker"})'),1);assert.equal(run('enemyScore({type:"hopper"})'),2);assert.equal(run('enemyScore({type:"flyer"})'),3);assert.equal(run('stageIndex=1;enemyScore({type:"hopper"})'),3);assert.equal(run('stageIndex=2;enemyScore({type:"flyer"})'),4);
assert.equal(run('MAX_HP'),8);run('runMaxHp=8;player.maxHp=8;player.hp=3;powerups=[{type:"maxHeart",x:player.x,y:player.y-player.h/2,alive:true}];mode="playing";update(0)');assert.equal(run('runMaxHp'),8);assert.equal(run('player.maxHp'),8);
run('stageIndex=0;stageStartScore=0;resetLevel();mode="playing";koeItemState="collected";voiceEnergy=43;const target={type:"walker",alive:true,id:-1};defeatEnemy(target)');assert.equal(run('totalScore'),1);assert.equal(run('voiceEnergy'),43);
assert.equal(run('VOICE_WORDS.p.cost'),8);assert.equal(run('VOICE_WORDS.s.cost'),12);assert.equal(run('VOICE_WORDS.b.cost'),20);assert.equal(run('VOICE_WORDS.v.cost'),30);
// All intended jumps fit the player's maximum rise. Reachability of the primary route.
run('stageIndex=0;resetLevel();mode="playing";shotItemState="collected";syncShotUI();player.y=455;player.onGround=true;keys.arrowright=true');
let finished=false;for(let i=0;i<1800;i++){
 const jump=run('player.onGround && level.platforms.some(p=>p.y===455&&player.x<p.x+p.w&&player.x>p.x+p.w-32&&p.x+p.w<5200)');
 run(`keys[' ']=${jump};keys.i=${i%20===0};update(16.6667)`);
 if(run('player.clear')){finished=true;break;}if(run('player.dead'))break;
}console.log({mainRouteCompleted:finished,hp:run('player.hp'),x:run('player.x')});assert(finished);
for(let stage=1;stage<10;stage++){
 run(`stageIndex=${stage};resetLevel();mode="playing";enemies=[];if(tank6On())tank6.bossHp=0;player.inv=100000;player.y=455;player.onGround=true;keys.arrowright=true`);
 let reached=false;
 for(let i=0;i<1800;i++){
  const jump=run('player.onGround && level.platforms.some(p=>p.y===455&&player.x<p.x+p.w&&player.x>p.x+p.w-38&&p.x+p.w<5200)');
  run(`keys[' ']=${jump};update(16.6667)`);
  if(run('player.clear')){reached=true;break;}if(run('player.dead'))break;
 }
 assert.equal(run('currentSpell'),null,'primary route unexpectedly picked up a spell');assert(reached,`stage ${stage+1} ground route is not reachable`);run('clearKeys()');
}
// Stage 2 flower field, stage 5 original boss, stage 10 final boss.
for(let i=0;i<10;i++){
  assert.equal(run(`buildLevel(${i}).bossGate!==null`),i===1||i===2||i===3||i===4||i===5||i===6||i===9);
  assert.equal(run(`buildLevel(${i}).enemySpawns.filter(e=>e.type==="boss"||e.type==="dounkos").length`),i===4||i===9?1:0);
}
const path=require('path');
for(const [name,w,h] of [['dounkos-sprites.webp',1536,384],['unpo-crystal.webp',512,64],['shield-robot-sprites.webp',768,256],['awakening-crystal.webp',1920,160]]){
  assert.deepEqual(losslessWebpSize(path.join(__dirname,'../assets',name)),[w,h]);
}
run('setMode("title");debugMode=false;debugRun=false;debugPanelOpen=false;syncDebugPanel()');
assert.equal(el('debugPanel').hidden,true);
el('debugToggle').click();assert.equal(el('debugPanel').hidden,false);
el('debugStage').value='not-a-stage';el('debugLaunch').click();assert.equal(run('mode'),'title');
el('debugStage').value='10';el('debugLoadout').checked=true;el('debugLaunch').click();
assert.equal(run('stageIndex'),9);assert.equal(run('mode'),'playing');assert.equal(el('debugPanel').hidden,true);
assert.equal(run('shotItemState'),'collected');
run('highScore=0;awardScore(90)');assert.equal(run('highScore'),0);
run('debugMode=false;awardScore(10)');assert.equal(run('highScore'),0);
run('var dou=enemies.find(e=>e.dounkos);player.x=dou.x-250;player.y=FLOOR_Y;dou.onGround=true;dou.castCd=0;updateBossCast(dou,0)');
assert.equal(run('dou.hp'),12);assert.equal(run('dou.maxHp'),12);assert.equal(run('dou.castTime'),0);assert.equal(run('magicShots.length'),0);
run('updateBossCast(dou,874)');assert.equal(run('magicShots.length'),0);
run('updateBossCast(dou,1)');assert.equal(run('magicShots.length'),1);
assert(run('magicShots[0].x<dou.x'));assert(run('magicShots[0].vx<0'));
run('updateBossCast(dou,200)');assert.equal(run('magicShots.length'),1);
run('player.inv=0;player.starTime=0;player.x=magicShots[0].x;player.y=magicShots[0].y+36;updateMagicShots(0,0)');
assert.equal(run('player.hp'),2);assert.equal(run('magicShots.length'),0);
// Aim locks before release. The same attack reaches ground and airborne players on both sides.
for(const [side,height,expected] of [[-1,455,1],[1,455,1],[-1,300,-1],[1,300,-1]]){
  run(`magicShots=[];dou.castTime=0;dou.castFired=false;dou.castTarget=null;
    player.x=dou.x+${side}*235;player.y=${height};updateBossCast(dou,624)`);
  assert.equal(run('dou.castTarget'),null);
  run('updateBossCast(dou,1)');
  assert.equal(run('dou.castTarget.x'),run('player.x'));
  run('player.y=455;player.x=dou.x-dou.castFacing*210;updateBossCast(dou,250)');
  assert.equal(run('magicShots.length'),1);
  assert.equal(run('Math.sign(magicShots[0].vx)'),side);
  assert.equal(run('Math.sign(magicShots[0].vy)'),expected);
  assert(run('Math.abs(Math.hypot(magicShots[0].vx,magicShots[0].vy)-7.5)<1e-9'));
  run('var fired=magicShots[0],sx=fired.x,sy=fired.y;updateMagicShots(16.6667,1)');
  assert(run('Math.abs(fired.x-sx-fired.vx)<1e-9&&Math.abs(fired.y-sy-fired.vy)<1e-9'));
}
run('magicShots=[];dou.castTime=null');
run('player.x=level.goalX+1;player.y=FLOOR_Y;update(16.6667)');assert.equal(run('mode'),'playing');
// Missing methods reproduce a cached pre-awakening audio.js.
run('var awakeStartOriginal=sfx.awakenStart,awakeRevealOriginal=sfx.awakenReveal;delete sfx.awakenStart;delete sfx.awakenReveal');
run('magicShots.push({});for(let i=0;i<6;i++){dou.hitCooldown=0;dou.damageInv=0;damageEnemy(dou)}');
assert.equal(run('dou.hp'),6);assert.equal(run('dou.awakened'),true);assert(run('awakening&&awakening.boss===dou'));assert.equal(run('magicShots.length'),0);
run('var frozenX=player.x,frozenHp=player.hp,frozenStar=player.starTime,frozenEnergy=voiceEnergy;dou.hitCooldown=0;dou.damageInv=0;damageEnemy(dou);hurtPlayer(false);fireVoiceAttack("p");keys.arrowright=true;update(400);render()');
assert.equal(run('dou.hp'),6);assert.equal(run('player.x'),run('frozenX'));assert.equal(run('player.hp'),run('frozenHp'));assert.equal(run('player.starTime'),run('frozenStar'));assert.equal(run('voiceEnergy'),run('frozenEnergy'));
run('togglePause();update(800)');assert.equal(run('awakening.elapsed'),400);
run('togglePause();update(100);render()');assert.equal(run('awakening.revealed'),true);
run('update(AWAKE_MS-500);clearKeys();render()');assert.equal(run('awakening'),null);assert.equal(run('dou.castCd'),1050);assert(run('player.inv>=650'));
 // Phase II crystal: lift/telegraph, once-only burst, gravity, regen, alternation, and cleanup.
 run('player.x=dou.x-230;player.y=455;player.inv=100000;dou.onGround=true;dou.castCd=0;updateBossCast(dou,0)');
 assert(run('dou.castKind==="cluster"&&dou.castTime===0&&dou.crystalRegen===0'));
 run('var startCrystal=dounkosClusterOrigin(dou).y;updateBossCast(dou,625);var lockedClusterX=dou.castTarget.x;player.x=dou.x+200;updateBossCast(dou,374)');
 assert(run('dounkosClusterOrigin(dou).y<startCrystal-80&&magicShots.length===0&&dou.castTarget.x===lockedClusterX'));
 run('updateBossCast(dou,1);render()');
 assert(run('magicShots.length===7&&magicShots.every(s=>s.cluster&&s.alive&&Number.isFinite(s.vx)&&Number.isFinite(s.vy))&&dou.crystalRegen===2000'));
 assert(run('magicShots.some(s=>s.vx<0)&&magicShots.some(s=>s.vx>0)'));
 assert(run('new Set(magicShots.map(s=>s.vx)).size===7'));
 run('var frag=magicShots[0],fragVy=frag.vy;updateMagicShots(16.6667,1);updateBossCast(dou,10)');
 assert(run('frag.vy>fragVy&&magicShots.length===7&&dou.crystalRegen===1990'));
 run('togglePause();var regenBefore=dou.crystalRegen;update(1000);togglePause()');assert(run('dou.crystalRegen===regenBefore'));
 run('updateBossCast(dou,865)');assert(run('dou.castTime===null&&dou.nextCluster===false&&dou.castCd===1050'));
 run('magicShots=[];updateBossCast(dou,1050)');assert(run('dou.castKind==="normal"&&dou.castTime===0&&dou.crystalRegen===75'));
 run('updateBossCast(dou,875)');assert(run('magicShots.length===1&&!magicShots[0].cluster&&dou.crystalRegen===0&&dou.nextCluster'));
 run('updateBossCast(dou,1000);magicShots=[];updateBossCast(dou,1050)');assert(run('dou.castKind==="cluster"'));
 run('updateBossCast(dou,1000);player.inv=0;player.starTime=0;player.hp=3;player.x=magicShots[0].x;player.y=magicShots[0].y+36;updateMagicShots(0,0)');
 assert(run('player.hp===2&&magicShots.length===0')); // overlapping spawn is at most one damage due to invincibility.
 run('player.inv=0;player.hp=3;barrierActive=true;magicShots=[{x:player.x,y:player.y-40,vx:0,vy:0,r:11,age:0,alive:true,cluster:true}];updateMagicShots(0,0);barrierActive=false');
 assert(run('player.hp===3&&magicShots.length===0'));
 run('magicShots=[{x:4700,y:455+10,vx:0,vy:1,r:11,age:0,alive:true,cluster:true}];updateMagicShots(0,0)');assert(run('magicShots.length===0'));
 console.log('PASS: Dounkos HP12, phase II at 6, seven fragment crystal burst, lock, gravity, pause, regeneration, normal alternation, damage/barrier/terrain');
// The optional sound handlers may also fail on a particular audio device.
run('sfx.awakenStart=()=>{throw Error("simulated audio failure")};sfx.awakenReveal=()=>{throw Error("simulated audio failure")};var savedDou=dou;var audioFailBoss=makeEnemy({type:"dounkos",x:4740,y:FLOOR_Y});audioFailBoss.hp=7;damageEnemy(audioFailBoss);update(500);update(AWAKE_MS-500);render()');
assert.equal(run('awakening'),null);assert.equal(run('audioFailBoss.awakened'),true);
run('sfx.awakenStart=awakeStartOriginal;sfx.awakenReveal=awakeRevealOriginal;dou=savedDou');
run('for(let i=0;i<6;i++){dou.hitCooldown=0;dou.damageInv=0;damageEnemy(dou)}');assert.equal(run('awakening'),null);
assert.equal(run('bossAlive()'),false);assert.equal(run('magicShots.length'),0);
run('player.x=level.goalX+1;player.y=FLOOR_Y;update(16.6667)');assert.equal(run('mode'),'clear');assert.equal(el('heading').textContent,'冒険、コンプリート！');
el('action').click();assert.equal(run('stageIndex'),0);assert.equal(run('debugRun'),false);
// New enemies are introduced separately, combined in stage 9, and absent from stage 10.
for(const [i,shields,dives] of [[5,0,0],[6,1,0],[7,0,2],[8,1,1],[9,0,0]]){
 assert.equal(run(`buildLevel(${i}).enemySpawns.filter(e=>e.type==="shieldRobot").length`),shields);
 assert.equal(run(`buildLevel(${i}).enemySpawns.filter(e=>e.type==="diver").length`),dives);
}
run('startFromStageOne();stageIndex=6;resetLevel();mode="playing";enemies=enemies.filter(e=>e.type==="shieldRobot");var guardBot=enemies[0];player.x=520;');
assert.equal(run('enemyCanShoot("shieldRobot")'),false);
assert.equal(run('guardBot.hp'),2);
for(const face of [-1,1]){
 run(`guardBot.vx=${face};shots=[{x:guardBot.x+${face}*20,y:guardBot.y-42,vx:${-face}*7,vy:0,r:8,travelX:0,alive:true}];update(0)`);
 assert.equal(run('shots.length'),0);assert.equal(run('guardBot.hp'),2);assert(run('guardBot.blockFlash>0'));
}
run('guardBot.vx=-1;shots=[{x:guardBot.x+20,y:guardBot.y-42,vx:-7,vy:0,r:8,travelX:0,alive:true}];update(0)');
assert.equal(run('guardBot.hp'),1);
run('guardBot.hitCooldown=0;player.x=guardBot.x;player.y=guardBot.y-guardBot.h+4;player.vy=4;player.inv=0;player.starTime=0;update(0)');
assert.equal(run('guardBot.alive'),false);assert(run('player.vy<0'));
run('stageIndex=7;resetLevel();mode="playing";var moth=enemies.find(e=>e.type==="diver");player.x=moth.homeX+120;moth.diveCooldown=0;updateDiver(moth,0)');
assert.equal(run('enemyCanShoot("diver")'),false);
assert.equal(run('moth.diveState'),'warn');assert.equal(run('moth.diveX'),run('player.x'));
run('player.x=moth.homeX-120;updateDiver(moth,719)');assert.equal(run('moth.diveState'),'warn');
run('updateDiver(moth,1);updateDiver(moth,430)');assert.equal(run('moth.diveState'),'rest');assert.equal(run('moth.x'),run('moth.homeX+120'));assert.equal(run('moth.y'),run('(moth.diveGround??FLOOR_Y)-14'));
run('updateDiver(moth,530);updateDiver(moth,440)');assert.equal(run('moth.diveState'),'hover');
console.log('PASS: syntax, controls, stage-1 retry, C/button continue, 10 distinct reachable stages, unlock fallback, scoring, beams, hearts, star power, pause');




// Optional spell pickups, persistence, exclusive swapping, no ground requirement.
for(let stage=0;stage<10;stage++){
 const expected=stage===8?3:0;
 assert.equal(run('stageSpellItems('+stage+',buildLevel('+stage+').platforms).length'),expected);
 assert(run('(()=>{const l=buildLevel('+stage+');return stageSpellItems('+stage+',l.platforms).every(i=>l.platforms.some(p=>p.y===FLOOR_Y&&i.x>p.x+40&&i.x<p.x+p.w-40&&Math.abs(surfaceY(p,i.x)-i.y-110)<.001)&&!l.platforms.some(p=>intersectsTerrain({x:i.x-25,y:i.y-25,w:50,h:50},p)))})()'));
}
run('debugMode=true;debugStartStage(9,false);player.x=spellItems[0].x;player.y=spellItems[0].y+player.h/2;updateSpellItems()');
assert.equal(run('currentSpell'),'barrier');assert.equal(run('spellNotice'),1500);assert.equal(run('mode'),'playing');assert.equal(run('spellItems.length'),2);assert.equal(el('voice').hidden,false);
run('player.x=spellItems[0].x;player.y=spellItems[0].y+player.h/2;updateSpellItems()');
assert.equal(run('currentSpell'),'unko');assert.equal(el('voice').textContent,'うん◯');assert(run('spellItems.some(i=>i.type==="barrier"&&i.locked)'));
run('updateSpellItems()');assert.equal(run('currentSpell'),'unko');
run('player.x=125;updateSpellItems();player.x=spellItems[0].x;player.y=spellItems[0].y+player.h/2;updateSpellItems()');assert.equal(run('currentSpell'),'barrier');
run('stageIndex=3;resetLevel()');assert.equal(run('currentSpell'),'barrier');
run('restartCurrentStage()');assert.equal(run('currentSpell'),'barrier');
run('startFromStageOne()');assert.equal(run('currentSpell'),null);
assert(run('gameOverHintCandidates().filter(h=>h.includes("くそまほう")).length===4'));
// Barrier: all damage sources use hurtPlayer; sustained hold drains, locks input, releases.
run('debugMode=true;debugStartStage(1,false);equipSpell("barrier");enemies=[];level.platforms=[{x:0,y:455,w:5200,h:85}];player.x=300;player.y=455;player.onGround=true;voiceEnergy=100;beginSpellVoice();hurtPlayer(false)');
assert.equal(run('player.hp'),3);assert(run('barrierActive&&!barrierLocked'));
run('tickSpellVoice(550)');assert(run('barrierLocked&&voiceEnergy<100'));
run('shotItemState="collected";keys.d=true;keys.i=true;keys[" "]=true;update(16.6667)');assert.equal(run('player.x'),300);assert.equal(run('player.vy'),0);assert.equal(run('shots.length'),0);
run('endSpellVoice(true);keys[" "]=false;update(16.6667)');assert(run('!barrierActive&&!barrierLocked&&player.x>300&&shots.length===1'));
run('clearKeys();voiceEnergy=7;beginSpellVoice();endSpellVoice(true)');assert.equal(run('voiceEnergy'),0);
run('beginSpellVoice()');assert(!run('barrierActive'));
run('voiceEnergy=1;beginSpellVoice();tickSpellVoice(100)');assert(run('!barrierActive&&voiceEnergy===0'));
run('voiceEnergy=100;beginSpellVoice();setMode("paused")');assert(!run('barrierActive||spellHold'));
run('setMode("playing");voiceEnergy=100;beginSpellVoice();player.safeX=300;player.safeY=455;player.x=800;player.y=660;hurtPlayer(true)');assert.equal(run('player.x'),300);assert.equal(run('player.hp'),3);run('endSpellVoice(false)');
// Dash: no shot unlock required to perform it; cap speed/jump, release is normal.
run('debugMode=true;debugStartStage(1,false);equipSpell("dash");enemies=[];level.platforms=[{x:0,y:455,w:5200,h:85}];player.x=300;player.y=455;player.onGround=true;keys.d=true;keys.i=true;for(let i=0;i<40;i++)update(16.6667)');
assert.equal(el('shot').hidden,false);assert(Math.abs(run('player.vx')-9.6)<.001);assert.equal(run('shots.length'),0);
run('keys[" "]=true;update(16.6667)');assert(run('player.vy<BASE_PLAYER_JUMP'));run('keys.i=false;keys[" "]=false;update(16.6667)');assert.equal(run('player.vx'),4.8);run('clearKeys()');
// Homing spell selects the nearest living enemy, detours around the actual ledge,
// spends distance on the detour and never passes through a platform.
run('debugMode=true;debugStartStage(1,false);equipSpell("unko");level.platforms=[{x:0,y:455,w:5200,h:85},{x:400,y:370,w:160,h:22}];player.x=320;player.y=430;player.onGround=false;voiceEnergy=100;enemies=[makeEnemy({x:680,y:430,type:"walker"}),makeEnemy({x:1100,y:455,type:"walker"})];beginSpellVoice();tickSpellVoice(550);endSpellVoice(true)');
assert.equal(run('voiceEnergy'),70);assert.equal(run('spellShots.length'),1);assert(run('spellShots[0].target===enemies[0]'));
run('var ss=spellShots[0];var route=planSpellRoute(ss,{x:ss.target.x,y:ss.target.y-ss.target.h/2},level.platforms,ss.range);');
assert(run('route.length>1'));assert(run('!spellLineClear(ss,{x:ss.target.x,y:ss.target.y-ss.target.h/2},level.platforms)'));
assert(run('route.every((p,i)=>spellLineClear(i?route[i-1]:ss,p,level.platforms))'));
assert(run('(()=>{for(let i=0;i<150&&ss.alive;i++){updateSpellShots(16.6667,1);if(!spellPointClear(ss.x,ss.y,level.platforms))return false;}return !ss.alive&&ss.travel<=ss.range&&ss.travel>330&&!enemies[0].alive})()'));
run('debugMode=true;debugStartStage(1,false);equipSpell("unko");enemies=[];level.platforms=[{x:0,y:455,w:5200,h:85}];player.x=320;player.y=455;player.facing=1;voiceEnergy=100;fireSpellUnko("p");var rangeShot=spellShots[0];for(let i=0;i<100&&rangeShot.alive;i++)updateSpellShots(16.6667,1)');
assert.equal(run('rangeShot.range'),288);assert(Math.abs(run('rangeShot.travel')-288)<.001);assert.equal(run('spellShots.length'),0);
console.log("PASS: three optional spell pickups; swap, stage/continue/reset, hints; barrier energy/damage/lock/release; dash speed and jump; homing detour, target, collision and range");

// Each optional item can actually be collected with the base jump, no permanent upgrade.
for(const stage of [9])for(const name of ["barrier","unko","dash"]){
 run('debugMode=true;debugStartStage('+stage+',false);enemies=[];var pickup=spellItems.find(i=>i.type==="'+name+'");player.x=pickup.x;player.y=groundSurfaceAt(level.platforms,player.x);player.onGround=true;player.vy=0;keys[" "]=true;for(let i=0;i<22&&!currentSpell;i++)update(16.6667);clearKeys()');
 assert.equal(run('currentSpell'),name,'pickup must be reachable with base jump stage '+stage);
}
run('equipSpell("barrier");voiceEnergy=90;beginSpellVoice();startFromStageOne()');assert.equal(run('voiceEnergy'),100);assert.equal(run('currentSpell'),null);
console.log("PASS: normal route without equipment, all three optional pickups via actual jump, held barrier reset");

// Stage 2 flower group: exclusive placement, no active attacks, stationary, gate and one-time drop.
for(let i=0;i<10;i++){
 assert.equal(run('buildLevel('+i+').enemySpawns.filter(e=>e.type==="flower").length'),i===1?6:0);
 assert.equal(run('enemyCanShoot("flower",'+i+')'),false);
}
run('debugMode=true;debugStartStage(2,false);enemies=enemies.filter(e=>e.type==="flower");clearKeys();player.x=4500;player.y=455;player.onGround=true;var flowerXs=enemies.map(e=>e.x).join(",");for(let i=0;i<220;i++)update(16.6667)');
assert.equal(run('enemies.map(e=>e.x).join(",")'),run('flowerXs'));assert.equal(run('enemyShots.length+bossLasers.length+magicShots.length'),0);
assert(run('enemies.every(e=>e.h===39&&e.w===40&&e.hp===1&&e.onGround)'));assert(run('bossAlive()'));
run('player.x=level.goalX+30;player.y=455;update(0)');assert(run('player.x<=level.bossGate'));assert.equal(run('mode'),'playing');
run('player.inv=0;player.starTime=0;player.x=enemies[0].x-20;player.y=enemies[0].y;player.vy=0;player.hp=3;update(0)');
assert.equal(run('player.hp'),2);assert(run('enemies[0].alive'));
run('debugMode=true;debugStartStage(2,false);enemies=enemies.filter(e=>e.type==="flower");clearKeys();');
assert.equal(run('shotItemState'),"pending");assert.equal(run('koeItemState'),"pending");
for(let i=0;i<6;i++){
 run('player.x=enemies['+i+'].x;player.y=enemies['+i+'].y-enemies['+i+'].h-5;player.vy=8;player.onGround=false;player.inv=0;update(16.6667)');
 assert(!run('enemies['+i+'].alive'),"each flower can be stomped without any weapon");
 assert.equal(run('player.hp'),3);
 assert.equal(run('spellItems.filter(e=>e.type==="dash").length'),i===5?1:0);
 assert.equal(run('bossAlive()'),i!==5);
}
run('defeatEnemy(enemies[5]);');assert.equal(run('spellItems.filter(e=>e.type==="dash").length'),1);
run('var flowerReward=spellItems[0];for(let n=0;n<60&&!flowerReward.drop.landed;n++)updateEnemyDrop(flowerReward,1);player.x=flowerReward.x;player.y=455;updateSpellItems()');assert.equal(run('currentSpell'),'dash');
run('player.x=level.goalX+10;player.y=455;player.vy=0;update(0)');assert.equal(run('mode'),'clear');
run('debugMode=true;debugStartStage(2,false);');assert.equal(run('spellItems.length'),0);assert(run('bossAlive()'));
// Debug-only early spells: opt-in, normal and unselected starts unaffected.
run('setMode("title");debugMode=false;debugRun=false;debugPanelOpen=false;syncDebugPanel()');el('debugToggle').click();el('debugStage').value='1';el('debugLoadout').checked=false;el('debugSpells').checked=true;el('debugLaunch').click();
assert.equal(run('stageIndex'),0);assert.equal(run('spellItems.length'),3);assert(run('debugRun&&debugStageOneSpells'));assert.equal(run('shotItemState'),'pending');
run('startFromStageOne()');assert.equal(run('spellItems.length'),0);assert(!run('debugRun||debugStageOneSpells'));run('debugMode=true;debugStartStage(1,false)');assert.equal(run('spellItems.length'),0);
run('debugStartStage(2,false,true)');assert.equal(run('spellItems.length'),0);assert(!run('debugStageOneSpells'));
console.log('PASS: flower placement/size, stationary/no projectiles, contact damage, gate, all six stompable, one dash drop, retry, debug-only stage-1 spells');


 // A normal jump and successive bounce/move inputs can clear the complete field from one approach.
 run('debugMode=true;debugStartStage(2,false);enemies=enemies.filter(e=>e.type==="flower");clearKeys();player.x=4595;player.y=455;player.onGround=true;player.vy=0;player.hp=3;');
 let flowerFrames=0;
 for(;flowerFrames<900&&run('bossAlive()');flowerFrames++){
   const targetX=run('enemies.find(e=>e.alive).x');
   const px=run('player.x');
   run('keys.d='+String(px<targetX-3)+';keys.a='+String(px>targetX+3)+';keys[" "]='+String(run('player.onGround'))+';update(16.6667)');
   if(run('player.dead'))break;
 }
 assert(!run('bossAlive()'),"normal jump and movement should clear flower field without weapons");
 assert.equal(run('player.hp'),3);assert.equal(run('currentSpell'),null);assert.equal(run('spellItems.length'),1);
 run('clearKeys()');
 console.log('PASS: complete six-flower encounter with movement/jump only from a single starting position in '+flowerFrames+' ticks');

// Stage 3: one stationary jumping boss, exclusive reward, and no initial spell selection.
for(let i=0;i<10;i++){
 assert.equal(run('buildLevel('+i+').enemySpawns.filter(e=>e.type==="unkoBoss").length'),i===2?1:0);
 assert(!run('enemyCanShoot("unkoBoss",'+i+')'));
}
run('debugMode=true;debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");var ub=enemies[0];clearKeys();player.x=4460;player.y=455;player.onGround=true;player.inv=100000;cameraX=4240;');
assert(run('ub.hp===16&&ub.h===player.h*1.5&&ub.onGround&&bossAlive()&&spellItems.length===0'));
assert(run('ub.hopTimer>=1000&&ub.hopTimer<=2000'));
run('var prevRandom=Math.random;Math.random=()=>0;var lowHop=unkoJumpInterval(),lowVoice=unkoVoiceInterval();Math.random=()=>.999999;var highHop=unkoJumpInterval(),highVoice=unkoVoiceInterval();Math.random=prevRandom');
assert.equal(run('lowHop'),1000);assert(run('highHop>1999&&highHop<=2000'));assert.equal(run('lowVoice'),1000);assert(run('highVoice>2999&&highVoice<=3000'));
run('player.x=120;var initialCd=ub.voiceCd;updateUnkoBoss(ub,2500,1)');assert.equal(run('voiceAttacks.length'),0);assert.equal(run('ub.voiceCd'),run('initialCd'));assert(run('initialCd>=1000&&initialCd<=3000'));
run('player.x=4460;voiceEnergy=0;ub.hopTimer=2000;ub.voiceCd=1000;updateUnkoBoss(ub,999,1)');assert.equal(run('voiceAttacks.length'),0);
run('updateUnkoBoss(ub,1,1)');assert.equal(run('voiceAttacks.length'),1);
assert(run('voiceAttacks[0].hostile&&voiceAttacks[0].grounded&&voiceAttacks[0].text==="ｳﾝｺｰ"&&voiceAttacks[0].glyphWidth===.58&&Math.abs(voiceAttacks[0].vx)===7.4/(1+(Array.from(VOICE_WORDS.v.text).length-1)*.16)&&voiceAttacks[0].scale===1&&voiceAttacks[0].range===W*1.5&&voiceAttacks[0].h===52&&voiceAttacks[0].direction===-1'));
assert.equal(run('voiceEnergy'),0);
run('var nextCd=ub.voiceCd;ub.hopTimer=2000;updateUnkoBoss(ub,nextCd-1,1)');assert.equal(run('voiceAttacks.length'),1);assert(run('nextCd>=1000&&nextCd<=3000'));
run('updateUnkoBoss(ub,1,1)');assert.equal(run('voiceAttacks.length'),2);assert.equal(run('voiceEnergy'),0);
run('ub.hopTimer=1;ub.onGround=true;ub.vy=0;ub.y=455;updateUnkoBoss(ub,1,0)');assert.equal(run('ub.vy'),run('player.jump'));assert(!run('ub.onGround'));
run('var lowY=ub.y;for(let i=0;i<60&&!ub.onGround;i++){updateUnkoBoss(ub,16.6667,1);lowY=Math.min(lowY,ub.y)}');
assert(run('ub.onGround&&ub.y===455&&455-lowY>115&&ub.x===4900'));
run('ub.onGround=false;ub.y=355;voiceAttacks=[];fireUnkoBossVoice(ub);var av=voiceAttacks[0];');
assert(run('av.hostile&&!av.grounded&&av.path&&av.range===W*1.5&&av.direction===-1'));
run('var firstAirGlyph=voiceGlyphs(av)[0];player.x=firstAirGlyph.x;player.y=firstAirGlyph.y+39;player.inv=0;player.hp=3;player.starTime=0;var beforeUB=ub.hp;update(0)');
assert.equal(run('player.hp'),2);assert.equal(run('ub.hp'),run('beforeUB'));assert.equal(run('av.alive'),false);
run('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=4500;player.y=455;player.onGround=true;cameraX=4240;fireUnkoBossVoice(ub);var gv=voiceAttacks[0];var targetGlyph=voiceGlyphs(gv).at(-1);player.x=targetGlyph.x;player.y=455;player.inv=0;player.hp=3;updateGroundVoice(gv,0)');
assert.equal(run('player.hp'),2);assert.equal(run('ub.hp'),16);assert(!run('gv.alive'));
run('player.inv=0;player.hp=3;equipSpell("barrier");voiceEnergy=100;beginSpellVoice();fireUnkoBossVoice(ub);gv=voiceAttacks.at(-1);updateGroundVoice(gv,0)');
assert.equal(run('player.hp'),3);assert(!run('gv.alive'));run('endSpellVoice(false)');
run('currentSpell=null;koeItemState="collected";voiceEnergy=100;player.x=4400;player.y=455;player.onGround=true;player.facing=-1;fireUnkoBossVoice(ub);fireVoiceAttack("v")');
assert(run('voiceAttacks.some(v=>v.alive&&v.hostile)&&voiceAttacks.some(v=>v.alive&&!v.hostile)'));
run('voiceAttacks=voiceAttacks.filter(v=>v.alive&&v.hostile);equipSpell("unko");voiceEnergy=100;fireSpellUnko("v")');
assert.equal(run('spellShots.length'),1);
run('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=level.goalX+20;player.y=455;player.inv=100000;update(0)');
assert(run('player.x<=level.bossGate&&mode==="playing"'));
run('player.inv=0;player.x=ub.x;player.y=ub.y-ub.h-3;player.vy=5;player.onGround=false;update(16.6667)');
assert.equal(run('ub.hp'),15);assert.equal(run('player.hp'),3);
run('for(let i=0;i<15;i++){ub.hitCooldown=0;player.x=ub.x;player.y=ub.y-ub.h-3;player.vy=5;player.onGround=false;update(16.6667)}');
assert(run('!bossAlive()&&!ub.alive&&spellItems.filter(i=>i.type==="unko").length===1'));
run('defeatEnemy(ub)');assert.equal(run('spellItems.length'),1);
run('for(let n=0;n<60&&!spellItems[0].drop.landed;n++)updateEnemyDrop(spellItems[0],1);player.x=spellItems[0].x;player.y=455;updateSpellItems()');assert.equal(run('currentSpell'),'unko');
run('player.x=level.goalX+20;player.y=455;update(0)');assert.equal(run('mode'),'clear');
run('debugStartStage(3,false)');assert(run('spellItems.length===0&&bossAlive()'));
console.log("PASS: stage 3 unko boss, size and HP, random jump/cadence, infinite voice, shared ground/air collision, barrier, independent player attack, stomp, gate, reward, retry");


// HP16 intentionally raises difficulty. Check weapon pickups before the arena and a
// movement + ordinary-shot/voice route, not an assumption that unarmed play is easy.
var cleared84=false;
for(const [gap,rng84,keepDistance] of [[95,.9,true],[72,.9],[72,.8],[72,.7],[72,.6],[78,.95],[78,.85],[78,.75],[84,.9],[84,.8],[84,.7],[90,.95],[90,.75],[96,.9],[96,.6]]){
 run('debugStartStage(3,false);koeItemState="collected";shotItemState="collected";shotRangeItemState="collected";voiceEnergy=100;enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=4760;player.y=300;player.onGround=true;player.vy=0;player.hp=3;ub.hopTimer=2000;ub.voiceCd=3000;cameraX=4240;clearKeys();var savedRng84=Math.random;Math.random=()=>'+rng84);
 for(let frame=0;frame<4800&&run('ub.alive&&!player.dead');frame++){
   // The longer boss recovery makes keeping distance useful; no injected hits or HP.
   if(keepDistance){run('var safeLeft=ub.x-'+gap+';keys.d=player.x<safeLeft-4;keys.a=player.x>safeLeft+4;keys[" "]=player.onGround&&Math.abs(player.x-safeLeft)<12&&ub.onGround&&ub.hopTimer>450;keys.i=player.shotCd<=0&&!player._shotLatch;if(voiceEnergy>=8&&player.facing===-1&&player.x<ub.x&&Math.abs(player.x-ub.x)<240&&ub.hitCooldown===0)fireVoiceAttack("p");update(16.6667)');continue;}

   run('var safeLeft=ub.x-'+gap+',over=player.y<=ub.y-ub.h+5;var targetX=over?ub.x:safeLeft;keys.d=player.x<targetX-6;keys.a=player.x>targetX+6;keys[" "]=player.onGround&&!over&&Math.abs(player.x-safeLeft)<12&&ub.onGround&&ub.hopTimer>700;keys.i='+String(frame%18===0)+';if(voiceEnergy>=8&&player.facing===-1&&player.x<ub.x&&Math.abs(player.x-ub.x)<240)fireVoiceAttack("p");update(16.6667)');
 }
 console.log('equipped arena gap',gap,run('({boss:ub.hp,hp:player.hp,dead:player.dead})'));
 run('Math.random=savedRng84;clearKeys()');
 if(run('!ub.alive&&!player.dead')){cleared84=true;break;}
}
assert(cleared84,'ordinary equipment and movement must allow a boss clear');
console.log('PASS: stage 3 real movement and ordinary equipment against HP16');

// Scaled hostile glyphs obey the same wall/gap route and exact travel cap.
run('level.platforms=[{x:0,y:455,w:5200,h:85},{x:350,y:420,w:180,h:22}];player.x=2000;player.y=455;cameraX=0;var dummyUnko=makeEnemy({x:90,y:455,type:"unkoBoss"});var rangedVoice=makeVoiceAttack(dummyUnko,UNKO_VOICE_WORD,1,true);');
assert(run('rangedVoice.path.points.some(p=>p.y<400)&&!rangedVoice.path.blocked'));
run('for(let i=0;i<600&&rangedVoice.alive;i++){cameraX=rangedVoice.x-W/2;updateGroundVoice(rangedVoice,1)}');
assert(run('!rangedVoice.alive&&Math.abs(rangedVoice.travel-W*1.5)<1e-6'));
run('level.platforms=[{x:0,y:455,w:220,h:85},{x:400,y:455,w:700,h:85}];var gapVoice=makeVoiceAttack(dummyUnko,UNKO_VOICE_WORD,1,true)');
assert(run('gapVoice.path.points.filter(p=>p.x>235&&p.x<385).every(p=>Math.abs(p.y-(455-VOICE_HEIGHT))<1e-6)'));
// A jumping boss's horizontal launch climbs either wall direction and uses the same path renderer.
 run('level.platforms=[{x:0,y:455,w:5200,h:85},{x:350,y:300,w:180,h:22}];var airborneBoss=makeEnemy({x:90,y:355,type:"unkoBoss"});airborneBoss.onGround=false;var airRight=makeVoiceAttack(airborneBoss,{...UNKO_VOICE_WORD,text:"テスト",mouthLaunch:true,glyphWidth:1},1,true);airborneBoss.x=780;var airLeft=makeVoiceAttack(airborneBoss,{...UNKO_VOICE_WORD,text:"テスト",mouthLaunch:true,glyphWidth:1},-1,true)');
 assert(run('!airRight.grounded&&!airLeft.grounded&&[airRight,airLeft].every(v=>v.path&&!v.path.blocked&&v.path.points.some(p=>p.y<=300-VOICE_HEIGHT)&&v.range===1.5*W)'));
 assert(run('airRight.path.points[0].y===355-VOICE_HEIGHT&&airLeft.path.points[0].y===355-VOICE_HEIGHT'));
 run('player.x=2000;player.y=455;cameraX=0;for(let n=0;n<160&&airRight.alive&&!voiceGlyphs(airRight).some(g=>Math.abs(g.angle)>1);n++)updateGroundVoice(airRight,1)');
 assert(run('airRight.alive&&voiceGlyphs(airRight).some(g=>Math.abs(g.angle)>1)'));
 run('cameraX=airRight.x-W-airRight.w-100;updateGroundVoice(airRight,1)');assert(!run('airRight.alive'));
 console.log('PASS: hostile voice ground/air wall climb both ways, gap bridging, 1.5-screen exact range and offscreen disposal');

// Enemy potato rewards must not overlap existing upgrade or spell drops.
run('debugMode=true;debugStartStage(1,false);var firstDrop=enemies[0];var countMap=level.coins.length;defeatEnemy(firstDrop)');
assert.equal(run('level.coins.length'),14);assert(run('powerups.some(p=>p.type==="koe")'));
run('koeItemState="collected";voiceEnergy=40;var normalDrop=enemies[1];defeatEnemy(normalDrop);var dropped=level.coins.find(c=>c.dropped);');
assert.equal(run('level.coins.length'),15);assert(run('dropped&&!dropped.taken'));
 assert.equal(run('voiceEnergy'),40,'defeating an enemy does not itself replenish ENERGY');
run('defeatEnemy(normalDrop)');assert.equal(run('level.coins.length'),15);
run('var scoreBefore=totalScore,iboBefore=totalIbo;voiceEnergy=40;enemies=[];level.hearts=[];player.x=dropped.x;player.y=dropped.y+player.h/2;player.vy=0;update(0)');
assert(run('dropped.taken&&totalScore===scoreBefore+2&&totalIbo===iboBefore+1&&voiceEnergy===45'));
run('update(0)');assert(run('totalIbo===iboBefore+1'));
run('debugStartStage(2,false);koeItemState="collected";var shooter2=enemies.find(e=>enemyCanShoot(e.type));defeatEnemy(shooter2)');
assert(run('powerups.some(p=>p.type==="shot")&&level.coins.length===7'));
run('var flowers2=enemies.filter(e=>e.type==="flower");for(const f of flowers2.slice(0,-1))defeatEnemy(f)');
assert.equal(run('level.coins.filter(c=>c.dropped).length'),5);
run('defeatEnemy(flowers2.at(-1))');assert(run('spellItems.some(i=>i.type==="dash")&&level.coins.filter(c=>c.dropped).length===5'));
run('debugStartStage(3,false);koeItemState="collected";shotRangeItemState="collected";var boss3=enemies.find(e=>e.type==="unkoBoss");defeatEnemy(boss3)');
assert(run('spellItems.some(i=>i.type==="unko")&&level.coins.length===7'));
run('debugStartStage(4,false);koeItemState="collected";var jumper=enemies[0];defeatEnemy(jumper)');assert(run('powerups.some(p=>p.type==="jumpUp")&&level.coins.length===7'));
run('level.platforms=[{x:0,y:455,w:200,h:85},{x:360,y:455,w:400,h:85},{x:450,y:330,w:180,h:22}];level.coins=[];dropEnemyPotato({x:280,y:350});var gapPotato=level.coins[0];dropEnemyPotato({x:500,y:290});var upperPotato=level.coins[1]');
assert.equal(run('gapPotato.x'),280);assert.equal(run('upperPotato.x'),500);
 assert(run('!gapPotato.drop.landed&&!upperPotato.drop.landed'));
 run('var upperBefore=upperPotato.y;updateEnemyDrops(1)');
 assert(run('upperPotato.y>upperBefore&&gapPotato.x===280'));
 run('for(let n=0;n<120;n++)updateEnemyDrops(2.2)');
 assert(run('gapPotato.drop.landed&&(gapPotato.x<200||gapPotato.x>360)'));
 assert(run('upperPotato.drop.landed&&Math.abs(upperPotato.y+upperPotato.drop.halfH-330)<1e-6'));
 // Actual center at defeat, including a flying boss; then land on the first support.
 run('level.platforms=[{x:0,y:455,w:1000,h:85},{x:300,y:330,w:300,h:16}];powerups=[];spellItems=[];var airborne={x:450,y:205,h:117};var pos=enemyDropPosition(airborne);powerups.push(restoreEnemyDrop("shotRange",pos));dropBossSpell("unko",airborne);var airborneReward=spellItems[0];var droppingUpgrade=powerups[0]');
 assert(run('droppingUpgrade.x===450&&droppingUpgrade.y===205-117/2&&airborneReward.x===450&&airborneReward.y===205-117/2'));
 run('for(let n=0;n<100;n++)updateEnemyDrops(2.2)');
 assert(run('droppingUpgrade.drop.landed&&airborneReward.drop.landed&&droppingUpgrade.y+droppingUpgrade.drop.halfH===330&&airborneReward.y+airborneReward.drop.halfH===330&&pos.y===droppingUpgrade.y'));
 // Sloping terrain supports the whole visual footprint, not just the center.
 run('level.platforms=[{x:0,y:455,w:800,h:85,profile:[[0,455],[400,400],[800,455]]}];level.coins=[];dropEnemyPotato({x:300,y:260,h:72});var slopeDrop=level.coins[0];for(let n=0;n<120;n++)updateEnemyDrop(slopeDrop,2.2)');
 assert(run('slopeDrop.drop.landed&&Math.abs(slopeDrop.y+slopeDrop.drop.halfH-dropSurface(level.platforms[0],slopeDrop.x,slopeDrop.drop.halfW))<1e-6'));
 assert(run('!intersectsTerrain(driedPotatoDrawRect(slopeDrop),level.platforms[0])'));
assert(run('level.coins.every(c=>!level.platforms.some(p=>intersectsTerrain(driedPotatoDrawRect(c),p)))'));
run('resetLevel()');assert(run('level.coins.length===7&&!level.coins.some(c=>c.dropped)'));
console.log('PASS: 14/7 fixed potatoes, item exclusion, one-time kill drop, normal collection, falling reward spawn, gap recovery, ledge/slope landing, retry');
 // Rare healing heart is an independent reward: exact 5% boundary, no duplicate,
 // gravity/landing, preserve at full HP, collect for one HP only.
 run('debugMode=true;debugStartStage(1,true);level.platforms=[{x:0,y:455,w:5200,h:85}];level.hearts=[];level.coins=[];enemies=[];powerups=[];var heartRandom=Math.random;Math.random=()=>.0499;var heartMob={x:420,y:300,w:42,h:72,type:"walker",alive:true};defeatEnemy(heartMob);var droppedHeart=level.hearts[0]');
 assert(run('HEART_DROP_CHANCE===.05&&level.hearts.length===1&&level.coins.length===1&&droppedHeart.x===420&&droppedHeart.y===264&&!droppedHeart.drop.landed'));
 run('defeatEnemy(heartMob);Math.random=()=>.05;defeatEnemy({x:600,y:455,w:42,h:72,type:"walker",alive:true});Math.random=heartRandom;for(let i=0;i<100;i++)updateEnemyDrops(1)');
 assert(run('level.hearts.length===1&&level.coins.length===2&&droppedHeart.drop.landed&&droppedHeart.y+droppedHeart.drop.halfH===455'));
 run('player.x=droppedHeart.x;player.y=455;player.vy=0;player.hp=player.maxHp;update(0)');assert(!run('droppedHeart.taken'));
 run('player.hp=player.maxHp-2;var hpBefore=player.hp,maxBefore=player.maxHp;update(0)');assert(run('droppedHeart.taken&&player.hp===hpBefore+1&&player.maxHp===maxBefore'));
 run('update(0)');assert(run('player.hp===hpBefore+1'));
 run('resetLevel()');assert(run('level.hearts.every(h=>!h.dropped)'));
 console.log('PASS: extra 5% healing-heart boundary, independent potato, gravity, full HP protection, one HP pickup, no duplication');


// Progressive player glyphs are tested on both directions and in midair.
run('debugStartStage(1,true);enemies=[];level.platforms=[{x:0,y:455,w:5200,h:85}];player.x=600;player.y=455;player.onGround=true;var progressiveChecks=[];for(const dir of [-1,1]){const v=makeVoiceAttack(player,VOICE_WORDS.v,dir);for(let n=0;n<6;n++){v.travel=n*v.spacing;const glyphs=voiceGlyphs(v);progressiveChecks.push(glyphs.length===n+1&&glyphs.map(g=>g.text).join("")==="ヴリヴリブー".slice(0,n+1)&&glyphs.every(g=>g.d>=0&&g.d<=v.range));}v.travel=v.range+v.spacing;progressiveChecks.push(voiceGlyphs(v).length===5);progressiveChecks.push(voiceLifetime(v)===v.range+5*v.spacing);player.onGround=false;const air=makeVoiceAttack(player,VOICE_WORDS.v,dir);air.travel=air.spacing;progressiveChecks.push(voiceGlyphs(air).length===2&&voiceGlyphs(air).every(g=>g.y===air.y-air.h/2));player.onGround=true;}');
assert(run('progressiveChecks.every(Boolean)'));
assert(gameCode.indexOf('drawVoiceAttacks(false);')<gameCode.indexOf('drawSprite(player,false);'));
console.log('PASS: progressive glyph emission and collision bounds in both directions, air, and player foreground');
run('level.platforms=[{x:0,y:455,w:5200,h:85}];var lyricChecks=[];for(const dir of [-1,1]){const b=makeEnemy({x:2500,y:455,type:"unkoBoss"});b.onGround=true;const v=makeVoiceAttack(b,{...UNKO_VOICE_WORD,text:"小さな頃の",mouthLaunch:true,glyphWidth:1},dir,true);const letters=Array.from(v.text);for(let n=0;n<letters.length;n++){v.travel=n*v.spacing;const glyphs=voiceGlyphs(v);lyricChecks.push(glyphs.length===n+1&&glyphs.map(g=>g.text).join("")===letters.slice(0,n+1).join("")&&glyphs.every(g=>g.d>=0&&g.d<=1440));}v.travel=v.range+v.spacing;lyricChecks.push(voiceGlyphs(v).length===letters.length-1&&voiceLifetime(v)===1440+(letters.length-1)*v.spacing);v.travel=voiceLifetime(v);lyricChecks.push(voiceGlyphs(v).length===1&&voiceGlyphs(v)[0].d===1440);}')
assert(run('lyricChecks.every(Boolean)'));
console.log('PASS: hostile song phrases reveal prefix one character at a time in either direction, each glyph capped at 1.5 screen widths');

// Inject only the media clock, exercising real gameplay with the actual cue table.
run('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=4550;player.y=455;player.inv=100000;ub.hopTimer=3000;voiceAttacks=[];var fakeSongClock={state:"playing",time:93.7,duration:263.56,epoch:1};RushSound.stage3Clock=()=>fakeSongClock;updateUnkoBoss(ub,16,1)');
assert.equal(run('voiceAttacks.length'),0);
run('fakeSongClock.time=93.86;updateUnkoBoss(ub,16,1)');assert.equal(run('voiceAttacks.length'),1);
assert.equal(run('voiceAttacks[0].text'),'ありがとう');assert.equal(run('voiceAttacks[0].scale'),1);
assert.equal(run('voiceAttacks[0].range'),run('W*1.5'));
assert(Math.abs(run('voiceAttacks[0].x-ub.x'))<=4.01);
run('updateUnkoBoss(ub,16,1);fakeSongClock.time=95.20;updateUnkoBoss(ub,16,1)');assert.equal(run('voiceAttacks.length'),1);
run('fakeSongClock.time=95.35;updateUnkoBoss(ub,16,1)');assert.equal(run('voiceAttacks.length'),2);assert.equal(run('voiceAttacks[1].text'),'さようなら');
run('fakeSongClock.time=97.0;updateUnkoBoss(ub,16,1);fakeSongClock.time=97.20;updateUnkoBoss(ub,16,1)');assert.equal(run('voiceAttacks.length'),3);assert.equal(run('voiceAttacks[2].text'),'君のことは');
run('defeatEnemy(ub)');assert.equal(run('voiceAttacks.filter(v=>v.alive&&v.hostile).length'),0);
console.log("PASS: real lyric line scheduler, one object per phrase, all consecutive lines, mouth origin and boss-defeat cleanup");

// Simulate the complete existing song in the real boss update, with normal frame steps.
run('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=4550;player.y=455;player.inv=100000;ub.hopTimer=1000000;voiceAttacks=[];fakeSongClock.time=0;fakeSongClock.epoch=2;var fired=[];var maxActive=0;for(let ms=0;ms<=263560;ms+=16){fakeSongClock.time=ms/1000;var before=voiceAttacks.length;updateUnkoBoss(ub,16,0.96);if(voiceAttacks.length>before)fired.push(voiceAttacks.at(-1).text);for(const v of voiceAttacks){if(v.path)updateGroundVoice(v,.96);else{v.travel+=Math.abs(v.vx)*.96;if(v.travel>=v.range)v.alive=false;}}voiceAttacks=voiceAttacks.filter(v=>v.alive);maxActive=Math.max(maxActive,voiceAttacks.length);}');
assert.equal(run('JSON.stringify(fired)'),run('JSON.stringify(RushLyrics.attacks.map(c=>c[1]))'));
assert(run('maxActive<=8'));
console.log("PASS: entire song fires every phrase once using live boss update and normal projectile lifetime");

// Rhythm hops use the real measured beat clock, not a frame-count oscillator.
run('debugStartStage(3,false);enemies=enemies.filter(e=>e.type==="unkoBoss");ub=enemies[0];player.x=4550;player.y=455;player.inv=100000;ub.hopTimer=100000;ub.y=455;ub.onGround=true;ub.vy=0;fakeSongClock.time=.5;fakeSongClock.epoch=8;updateUnkoBoss(ub,16,1);fakeSongClock.time=.6;updateUnkoBoss(ub,16,1);var lowBeatY=ub.y;for(let i=0;i<40&&!ub.onGround;i++){updateUnkoBoss(ub,16,1);lowBeatY=Math.min(lowBeatY,ub.y)}');
assert(run('ub.onGround&&ub.y===455&&455-lowBeatY>=13&&455-lowBeatY<=16'));
run('fakeSongClock.time=1.4;updateUnkoBoss(ub,16,1);ub.hopTimer=1;fakeSongClock.time=1.44;updateUnkoBoss(ub,16,0)');assert.equal(run('ub.vy'),run('player.jump'));
console.log("PASS: measured beat hop ~one tenth visible height, no replay, large jump priority");

// Stage 4: actual game logic, linked boss HP, paper attack and rewards.
for(let i=0;i<10;i++){
 assert.equal(run('buildLevel('+i+').enemySpawns.filter(isChaseBoss).length'),i===3?2:0);
 assert(!run('enemyCanShoot("runnerBoss",'+i+')||enemyCanShoot("toiletBoss",'+i+')'));
}
const prep4='debugMode=true;debugStartStage(4,false);enemies=enemies.filter(isChaseBoss);clearKeys();var runner=enemies.find(e=>e.type==="runnerBoss"),toilet=enemies.find(e=>e.type==="toiletBoss");chaseStarted=true;player.x=4500;player.y=455;player.onGround=true;player.inv=0;runner.x=4800;toilet.x=4960;runner.y=toilet.y=455;runner.onGround=toilet.onGround=true;';
run(prep4);assert(run('runner.hp===10&&toilet.hp===12&&bossAlive()'));
run('damageEnemy(runner);var stopX=runner.x;for(let i=0;i<22;i++)updateChaseBoss(runner,16.6667,1)');
assert(run('runner.hp===9&&runner.x===stopX&&chasePapers.length===1&&runner.throws===1&&chaseFrame(runner)===27'));
run('for(let i=0;i<12;i++)updateChaseBoss(runner,16.6667,1)');assert(run('chasePapers.length===1&&runner.wipeTime===null'));
run(prep4+'toilet.x=runner.x+60;updateChaseBoss(runner,16.6667,1);for(let i=0;i<34;i++)updateChaseBoss(runner,16.6667,1)');assert(run('runner.throws===1'));
run('for(let i=0;i<80;i++)updateChaseBoss(runner,16.6667,1)');assert(run('runner.throws===1'));
for(const energy of [100,3,0]){
 run(prep4+'voiceEnergy='+energy+';player.hp=3;chasePapers=[{x:player.x,y:player.y-30,r:8,landed:true,alive:true}];updateChasePapers(1)');
 assert.equal(run('voiceEnergy'),Math.max(0,energy-5));assert(run('player.hp===3&&chasePapers.length===0'));
}
run(prep4+'chasePapers=[{x:895,y:H+60,r:8,vy:3,vx:0,landed:false,alive:true}];updateChasePapers(1)');assert.equal(run('chasePapers.length'),0);
run(prep4+'chasePapers=[{x:4800,y:410,r:8,vy:10,vx:0,landed:false,alive:true}];for(let i=0;i<20;i++)updateChasePapers(1)');assert(run('chasePapers[0].landed&&chasePapers[0].y===447'));
for(const who of ['runner','toilet']){
 run(prep4+who+'.hp=5;'+who+'.x=895;'+who+'.y=H+101;'+who+'.onGround=false;updateChaseBoss('+who+',16.6667,1)');
 assert(run(who+'.alive&&'+who+'.hp===5&&'+who+'.y===-20&&!'+who+'.onGround'));
 run('for(let i=0;i<100;i++)updateChaseBoss('+who+',16.6667,1)');assert(run(who+'.y<=H+100'));
 run(prep4+'player.x='+who+'.x;player.y='+who+'.y-'+who+'.h-3;player.vy=7;player.onGround=false;update(16.6667)');
 assert(run(who+'.hp==='+ (who==='runner'?9:11)+'&&player.hp===player.maxHp&&player.vy<0'));
 run(prep4+'player.x='+who+'.x;player.y='+who+'.y;player.vy=0;update(16.6667)');assert(run('player.hp===player.maxHp-1'));
 run(prep4+who+'.hp=1;damageEnemy('+who+')');
 assert(run('bossAlive()&&!runner.alive&&!toilet.alive&&runner.hp===0&&toilet.hp===0&&chaseDefeatPhase()==="pan"&&chasePapers.length===0&&powerups.filter(i=>i.type==="maxHeart").length===0&&spellItems.filter(i=>i.type==="barrier").length===0'));
 run('defeatEnemy(runner);defeatEnemy(toilet);damageEnemy(runner);damageEnemy(toilet);player.inv=0;var beforeSceneX=player.x,beforeSceneY=player.y,beforeSceneEnergy=voiceEnergy;keys.d=true;keys.i=true;keys[" "]=true;startInputVoice("keyboard","v");startInputVoice("touch");startInputVoice("pad");update(0)');
 assert(run('player.hp===player.maxHp&&chaseDefeat.elapsed===0&&totalScore===6&&!gameInputAllowed()&&voiceOwner===null'));
 run('update(100);updateChaseDefeat(chaseDefeat.panMs-100)');assert(run('chaseDefeatPhase()==="show"&&chaseDefeatFrame()===24&&Math.abs(chaseDefeat.runner.x-cameraX-W/2)<.001&&Math.abs(chaseDefeat.runner.y-chaseDefeat.runner.h/2+chaseDefeat.offsetY-H/2)<.001&&player.x===beforeSceneX&&player.y===beforeSceneY&&voiceEnergy===beforeSceneEnergy'));
 run('updateChaseDefeat(449)');assert(run('chaseDefeatFrame()===24'));
 run('updateChaseDefeat(1)');assert(run('chaseDefeatFrame()===25&&bossAlive()'));
 run('setMode("paused");var pausedTime=chaseDefeat.elapsed;updateChaseDefeat(2000);update(2000)');assert(run('chaseDefeat.elapsed===pausedTime&&bossAlive()'));
 run('setMode("playing");updateChaseDefeat(849)');assert(run('chaseDefeatFrame()===25&&bossAlive()&&powerups.filter(i=>i.type==="maxHeart").length===0'));
 run('updateChaseDefeat(1)');assert(run('bossAlive()&&chaseDefeatPhase()==="reward"&&chaseDefeatFrame()===null&&powerups.filter(i=>i.type==="maxHeart").length===1&&spellItems.filter(i=>i.type==="barrier").length===1'));
 run('updateChaseDefeat(CHASE_REWARD_MS);var returnCam=cameraX;updateChaseDefeat(chaseDefeat.returnMs/2)');assert(run('chaseDefeatPhase()==="return"&&bossAlive()&&player.x===beforeSceneX&&cameraX!==returnCam&&!gameInputAllowed()'));
 run('updateChaseDefeat(chaseDefeat.returnMs/2)');assert(run('!bossAlive()&&chaseDefeat===null&&gameInputAllowed()&&cameraX===clamp(player.x-W*.36,0,WORLD_W-W)&&!keys.d&&!keys.i&&!keys[" "]&&powerups.filter(i=>i.type==="maxHeart").length===1&&spellItems.filter(i=>i.type==="barrier").length===1'));
 run('updateChaseDefeat(999);defeatEnemy(runner);defeatEnemy(toilet)');assert(run('powerups.filter(i=>i.type==="maxHeart").length===1&&spellItems.filter(i=>i.type==="barrier").length===1&&totalScore===6'));
 run('player.x=level.goalX+20;player.y=455;mode="playing";update(0)');assert.equal(run('mode'),'clear');
}
run(prep4+'player.x=level.goalX+20;update(0)');assert(run('player.x<=level.bossGate&&mode==="playing"'));
// At a stage edge or above the viewport, the dedicated view centers the runner.
run(prep4+'runner.x=41;runner.y=-20;cameraX=4240;toilet.hp=1;damageEnemy(toilet);updateChaseDefeat(chaseDefeat.panMs)');
assert(run('cameraX===41-W/2&&chaseDefeatFrame()===24&&chaseDefeat.runner.y-chaseDefeat.runner.h/2+chaseDefeat.offsetY===H/2'));
run('render();updateChaseDefeat(chaseDefeatTotal());render()');assert(run('chaseDefeat===null&&cameraX===clamp(player.x-W*.36,0,WORLD_W-W)'));
// Limit simultaneous paper, not lifetime throws. Contact or hole removes an entry.
run(prep4+'for(let i=0;i<99;i++)emitChasePaper(runner);emitChasePaper(runner);emitChasePaper(runner)');
assert(run('chasePapers.length===100&&runner.throws===100&&Math.abs(chasePapers[0].r-14*CHASE_RUNNER_SCALE*1.2)<1e-8'));
run('chasePapers[0].x=player.x;chasePapers[0].y=player.y-30;updateChasePapers(0);emitChasePaper(runner)');
assert(run('chasePapers.length===100&&runner.throws===101&&voiceEnergy===95'));
run('chasePapers[0].y=H+100;updateChasePapers(0);emitChasePaper(runner)');
assert(run('chasePapers.length===100&&runner.throws===102'));
run(prep4+'for(let i=0;i<1200;i++){updateChaseBoss(runner,16.6667,1);updateChaseBoss(toilet,16.6667,1)}');
assert(run('runner.alive&&toilet.alive&&Number.isFinite(runner.x)&&Number.isFinite(toilet.x)&&enemyShots.length===0'));
run(prep4+'runner.hp=1;damageEnemy(runner);updateChaseDefeat(700);resetLevel();updateChaseDefeat(9999)');assert(run('!chaseStarted&&chaseDefeat===null&&chasePapers.length===0&&enemies.filter(isChaseBoss).length===2&&powerups.filter(i=>i.type==="maxHeart").length===0&&spellItems.filter(i=>i.type==="barrier").length===0'));
console.log('PASS: stage 4 pair HP, wipe and catch, paper energy/floor/hole, respawn, stomp/contact, both defeat orders, rewards and gate');
if(manualClears.has(10)){console.log("SKIP legacy fixed-input Stage 10 clear: explicit manual QA substitution required");}else{
// Arena playability: normal acquired upgrades, HP3, real movement/jump/SHOT inputs,
// no invincibility override, no injected hits, no magic. Begin at plausible arena entry.
run('debugMode=true;debugStartStage(10,true);enemies=enemies.filter(e=>e.dounkos);var finalBoss=enemies[0];player.x=finalBoss.x-220;player.y=FLOOR_Y;player.onGround=true;player.facing=1;clearKeys();var clusterSeen=false,normalSeen=false,duelTicks=0;');
assert(run('player.hp===3&&player.inv===0&&finalBoss.hp===12'));
run('for(duelTicks=0;duelTicks<3600&&finalBoss.alive&&!player.dead;duelTicks++){const gap=finalBoss.x-player.x;const incoming=magicShots.some(s=>s.alive&&Math.abs(s.x-player.x)<85&&s.y>player.y-player.h-30&&s.y<player.y+20);keys.arrowleft=gap<185;keys.arrowright=gap>255||(!keys.arrowleft&&player.facing!==1);keys[" "]=player.onGround&&incoming;keys.i=player.onGround&&player.facing===1&&player.shotCd<=0&&!player._shotLatch;update(16.6667);clusterSeen||=magicShots.some(s=>s.cluster);normalSeen||=magicShots.some(s=>!s.cluster);}clearKeys()');
assert(run('!finalBoss.alive&&!player.dead&&player.hp>0&&clusterSeen&&normalSeen&&!bossAlive()&&magicShots.length===0'));
console.log('PASS: phase I and II arena clear by movement/jumps/SHOT only, no infinite HP or injected hits',run('({hp:player.hp,boss:finalBoss.hp,seconds:duelTicks/60})'));
}

// Stage 7 arena playability with ordinary acquired upgrades and real input state.
// Fixed RNG is for repeatability; no direct damage injection or invulnerability.
run('debugMode=true;debugStartStage(7,true);enemies=enemies.filter(e=>e.type==="copterBoss");var qaRobot=enemies[0];player.x=qaRobot.x-260;player.y=groundSurfaceAt(level.platforms,player.x);player.onGround=true;player.facing=1;cameraX=4240;clearKeys();var savedRng7=Math.random;Math.random=()=>.9;var robotTicks=0;');
run('for(robotTicks=0;robotTicks<5400&&qaRobot.alive&&!player.dead;robotTicks++){var gap7=qaRobot.x-player.x;keys.arrowleft=gap7<245;keys.arrowright=gap7>280||(!keys.arrowleft&&player.facing!==1);keys[" "]=player.onGround&&stage7Copters.some(c=>!c.done&&Math.abs(c.x-player.x)<65&&c.y>player.y-120);keys.i=player.facing===1&&player.shotCd<=0&&!player._shotLatch;update(16.6667)}Math.random=savedRng7;clearKeys()');
assert(run('!qaRobot.alive&&!player.dead&&player.hp>0&&!bossAlive()'));
console.log('PASS: stage 7 ordinary game movement/jump/shot clears arena without injected damage',run('({hp:player.hp,seconds:robotTicks/60})'));

// Late-stage screw bats: one type per stage, no early-stage change or ranged attack.
for(let stage=0;stage<10;stage++){
 assert.equal(run('buildLevel('+stage+').enemySpawns.filter(e=>e.type==="screwBat").length'),stage>=6?1:0);
 if(stage<6)continue;
 run('debugMode=true;debugStartStage('+(stage+1)+',true);var sb=enemies.find(e=>e.type==="screwBat");enemies=[sb];player.x=sb.homeX-145;player.y=FLOOR_Y;sb.diveCooldown=0;updateScrewBat(sb,0)');
 assert(run('sb.hp===1&&!enemyCanShoot(sb.type)&&enemyScore(sb)===4'));
 assert(run('sb.diveState==="warn"&&Math.abs(sb.diveX-sb.diveFromX)>=99&&sb.diveGround>sb.diveFromY'),'screw bat left-target stage '+(stage+1));
 run('var shadowX=sb.diveX,shadowY=sb.diveGround;player.x=sb.homeX+150;updateScrewBat(sb,SCREW_WARN_MS-1)');
 assert(run('sb.diveState==="warn"&&sb.diveX===shadowX&&sb.diveGround===shadowY'));
 run('updateScrewBat(sb,1);togglePause();var heldDive=sb.diveClock;update(1000);togglePause()');assert(run('sb.diveState==="fall"&&sb.diveClock===heldDive'));
 for(let tick=0;tick<54;tick++){run('updateScrewBat(sb,10)');assert(run('!level.platforms.some(p=>intersectsTerrain(standingRect(sb),p))'),'screw path stage '+(stage+1));}
 assert(run('sb.diveState==="rest"&&Math.abs(sb.x-shadowX)<.01&&Math.abs(sb.y-(shadowY-1))<.01&&sb.onGround'));
 run('updateScrewBat(sb,SCREW_REST_MS);updateScrewBat(sb,SCREW_RISE_MS)');assert(run('sb.diveState==="hover"&&!sb.onGround'));
 run('player.x=sb.homeX+145;sb.diveCooldown=0;updateScrewBat(sb,0)');assert(run('sb.diveState==="warn"&&sb.diveX>sb.diveFromX+99'),'screw bat right-target stage '+(stage+1));
 run('var oldDrops=level.coins.filter(c=>c.dropped).length,oldScore=totalScore;damageEnemy(sb);render()');assert(run('!sb.alive&&!bossAlive()&&level.coins.filter(c=>c.dropped).length===oldDrops+1&&totalScore===oldScore+4'));
}
console.log('PASS: stage 7–10 screw bat forward/return, real terrain, fixed shadow, pause, HP and attack type');
// Actual game update: a committed landing damages once; walking away avoids it.
for(const dodge of [false,true]){
 run('debugMode=true;debugStartStage(7,true);var sb=enemies.find(e=>e.type==="screwBat");enemies=[sb];player.x=sb.homeX-145;player.y=FLOOR_Y;sb.diveCooldown=0;updateScrewBat(sb,0);clearKeys();player.x=sb.diveX;player.y=sb.diveGround;player.onGround=true;player.inv=0;player.hp=3;player.starTime=0;currentSpell=null;var startShadow=sb.diveX');
 if(dodge)run('keys.arrowleft=true;for(let n=0;n<26;n++)update(16.6667);clearKeys()');
 run('for(let n=0;n<100&&sb.diveState!=="rest"&&!player.dead;n++)update(16.6667)');
 assert(run(dodge?'player.hp===3&&sb.diveX===startShadow':'player.hp===2&&sb.diveX===startShadow'),'screw bat contact/dodge '+dodge);
}
console.log('PASS: screw bat live contact and dodge using movement, no tracking or multi-hit');

run('debugMode=true;debugStartStage(6,false);mode="playing";clearKeys();equipSpell("dash")');
assert(run('spellItems.length===0&&currentSpell==="dash"'));
assert(el('jump').hidden);assert(!el('controlsHelp').textContent.includes('SPELL'));
run('keys[" "]=true;update(16.6667);clearKeys()');assert(run('currentSpell==="dash"&&spellItems.length===0'));
run('stageIndex=6;resetLevel();mode="playing"');assert(!el('jump').hidden);assert(run('currentSpell==="dash"&&!tank6On()'));assert(!el('controlsHelp').textContent.includes('SPELL'));
run('debugMode=true;debugStartStage(9,false)');assert.equal(run('spellItems.length'),3);
console.log('PASS: stage6 magic UI removed, existing spell retained, normal stages restored');
run('debugMode=true;debugStartStage(6,false);mode="playing";clearKeys()');
assert(run('level.coins.length===0&&level.hearts.length===0'));
run('tank6.started=true;tank6.zoom=.58;cameraX=3000;player.x=220;update(0)');
assert(run('player.x-cameraX>=0&&player.x-cameraX<=W/tank6.zoom&&cameraX<=70'));
run('cameraX=0;player.x=4900;update(0)');
assert(run('player.x-cameraX>=0&&player.x-cameraX<=W/tank6.zoom'));
console.log('PASS: stage6 no potatoes and camera keeps player in view');
// Rescue narrative: five enemies, five at +1s, call +2s, voice end +5s, conditional reinforcement and reset.
run('debugMode=true;debugStartStage(6,false);clearKeys();var voiceCalls=0,allyCalls=0,originalHelp=sfx.helpCall,originalAlly=RushSound.setStage6Ally,originalHelpActive=RushSound.isHelpCallPlaying;var clipPlaying=false;sfx.helpCall=()=>voiceCalls++;RushSound.setStage6Ally=()=>allyCalls++;RushSound.isHelpCallPlaying=()=>clipPlaying');
assert(run('tank6.rescue.startedAt===null&&tank6.ally===null&&!("radio" in tank6)'));
run('player.x=1150;updateTank6Ally(0)');
assert(run('tank6.rescue.startedAt===0&&tank6.drones.length===5&&voiceCalls===0'));
run('tank6.elapsed=999;updateTank6Ally(0)');assert(run('tank6.drones.length===5&&voiceCalls===0'));
run('tank6.elapsed=1000;updateTank6Ally(0)');assert(run('tank6.drones.length===10&&voiceCalls===0&&tank6.rescue.reinforcedAt===1000&&tank6.rescue.calledAt===null'));
run('tank6.elapsed=2999;updateTank6Ally(0)');assert(run('voiceCalls===0&&tank6.ally===null'));
run('tank6.elapsed=3000;clipPlaying=true;updateTank6Ally(0)');assert(run('voiceCalls===1&&tank6.rescue.calledAt===3000&&tank6.ally===null'));
run('tank6.elapsed=5699;updateTank6Ally(0)');assert(run('tank6.rescue.voiceEndAt===null'));
run('tank6.elapsed=5900;updateTank6Ally(0)');assert(run('tank6.rescue.voiceEndAt===null'));
run('clipPlaying=false;tank6.elapsed=6000;updateTank6Ally(0)');assert(run('tank6.rescue.voiceEndAt===6000'));
run('tank6.elapsed=10999;updateTank6Ally(0)');assert(run('tank6.ally===null&&tank6.drones.length===10'));
run('tank6.drones[0].dead=10999;tank6.elapsed=11000;cameraX=700;updateTank6Ally(0)');
assert(run('tank6.rescue.joined&&tank6.ally.x<cameraX&&allyCalls===1&&tank6.drones.filter(d=>d.dead===null).length===12'));
run('for(let i=0;i<150;i++)updateTank6Ally(16.6667)');assert(run('Math.abs(tank6.ally.x-(player.x-155))<=12&&voiceCalls===1&&allyCalls===1'));
run('player.facing=-1;for(let i=0;i<100;i++)updateTank6Ally(16.6667)');assert(run('Math.abs(tank6.ally.x-(player.x+155))<=12'));
run('renderTank6();debugStartStage(6,false)');assert(run('tank6.ally===null&&tank6.rescue.startedAt===null&&tank6.drones.length===0'));
run('player.x=1150;updateTank6Ally(0);tank6.elapsed=1000;updateTank6Ally(0);tank6.elapsed=3000;updateTank6Ally(0);tank6.elapsed=5700;updateTank6Ally(0);tank6.elapsed=10700;updateTank6Ally(0)');
assert(run('tank6.rescue.joined&&tank6.drones.length===10&&voiceCalls===2&&allyCalls===2'));
run('sfx.helpCall=originalHelp;RushSound.setStage6Ally=originalAlly;RushSound.isHelpCallPlaying=originalHelpActive;debugStartStage(7,false)');assert(run('tank6===null'));
console.log('PASS: wave timing, real voice completion delay, conditional extra enemies, following and reset');
// Stage 6 uses only a stage-local vehicle energy resource.
run('debugMode=true;debugStartStage(6,false);runMaxHp=6;resetLevel();mode="playing";clearKeys()');
assert(run('tank6.energy===100&&player.hp===6&&level.hearts.length===0&&level.coins.length===0&&continueMaxHp()===6'));
run('tank6MoveEnergy(W/tank6.zoom*.25)');assert.equal(run('tank6.energy'),100);
run('tank6MoveEnergy(-W/tank6.zoom*.25)');assert.equal(run('tank6.energy'),99);
run('tank6UseEnergy(5)');assert(run('tank6.energy===94&&player.hp===6&&!player.dead'));
run('var oldRandom=Math.random;Math.random=()=>.0999;var dropped=tank6MaybeSupply(player.x,player.y-14);Math.random=()=>.1;var skipped=tank6MaybeSupply(player.x,player.y-14);Math.random=oldRandom');
assert(run('dropped&&!skipped&&tank6.supplies.length===1'));
run('tank6UpdateSupplies(16.6667)');assert(run('tank6.energy===100&&tank6.supplies.length===0'));
run('tank6.energy=4;tank6UseEnergy(5)');assert(run('tank6.energy===0&&player.dead&&player.hp===6&&mode==="dying"&&tank6.effects.some(e=>e.type==="playerBig")'));
run('advanceDeath(performance.now()+100,100)');assert(run('tank6.effects.some(e=>e.type==="playerBig"&&e.age===100)'));
run('restartCurrentStage()');assert(run('tank6.energy===100&&!player.dead&&runMaxHp===6&&tank6.supplies.length===0&&tank6.energyDistance===0'));
assert(run('gameOverHintCandidates().every(h=>!h.includes("最大HP"))'));
run('stageIndex=6;resetLevel();mode="playing"');assert(run('tank6===null&&player.hp===6&&continueMaxHp()===5'));
console.log('PASS: stage6 energy cost, supply chance and cap, zero-energy death, retry and ordinary HP restoration');
// UFO/Wisp use abstract game health points; rewards are issued only once.
run('debugMode=true;debugStartStage(6,false);var ufoHP={kind:"ufo",x:800,y:100,dead:null,hp:6};var scoreBefore=totalScore;tank6DroneDamage(ufoHP,2)');
assert(run('ufoHP.hp===4&&ufoHP.dead===null&&totalScore===scoreBefore'));
run('tank6DroneDamage(ufoHP,1);tank6DroneDamage(ufoHP,2)');
assert(run('ufoHP.hp===1&&ufoHP.dead===null'));
run('tank6DroneDamage(ufoHP,1);tank6DroneDamage(ufoHP,2)');
assert(run('ufoHP.hp===0&&ufoHP.dead!==null&&totalScore===scoreBefore+6'));
run('var wispHP={kind:"wisp",x:800,y:100,dead:null,hp:1};tank6DroneDamage(wispHP,2)');
assert(run('wispHP.hp===0&&wispHP.dead!==null'));
console.log('PASS: game enemy HP boundaries and single reward');
// Ally animation bonus reacts only to living flying enemy game objects.
run('debugMode=true;debugStartStage(6,false);clearKeys();cameraX=0;tank6.elapsed=100;tank6.rescue={startedAt:0,calledAt:0,voiceEndAt:0,joinedAt:0,joined:true};tank6.ally={x:100,facing:1,distance:0,moving:false,pose:"idle",nextSupport:0,showUntil:0};tank6.fallingRocks=[{x:300,y:100,age:1000,delay:0}];tank6.wrecks=[{x:320,y:120}];tank6.hazards=[{x:350,drawY:150,age:500,kind:"redDrop",hit:false}];tank6.drones=[{kind:"ufo",x:300,y:150,dead:0}];updateTank6Ally(0)');
assert(run('!tank6.ally.effect&&tank6.ally.nextSupport===0'));
run('tank6.drones.push({kind:"ufo",x:350,y:150,dead:null,hp:6});updateTank6Ally(0)');
assert(run('tank6.ally.effect.sprite===tank6.drones[1]'));
run('tank6.drones[1].dead=100;updateTank6Ally(0)');
assert(run('tank6.ally.effect===null&&tank6.ally.launchArt===null&&tank6.ally.showUntil===0'));
run('tank6.ally.nextSupport=0;tank6.drones=[{kind:"wisp",x:350,y:150,dead:null,hp:1}];updateTank6Ally(0)');
assert(run('tank6.ally.effect.sprite===tank6.drones[0]'));
run('debugStartStage(6,false);clearKeys()');
console.log('PASS: game actor categories and expired sprite animation cancellation');
// One-off opening cartoon enemy wave.
run('debugMode=true;debugStartStage(6,false);clearKeys();player.x=1149;update(0)');
assert(run('!tank6.frontWave&&tank6.drones.length===0&&tank6.rescue.calledAt===null'));
run('player.x=1150;update(0)');
assert(run('tank6.frontWave&&tank6.drones.length===5&&tank6.drones.filter(d=>d.kind==="wisp").length===3&&tank6.drones.filter(d=>d.kind==="ufo").length===2&&tank6.rescue.calledAt===null'));
run('update(0);player.x=1100;update(0);player.x=1150;update(0)');
assert(run('tank6.drones.length===5'));
run('debugStartStage(6,false);clearKeys()');
assert(run('!tank6.frontWave&&tank6.drones.length===0'));
console.log('PASS: early enemy wave once, correct number and retry reset');
// Story companion is an invulnerable separate game object on stages 7–10 only.
run('debugMode=true;debugStartStage(6,false);clearKeys()');assert(run('kireCompanion===null'));
for(let stage=7;stage<=10;stage++){
 run('debugStartStage('+stage+',false);clearKeys()');
 assert(run('kireCompanion!==null&&!("hp" in kireCompanion)&&!enemies.includes(kireCompanion)&&enemies.filter(e=>["walker","hopper"].includes(e.type)).every(e=>["rockWalker","rockHopper"].includes(e.skin))'));
}
run('debugStartStage(7,false);clearKeys();var kt=kireCompanion;enemies=[];player.x=350;player.y=groundSurfaceAt(level.platforms,350);player.onGround=true;player.facing=1;kt.x=90;kt.y=groundSurfaceAt(level.platforms,90);kt.onGround=true;for(let n=0;n<120;n++)updateKireCompanion(16.6667,1)');
assert(run('Math.abs(kt.x-(player.x-115))<25&&kt.onGround'));
run('var edgePlatform=level.platforms.find(p=>p.y===FLOOR_Y&&p.w>200);kt.x=edgePlatform.x+edgePlatform.w-40;kt.y=surfaceY(edgePlatform,kt.x);kt.onGround=true;kt.vy=0;player.x=kt.x+250;updateKireCompanion(16.6667,1)');
assert(run('kt.vy<0&&!kt.onGround'));
run('kt.y=H+200;updateKireCompanion(16.6667,1)');
assert(run('kt.y===-95&&!kt.onGround&&level.platforms.some(p=>p.y===FLOOR_Y&&kt.x>p.x&&kt.x<p.x+p.w)'));
run('kt.x=200;kt.y=groundSurfaceAt(level.platforms,200);kt.onGround=true;kt.vy=0;player.x=315;player.y=groundSurfaceAt(level.platforms,315);player.onGround=true;player.facing=1;var victim=makeEnemy({x:350,y:kt.y,type:"walker",skin:"rockWalker"});enemies=[victim];kt.beamWait=0;updateKireCompanion(16.6667,1)');
assert(run('!victim.alive&&kt.beam!==null&&kt.beamWait>=5500&&!("hp" in kt)'));
run('debugStartStage(10,false);clearKeys();kt=kireCompanion;player.x=315;player.y=groundSurfaceAt(level.platforms,315);player.facing=1;kt.x=200;kt.y=groundSurfaceAt(level.platforms,200);kt.onGround=true;kt.vy=0;kt.beamWait=0;var protectedBoss=enemies.find(e=>e.dounkos);protectedBoss.x=350;protectedBoss.y=kt.y;protectedBoss.hitCooldown=0;protectedBoss.damageInv=500;enemies=[protectedBoss];var protectedHp=protectedBoss.hp;updateKireCompanion(0,1)');
assert(run('protectedBoss.hp===protectedHp&&kt.beam===null&&kt.beamWait===0'));
run('protectedBoss.damageInv=0;updateKireCompanion(0,1)');assert(run('protectedBoss.hp===protectedHp-1&&kt.beam!==null&&kt.beamWait>=5500'));
run('render();debugStartStage(1,false)');assert(run('kireCompanion===null'));
console.log('PASS: story companion presence, following, jumping, respawn and magical flash');
// Natural disaster debris damages enemy sprites once, including harmless debris exemption.
run('debugMode=true;debugStartStage(6,false);clearKeys();tank6.eruptionAt=1e9; tank6.drones=[{kind:"ufo",x:900,y:150,dead:null,hp:6}];tank6.fallingRocks=[{x:900,y:-420,age:0,delay:0,seed:1,hit:false}]');
run('for(let n=0;n<60;n++)tank6RockHazards(16.6667,player.x)');
assert(run('tank6.drones[0].hp===5&&tank6.energy===100&&tank6.bossHp===100'));
run('tank6.drones=[{kind:"wisp",x:900,y:150,dead:null,hp:1}];tank6.fallingRocks=[{x:900,y:-420,age:0,delay:0,seed:2,hit:false}];for(let n=0;n<60;n++)tank6RockHazards(16.6667,player.x)');
assert(run('tank6.drones[0].hp===0&&tank6.drones[0].dead!==null'));
run('tank6.drones=[];tank6.fallingRocks=[{x:tank6.bossX,y:-420,age:0,delay:0,seed:3,hit:false}];for(let n=0;n<60;n++)tank6RockHazards(16.6667,player.x)');
assert(run('tank6.bossHp===95&&tank6.energy===100'));
run('tank6.drones=[{kind:"ufo",x:900,y:150,dead:null,hp:6}];tank6.fallingRocks=[{x:900,y:-420,age:0,delay:0,seed:4,hit:false,harmless:true},{x:tank6.bossX,y:-420,age:0,delay:0,seed:5,hit:false,supportPending:true}];for(let n=0;n<60;n++)tank6RockHazards(16.6667,player.x)');
assert(run('tank6.drones[0].hp===6&&tank6.bossHp===95&&tank6.energy===100'));
run('debugStartStage(6,false);clearKeys();player.x=1500;player.y=tank6Pose(player.x).y;tank6.energy=5;tank6.eruptionAt=1e9;var vbDeath=tank6PilotBox();tank6.supplies=[{x:player.x,y:player.y-14,vy:0,landed:true}];tank6.fallingRocks=[{x:vbDeath.x+vbDeath.w/2,y:-420,age:0,delay:0,seed:7,hit:false}];tank6RockHazards(900,player.x);tank6UpdateSupplies(0)');
assert(run('player.dead&&mode==="dying"&&tank6.energy===0&&tank6.supplies.length===1'));
console.log('PASS: natural disaster debris single overlap damage and harmless debris');
// Stage 6: dedicated cartoon vehicle mode, optional pickups, clear gate and restore.
run('debugMode=true;debugStartStage(6,false);mode="playing";clearKeys()');
assert(run('tank6On()&&tank6.bossHp===100&&bossAlive()&&level.platforms[0].profile.length>=10'));
assert(run('level.platforms.length===1&&level.platforms.filter(p=>p.breakable).length===0'));
assert(run('tank6Pose(3850).pitch<0&&tank6Pose(4110).pitch>0&&Math.abs(tank6Pose(3400).pitch)<.001'));
run('var oldGround=groundSurfaceAt(level.platforms,3980);tank6StampTerrain(3980);');
assert(run('groundSurfaceAt(level.platforms,3980)>oldGround'));
run('for(let n=0;n<30;n++)tank6StampTerrain(3980)');
assert(run('groundSurfaceAt(level.platforms,3980)<=oldGround+32&&level.platforms[0].profile.length===261'));
run('resetLevel();mode="playing"');assert(run('groundSurfaceAt(level.platforms,3980)===oldGround'));
// Normal game update applies the same visual terrain stamp at an expired arcade particle.
run('var oldGroundAt800=groundSurfaceAt(level.platforms,800);tank6.arcs=[{x:800,y:400,fromX:800,fromY:400,age:1250,span:0,arch:0,dir:1,hostile:false}];update(0)');
assert(run('tank6.arcs.length===0&&groundSurfaceAt(level.platforms,800)>oldGroundAt800'));


run('player.x=level.goalX+5;update(0)');assert(run('mode==="playing"&&player.x<=level.bossGate'));
run('player.x=3500;keys.arrowup=true;update(100);clearKeys()');assert(run('tank6.angle>30&&tank6.started'));
run('togglePause();var localClock=tank6.elapsed;update(1000)');assert(run('tank6.elapsed===localClock'));run('togglePause()');
assert(run('tank6Zones().slice(0,3).map(z=>z.damage).join(",")==="10,5,3"&&tank6Zones().filter(z=>z.kind==="barrel").length===8'));
assert(run('tank6CoreColor(100)!==tank6CoreColor(0)'));
run('tank6.bossHp=0;player.x=level.goalX+5;update(0)');assert.equal(run('mode'),'campfire');run('advanceTank6Campfire(TANK6_CAMPFIRE_TOTAL);clearInputUnlockAt=0');assert.equal(run('mode'),'clear');el('action').click();
assert(run('stageIndex===6&&tank6===null&&!tank6On()&&mode==="playing"'));
console.log('PASS: stage 6 terrain, optional mode, gate, pause, health colors, and normal stage 7 restoration');

// Ordinary game input can finish the cartoon stage from its arena entrance.
// Stage 6 environmental hazards and ordinary scenery lifecycle.
run('debugMode=true;debugStartStage(6,false);clearKeys()');
assert.equal(run('tank6.groundRocks.length'),12);
assert(run('level.platforms[0].base.some(p=>p[1]>=500)&&level.platforms[0].base.some(p=>p[1]<=300)'));
run('player.x=410;player.y=tank6Pose(player.x).y;keys.arrowright=true;for(let i=0;i<20;i++)update(16.6667);clearKeys()');
assert(run('!tank6.groundRocks.some(r=>r.x===480)&&surfaceY(level.platforms[0],480)<level.platforms[0].base[24][1]'));
run('debugStartStage(6,false);clearKeys();for(let i=0;i<242;i++)update(16.6667)');
assert(run('tank6.eruptionNo===1&&tank6.fallingRocks.length===4&&tank6.fallingRocks.every(r=>r.y===-420)'));
run('for(let i=0;i<340;i++)update(16.6667)');
assert(run('tank6.fallingRocks.length===0&&tank6.groundRocks.filter(r=>r.hot).length===4'));
run('debugStartStage(6,false);player.x=1500;player.y=tank6Pose(player.x).y;var vb=tank6PilotBox();tank6.fallingRocks=[{x:vb.x+vb.w/2,y:-420,age:0,delay:0,seed:42,hit:false}];var volcanoHP=player.hp,volcanoEnergy=tank6.energy;for(let i=0;i<58;i++)update(16.6667)');
assert(run('player.hp===volcanoHP&&tank6.energy===volcanoEnergy-5&&tank6.groundRocks.some(r=>r.hot)'));
run('debugStartStage(6,false);tank6.drones=[{x:600,y:110,dead:0,phase:0}];for(let i=0;i<60;i++)update(16.6667)');
assert(run('tank6.wrecks.length===0&&tank6.groundRocks.some(r=>r.x===600&&r.wreck)'));
run('player.x=530;player.y=tank6Pose(player.x).y;keys.arrowright=true;for(let i=0;i<10;i++)update(16.6667);clearKeys()');
assert(run('tank6.soilPatches.includes(600)&&!tank6.groundRocks.some(r=>r.x===600&&r.wreck)'));
run('renderTank6();debugStartStage(6,false)');
assert(run('tank6.groundRocks.length===12&&tank6.fallingRocks.length===0&&tank6.wrecks.length===0&&tank6.soilPatches.length===0&&tank6.eruptionNo===0&&level.platforms[0].base.every((p,i)=>p[1]===level.platforms[0].profile[i][1])'));
run('var g0=surfaceY(level.platforms[0],600);tank6StampTerrain(600,"wreck")');
assert.equal(run('g0-surfaceY(level.platforms[0],600)'),5);
run('for(let i=0;i<40;i++)tank6StampTerrain(600,"wreck")');
assert.equal(run('g0-surfaceY(level.platforms[0],600)'),32);
run('for(let i=0;i<50;i++)tank6StampTerrain(600)');
assert.equal(run('surfaceY(level.platforms[0],600)-g0'),32);
assert(run('level.platforms[0].profile.every((q,i)=>Math.abs(q[1]-level.platforms[0].base[i][1])<=32)'));
run('debugStartStage(6,false)');
console.log('PASS: volcanic rocks, delayed fall, pilot contact, crushing, grey debris, terrain reset');
if(manualClears.has(6)){console.log("SKIP legacy fixed-input Stage 6 clear: explicit manual QA substitution required");}else{
run('debugMode=true;debugStartStage(6,false);player.x=3500;player.y=groundSurfaceAt(level.platforms,player.x);clearKeys();keys.arrowup=true;for(let n=0;n<18;n++)update(16.6667);clearKeys();var stage6Ticks=0;');
run('for(stage6Ticks=0;stage6Ticks<3600&&!player.dead&&tank6.bossHp>0;stage6Ticks++){keys.i=stage6Ticks%32===0;if(tank6.airWait===0&&tank6.drones.some(d=>d.dead===null))tank6AirAction();update(16.6667)}clearKeys()');
assert(run('!player.dead&&tank6.bossHp===0'));console.log('PASS: stage 6 ordinary game inputs from arena entry',run('({hp:player.hp,seconds:stage6Ticks/60})'));

}
// Stage 6 artwork-only alignment: drawn sprite starts at the barrel-tip anchor.
run('debugMode=true;debugStartStage(6,false);player.x=3850;player.y=tank6Pose(player.x).y;player.facing=1;tank6.angle=40;tank6NewArc();');
assert(run('tank6.arcs[0].x===tank6ArtworkTip().x&&tank6.arcs[0].y===tank6ArtworkTip().y&&tank6.arcs[0].artAngle===tank6ArtworkTip().angle'));
run('player.facing=-1;tank6NewArc();');
assert(run('tank6.arcs[1].x===tank6ArtworkTip().x&&tank6.arcs[1].y===tank6ArtworkTip().y'));
assert(run('typeof window.IboStage6FXMia.drawShell==="function"&&typeof window.IboStage6FXMia.drawVehicleExplosion==="function"'));
console.log('PASS: stage 6 artwork anchor both directions, Mia visual assets');

// The normal Stage 6 timeline now produces visible Wisp hazard animations.
run('debugMode=true;debugStartStage(6,false);player.x=3600;player.y=tank6Pose(player.x).y;clearKeys();for(let i=0;i<246;i++)update(16.6667)');
assert(run('tank6.drones.length>=1&&tank6.hazards.some(h=>!h.hit&&h.fromY<h.y&&h.age>250)'));
console.log('PASS: Wisp visible scripted game hazard on the ordinary timeline');
