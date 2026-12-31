const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),{test}=require("node:test");
const source=fs.readFileSync(require("node:path").join(__dirname,"../audio.js"),"utf8");
function fixture(capability="probably",playResult="ok"){
 const count={osc:0,created:0,plays:0},media=[],gains=[];
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}),node=()=>({connect(){}});
 class AC{
  constructor(){this.currentTime=0;this.sampleRate=48000;this.state="running";}
  createGain(){const gain=param();gains.push(gain);return {...node(),gain}} createDynamicsCompressor(){return node()} createDelay(){return {...node(),delayTime:param()}}
  createOscillator(){count.osc++;return {...node(),detune:param(),frequency:param(),start(){},stop(){}}}
  createBiquadFilter(){return {...node(),frequency:param()}}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}} createBufferSource(){return {...node(),start(){}}} resume(){}
 }
 class Media{
  constructor(){this.paused=true;this.currentTime=0;this.duration=263.56;this.readyState=4;this.seeking=false;this.handlers={};count.created++;media.push(this)}
  canPlayType(){return capability}
  addEventListener(k,f){this.handlers[k]=f}
  play(){count.plays++;this.paused=false;if(playResult==="reject")return Promise.reject(Error("blocked"));if(playResult==="pending")return new Promise(()=>{});return Promise.resolve()}
  pause(){this.paused=true}
 }
 const context={Audio:Media,AudioContext:AC,Math,Promise,addEventListener(){}};
 vm.createContext(context);vm.runInContext(source,context);
 const a=context.RushSound,update=(stageIndex=2,starTime=0,dt=200)=>a.updateMusic({dt,stageIndex,player:{starTime},theme:{notes:[261,329,392,523,440]}});
 return {a,update,count,media,gains};
}
const flush=()=>new Promise(r=>setImmediate(r));
test("stage-specific lazy playback, pause, mute, star, rewind",async()=>{
 const {a,update,count,media}=fixture();
 a.setPlaying(true,0);update(0);assert.equal(count.created,0);assert(count.osc>0);
 a.resetMusic(true);a.setPlaying(true,2);await flush();const m=media[0];assert.equal(count.created,1);assert.equal(m.loop,true);assert.equal(m.preload,"none");assert.match(m.src,/stage03-bgm[.]ogg/);
 const before=count.osc;update();assert.equal(count.osc,before);m.currentTime=12;
 a.setPlaying(false,2);assert(m.paused);a.setPlaying(true,2);await flush();assert(!m.paused);assert.equal(m.currentTime,12);
 a.setMuted(true);assert(!m.paused&&m.muted);assert.equal(a.stage3Clock().state,"playing");a.setMuted(false);await flush();assert(!m.paused&&!m.muted);
 update(2,1000);assert(m.paused);assert(count.osc>before);update();await flush();assert(!m.paused);
 a.resetMusic(true);assert(m.paused);assert.equal(m.currentTime,0);a.setPlaying(true,3);update(3);await flush();assert(m.paused);assert.equal(count.created,2);const stage4=media[1];assert.match(stage4.src,/stage04-bgm[.]ogg/);assert(!stage4.paused);stage4.currentTime=9;a.setPlaying(false,3);assert(stage4.paused);a.setPlaying(true,3);await flush();assert(!stage4.paused&&stage4.currentTime===9);a.resetMusic(true);assert(stage4.paused&&stage4.currentTime===0);a.setPlaying(true,2);await flush();assert.equal(count.created,3);assert.match(media[2].src,/stage03-bgm[.]ogg/);
});
test("unsupported, rejected and timed-out playback fall back without retries",async()=>{
 for(const [capability,result] of [["","ok"],["probably","reject"],["probably","pending"]]){
  const {a,update,count,media}=fixture(capability,result);a.setPlaying(true,2);await flush();
  update(2,0,8100);await flush();update(2,0,200);
  assert(count.osc>0);assert(count.plays<=1);assert(media.every(m=>m.paused));
 }
});
test("media error falls back to procedural melody and stops broken track",async()=>{
 const {a,update,count,media}=fixture();a.setPlaying(true,2);await flush();media[0].handlers.error();update();
 assert(media[0].paused);assert(count.osc>0);assert.equal(count.plays,1);
});

