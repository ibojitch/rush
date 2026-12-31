const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const env={clamp:(v,lo,hi)=>Math.max(lo,Math.min(hi,v))};
vm.createContext(env);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-arcade.js'),'utf8'),env);
const layout=env.tank6LayoutAirSprites;
const sprites=(n,x=1200)=>Array.from({length:n},(_,i)=>({x:x+i*5,dead:null}));
function spacing(s){
 const live=s.filter(p=>p.dead===null).sort((a,b)=>a.x-b.x);
 for(let i=1;i<live.length;i++)assert(live[i].x-live[i-1].x>=120-1e-8);
 assert(live.every(p=>p.x>=60&&p.x<=5140));
}
test('single sprite moves with scene scroll in both directions',()=>{
 const s=sprites(1);const before=s[0].x;
 for(let i=0;i<120;i++) layout(s,2200,16.667,5200);
 assert(s[0].x>before+250);
 const right=s[0].x;
 for(let i=0;i<120;i++)layout(s,600,16.667,5200);
 assert(s[0].x<right-250);
});
test('overlapping waves preserve sprite spacing without moving dead art',()=>{
 for(const n of [5,10,12]){
  const s=sprites(n);s.push({x:1210,dead:1});
  const dead=s.at(-1);
  for(const center of [1350,3800,60,5140,2400]){
   for(let i=0;i<120;i++){layout(s,center,16.667,5200);spacing(s);}
   assert.equal(dead.x,1210);
  }
 }
});
test('entering sprites remain separated from existing sprites',()=>{
 const s=sprites(5);
 layout(s,1600,16.667,5200);
 for(let i=0;i<5;i++)s.push({x:1200+i*5,homeX:1200+i*5,dead:null});
 for(let i=0;i<60;i++){for(const p of s)if(p.homeX!==undefined)p.x=p.homeX;layout(s,1650,16.667,5200);spacing(s);}
 for(const p of s)delete p.homeX;
 for(let i=0;i<120;i++){layout(s,2600,16.667,5200);spacing(s);}
});

test('six or more flying sprites split into rows of at most five and return to one row',()=>{
 for(const n of [5,6,10,12]){
  const s=sprites(n);
  for(let i=0;i<120;i++)layout(s,1600,16.667,5200);
  const bands=new Map();
  for(const p of s)bands.set(p.spriteBandY,(bands.get(p.spriteBandY)||0)+1);
  assert.equal(bands.size,Math.ceil(n/5));
  assert([...bands.values()].every(count=>count<=5));
  spacing(s);
  for(let i=5;i<n;i++)s[i].dead=1;
  for(let i=0;i<120;i++)layout(s,1600,16.667,5200);
  assert(s.slice(0,5).every(p=>p.spriteBandY===155));
 }
});

test('crowd variants are mixed in each scripted rescue wave without replacing the normal sprites',()=>{
 const env={W:960,H:540,cameraX:700,isTouchInterface:()=>false,clamp:(v,lo,hi)=>Math.max(lo,Math.min(hi,v))};
 vm.createContext(env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-arcade.js'),'utf8'),env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-ally.js'),'utf8'),env);
 for(const [count,offset] of [[5,0],[5,5],[3,10]]){
   const a={zoom:.78,drones:[]};env.tank6RescueWave(a,count,offset);
   assert.equal(a.drones.length,count);
   assert.equal(a.drones.filter(d=>d.spark).length,1);
   assert(a.drones.some(d=>d.kind==="ufo"&&!d.spark));
   assert(a.drones.some(d=>d.kind==="wisp"&&!d.spark));
 }
});


test('boss half-health scene introduces a single wave from the left',()=>{
 const env={W:960,H:540,cameraX:3000,TANK6_LAYOUT:{worldWidth:5200},isTouchInterface:()=>false,stage6TouchAssist:()=>false,clamp:(v,lo,hi)=>Math.max(lo,Math.min(hi,v))};
 vm.createContext(env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-arcade.js'),'utf8'),env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-ally.js'),'utf8'),env);
 const a={zoom:.78,started:true,bossHp:51,drones:[]};env.resetTank6Ally(a);
 env.tank6BossEncore(a);assert.equal(a.drones.length,0);
 a.bossHp=50;env.tank6BossEncore(a);assert.equal(a.drones.length,2);
 assert(a.drones.every(d=>d.fromX<env.cameraX&&d.x===d.fromX&&d.homeX>env.cameraX));
 assert.equal(a.drones.filter(d=>d.kind==='ufo').length,1);
 assert.equal(a.drones.filter(d=>d.kind==='wisp').length,1);
 a.bossHp=49;env.tank6BossEncore(a);assert.equal(a.drones.length,2);
 env.resetTank6Ally(a);a.drones=[];a.bossHp=0;env.tank6BossEncore(a);assert.equal(a.drones.length,0);
 a.bossHp=45;a.started=false;env.tank6BossEncore(a);assert.equal(a.drones.length,0);
 a.started=true;env.tank6BossEncore(a);assert.equal(a.drones.length,2);
 env.resetTank6Ally(a);a.drones=[];env.stage6TouchAssist=()=>true;a.bossHp=50;env.tank6BossEncore(a);assert.equal(a.drones.length,0);
 env.stage6TouchAssist=()=>false;a.bossHp=49;env.tank6BossEncore(a);assert.equal(a.drones.length,0);
});
