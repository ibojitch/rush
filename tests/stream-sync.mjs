import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {pathToFileURL,fileURLToPath} from 'node:url';import {once} from 'node:events';import os from 'node:os';import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const review=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(os.tmpdir(),'rush-visual-'));
fs.mkdirSync(review,{recursive:true});const tag=process.argv[3]||'smoke';
const browser=process.env.RUSH_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';const profile=fs.mkdtempSync(path.join(review,'chrome-'));
const p=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws,server,testUrl;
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

 const load=async (w,h,mobile)=>{await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile,screenOrientation:{type:w>h?'landscapePrimary':'portraitPrimary',angle:w>h?90:0}});await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1});await send('Page.navigate',{url:testUrl});for(let i=0;i<80;i++){try{if(await ev('document.readyState==="complete" && typeof atlasReady!=="undefined" && atlasReady'))break}catch{}await sleep(100)}assert(await ev('atlasReady'));assert(await ev('Promise.all([atlas,dounkosAtlas,unpoAtlas,shieldAtlas,awakeningAtlas].map(i=>i.decode())).then(()=>atlas.naturalWidth===1024&&atlas.naturalHeight===576&&dounkosAtlas.naturalWidth===1536&&dounkosAtlas.naturalHeight===384&&unpoAtlas.naturalWidth===512&&unpoAtlas.naturalHeight===64&&shieldAtlas.naturalWidth===768&&shieldAtlas.naturalHeight===256&&awakeningAtlas.naturalWidth===1920&&awakeningAtlas.naturalHeight===160)'));await ev('document.fonts.ready.then(()=>true)');await sleep(250);};


 // Deliberately ignore Range like Cloudflare Pages; use the actual existing Ogg.
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.ogg':'audio/ogg'};
 let oggRequests=0,rangeRequests=0;
 server=http.createServer((req,res)=>{try{const rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)||'index.html';const f=path.resolve(root,rel),type=mime[path.extname(f)];if(!f.startsWith(root+path.sep)||!type||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(path.extname(f)==='.ogg'){oggRequests++;if(req.headers.range)rangeRequests++;}res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(f).size,'Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(500);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));testUrl=process.argv[4]||'http://127.0.0.1:'+server.address().port+'/';
 await load(932,430,true);
 await tap('debugToggle');await ev('document.getElementById("debugStage").value="3";document.getElementById("debugLoadout").checked=false;');await tap('debugLaunch');
 await ev('enemies=enemies.filter(e=>e.type==="unkoBoss");var songBoss=enemies[0];player.x=4460;player.y=455;player.inv=100000;cameraX=4240;songBoss.hopTimer=100000;voiceAttacks=[];var captured=[];var oldFire=fireUnkoBossVoice;fireUnkoBossVoice=function(e,lyric){captured.push([songClock(),lyric]);return oldFire(e,lyric)}');
 let start=Date.now(),peak=0,jumps=0,wasGround=true,unknown=false;
 for(let n=0;n<220;n++){await sleep(100);const obs=await ev('({clock:songClock(),raw:__tracks.map(a=>String(a.duration)),y:songBoss.y,ground:songBoss.onGround,captured,dead:player.dead})');assert(!obs.dead);unknown||=obs.raw.includes('Infinity');peak=Math.max(peak,455-obs.y);if(wasGround&&!obs.ground)jumps++;wasGround=obs.ground;
  if(obs.captured.some(x=>x[1]==="小さな頃の　日曜日")){assert(obs.captured.length===1);const [c]=obs.captured[0];assert(c.state==='playing'&&Math.abs(c.time-13.874)<.5);assert(peak>=10&&peak<=16.5&&jumps>=5);assert(unknown);if(!process.argv[4])assert(oggRequests>=1&&rangeRequests>=1);assert(errors.length===0);console.log(JSON.stringify({pass:true,rawDuration:obs.raw,clock:c,peak,jumps,oggRequests,rangeRequests,elapsed:Date.now()-start}));break;}if(n===219)throw Error('No lyric fired: '+JSON.stringify(obs));}
 await image('first-line-stream');
}finally{try{ws?.close();p.kill()}finally{server?.close()}}
