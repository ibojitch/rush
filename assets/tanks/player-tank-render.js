// Fictional 2D cartoon vehicle artwork; no physics or weapon logic.
function drawBojigenTank(ctx,x,y,opt={}){
  const {scale=1,facing=1,angle=-12,phase=0,atlas=null,pilot=true,duck=false,flashAge=null}=opt;
  const poly=(pts,fill,stroke='#1a2430',lw=2.8)=>{ctx.beginPath();pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}};
  const grad=(x0,y0,x1,y1,stops)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [p,c] of stops)g.addColorStop(p,c);return g};
  const round=(x,y,w,h,r,fill,stroke,lw=2)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}};
  const bolt=(x,y,r=2.4)=>{ctx.fillStyle='#15252b';ctx.beginPath();ctx.arc(x,y,r+1,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b9d6c1';ctx.beginPath();ctx.arc(x-.5,y-.6,r*.7,0,Math.PI*2);ctx.fill()};
  ctx.save();ctx.translate(x,y);ctx.scale(scale*facing,scale);ctx.lineJoin='round';ctx.lineCap='round';
  // Contact shadow and armored tread belt.
  ctx.fillStyle='#0000003c';ctx.beginPath();ctx.ellipse(0,-1,99,8,0,0,Math.PI*2);ctx.fill();
  const tire=grad(0,-48,0,-1,[[0,'#505864'],[.38,'#202a35'],[1,'#111722']]);
  round(-107,-47,213,46,20,tire,'#111723',3.5);
  round(-99,-40,197,32,15,'#202735','#7e8687',2);
  ctx.save();ctx.beginPath();ctx.roundRect(-107,-47,213,46,20);ctx.clip();
  ctx.strokeStyle='#919da795';ctx.lineWidth=2.2;
  for(let i=-120;i<120;i+=12){const px=i+((phase%12)+12)%12;ctx.beginPath();ctx.moveTo(px,-46);ctx.lineTo(px+6,-36);ctx.moveTo(px,-2);ctx.lineTo(px+6,-12);ctx.stroke()}
  ctx.restore();
  // Five rollers and animated hub spokes.
  for(const [wx,r] of [[-82,12],[-51,15],[-17,15],[17,15],[51,15],[82,12]]){
    const wheel=grad(wx-r,-38,wx+r,-8,[[0,'#a6b2b2'],[.35,'#5f7880'],[.68,'#394752'],[1,'#8d9d96']]);
    ctx.fillStyle=wheel;ctx.strokeStyle='#16222b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(wx,-23,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#1d313b';ctx.beginPath();ctx.arc(wx,-23,r*.57,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(wx,-23);ctx.rotate(phase/15);ctx.strokeStyle='#a8bbb5';ctx.lineWidth=2.5;for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*4,Math.sin(a)*4);ctx.lineTo(Math.cos(a)*r*.67,Math.sin(a)*r*.67);ctx.stroke()}ctx.restore();
    bolt(wx,-23,2.4);
  }
  // Layered, hand-painted cartoon armor. Upper facets light, bottom facets dark.
  const armor=grad(-100,-96,98,-34,[[0,'#d0e0b3'],[.22,'#799d81'],[.48,'#456f69'],[.8,'#284f51'],[1,'#163841']]);
  const topArmor=grad(-50,-102,-20,-66,[[0,'#dce7b9'],[.4,'#86b39c'],[1,'#3d6d70']]);
  poly([[-110,-47],[-95,-72],[-72,-85],[63,-85],[101,-65],[117,-46],[104,-34],[-103,-34]],armor,'#17252d',3.4);
  poly([[-95,-72],[-72,-85],[63,-85],[101,-65],[52,-58],[-82,-58]],topArmor,'#243d3b',2.6);
  poly([[-103,-34],[-110,-47],[-82,-58],[52,-58],[100,-65],[117,-46],[104,-34]],grad(0,-63,0,-34,[[0,'#537d71'],[.45,'#30534e'],[1,'#20383f']]),'#152b31',2.2);
  ctx.strokeStyle='#b9d6a7';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-93,-72);ctx.lineTo(-70,-82);ctx.lineTo(59,-82);ctx.lineTo(98,-64);ctx.stroke();
  // Armor panel, painted badge, vent and headlamps.
  round(-69,-56,106,19,4,'#27464c','#16343c',2.1);
  ctx.save();ctx.translate(-28,-46);ctx.scale(facing,1);ctx.fillStyle='#e8dab1';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('IBO-06',0,0);ctx.restore();
  for(let i=0;i<4;i++){ctx.strokeStyle='#9fc3ae';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(6+i*6,-51);ctx.lineTo(6+i*6,-41);ctx.stroke()}
  for(const p of [[-96,-46],[-79,-63],[-5,-70],[85,-51],[96,-43],[34,-42]])bolt(...p);
  poly([[98,-64],[112,-51],[101,-49],[91,-58]],'#ffd485','#3f3b37',2);poly([[-105,-57],[-98,-66],[-90,-65],[-95,-54]],'#ff977b','#513b37',2);
  // Decorative arcade anti-air module, a toy-like angled rack on rear deck.
  ctx.save();ctx.translate(-73,-77);ctx.rotate(-.44);
  round(-32,-13,43,22,5,'#354e56','#14252d',2.6);round(-26,-9,31,10,3,'#b6c5a3','#1d333a',1.5);
  for(let i=0;i<3;i++){const yy=-12-i*9;round(-21,yy-3,34,8,4,grad(-20,yy-6,-20,yy+5,[[0,'#e7f2ec'],[.55,'#889f9f'],[1,'#536b70']]),'#1d303c',1.6);poly([[13,yy-3],[21,yy+1],[13,yy+5]],'#f6936d','#4a313a',1.5);ctx.fillStyle='#ddbf6b';ctx.fillRect(-9,yy-3,4,8)}
  ctx.restore();ctx.save();ctx.translate(-72,-68);ctx.scale(facing,1);ctx.font='bold 9px system-ui';ctx.fillStyle='#f8dc9d';ctx.textAlign='center';ctx.fillText('SAM',0,0);ctx.restore();
  // Hatch interior and actual existing Iboji artwork, clipped into the open ring.
  ctx.fillStyle='#172934';ctx.strokeStyle='#d2e3a4';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(-28,-83,28,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(pilot&&atlas?.naturalWidth===1024){
    ctx.save();ctx.beginPath();ctx.rect(-58,-153,64,73);ctx.clip();
    ctx.drawImage(atlas,2,15,124,175,-54,-145+(duck?20:0)+Math.sin(phase/8)*.9,53,75);ctx.restore();
  }
  // Raised hatch rim covers the rider's lower body; turret is a separately rotated visual part.
  poly([[-55,-84],[-49,-75],[-6,-75],[0,-83],[-10,-89],[-47,-89]],grad(-25,-92,-25,-74,[[0,'#a5c7a5'],[.5,'#5f8b7a'],[1,'#356059']]),'#213a3b',2.5);
  const turret=grad(0,-107,0,-74,[[0,'#b6d5ad'],[.22,'#8eae8c'],[.6,'#396561'],[1,'#1c3f49']]);
  poly([[-10,-83],[3,-107],[44,-110],[65,-96],[73,-82],[56,-74],[-5,-74]],turret,'#1b3034',3);
  poly([[3,-107],[44,-110],[65,-96],[23,-93],[-6,-96]],'#a4c4a2','#304f4d',1.8);
  ctx.strokeStyle='#e1e6ad';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(6,-105);ctx.lineTo(43,-107);ctx.lineTo(60,-97);ctx.stroke();
  bolt(11,-82);bolt(54,-89);
  // Pure Canvas barrel artwork pivots independently; angle is a visual game parameter.
  ctx.save();ctx.translate(52,-94);ctx.rotate(angle*Math.PI/180);
  const tube=grad(0,-9,0,9,[[0,'#e1e7bd'],[.33,'#9db5a1'],[.55,'#507b75'],[1,'#263d48']]);
  round(-9,-9,58,18,5,tube,'#1e3137',2.7);round(47,-8,45,16,3,tube,'#233a3d',2.5);
  round(85,-11,16,22,3,'#536c72','#1b2f38',2.5);round(94,-8,7,16,2,'#182a34','#a4bda7',1.6);
  ctx.strokeStyle='#e2efc4';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(4,-6);ctx.lineTo(82,-5);ctx.stroke();
  // Optional golden starburst: artwork only, in the existing sprite transform.
  if(flashAge!==null&&flashAge>=0&&flashAge<.12){
    globalThis.IboStage6FXMia?.drawImpact(ctx,106,0,.055+flashAge*3.4,{scale:1.15,kind:'goldenFlash',seed:7});
  }
  ctx.restore();
  ctx.fillStyle='#a2bd9a';ctx.strokeStyle='#253e40';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(52,-94,10,0,Math.PI*2);ctx.fill();ctx.stroke();bolt(52,-94,4);
  // Small restrained gold chevrons and antenna.
  ctx.strokeStyle='#e9d6a3';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-1,-62);ctx.lineTo(6,-66);ctx.lineTo(13,-62);ctx.moveTo(17,-62);ctx.lineTo(24,-66);ctx.lineTo(31,-62);ctx.stroke();
  ctx.strokeStyle='#25434a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-94,-74);ctx.lineTo(-100,-126);ctx.stroke();
  ctx.fillStyle='#f7dea0';ctx.beginPath();ctx.arc(-100,-126,3,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