test("stage 3 media clock state, seek, star and pause epochs",async()=>{
 const {a,update,media}=fixture();a.setPlaying(true,2);assert.equal(a.stage3Clock().state,"waiting");await flush();
 const m=media[0];m.currentTime=14;assert.equal(a.stage3Clock().time,14);const epoch=a.stage3Clock().epoch;
 a.setMuted(true);m.currentTime=15;assert.equal(a.stage3Clock().time,15);
 a.setPlaying(false,2);assert.equal(a.stage3Clock().state,"suspended");
 a.setPlaying(true,2);await flush();assert(a.stage3Clock().epoch>epoch);const next=a.stage3Clock().epoch;
 m.seeking=true;m.handlers.seeking();assert.equal(a.stage3Clock().state,"waiting");
 m.seeking=false;assert(a.stage3Clock().epoch>next);
 update(2,1000);assert.equal(a.stage3Clock().state,"suspended");update();await flush();assert.equal(a.stage3Clock().state,"playing");
 a.resetMusic(true);assert.equal(m.currentTime,0);assert.equal(a.stage3Clock().state,"suspended");
});
test("a stream that stops advancing falls back after a bounded wait",async()=>{
 const {a,update,media}=fixture();a.setPlaying(true,2);await flush();update(2,0,100);update(2,0,8000);
 assert.equal(a.stage3Clock().state,"unavailable");assert(media[0].paused);
});

test("Range-free Ogg can play with Infinity or unknown duration; source duration substituted only for this fixed track",async()=>{
 const {a,update,media}=fixture();a.setPlaying(true,2);await flush();const m=media[0];
 for(const duration of [Infinity,NaN,0]){m.duration=duration;m.currentTime+=1;update();const c=a.stage3Clock();assert.equal(c.state,"playing");assert.equal(c.duration,263.56);assert.equal(c.durationSource,"known-file");assert.equal(c.time,m.currentTime);}
 m.duration=264.76;assert.equal(a.stage3Clock().duration,264.76);assert.equal(a.stage3Clock().durationSource,"media");
 m.duration=Infinity;m.seeking=true;assert.equal(a.stage3Clock().state,"waiting");m.seeking=false;
 m.readyState=1;assert.equal(a.stage3Clock().state,"waiting");m.readyState=4;a.setPlaying(false,2);assert.equal(a.stage3Clock().state,"suspended");
});

test("stage 6 help voice preloads, plays once, pauses, resumes, mutes and resets",async()=>{
 const {a,media,count}=fixture();
 a.setPlaying(true,5);assert.equal(media.length,1);const m=media[0];
 assert.match(m.src,/stage06-ibojitch-help[.]ogg/);assert.equal(m.preload,"auto");assert.equal(m.loop,false);assert.equal(count.plays,0);
 a.sfx.helpCall();await flush();assert.equal(count.plays,1);assert(!m.paused);
 m.currentTime=1;a.setPlaying(false,5);assert(m.paused);
 a.setPlaying(true,5);await flush();assert(!m.paused&&m.currentTime===1);assert.equal(count.plays,2);
 a.setMuted(true);assert(m.muted);a.setMuted(false);assert(!m.muted);
 m.handlers.ended();m.paused=true;a.setPlaying(false,5);a.setPlaying(true,5);await flush();assert.equal(count.plays,2);
 a.resetMusic(true);assert(m.paused&&m.currentTime===0);
 a.setPlaying(true,5);a.sfx.helpCall();await flush();const next=media[1];assert(!next.paused);
 a.setPlaying(true,6);assert(next.paused&&next.currentTime===0);
});

