(()=>{"use strict";
const $=id=>document.getElementById(id), fmt=x=>Math.round(x).toLocaleString("en-NG"), money=x=>"₦"+fmt(x), compact=x=>x>=1e6?"₦"+(x/1e6).toFixed(2)+"m":x>=1e3?"₦"+(x/1e3).toFixed(1)+"k":"₦"+fmt(x);
const col=["#d9aa42","#8062e8","#b58a54","#61a66d","#4f9ee7","#d34e53","#9864ca","#58c6ad","#dadfd9","#f3a544","#28d9ef","#248a63"];
const short=["Central","Genesis","Wisdom","RISA","CiN Network","AfroSamuraiXi","Guild","Opportunity","Civic Eagle","Story Army","KohoReach","Treasury"];
const cols=[1,0,1,2,0,2,0,1,2,0,1,2], rows=[1,0,0,0,1,1,2,2,2,3,3,3];
const pos=D.map((d,i)=>({x:(cols[i]-1)*112,z:(rows[i]-1.5)*112}));
const canvas=$("city-canvas"),wrap=$("canvas-wrap"),ctx=canvas.getContext("2d");
const labels=D.map((d,i)=>{let b=document.createElement("button");b.type="button";b.textContent=short[i];b.setAttribute("aria-label","Explore "+d.name);b.onclick=()=>selectDistrict(i);$("world-labels").appendChild(b);return b;});
let N=1000,selected=10,origin="all",layer="khc",result,playing=!matchMedia("(prefers-reduced-motion: reduce)").matches,step=-1,yaw=-0.21,elev=.78,zoom=1,drag=null,w=1,h=1,dpr=1,dirty=true,frame=0,paths=[],projLabels=[];
const faces=[],groundFaces=[],foundationFaces=[];let foundationMode=false;const base="#142438",stone="#b7a688",navy="#23374f",gold="#d0a84e",glass="#36678a",dark="#0b1729";
function shade(hex,f){let v=parseInt(hex.slice(1),16),r=Math.min(255,Math.round((v>>16)*f)),g=Math.min(255,Math.round(((v>>8)&255)*f)),b=Math.min(255,Math.round((v&255)*f));return "rgb("+r+","+g+","+b+")"}
function face(v,c){(foundationMode?foundationFaces:Math.max(...v.map(p=>p[1]))<=.8?groundFaces:faces).push({v,c});}
function box(x,y,z,W,H,L,c,trim=false){let x0=x-W/2,x1=x+W/2,z0=z-L/2,z1=z+L/2,y0=y,y1=y+H;const a=[x0,y0,z0],b=[x1,y0,z0],e=[x0,y0,z1],f=[x1,y0,z1],A=[x0,y1,z0],B=[x1,y1,z0],E=[x0,y1,z1],F=[x1,y1,z1];
 face([a,b,B,A],shade(c,.68));face([b,f,F,B],shade(c,.82));face([f,e,E,F],shade(c,.94));face([e,a,A,E],shade(c,.72));face([A,B,F,E],shade(c,1.15));
 if(trim&&H>3)box(x,y1-.6,z,W+.3,.7,L+.3,gold,false);
}
function cylinder(x,y,z,r,H,c,n=16,r2=r){const top=[],bottom=[];for(let i=0;i<n;i++){let a=Math.PI*2*i/n;bottom.push([x+r*Math.cos(a),y,z+r*Math.sin(a)]);top.push([x+r2*Math.cos(a),y+H,z+r2*Math.sin(a)]);}for(let i=0;i<n;i++){let j=(i+1)%n;face([bottom[i],bottom[j],top[j],top[i]],shade(c,.74+.28*(1+Math.cos((i+.5)*2*Math.PI/n))/2))}face(top,shade(c,1.14));}
function roof(x,y,z,W,L,H,c){let a=[x-W/2,y,z-L/2],b=[x+W/2,y,z-L/2],e=[x-W/2,y,z+L/2],f=[x+W/2,y,z+L/2],A=[x-W*.27,y+H,z],B=[x+W*.27,y+H,z];face([a,b,B,A],shade(c,.8));face([b,f,B],shade(c,.9));face([f,e,A,B],shade(c,1.07));face([e,a,A],shade(c,.66))}
function tower(x,z,W,L,H,c){box(x,0,z,W,H,L,c,true);for(let k=1;k<Math.floor(H/5);k++){box(x,k*5,z+L/2+.10,W*.72,.65,.45,glass);box(x+W/2+.1,k*5,z,.4,.65,L*.72,glass)}box(x,H,z,W*.74,2,L*.74,navy,true)}
function dome(x,y,z,r,c){for(let k=0;k<5;k++){let a=k*Math.PI/10,b=(k+1)*Math.PI/10;let r1=r*Math.cos(a),r2=r*Math.cos(b);cylinder(x,y+r*Math.sin(a),z,r1,r*(Math.sin(b)-Math.sin(a)),c,16,r2)}}
function pavilion(x,z,c,W=15,L=14,H=9){box(x,0,z,W,H,L,c,true);box(x,H,z,W*.8,1.4,L*.8,navy);box(x,2,z+L/2+.3,W*.63,H*.5,.7,glass)}
function tree(x,z,scale=1){box(x,0,z,1.2*scale,3.1*scale,1.2*scale,"#685741");cylinder(x,2.5*scale,z,3.5*scale,4.4*scale,"#375a42",8,1.6*scale)}
function ring(x,y,z,r,c){cylinder(x,y,z,r,1.3,c,20);cylinder(x,y+1.3,z,r*.81,.25,navy,20)}
function buildDistrict(i){
 const {x,z}=pos[i],a=col[i];const B=(dx,dy,dz,W,H,L,c,trim)=>box(x+dx,dy,z+dz,W,H,L,c,trim),C=(dx,y,dz,r,H,c,n,r2)=>cylinder(x+dx,y,z+dz,r,H,c,n,r2),T=(dx,dz,W,L,H,c)=>tower(x+dx,z+dz,W,L,H,c),P=(dx,dz,c,W,L,H)=>pavilion(x+dx,z+dz,c,W,L,H);
 B(0,-4,0,96,4,96,base);B(0,-.7,0,94,.8,94,"#777b80");B(0,0,0,80,.2,80,"#39485a");B(0,.2,34,76,.35,6,"#8c969c");
 for(let k=-38;k<=38;k+=19){B(k,.35,-40,10,.3,3,gold);B(k,.35,40,10,.3,3,gold)}
 for(let j of [-1,1])for(let k of [-1,1]){tree(x+j*39,z+k*37,.9);tree(x+j*39,z+k*23,.75);}
 // Four cardinal pedestrian ports and backlit plaza.
 for(let [dx,dz] of [[0,47],[0,-47],[47,0],[-47,0]])B(dx,.1,dz,dx?3:9,.4,dz?3:9,i===8?"#e4edf1":a);
 switch(i){
 case 0: // central citadel
 B(0,.3,-9,42,3,33,stone,true);B(0,3,-11,30,10,27,navy,true);T(0,-12,16,19,39,navy);B(0,4,1,9,28,8,gold);T(-18,-12,12,24,24,navy);T(18,-12,12,24,24,navy);C(0,39,-12,10,1.8,gold,20);C(0,41,-12,4.5,6,gold,12,2);P(-25,24,navy);P(25,24,navy);break;
 case 1: // academy
 T(-24,-10,16,20,27,a);T(0,-13,17,22,35,"#3267b8");T(24,-10,16,20,30,"#267658");for(let dx of [-24,0,24])C(dx,dx===0?37:dx<0?29:32,-12,5,4,gold,4,0);B(-12,12,-11,10,2,6,glass,true);B(12,12,-11,10,2,6,glass,true);P(-24,23,a);P(24,23,navy);break;
 case 2: // wisdom temple
 B(0,0,-11,44,4,31,stone,true);B(0,4,-12,36,6,27,a,true);B(0,10,-13,28,8,23,stone,true);B(0,18,-14,20,10,19,a,true);B(0,3,2,9,18,5,gold);P(-25,23,stone,18,18,12);P(25,23,a,18,18,12);break;
 case 3: // library
 C(0,.2,-11,23,5,stone,24);C(0,5,-11,19,6,"#488165",24);C(0,11,-11,15,6,stone,24);C(0,17,-11,12,4,glass,24);dome(x,21,z-11,12,gold);C(0,1,23,10,3,stone,18);P(-25,22,a);P(25,22,a);break;
 case 4: // nexus
 C(0,0,0,16,5,stone,20);C(0,5,0,13,16,glass,20);C(0,21,0,15,3,a,20);C(0,24,0,7,3,gold,16);for(let [dx,dz] of [[-27,-24],[0,-30],[27,-24],[-27,24],[0,30],[27,24]])P(dx,dz,navy,17,13,9);break;
 case 5: // culture
 B(0,0,-10,34,4,24,stone);B(0,4,-10,28,15,20,"#44283c",true);roof(x,19,z-10,38,29,7,a);B(0,24,-10,20,3,15,"#372238");roof(x,27,z-10,26,20,5,a);T(-29,-15,10,10,34,navy);C(-29,36,-15,4,5,a,8,0);C(26,0,22,12,10,"#843f63",18);C(26,10,22,13,2,gold,18);P(-23,22,navy);break;
 case 6: // production
 B(0,0,-12,39,4,30,stone);T(0,-14,29,20,22,a);roof(x,24,z-14,34,23,8,navy);P(-25,21,a,18,19,14);P(0,23,navy,17,18,11);P(25,21,a,18,19,14);break;
 case 7: // trust
 C(0,0,-12,23,4,stone,24);C(0,4,-12,18,15,glass,24);C(0,19,-12,20,2,a,24);dome(x,21,z-12,13,gold);P(-26,21,navy,18,18,11);C(25,0,21,11,11,a,20);dome(x+25,11,z+21,11,glass);break;
 case 8: // civic
 C(0,0,-13,17,6,stone,24);C(0,6,-13,14,10,a,24);dome(x,16,z-13,14,"#bfcbd0");T(-28,-12,10,10,33,a);B(-28,32,-10,14,5,8,a);roof(x-28,37,z-10,16,10,3,a);P(26,-11,a);P(-24,22,a,19,18,9);P(24,22,a,19,18,9);break;
 case 9: // story army
 B(0,0,-11,41,4,25,stone);T(0,-11,27,19,21,navy);roof(x,23,z-11,33,23,5,a);T(-28,-12,9,9,29,navy);C(-28,31,-12,4,2,a,10);P(-26,22,a);P(26,22,navy);B(0,.3,24,23,1.4,15,a);break;
 case 10: // reach
 C(0,0,-13,16,4,stone,20);C(0,4,-13,12,7,glass,16);C(0,11,-13,8,15,a,12,4);C(0,26,-13,4,15,glass,10,.5);ring(x,22,z-13,11,a);ring(x,30,z-13,8,a);P(-27,5,navy,18,20,12);C(26,0,-12,9,9,navy,16);dome(x+26,9,z-12,9,glass);P(25,24,a,18,16,13);P(0,26,navy,15,12,8);break;
 case 11: // treasury
 B(0,0,-12,40,4,30,stone);B(0,4,-13,30,10,24,navy,true);T(0,-13,17,19,29,a);T(-24,-10,11,20,23,navy);T(24,-10,11,20,23,navy);B(0,5,1,9,20,3,gold);P(-25,22,a,17,18,10);P(25,22,navy,17,18,12);break;
 }
}
foundationMode=true;box(0,-8,0,326,4,438,"#101b2c");box(0,-4,0,320,.8,432,"#354052");
for(let x of [-56,56])box(x,-2.6,0,13,.7,432,"#171f2c");
for(let z of [-112,0,112])box(0,-2.6,z,320,.7,13,"#171f2c");
for(let x of [-56,56])for(let z of [-112,0,112])cylinder(x,-1.9,z,5,.4,gold,12);
foundationMode=false;for(let i=0;i<12;i++)buildDistrict(i);
const staticCanvas=document.createElement("canvas"),staticCtx=staticCanvas.getContext("2d");
let scale=1,cx=0,cy=0;
function raw(p){let x=p[0],y=p[1],z=p[2],c=Math.cos(yaw),s=Math.sin(yaw);let a=x*c-z*s,d=x*s+z*c;return [a,d*Math.sin(elev)-y*Math.cos(elev),d*Math.cos(elev)+y*Math.sin(elev)];}
function projection(p){let a=raw(p);return [cx+a[0]*scale,cy+a[1]*scale,a[2]];}
function fit(){const rect=wrap.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);staticCanvas.width=canvas.width;staticCanvas.height=canvas.height;ctx.setTransform(dpr,0,0,dpr,0,0);staticCtx.setTransform(dpr,0,0,dpr,0,0);dirty=true;}
function cameraFit(){let b=[];for(let x of [-170,170])for(let z of [-227,227])for(let y of [-8,45])b.push(raw([x,y,z]));let minX=Math.min(...b.map(a=>a[0])),maxX=Math.max(...b.map(a=>a[0])),minY=Math.min(...b.map(a=>a[1])),maxY=Math.max(...b.map(a=>a[1]));scale=Math.min((w-24)/(maxX-minX),(h-92)/(maxY-minY))*zoom;cx=w/2-(maxX+minX)/2*scale;cy=(h-10)/2-(maxY+minY)/2*scale;}
function renderStatic(){cameraFit();let c=staticCtx;c.clearRect(0,0,w,h);const grad=c.createRadialGradient(w*.52,h*.42,20,w*.52,h*.42,w*.8);grad.addColorStop(0,"#24374e");grad.addColorStop(.42,"#142335");grad.addColorStop(1,"#07111f");c.fillStyle=grad;c.fillRect(0,0,w,h);
 c.beginPath();let shadow=[[-170,-8,-225],[170,-8,-225],[170,-8,225],[-170,-8,225]].map(projection);shadow.forEach((p,i)=>i?c.lineTo(p[0]+6,p[1]+10):c.moveTo(p[0]+6,p[1]+10));c.closePath();c.fillStyle="#03080e99";c.shadowColor="#000";c.shadowBlur=30;c.fill();c.shadowBlur=0;
 let fs=[foundationFaces,groundFaces,faces].flatMap(group=>group.map(f=>{let p=f.v.map(projection);return {p,c:f.c,d:p.reduce((s,a)=>s+a[2],0)/p.length}}).sort((a,b)=>a.d-b.d));
 for(let f of fs){c.beginPath();f.p.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=f.c;c.fill();c.strokeStyle="#101a281f";c.lineWidth=.35;c.stroke();}
 let ps=pos.map((p,i)=>projection([p.x,2,p.z+43]));projLabels=ps;labels.forEach((b,i)=>{let p=ps[i];b.style.left=p[0]+"px";b.style.top=p[1]+"px";b.hidden=p[0]<-40||p[0]>w+40||p[1]<35||p[1]>h-35;b.setAttribute("aria-pressed",i===selected);});
 dirty=false;
}
const layerInfo={khc:["KHC circulation","#ffd15c","Gold: utility credits earned and redeemed across participating districts."],cash:["External cash","#71eab2","Green: hypothetical customer cash entering districts. Not KHC."],development:["Creator development","#bc99ff","Purple: illustrative skill and professional progression."],distribution:["Content distribution","#39dcfa","Cyan: illustrative production and campaign connections."],civic:["Public information","#f4f6f9","White: independent public information, no currency or commercial reputation."]};
function src(i){return [pos[i].x,3,pos[i].z+42]}
function road(i,j){const a=src(i),b=src(j);if(i===j)return [a,[a[0]+21,7,a[2]-14],[a[0]+19,7,a[2]-28],[a[0]-17,7,a[2]-28],a];let midX=(a[0]+b[0])/2,midZ=(a[2]+b[2])/2,hh=11+Math.min(21,Math.hypot(a[0]-b[0],a[2]-b[2])/15);return [a,[a[0],6,a[2]+3],[midX,hh,midZ],[b[0],6,b[2]+3],b];}
function route(i,j,val,c){return {v:road(i,j),val,c,i,j}}
function getPaths(){let p=[],s=result.summary;const gold=layerInfo.khc[1];
 if(layer==="khc"){if(origin==="all"){const hub=[56,7,0];for(let i=0;i<12;i++){if(i===8)continue;let d=result.district[i],earn=d.directK+d.conversionK;let a=src(i);p.push({v:[a,[a[0]+7,8,a[2]],[(a[0]+hub[0])/2,13,(a[2]+hub[2])/2],hub],val:earn,c:gold,i,j:-1});p.push({v:[hub,[(a[0]+hub[0])/2-7,19,(a[2]+hub[2])/2-7],[a[0]-7,7,a[2]],a],val:d.incomingK,c:"#ffe4a0",i:-1,j:i});}}else{let i=+origin;for(let j=0;j<12;j++){let v=result.flows[i][j];if(v>0)p.push(route(i,j,v,gold));}}}
 if(layer==="cash"){for(let i=0;i<12;i++){let v=result.district[i].revenue;if(!v)continue;let a=src(i),from=[(a[0]>=0?200:-200),5,a[2]+22];if(i===10)from=[a[0],5,235];p.push({v:[from,[(a[0]+from[0])/2,18,(a[2]+from[2])/2],a],val:v,c:layerInfo.cash[1],i:-1,j:i})}}
 if(layer==="development"){for(let [a,b] of [[1,4],[2,1],[3,2],[4,6],[4,0],[6,7],[1,2]])p.push(route(a,b,1,layerInfo.development[1]));}
 if(layer==="distribution"){for(let [a,b] of [[6,9],[5,10],[9,10],[10,11],[10,7],[6,10]])p.push(route(a,b,1,layerInfo.distribution[1]));}
 if(layer==="civic"){for(let j of [0,7])p.push(route(8,j,1,layerInfo.civic[1]));}
 paths=p;const li=layerInfo[layer];$("mapmode").innerHTML='<i style="background:'+li[1]+'"></i> '+li[0];$("layer-desc").textContent=li[2];
}
function linePoints(v){const p=v.map(projection);const out=[]; // smooth path interpolation, no heavy dependency
 for(let i=0;i<p.length-1;i++){let a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];for(let k=0;k<8;k++){let t=k/8,t2=t*t,t3=t2*t;out.push([.5*((2*b[0])+(-a[0]+c[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(-a[0]+3*b[0]-3*c[0]+d[0])*t3),.5*((2*b[1])+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3)]);}}out.push(p.at(-1));return out}
function animate(t){if(dirty)renderStatic();ctx.clearRect(0,0,w,h);ctx.drawImage(staticCanvas,0,0,w,h);const m=Math.max(1,...paths.map(p=>p.val));const factor=N===100?.75:N===1000?1:1.25;
 // selected district platform border
 let s=pos[selected],u=[[-47,-47],[47,-47],[47,47],[-47,47]].map(([x,z])=>projection([s.x+x,1,s.z+z]));ctx.beginPath();u.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.strokeStyle="#f7d478";ctx.lineWidth=1.5;ctx.stroke();
 for(let j=0;j<paths.length;j++){let p=paths[j],ps=linePoints(p.v),ww=(.65+2.5*Math.sqrt(p.val/m))*factor;if(layer==="civic")ctx.setLineDash([5,4]);ctx.beginPath();ps.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.strokeStyle=p.c;ctx.lineWidth=ww;ctx.globalAlpha=origin!=="all"&&layer==="khc"?.86:.58;ctx.shadowColor=p.c;ctx.shadowBlur=5;ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.setLineDash([]);
 let a=ps[ps.length-2],b=ps[ps.length-1],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),as=4+ww;ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-as*Math.cos(ang-.45),b[1]-as*Math.sin(ang-.45));ctx.lineTo(b[0]-as*Math.cos(ang+.45),b[1]-as*Math.sin(ang+.45));ctx.closePath();ctx.fillStyle=p.c;ctx.fill();
 let count=playing?(N===100?2:N===1000?4:6):1;for(let k=0;k<count;k++){let f=((playing?t*.00018:0)+k/count+j*.047)%1,ix=Math.min(ps.length-1,Math.floor(f*(ps.length-1))),q=ps[ix];ctx.beginPath();ctx.arc(q[0],q[1],Math.max(1.4,ww*.7),0,Math.PI*2);ctx.fillStyle=p.c;ctx.shadowColor=p.c;ctx.shadowBlur=7;ctx.fill();ctx.shadowBlur=0;}
 }
 if(layer==="khc"&&origin==="all"){let p=projection([56,7,0]);ctx.beginPath();ctx.arc(p[0],p[1],7,0,Math.PI*2);ctx.fillStyle="#10192b";ctx.fill();ctx.strokeStyle="#f5ce6a";ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle="#ffe293";ctx.font="bold 8px system-ui";ctx.textAlign="center";ctx.fillText("K",p[0],p[1]+3)}
}
let lastFrame=0;function loop(t){if(document.hidden){frame=requestAnimationFrame(loop);return}if((playing&&t-lastFrame>=33)||dirty||frameDirty){animate(t);frameDirty=false;lastFrame=t;}frame=requestAnimationFrame(loop)}
let frameDirty=true;
const journey=[1,4,9,10,6,7,2,11],journeyText=["Genesis: identify strengths and learn through creator practice.","CiN: establish a Creator Passport and connect with peers.","Story Army: contribute verified work on approved missions.","KohoReach: apply for real campaigns and earn eligible rewards.","Production & Guild: build professional proof through accepted work.","Opportunity & Trust: showcase verified skills to clients.","Temple of Wisdom: use resources to turn knowledge into products.","Treasury & Venture: reinvest actual earned resources into development."];
function drawJourney(){ $("guide-steps").innerHTML=journey.map((v,i)=>'<button type="button" data-step="'+i+'" aria-pressed="'+(i===step)+'">'+short[v]+'</button>').join("");$("nextstep").textContent=step<0?"Start journey":step===journey.length-1?"Restart journey":"Next district"; }
function gotoStep(i){step=i;selectDistrict(journey[i]);$("journeytext").textContent=journeyText[i];$("layer3").value=i===2||i===3?"distribution":"development";changeLayer();drawJourney()}
function selectDistrict(i){selected=i;$("focus3").value=String(i);labels.forEach((b,j)=>b.setAttribute("aria-pressed",i===j));drawPanel();frameDirty=true;}
function drawPanel(){const d=result.district[selected],civic=selected===8,s=result.summary;
 $("panel3").innerHTML='<div class="credit" style="color:'+col[selected]+'">'+(civic?"INDEPENDENT CIVIC RECOGNITION":d.credit+" · DISTRICT CREDIT")+'</div><h2>'+d.name+'</h2><p>'+d.earn+'</p><div class="detail-title">What creators can access</div><p>'+d.use+'</p><div class="statgrid">'+[["Verified activities",fmt(d.verified)],["Local credits earned",fmt(d.issuedLocal)+" "+d.credit],["KHC issued",civic?"None":fmt(d.directK+d.conversionK)],["KHC redeemed here",civic?"None":fmt(d.incomingK)],["External cash",civic?"Independent":compact(d.revenue)],["Creator cash payouts",civic?"None":compact(d.creatorCash)]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join("")+'</div>'+(civic?'<p class="note">No KHC, paid civic influence or professional trust scoring. Public information only.</p>':'<p class="note">Proposed exchange: '+d.rate+' '+d.credit+' per KHC, subject to verified work and a funded reward budget.</p><button type="button" class="action" id="traceBtn">Trace KHC earned here</button>')+'<p class="note">All numbers are annual simulation estimates, not actual earnings.</p>';
 let b=$("traceBtn");if(b)b.onclick=()=>{$("origin3").value=String(selected);$("layer3").value="khc";changeLayer();};
}
function drawStats(){const s=result.summary;$("overview3").innerHTML=[["Monthly active creators",fmt(s.active)],["External revenue",compact(s.annualRevenue)],["Creator cash payouts",compact(s.annualCashPay)],["KHC redeemed",fmt(s.annualKSpent)]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join("");}
function drawFlows(){let values,title;if(layer==="khc"){values=origin==="all"?result.district.map(d=>d.incomingK):result.flows[+origin];title=origin==="all"?"Total KHC redeemed across districts during one year.":"KHC earned in "+D[+origin].name+" and redeemed in each destination district."}else if(layer==="cash"){values=result.district.map(d=>d.revenue);title="Hypothetical annual external customer revenue by district, separate from KHC."}else{values=null;title=layerInfo[layer][2]+" These connections illustrate the system's purpose, not measured volumes."}
 $("flow-description").textContent=title;
 if(values){let max=Math.max(1,...values),v=layer==="cash"?money:x=>fmt(x)+" KHC";$("flow-grid").innerHTML=D.map((d,i)=>'<div class="flow-card"><span>'+d.name+'</span><strong>'+v(values[i])+'</strong><div class="meter"><i style="background:'+layerInfo[layer][1]+';width:'+100*values[i]/max+'%"></i></div></div>').join("")}else{$("flow-grid").innerHTML=paths.map(p=>'<div class="flow-card"><span>'+D[p.i].name+' → '+D[p.j].name+'</span><strong>Connection</strong></div>').join("")}
}
function update(){result=simulate(N,scenarios[$("scenario3").value]);document.querySelectorAll("#cohort button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.n===N));drawStats();drawPanel();getPaths();drawFlows();frameDirty=true;}
function changeLayer(){layer=$("layer3").value;origin=$("origin3").value;$("origin3").disabled=layer!=="khc";getPaths();drawFlows();frameDirty=true;}
$("focus3").innerHTML=D.map((d,i)=>'<option value="'+i+'">'+d.name+'</option>').join("");$("focus3").value=String(selected);$("focus3").onchange=()=>selectDistrict(+$("focus3").value);
$("origin3").innerHTML='<option value="all">All districts · shared pool</option>'+D.map((d,i)=>'<option value="'+i+'">'+d.name+'</option>').join("");
$("cohort").onclick=e=>{let b=e.target.closest("[data-n]");if(b){N=+b.dataset.n;update()}};$("scenario3").onchange=update;$("layer3").onchange=changeLayer;$("origin3").onchange=()=>{origin=$("origin3").value;if(origin!=="all")selectDistrict(+origin);changeLayer()};
$("guide-steps").onclick=e=>{let b=e.target.closest("[data-step]");if(b)gotoStep(+b.dataset.step)};$("nextstep").onclick=()=>gotoStep((step+1)%journey.length);
function cam(){dirty=true;frameDirty=true}
$("rotateL").onclick=()=>{yaw-=.23;cam()};$("rotateR").onclick=()=>{yaw+=.23;cam()};$("zoomIn").onclick=()=>{zoom=Math.min(2.1,zoom*1.18);cam()};$("zoomOut").onclick=()=>{zoom=Math.max(.7,zoom/1.18);cam()};$("resetCam").onclick=()=>{yaw=-.21;elev=.78;zoom=1;cam()};
$("play").textContent=playing?"Pause flow":"Play flow";$("play").setAttribute("aria-pressed",playing);$("play").onclick=()=>{playing=!playing;$("play").textContent=playing?"Pause flow":"Play flow";$("play").setAttribute("aria-pressed",playing);frameDirty=true;};
const pointers=new Map();let pinch=null;
canvas.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};wrap.classList.add("dragging");if(pointers.size===2){let a=[...pointers.values()];pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),z:zoom}}});
canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&pinch){let a=[...pointers.values()];zoom=Math.max(.7,Math.min(2.1,pinch.z*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/Math.max(1,pinch.d)));cam()}else if(drag){yaw+=(e.clientX-drag.x)*.006;elev=Math.max(.45,Math.min(1.12,elev+(e.clientY-drag.y)*.004));drag={x:e.clientX,y:e.clientY};cam()}});
const stop=e=>{pointers.delete(e.pointerId);pinch=null;drag=pointers.size?[...pointers.values()][0]:null;if(!drag)wrap.classList.remove("dragging")};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.7,Math.min(2.1,zoom*Math.exp(-e.deltaY*.001)));cam()},{passive:false});
new ResizeObserver(fit).observe(wrap);fit();drawJourney();update();requestAnimationFrame(loop);
})();
