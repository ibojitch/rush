import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
// Compare the original PNGs to candidate files in the actual Chrome Canvas decoder.
// Candidate folder is optional: without it files come from the current game tree.
const root=process.env.RUSH_ROOT||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const candidateDir=process.argv[2]||root;
const baseline=process.argv[3]||'ecab4941e2a2a3c29d2148de513a3fd4015bb478';
const names=['ibojigen_sprite_atlas.png','assets/awakening-crystal.png','assets/dounkos-sprites.png','assets/shield-robot-sprites.png','assets/unpo-crystal.png'];
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'rush-asset-chrome-'));
const browser=process.env.RUSH_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const proc=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let port;for(let i=0;i<100;i++){try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0];if(port)break}catch{}await sleep(100)}assert(port,'Chrome did not start');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 let seq=0;const pending=new Map();ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const q=pending.get(m.id);pending.delete(m.id);m.error?q.reject(Error(JSON.stringify(m.error))):q.resolve(m.result);}});
 const send=(method,params)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 for(const name of names){
  const orig=execFileSync('git',['-C',root,'show',baseline+':'+name],{maxBuffer:10*1024*1024});
  const next=name.replace(/\.png$/,'.webp');
  const target=path.join(candidateDir,candidateDir===root?next:path.basename(next));
  const bytes=fs.readFileSync(target);assert(bytes.length<orig.length);
  const urls=['data:image/png;base64,'+orig.toString('base64'),'data:image/webp;base64,'+bytes.toString('base64')];
  const r=await send('Runtime.evaluate',{expression:'('+(async urls=>{
    const load=async url=>{const image=new Image();image.src=url;await image.decode();return image;};
    const [a,b]=await Promise.all(urls.map(load));
    if(a.naturalWidth!==b.naturalWidth||a.naturalHeight!==b.naturalHeight)throw Error('dimensions');
    const w=a.naturalWidth,h=a.naturalHeight;
    function render(image,kind){
      const canvas=document.createElement('canvas');canvas.width=kind===0||kind>=3?w:Math.ceil(w*.53)+8;canvas.height=kind===0||kind>=3?h:Math.ceil(h*.53)+8;
      const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      if(kind===1){c.fillStyle='#12243b';c.fillRect(0,0,canvas.width,canvas.height);}
      if(kind===2){c.fillStyle='#f3deb9';c.fillRect(0,0,canvas.width,canvas.height);c.translate(canvas.width,0);c.scale(-1,1);}
      if(kind===3||kind===4){c.fillStyle=kind===3?'#12243b':'#f3deb9';c.fillRect(0,0,w,h);}if(kind===0||kind>=3)c.drawImage(image,0,0);else c.drawImage(image,.3,.7,w-1.5,h-1.5,2.25,2.75,w*.53,h*.53);
      return c.getImageData(0,0,canvas.width,canvas.height).data;
    }
    let deltas=[];for(let i=0;i<5;i++){const x=render(a,i),y=render(b,i);let n=0,max=0,maxAlpha=0,maxOpaque=0,maxPremul=0;for(let j=0;j<x.length;j++){const v=Math.abs(x[j]-y[j]);if(v)n++;max=Math.max(max,v);const k=j-j%4+3;if(j%4===3)maxAlpha=Math.max(maxAlpha,v);else{if(x[k]===255&&y[k]===255)maxOpaque=Math.max(maxOpaque,v);maxPremul=Math.max(maxPremul,Math.abs(Math.round(x[j]*x[k]/255)-Math.round(y[j]*y[k]/255)));}}deltas.push({kind:i,differingChannels:n,max,maxAlpha,maxOpaque,maxPremul});}
    return {width:w,height:h,deltas};
  }).toString()+')('+JSON.stringify(urls)+')',awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));const v=r.result.value;console.log(name,JSON.stringify(v));assert(v.deltas.every(d=>d.maxAlpha===0&&d.maxPremul<=1&&(d.kind===0?d.maxOpaque===0:d.max<=1)),name+' Canvas compositing differs beyond the one-level alpha rounding tolerance');
 }
 console.log('PASS: five lossless images; alpha and opaque source exact; compositing maximum one 8-bit channel level');
}finally{ws?.close();if(proc.exitCode===null){proc.kill();await once(proc,'exit').catch(()=>{});}}