test("campfire switches to existing stage 3 recording at 60% of normal BGM and stops at clear",async()=>{
 const {a,media}=fixture();
 a.setPlaying(true,2);await flush();const normal=media[0],normalVolume=normal.volume;
 a.resetMusic(true);a.setPlaying(true,5);a.setStage6Ally(true);await flush();
 const ally=media.find(m=>m.src?.includes("stage06-ally-bgm"));assert(ally&&!ally.paused);
 a.setPlaying(true,5,false,true);await flush();
 const camp=media.at(-1);assert.match(camp.src,/stage03-bgm[.]ogg/);
 assert.equal(camp.volume,normalVolume*.6);assert(!camp.paused);assert(ally.paused);
 assert.equal(a.stage3Clock().state,"suspended");assert.equal(camp.currentTime,0);
 a.setMuted(true);assert(camp.muted);a.setMuted(false);assert(!camp.muted);
 a.setPlaying(false,5);assert(camp.paused);
 a.resetMusic(true);a.setPlaying(true,6);assert(camp.paused&&camp.currentTime===0);
 a.resetMusic(true);a.setPlaying(true,2);await flush();assert.equal(media.at(-1).volume,normalVolume);
});

test("stage7 loop, victory one-shot, pause, 2s gap and slow procedural fade",async()=>{
 const {a,update,count,media,gains}=fixture();a.audio();a.setPlaying(true,6);await flush();
 const loop=media[0];assert.match(loop.src,/stage07-bgm[.]ogg/);assert(loop.loop&&!loop.paused);
 a.stage7Victory();await flush();assert(loop.paused);assert.equal(media.length,2);
 const logo=media[1];assert.match(logo.src,/stage07-victory[.]ogg/);assert(!logo.loop&&!logo.paused);
 a.stage7Victory();await flush();assert.equal(media.length,2);
 const osc=count.osc;update(6,0,100);assert.equal(count.osc,osc);assert.equal(gains[1].value,0);
 a.setPlaying(false,6);assert(logo.paused);
 a.setPlaying(true,6);await flush();assert(!logo.paused);
 a.setMuted(true);assert(logo.muted);a.setMuted(false);assert(!logo.muted);
 a.setPlaying(false,6,false,false,true);assert(!logo.paused); // clear screen may play the logo
 a.setPlaying(true,6);logo.handlers.ended();assert(logo.paused);
 update(6,0,1999);assert.equal(count.osc,osc);assert.equal(gains[1].value,0);
 update(6,0,1);assert(count.osc>osc);assert(gains[1].value>0&&gains[1].value<.01);
 update(6,0,1199);assert(Math.abs(gains[1].value-.36)<.001);
 update(6,0,1200);assert.equal(gains[1].value,.72);
 assert(loop.paused);a.resetMusic(true);assert.equal(logo.currentTime,0);assert.equal(gains[1].value,.72);
 a.setPlaying(true,6);await flush();assert(!loop.paused);assert.equal(loop.currentTime,0);
});
test("stage7 logo media error falls back, stage transition clears victory",async()=>{
 const {a,update,media,count}=fixture();a.audio();a.setPlaying(true,6);await flush();a.stage7Victory();await flush();const logo=media[1];
 logo.handlers.error();assert(logo.paused);const n=count.osc;update(6,0,1999);assert.equal(count.osc,n);update(6,0,1);assert(count.osc>n);
 a.resetMusic(true);a.setPlaying(true,6);await flush();a.stage7Victory();await flush();const later=media.at(-1);a.setPlaying(true,7);assert(later.paused&&later.currentTime===0);
});

test("failed recording gets exactly one fresh load on stage retry, not pause/resume",async()=>{
 const {a,media,update,count}=fixture();a.setPlaying(true,2);await flush();
 const bad=media[0];bad.handlers.error();update();
 a.setPlaying(false,2);a.setPlaying(true,2);await flush();assert.equal(count.plays,1);
 a.resetMusic(true);a.setPlaying(true,2);await flush();assert.equal(count.plays,2);assert.equal(media.length,2);
 const next=media[1];assert(!next.paused);bad.handlers.error();assert.equal(a.stage3Clock().state,"playing");
 next.handlers.error();for(let i=0;i<10;i++)update();assert.equal(count.plays,2);assert.equal(a.stage3Clock().state,"unavailable");
 a.resetMusic(true);a.setPlaying(true,2);await flush();assert.equal(count.plays,3);assert.equal(a.stage3Clock().state,"playing");
});
