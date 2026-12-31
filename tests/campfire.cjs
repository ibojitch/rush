const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
test('campfire final two lines, four hops, skip all eight lines then finish fade',()=>{
 const env={mode:'campfire',tank6:{campfire:{age:0,finished:false}},tank6On:()=>true,sfx:{clear(){}},setMode(m){env.mode=m;}};
 vm.createContext(env);const run=s=>vm.runInContext(s,env);
 run(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-campfire.js'),'utf8'));
 assert.equal(run('TANK6_CAMPFIRE_LINES.length'),8);
 assert.equal(run('TANK6_CAMPFIRE_LINES[6].text[0]'),'\u3084\u3063\u305f\u30fc\uff01\u307c\u304f\u3068\u3044\u3063\u3057\u3087\u306b \u307c\u3058\u308d\u3046\uff01');
 assert.equal(run('TANK6_CAMPFIRE_LINES[7].text[0]'),'\u2026\u2026\u3002');
 assert.equal(run('tank6CampfireJoy(0)'),0);
 for(const t of [350,1050,1750,2450])assert(Math.abs(run('tank6CampfireJoy('+t+')')-32)<1e-8);
 assert.equal(run('tank6CampfireJoy(2800)'),0);
 run('skipTank6CampfireLine()');
 for(let i=0;i<8;i++){assert.equal(run('tank6CampfireLine(tank6.campfire.age)===TANK6_CAMPFIRE_LINES['+i+']'),true);run('skipTank6CampfireLine()');}
 assert.equal(run('tank6CampfireLine(tank6.campfire.age)'),null);
 assert.equal(env.mode,'campfire');
 run('advanceTank6Campfire(TANK6_CAMPFIRE_FADE)');assert.equal(env.mode,'clear');
});
