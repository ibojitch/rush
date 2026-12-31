const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const env={W:960,cameraX:0,player:{x:160,y:455},level:{platforms:[]},clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),groundSurfaceAt:()=>455,intersect:()=>false,tank6PilotBox:()=>({}),tank6Harm:()=>{throw Error('unexpected overlap')},tank6DroneDamage:()=>{throw Error('unexpected overlap')},tank6Pose:x=>({x,y:455})};
vm.createContext(env);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-arcade.js'),'utf8'),env);
function run(s){return vm.runInContext(s,env)}
function reset(n=0){
 run('tank6={elapsed:4000,eruptionAt:4000,eruptionNo:0,zoom:.78,bossHp:0,drones:[],fallingRocks:[],groundRocks:Array.from({length:'+n+'},()=>({x:500})),dust:[]};tank6RockHazards(0,player.x)');
}
test('eruption produces four distinct falling rocks, one second later than previous timing',()=>{
 reset();
 assert.deepEqual(Array.from(run('tank6.fallingRocks.map(r=>r.delay)')),[2700,3350,4000,4650]);
 assert.equal(run('new Set(tank6.fallingRocks.map(r=>r.x)).size'),4);
 run('tank6RockHazards(2699,player.x)');
 assert(run('tank6.fallingRocks.every(r=>r.y===-420)'));
 run('tank6RockHazards(1,player.x);tank6RockHazards(900,player.x)');
 assert.equal(run('tank6.groundRocks.length'),1);
 assert.equal(run('tank6.fallingRocks.length'),3);
 run('tank6RockHazards(1950,player.x)');
 assert.equal(run('tank6.groundRocks.length'),4);
 assert.equal(run('tank6.fallingRocks.length'),0);
});
test('existing debris cap remains in force',()=>{
 reset(23);assert.equal(run('tank6.fallingRocks.length'),1);
 reset(24);assert.equal(run('tank6.fallingRocks.length'),0);
});

test('wreck terrain rise is halved; ordinary rocks and terrain cap are unchanged',()=>{
 reset();env.stageIndex=5;env.spellItems=[];
 const p={base:[[0,455],[20,455],[40,455],[60,455],[80,455]],profile:[[0,455],[20,455],[40,455],[60,455],[80,455]]};
 env.level={platforms:[p],coins:[],hearts:[]};
 run('tank6StampTerrain(40,"wreck")');assert.equal(p.profile[2][1],450);
 p.profile=p.base.map(o=>o.slice());run('tank6StampTerrain(40,true)');assert.equal(p.profile[2][1],439);
 p.profile=p.base.map(o=>o.slice());run('for(let i=0;i<10;i++)tank6StampTerrain(40,"wreck")');assert.equal(p.profile[2][1],423);
});


test('falling obstacle disappears only on an active cartoon sprite overlap',()=>{
 const old=env.intersect;
 env.intersect=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 try{
  for(const group of ['arcs','airCues']){
   reset();run('tank6.effects=[];tank6.fxSeed=0;tank6.arcs=[];tank6.airCues=[]');
   run(`tank6.${group}=[{x:100,y:100,done:true},{x:500,y:500},{x:100,y:100}]`);
   assert.equal(run('tank6BreakRockOnOverlap(tank6,{x:0,y:0},{x:0,y:0,w:26,h:26})'),false);
   assert.equal(run('var rock={x:100,y:100};tank6BreakRockOnOverlap(tank6,rock,{x:87,y:87,w:26,h:26})'),true);
   assert.equal(run('rock.done'),true);
   assert.equal(run(`tank6.${group}.length`),2);
   assert.equal(run('tank6.effects.length'),1);
  }
 }finally{env.intersect=old;}
});
