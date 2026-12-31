/* Mia-provided UFO sprites only, for the fictional arcade game. */
(function(root){
const tau=2*Math.PI;
function art(c,x,y,t=0,roll=0,charge=0,broken=false,scale=1){
 c.save();c.translate(x,y);c.rotate(roll);c.scale(scale,scale);c.lineJoin='round';
 const ink='#19152e',light=broken?'#ff7448':charge>.5?'#ff5079':'#7afff2';
 function oval(x,y,w,h,f,l=0){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=f;c.fill();if(l){c.lineWidth=l;c.strokeStyle=ink;c.stroke()}}
 function grad(a,b,...colors){let g=c.createLinearGradient(0,a,0,b);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
 const gold=grad(-6,12,'#fff3ac','#e5ae55','#8d5045');
 oval(0,7,36,15,grad(5,22,'#8879aa','#292541','#59517b'),2.6);
 oval(0,18,15,6,gold,2);oval(0,20,11,4,ink);oval(0,21,8,2.6,light);
 oval(0,1,52,14,grad(-8,14,'#aca0df','#7163a5','#393153'),2.6);
 oval(0,-3,50,12,grad(-15,9,'#fff1ff','#a38cde','#534579'),2);
 for(let j=-3;j<=3;j++){let a=j*.41;oval(46*Math.sin(a),-3+10*Math.cos(a),4.3*Math.cos(a),2.65,Math.cos(t*5-j)>-.45?light:'#493d6d',1)}
 oval(0,-9,31,10,gold,2);
 let glass=c.createRadialGradient(-11,-30,1,0,-15,28);
 ['#d3fffc','#63b6d4','#363058','#16182e'].forEach((s,i)=>glass.addColorStop(i/3,s));
 c.beginPath();c.moveTo(-26,-9);c.bezierCurveTo(-25,-46,25,-46,26,-9);c.bezierCurveTo(18,0,-18,0,-26,-9);c.fillStyle=glass;c.fill();c.strokeStyle=ink;c.lineWidth=2.5;c.stroke();
 oval(-12,-28,5,2,'#ffffffac');oval(-18,-24,2,1.6,'white');
 oval(0,-15,17,9,ink);oval(0,-15,9,8,gold);oval(0,-15,7,6,light);oval(0,-15,2.7,5,ink);oval(-3,-18,2,1.5,'white');
 for(let d of [-1,1]){oval(d*39,-5,5,3,gold,1.3);oval(d*39,-6,2,1,'#fff4b9')}
 if(charge>0&&!broken){c.globalAlpha*=charge;oval(0,23,5+charge*4,5+charge*4,'#ff5278');oval(0,23,4,4,'#fff4bb')}
 if(broken){c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.moveTo(10,-33);c.lineTo(6,-24);c.lineTo(14,-21);c.lineTo(9,-12);c.stroke()}
 c.restore()
}
function missile(c,m,t){
 c.save();c.translate(m.x,m.y);c.rotate(Math.atan2(m.vy,m.vx));
 function path(f,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill()}
 path('#ff963c',-9,-4,-22-3*Math.sin(50*t),0,-9,4);path('#fffacd',-9,-2,-18,0,-9,2);
 path('#251734',-13,-8,-4,-5,6,-5,14,0,6,5,-4,5,-13,8,-10,0);
 path('#ff5575',-10,-5,-4,-3,6,-3,11,0,6,3,-4,3,-10,5,-8,0);
 path('#fff3ae',2,-3,6,-3,11,0,6,3,2,3);c.restore()
}

root.MiaUFO=Object.freeze({art,missile});
})(globalThis);
