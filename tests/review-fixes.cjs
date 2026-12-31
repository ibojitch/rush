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

const {test}=require("node:test");
test("uncollected unlock is reset at actual clear, restored on same-stage retry, never duplicated",()=>{
 run('startFromStageOne();dropKoeItem(enemies[0]);var oldPos=koeDropPosition;resetLevel()');
 assert(run('koeItemState==="dropped"&&powerups.filter(p=>p.type==="koe").length===1'));
 run('mode="playing";player.x=level.goalX+5;player.y=455;update(0)');
 assert(run('mode==="clear"&&koeItemState==="pending"&&koeDropPosition===null&&koeDropStage===null&&!powerups.some(p=>p.type==="koe")'));
 el('action').click();run('defeatEnemy(enemies[0])');
 assert(run('stageIndex===1&&koeItemState==="dropped"&&powerups.some(p=>p.type==="koe")'));
 run('var pickup=powerups.find(p=>p.type==="koe");player.x=pickup.x;player.y=pickup.y+player.h/2;update(0)');
 assert(run('koeItemState==="collected"'));
 run('enemies=[];player.x=level.goalX+5;player.y=455;update(0)');
 assert(run('mode==="clear"&&koeItemState==="collected"'));
 el('action').click();run('defeatEnemy(enemies[0])');assert(run('!powerups.some(p=>p.type==="koe")'));
});
test("late shot, range and jump unlocks recur and stage 6 has no ordinary unlocks",()=>{
 run('startFromStageOne();stageIndex=1;resetLevel();mode="playing";dropShotItem(enemies.find(e=>enemyCanShoot(e.type)));setMode("clear")');
 assert(run('shotItemState==="pending"&&shotDropStage===null'));
 el('action').click();run('dropShotItem(enemies.find(e=>enemyCanShoot(e.type)));dropShotRangeItem(enemies[0]);setMode("clear")');
 assert(run('shotItemState==="pending"&&shotRangeItemState==="pending"'));
 el('action').click();run('dropShotItem(enemies.find(e=>enemyCanShoot(e.type)));dropShotRangeItem(enemies[0]);dropJumpUpItem(enemies[0]);setMode("clear")');
 assert(run('shotItemState==="pending"&&shotRangeItemState==="pending"&&jumpUpItemState==="pending"'));
 el('action').click();run('dropShotItem(enemies[0]);dropShotRangeItem(enemies[0]);dropJumpUpItem(enemies[0])');
 assert(run('powerups.filter(p=>["shot","shotRange","jumpUp"].includes(p.type)).length===3'));
 run('setMode("clear")');el('action').click();
 assert(run('stageIndex===5&&shotItemState==="pending"&&shotRangeItemState==="pending"&&jumpUpItemState==="pending"'));
 run('dropShotItem({type:"walker",x:200,y:400});dropShotRangeItem({x:200,y:400});dropJumpUpItem({x:200,y:400})');
 assert(run('powerups.length===0'));
 run('stageIndex=6;resetLevel();dropShotItem(enemies.find(e=>enemyCanShoot(e.type)));dropShotRangeItem(enemies[0]);dropJumpUpItem(enemies[0])');
 assert(run('powerups.filter(p=>["shot","shotRange","jumpUp"].includes(p.type)).length===3'));
});
test("all multi-HP platform bosses have exactly 500ms recovery; ordinary enemies unchanged",()=>{
 for(const [stage,type] of [[2,"unkoBoss"],[3,"runnerBoss"],[3,"toiletBoss"],[4,"boss"],[6,"copterBoss"],[9,"dounkos"]]){
  run('startFromStageOne();stageIndex='+stage+';resetLevel();mode="playing";var e=enemies.find(q=>'+(type==="dounkos"?'q.dounkos':'q.type==="'+type+'"')+');var before=e.hp;damageEnemy(e)');
  assert(run('e.hp===before-1&&e.hitCooldown===500&&!canDamageEnemy(e)'));
  run('damageEnemy(e)');assert(run('e.hp===before-1'));
  run('player.x=120;player.inv=10000;update(499)');assert(run('e.hitCooldown===1&&!canDamageEnemy(e)'));
  run('update(1)');assert(run('e.hitCooldown===0&&canDamageEnemy(e)'));
 }
 run('startFromStageOne();var normal=enemies[0];normal.hp=2;damageEnemy(normal)');assert(run('normal.hitCooldown===150'));
});
test("nonlethal Dounkos stomp rebounds without player injury, even during boss recovery",()=>{
 run('startFromStageOne();stageIndex=9;resetLevel();mode="playing";var b=enemies.find(q=>q.dounkos);enemies=[b];b.vx=0;b.castCd=100000;player.x=b.x;player.y=b.y-b.h+4;player.vy=5;player.onGround=false;update(0)');
 assert(run('b.hp===11&&player.hp===3&&!intersect(standingRect(player),standingRect(b))&&player.vy<0'));
 run('player.x=b.x;player.y=b.y-b.h+4;player.vy=5;player.onGround=false;update(0)');
 assert(run('b.hp===11&&player.hp===3&&!intersect(standingRect(player),standingRect(b))'));
});
test("boss side contact separates player and falls back upper-left when both sides are blocked",()=>{
 run('startFromStageOne();stageIndex=4;resetLevel();mode="playing";var b5=enemies.find(e=>e.type==="boss");enemies=[b5];b5.x=500;b5.y=455;player.x=500;player.y=455;level.platforms=[{x:0,y:455,w:5200,h:85}];knockBackFromBoss(b5)');
 assert(run('player.hp===2&&bossRetreatFree(player.x,player.y)&&!intersect(standingRect(player),standingRect(b5))'));
 run('player.inv=0;player.hp=3;player.x=500;player.y=455;level.platforms=[{x:0,y:455,w:5200,h:85},{x:395,y:350,w:80,h:105},{x:525,y:350,w:80,h:105}];knockBackFromBoss(b5)');
 assert(run('player.hp===2&&player.x<b5.x&&player.y<b5.y-b5.h&&bossRetreatFree(player.x,player.y)'));
});
