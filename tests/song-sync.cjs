const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const sandbox={};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,"../assets/stage03-lyrics.js"),"utf8"),sandbox);
const lyrics=sandbox.RushLyrics,clock=(ms,epoch=1)=>({state:"playing",time:ms/1000,duration:263.56,epoch});
const first="小さな頃の", chorus="ありがとう";
test("all 40 exact catalog lines, no section tags, bounded cadence",()=>{
 assert.equal(lyrics.duration,263560);assert.equal(lyrics.catalogAttacks.length,42);
 const text=lyrics.catalogAttacks.map(x=>x[1]).join("\n").replaceAll("ウンコー\nウンコー","ウンコー　ウンコー");assert.equal(require("node:crypto").createHash("sha256").update(text).digest("hex"),"3cab23d362a2a4aaf4d8f380208e609b312160ed2d2941804b1241c843cd5dd7");
 for(let i=0;i<lyrics.attacks.length;i++){const [t,line]=lyrics.attacks[i];assert(t>0&&t<lyrics.duration);assert([...line].length>=2&&[...line].length<=15&&!/[\[\]]/.test(line));if(i)assert(t-lyrics.attacks[i-1][0]>=500);}
 assert.deepEqual(Array.from(lyrics.attacks.filter(([t])=>[108349,109944,114823,116425].includes(t)),c=>c[1]),Array(4).fill("ウンコー"));assert.equal(lyrics.attacks[0][1],first);assert.deepEqual(Array.from(lyrics.attacks.slice(0,4),x=>x[1]),["小さな頃の","日曜日","朝日が差し込む","お手洗い"]);assert.deepEqual(Array.from(lyrics.attacks.slice(0,-6),x=>x[1]),Array.from(lyrics.catalogAttacks).flatMap(x=>x[1].split(/\s+/u)));assert(lyrics.attacks.some(([t,w])=>t===93849&&w===chorus));
});
test("exact crossing fires once and a space-delimited phrase is one event",()=>{const s=lyrics.create();assert.equal(lyrics.advance(s,clock(93800),true),null);assert.equal(lyrics.advance(s,clock(93860),true).text,chorus);assert.equal(lyrics.advance(s,clock(93860),true),null);assert.equal(lyrics.advance(s,clock(93900),true),null);});
test("entering arena, jumping forward and delayed update never catch up",()=>{const s=lyrics.create();lyrics.advance(s,clock(1000),false);assert.equal(lyrics.advance(s,clock(93900),true),null);assert.equal(lyrics.advance(s,clock(95500),true),null);lyrics.advance(s,clock(97080),false);assert.equal(lyrics.advance(s,clock(97130),true),null);});
test("pause, seek, loop, retry do not replay missed cue",()=>{const s=lyrics.create();lyrics.advance(s,clock(93800),true);assert(lyrics.advance(s,clock(93860),true));assert.equal(lyrics.advance(s,{state:"suspended"},true),null);assert.equal(lyrics.advance(s,clock(93860,2),true),null);assert.equal(lyrics.advance(s,clock(93900,2),true),null);assert.equal(lyrics.advance(s,clock(0,3),true),null);assert.equal(lyrics.advance(s,clock(13800,3),true),null);assert.equal(lyrics.advance(s,clock(13900,3),true).text,first);});
test("clock mismatch and lips",()=>{const s=lyrics.create();lyrics.advance(s,clock(93800),true);assert(lyrics.advance(s,clock(93855),true));assert.equal(lyrics.advance(s,clock(93900),true),null);assert(!lyrics.usable({...clock(93855),duration:264.76}));assert(lyrics.mouth(clock(94300))>0);assert.equal(lyrics.mouth(clock(2000)),0);assert.equal(lyrics.mouth({state:"suspended"}),0);});
test("complete continuous timeline emits every lyric phrase once",()=>{const s=lyrics.create(),fired=[];for(let t=0;t<=lyrics.duration;t+=16){const cue=lyrics.advance(s,clock(t),true);if(cue)fired.push([cue.time,cue.text]);}assert.equal(JSON.stringify(fired),JSON.stringify(lyrics.attacks));});

test("estimated outro cues have separate provenance, lips, no instrumental-tail attacks",()=>{assert.equal(lyrics.outroAttacks.length,6);assert.equal(lyrics.attacks.length,84);for(const [t,w] of lyrics.outroAttacks){assert(t>219492&&t<232000&&w==="ウンコー");assert(lyrics.mouth(clock(t+80))>0);}assert.equal(lyrics.mouth(clock(245000)),0);});

test("measured beat map, every beat once, no replay after pause or discontinuity",()=>{
 assert.equal(lyrics.beats.length,317);for(let i=1;i<lyrics.beats.length;i++)assert(lyrics.beats[i]>lyrics.beats[i-1]);
 const s=lyrics.create(),fired=[];for(let t=0;t<=lyrics.duration;t+=16){const beat=lyrics.advanceBeat(s,clock(t),true);if(beat!==null)fired.push(beat);}
 assert.equal(JSON.stringify(fired),JSON.stringify(lyrics.beats));
 const b=lyrics.create();lyrics.advanceBeat(b,clock(500),true);assert.equal(lyrics.advanceBeat(b,clock(600),true),589);assert.equal(lyrics.advanceBeat(b,clock(620),true),null);
 lyrics.advanceBeat(b,{state:"suspended"},true);assert.equal(lyrics.advanceBeat(b,clock(1500),true),null);assert.equal(lyrics.advanceBeat(b,clock(10000),true),null);
});
