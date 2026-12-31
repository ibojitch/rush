const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
test('arcade ENERGY damage supports independent amounts and invulnerability',()=>{
 const env={player:{x:0,y:455,inv:0,starTime:0,dead:false},sfx:{hit(){}},performance:{now:()=>0}};
 vm.createContext(env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/tanks/stage6-arcade.js'),'utf8'),env);
 vm.runInContext('tank6={energy:100};tank6Effect=()=>{};tank6Harm(8);',env);
 assert.equal(vm.runInContext('tank6.energy',env),92);
 vm.runInContext('tank6Harm(8)',env);assert.equal(vm.runInContext('tank6.energy',env),92);
 vm.runInContext('player.inv=0;tank6Harm()',env);assert.equal(vm.runInContext('tank6.energy',env),87);
});
