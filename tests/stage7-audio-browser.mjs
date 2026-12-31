import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {pathToFileURL,fileURLToPath} from 'node:url';import {once} from 'node:events';import os from 'node:os';import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const review=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(os.tmpdir(),'rush-visual-'));
fs.mkdirSync(review,{recursive:true});const tag=process.argv[3]||'smoke';
const browser=process.env.RUSH_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';const profile=fs.mkdtempSync(path.join(review,'chrome-'));
const p=spawn(browser,['--headless=new','--disable-gpu','--autoplay-policy=no-user-gesture-required','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let port;for(let i=0;i<100;i++){try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0];if(port)break}catch{}await sleep(100)}if(!port)throw Error('Chrome CDP did not start');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();const t=targets.find(x=>x.type==='page');
 ws=new WebSocket(t.webSocketDebuggerUrl);await once(ws,'open');let seq=0;const pending=new Map(),errors=[],external=[];
 ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id){const q=pending.get(m.id);if(q){pending.delete(m.id);m.error?q.reject(Error(JSON.stringify(m.error))):q.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+': '+m.params.exceptionDetails.exception?.description);else if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))external.push(m.params.request.url)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const image=async name=>{const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(review,tag+'-'+name+'.png'),Buffer.from(r.data,'base64'));};

 await send('Page.enable');await send('Runtime.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'window.stage7Media=[];{const Native=window.Audio;window.Audio=function(...args){const a=new Native(...args);stage7Media.push(a);return a;};}'});
 await send('Page.navigate',{url:pathToFileURL(path.join(root,'index.html')).href});
 for(let i=0;i<100;i++){try{if(await ev('document.readyState==="complete"&&typeof atlasReady!=="undefined"&&atlasReady'))break}catch{}await sleep(100)}
 await ev('audio();stageIndex=6;resetLevel();setMode("playing")');
 const waitFor=async(expr)=>{for(let i=0;i<100;i++){if(await ev(expr))return true;await sleep(100)}return false;};
 assert(await waitFor('stage7Media.some(a=>a.src.includes("stage07-bgm.ogg")&&a.currentTime>.2&&!a.paused&&a.loop)'));
 await ev('window.loop7=stage7Media.find(a=>a.src.includes("stage07-bgm.ogg"));loop7.currentTime=32.2;');
 assert(await waitFor('loop7.currentTime<1&&!loop7.paused'));
 await ev('defeatEnemy(enemies.find(e=>e.type==="copterBoss"))');
 assert(await waitFor('loop7.paused&&stage7Media.some(a=>a.src.includes("stage07-victory.ogg")&&a.currentTime>.2&&!a.paused&&!a.loop)'));
 await ev('window.logo7=stage7Media.find(a=>a.src.includes("stage07-victory.ogg"));logo7.currentTime=10.35');
 assert(await waitFor('logo7.ended||logo7.paused'));
 assert(await ev('loop7.paused'));assert.deepEqual(errors,[]);
 console.log('PASS actual Chrome: supplied loop wraps, defeat event starts logo, logo ends without recorded BGM restarting');
}finally{ws?.close();p.kill();}
