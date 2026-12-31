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

for (const [name,w,h] of [['stage07-robot-walk.png',512,384],['stage07-robot-deploy.png',576,384],['stage07-copter.png',256,256]]) {
 const b=fs.readFileSync(require('path').join(__dirname,'..','assets',name));
 assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert.equal(b[25],6);
}
run('startFromStageOne();stageIndex=6;resetLevel();mode="playing";var robot=enemies.find(e=>e.type==="copterBoss")');
assert(run('robot.alive&&robot.hp===12&&bossAlive()&&level.bossGate!==null'));
assert(run('stage7Copters.length===3&&stage7Copters.every(a=>a.waiting&&a.age===0)'));
run('player.x=120;updateStage7Copter(120001)');
assert(run('stage7Copters.length===3&&stage7Copters.every(a=>a.waiting&&a.age===0)'));
run('player.x=4440;player.y=455;updateStage7Copter(600)');
assert(run('stage7Copters.length===3&&stage7Copters.every(a=>!a.waiting&&a.age<1000)'));
run('stage7Copters.forEach(a=>a.age=119999);updateStage7Copter(2)');
assert(run('stage7Copters.length===0'));

assert(run('robot.h>player.h'));
assert.equal(run('COPTER_CELL_SIZE'),50.82);
run('copterWalkAtlas.complete=true;copterWalkAtlas.naturalWidth=512;copterDeployAtlas.complete=true;copterDeployAtlas.naturalWidth=576;copterAtlas.complete=true;copterAtlas.naturalWidth=256;cameraX=4200;render()');
for(let i=0;i<6;i++){run('robot.copterDeploy='+ (i*180) +';robot.copterPose=-1;drawCopterBoss(robot)');assert.equal(run('copterBossFrame(robot)'),i)}
run('robot.copterDeploy=null;robot.copterClock=125;drawCopterBoss(robot)');assert.equal(run('copterBossFrame(robot)'),1);
run('kireCompanion.stun=3000;kireCompanion.x=4700;kireCompanion.y=455;var before=kireCompanion.x;updateKireCompanion(1000,1)');
assert(run('kireCompanion.stun===2000&&kireCompanion.x===before&&!kireCompanion.beam'));
run('updateKireCompanion(2000,1)');assert.equal(run('kireCompanion.stun'),0);
run('robot.copterDeploy=null;robot.copterGuardCooldown=0;robot.x=4930;robot.y=455;player.x=4820;player.y=455;updateCopterBoss(robot,16,1)');
assert(run('robot.copterGuard===1200&&!canDamageEnemy(robot)'));
run('var oldHp=robot.hp;damageEnemy(robot);drawCopterBoss(robot)');
assert(run('robot.hp===oldHp'));
run('updateCopterBoss(robot,1200,1)');
assert(run('robot.copterGuard===0&&robot.copterGuardCooldown===2800&&canDamageEnemy(robot)'));
run('damageEnemy(robot)');
assert(run('robot.hp===oldHp-1'));
// Exercise the actual main update after entering the arena during a hatch motion.
run('robot.copterDeploy=540;robot.copterGuardCooldown=0;robot.copterGuard=0;robot.x=4930;robot.y=455;robot.onGround=true;player.x=4770;player.y=455;player.inv=1000;enemies=[robot];update(16.6667)');
assert(run('robot.copterGuard===1200&&robot.copterDeploy===null&&!canDamageEnemy(robot)'));
run('updateCopterBoss(robot,1200,1);updateCopterBoss(robot,100,1)');
assert(run('robot.copterGuard===0&&robot.copterGuardCooldown===2700'));
assert(run('kireStunStars(3000).length===3&&Math.abs(kireStunStars(3000)[0].x-kireStunStars(2788)[0].x)>10'));
run('kireCompanion.stun=2800;drawKireCompanion()');
// The test checks only the cartoon sprite animation and ordinary game overlap.
assert(run('stage7CopterScenePath(4880,369,-1).length===5'));
assert(run('(()=>{let p=stage7CopterScenePath(4880,369,-1);let a=stage7CopterDrawPosition(p,850);return Math.abs(a.x-p[1][0])<1e-6&&Math.abs(a.y-p[1][1])<1e-6;})()'));
run('stage7Copters=[{x:4700,y:200,age:0,path:stage7CopterScenePath(4880,369,-1)}];');
assert(run('popStage7Copter({x:4694,y:194,w:12,h:12})&&stage7Copters[0].done'));
assert(!run('popStage7Copter({x:4694,y:194,w:12,h:12})'));
// Ordinary fictional stage 7–10 hazards are absorbed by the companion.
run('kireCompanion.x=4600;kireCompanion.y=455;kireCompanion.stun=0;');
assert(run('stunKireOnOverlap({x:4594,y:410,w:12,h:12})&&kireCompanion.stun===1000'));
run('stunKireCompanion(3000);stunKireCompanion(1000)');
assert.equal(run('kireCompanion.stun'),3000);
run('kireCompanion.stun=0;kireCompanion.x=4600;kireCompanion.y=455;player.x=4800;player.inv=0;var hpBefore=player.hp;enemyShots=[{x:4600,y:410,vx:0,vy:0,r:5,distance:0,alive:true}];update(0)');
assert(run('enemyShots.length===0&&kireCompanion.stun===1000&&player.hp===hpBefore'));
run('kireCompanion.stun=0;magicShots=[{x:kireCompanion.x,y:kireCompanion.y-40,r:8,vx:0,vy:0,age:0,alive:true}];updateMagicShots(0,0)');
assert(run('magicShots.length===0&&kireCompanion.stun===1000'));
assert.equal(run('COPTER_MAX_ACTIVE'),20);
run('robot.copterGuard=0;robot.copterGuardCooldown=2800;robot.copterDeploy=null;robot.copterWait=0;robot.vx=-1;robot.facing=-1;robot.x=4930;robot.y=455;player.x=4800;player.y=455;stage7Copters=[];updateCopterBoss(robot,16,1)');
assert(run('robot.copterFast&&robot.copterDeploy===0'));
assert(run('robot.copterFast&&copterBossFrame({...robot,copterDeploy:500})===5'));
run('stage7Copters=Array.from({length:20},()=>({x:0,y:0}));robot.copterDeploy=599;updateCopterBoss(robot,16,1)');
assert(run('stage7Copters.length===20&&robot.copterDeploy===null'));
run('robot.copterWait=0;updateCopterBoss(robot,16,1)');assert(run('robot.copterDeploy===null'));
run('stage7Copters.pop();robot.copterWait=0;robot.vx=-1;robot.facing=-1;updateCopterBoss(robot,16,1)');assert(run('robot.copterFast&&robot.copterDeploy===0'));
run('updateCopterBoss(robot,600,1)');assert(run('stage7Copters.length===20&&stage7Copters.at(-1).direct'));
// Existing sprites alone take part in the fixed encounter cue; no new object.
run('stage7RearLatched=false;player.x=4780;stage7Copters=[{age:1000,x:4680,y:200,path:stage7CopterScenePath(4880,369,-1)},{age:1000,x:4730,y:220,path:stage7CopterScenePath(4880,369,-1)},{age:0,x:4860,y:180,waiting:true}];stage7RearScene()');
assert(run('stage7Copters.length===3&&stage7Copters[0].rearQueued&&stage7Copters[1].rearQueued&&!stage7Copters[2].rearQueued&&stage7RearLatched'));
run('stage7Copters.pop();updateStage7Copter(0)');
assert(run('stage7Copters[0].rearPlayed&&stage7Copters[0].rearPath.length===4'));
assert(run('stage7RearPose(stage7Copters[0],2200).x===4990'));
// A player who enters before a suitable sprite arrives still gets the cue later.
run('stage7RearLatched=false;stage7Copters=[];stage7RearScene()');assert(!run('stage7RearLatched'));
run('stage7Copters=Array.from({length:5},(_,i)=>({x:4500+i*30,y:200,age:1000,path:stage7CopterScenePath(4880,369,-1)}));stage7RearScene()');
assert.equal(run('stage7Copters.filter(a=>a.rearQueued).length'),2);
assert(run('stage7Copters[0].rearQueued.delay===0&&stage7Copters[1].rearQueued.delay===1200'));
run('stage7RearScene()');assert.equal(run('stage7Copters.filter(a=>a.rearQueued).length'),2);
run('stage7Copters[0].done=true;stage7RearScene()');
assert.equal(run('stage7Copters.filter(a=>!a.done&&(a.rearQueued||a.rearPath)).length'),2);

run('defeatEnemy(robot);');assert(run('!bossAlive()&&stage7Copters.length===0'));
run('stageIndex=7;resetLevel()');assert(run('!enemies.some(e=>e.type==="copterBoss")&&stage7Copters.length===0&&!kireCompanion.stun'));
run('stageIndex=5');assert(!run('stunKireCompanion(1000)'));
console.log('PASS stage7 atlas dimensions, walk/deploy drawing, boss HP/gate, companion recovery and stage reset');
