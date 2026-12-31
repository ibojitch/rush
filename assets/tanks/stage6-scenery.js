/* Stage 6 scenery — deterministic Canvas 2D decoration, no gameplay state.
 * Ground-centered local coordinates. Nominal tree ~92×140, rock ~44×24,
 * grass ~38×20; multiply by scale. All colors intentionally muted for easy
 * distinction from the brighter cartoon vehicles and their HUD/effects. */
(function(root){
"use strict";
function rng(seed){
  let n=2166136261;
  for(const c of String(seed??0)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function polygon(ctx,points,fill,stroke=null,width=1){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function ellipse(ctx,x,y,rx,ry,fill){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();
}
function stroke(ctx,points,color,width){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke();
}
function paint(ctx,x,y,scale,art){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(scale)||scale<=0)return;
  ctx.save();
  try{ctx.translate(x,y);ctx.scale(scale,scale);art();}
  finally{ctx.restore();}
}
function drawTree(ctx,x,y,scale=1,seed=0){
  const random=rng(seed);
  paint(ctx,x,y,scale,()=>{
    const height=100+random()*23,lean=(random()-.5)*17;
    ctx.lineCap="round";ctx.lineJoin="round";
    // Roots and a tapered trunk; stronger light left, darker right.
    ellipse(ctx,1,1,32,5,"#32483d4a");
    const bark=ctx.createLinearGradient(-13,0,16,0);
    bark.addColorStop(0,"#8c8060");bark.addColorStop(.5,"#635c49");bark.addColorStop(1,"#424f43");
    ctx.beginPath();ctx.moveTo(-15,0);
    ctx.quadraticCurveTo(-8,-8,-7,-29);
    ctx.quadraticCurveTo(-8,-height*.65,lean-3,-height);
    ctx.lineTo(lean+5,-height);
    ctx.quadraticCurveTo(lean+2,-height*.54,7,-27);
    ctx.quadraticCurveTo(7,-8,17,0);ctx.closePath();
    ctx.fillStyle=bark;ctx.fill();ctx.strokeStyle="#344738";ctx.lineWidth=1.4;ctx.stroke();
    stroke(ctx,[[-6,-3],[-3,-27],[-3,-47]],"#b3a77a5c",1.4);
    stroke(ctx,[[9,-2],[3,-16],[4,-39]],"#34473f8a",1.25);
    for(let k=0;k<4;k++){
      const side=k%2?1:-1,baseY=-height*(.38+.115*k),tipX=lean+side*(20+random()*18);
      ctx.beginPath();ctx.moveTo(lean*.35,baseY);
      ctx.quadraticCurveTo(side*12,baseY-13,tipX,baseY-30-random()*7);
      ctx.strokeStyle=k===0?"#706c50":"#52634d";ctx.lineWidth=7-k;ctx.stroke();
    }
    // Layered, subtly irregular leaf silhouettes. Seed controls size and form.
    const crowns=[[-28,-height+8,29,23],[20,-height+11,31,25],
      [-18,-height-11,29,27],[15,-height-13,31,28],[lean,-height-25,29,25],
      [-9,-height-3,31,24]];
    for(let k=0;k<crowns.length;k++){
      const [cx,cy,rx,ry]=crowns[k];
      const dx=(random()-.5)*7,dy=(random()-.5)*6;
      const light=ctx.createLinearGradient(cx-rx,cy-ry,cx+rx,cy+ry);
      light.addColorStop(0,k>2?"#a5bd80":"#729e76");
      light.addColorStop(.52,"#638c68");light.addColorStop(1,"#365f51");
      const points=[];
      for(let m=0;m<18;m++){
        const a=m*Math.PI/9,v=.9+random()*.18;
        points.push([cx+dx+Math.cos(a)*rx*v,cy+dy+Math.sin(a)*ry*v]);
      }
      polygon(ctx,points,light,"#365b4d",1.4);
      if(k%2===0){
        ctx.beginPath();ctx.ellipse(cx+dx-3,cy+dy-3,rx*.66,ry*.62,0,Math.PI*1.08,Math.PI*1.7);
        ctx.strokeStyle="#e0e6ae48";ctx.lineWidth=1.5;ctx.stroke();
      }
    }
    for(let i=0;i<3;i++){
      const sx=lean-20+random()*40,sy=-height-14+random()*17;
      ellipse(ctx,sx,sy,2.8,1.5,"#dce6ae40");
    }
  });
}
function drawRock(ctx,x,y,scale=1,seed=0){
  const random=rng(seed);
  paint(ctx,x,y,scale,()=>{
    const width=20+random()*8,h=15+random()*9,peak=(random()-.5)*9;
    ellipse(ctx,0,1,width+5,4.5,"#31463c40");
    const A=[-width,-2],B=[-width*.78,-h*.61],C=[peak-4,-h],
      D=[width*.48,-h*.84],E=[width*.87,-h*.42],F=[width,0],G=[-width*.72,1];
    const grad=ctx.createLinearGradient(0,-h,width*.5,1);
    grad.addColorStop(0,"#9ca99a");grad.addColorStop(.66,"#728779");grad.addColorStop(1,"#536b60");
    polygon(ctx,[A,B,C,D,E,F,G],grad,"#40574d",1.3);
    polygon(ctx,[B,C,D,[peak+3,-h*.31],A],"#aeb7a477");
    polygon(ctx,[D,E,F,[peak+3,-h*.31]],"#425f5575");
    stroke(ctx,[C,[peak+3,-h*.31],[peak+7,0]],"#d0d9bc68",1);
    stroke(ctx,[A,[peak+3,-h*.31],D],"#435a4a70",.9);
    ellipse(ctx,-width*.55,-1,8,2,"#8ba97780");
  });
}
function drawGrass(ctx,x,y,scale=1,seed=0){
  const random=rng(seed);
  paint(ctx,x,y,scale,()=>{
    ellipse(ctx,0,1,19,3,"#334d3740");
    for(let i=0;i<9;i++){
      const base=(i-4)*3,side=i<4?-1:1,h=9+random()*12,w=3+random()*3;
      const tipX=base+side*(4+random()*8);
      ctx.beginPath();ctx.moveTo(base-w*.5,0);
      ctx.quadraticCurveTo(base-w,-h*.55,tipX,-h);
      ctx.quadraticCurveTo(base+w*.5,-h*.35,base+w*.5,0);ctx.closePath();
      ctx.fillStyle=i%3===0?"#a6be78":i%3===1?"#739b62":"#557d54";ctx.fill();
    }
  });
}
root.Stage6Scenery=Object.freeze({drawTree,drawRock,drawGrass});
})(typeof window!=="undefined"?window:globalThis);
