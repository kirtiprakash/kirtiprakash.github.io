(function(MG){
"use strict";
const $=(el,s)=>el.querySelector(s), TAU=Math.PI*2;
const fmt=v=>!Number.isFinite(v)?"undefined":Math.abs(v)>=1e6||Math.abs(v)>0&&Math.abs(v)<.001?v.toExponential(3):Number(v.toPrecision(5)).toLocaleString("en-US",{maximumFractionDigits:6});
const fmtResult=v=>!Number.isFinite(v)?"undefined":Math.abs(v)>=1e6||Math.abs(v)>0&&Math.abs(v)<.001?v.toExponential(2):Number(v.toPrecision(3)).toLocaleString("en-US",{maximumFractionDigits:6});
function plotDomain(values){const finite=values.filter(Number.isFinite);if(!finite.length)return {low:0,high:1,ticks:[0,.25,.5,.75,1]};const mn=Math.min(...finite),mx=Math.max(...finite);let low=Math.min(0,mn),high=Math.max(0,mx);if(low===high)high=low+1;const raw=(high-low)/4,base=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(v=>v*base).find(v=>v>=raw)||10*base;low=mn>=0?0:Math.floor(low/step)*step;high=mx<=0&&mn<0?0:Math.ceil(high/step)*step;if(high<=low)high=low+step;const ticks=Array.from({length:Math.round((high-low)/step)+1},(_,i)=>Number((low+i*step).toPrecision(12)));return {low,high,ticks}}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const xs=(lab,n=161)=>Array.from({length:n},(_,i)=>lab.x.min+(lab.x.max-lab.x.min)*i/(n-1));
const expr=lab=>lab.formula.toString().split("=>")[1].trim();
function sample(lab,z){return xs(lab).map(x=>[x,lab.formula(x,z)]);}
function svgPlot(lab,x,z,accent){
const d=sample(lab,z).filter(p=>Number.isFinite(p[1])),v=lab.formula(x,z);if(!d.length)return "<p>No finite values in this domain.</p>";
const {low,high,ticks}=plotDomain([...d.map(p=>p[1]),v]);
const W=700,H=295,L=96,R=23,T=25,B=60,pw=W-L-R,ph=H-T-B;
const xx=t=>L+(t-lab.x.min)/(lab.x.max-lab.x.min)*pw,yy=t=>T+(high-t)/(high-low)*ph;
let g="";for(const val of ticks){const y=yy(val);g+='<path d="M'+L+' '+y+'H'+(W-R)+'" stroke="#e1e6e0"/><text x="'+(L-9)+'" y="'+(y+4)+'" text-anchor="end">'+escape(fmtResult(val))+'</text>'}
for(let i=0;i<=4;i++){const t=lab.x.min+(lab.x.max-lab.x.min)*i/4,j=xx(t);g+='<path d="M'+j+' '+T+'V'+(H-B)+'" stroke="#f0f0eb"/><text x="'+j+'" y="'+(H-B+19)+'" text-anchor="middle">'+escape(fmt(t))+'</text>'}
const path=d.map((p,i)=>(i?"L":"M")+xx(p[0]).toFixed(2)+" "+yy(p[1]).toFixed(2)).join(" ");
return '<svg xmlns="http://www.w3.org/2000/svg" class="plot" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+escape(lab.output+" versus "+lab.x.label)+'"><g font-family="system-ui,sans-serif" font-size="11" fill="#52635b">'+g+'<path d="M'+L+' '+T+'V'+(H-B)+'H'+(W-R)+'" fill="none" stroke="#809288"/><path d="'+path+'" stroke="'+accent+'" stroke-width="2.6" fill="none"/><path d="M'+xx(x)+' '+T+'V'+(H-B)+'" stroke="#B68A42" stroke-dasharray="5 4"/><circle cx="'+xx(x)+'" cy="'+yy(v)+'" r="5" fill="#25473D" stroke="white" stroke-width="1.5"/><text x="'+(L+pw/2)+'" y="'+(H-9)+'" text-anchor="middle">'+escape(lab.x.label)+'</text><text x="16" y="'+(T+ph/2)+'" transform="rotate(-90 16 '+(T+ph/2)+')" text-anchor="middle">'+escape(lab.output)+'</text></g></svg>';
}
function rng(seed=12345){return()=>{seed=(1664525*seed+1013904223)>>>0;return (seed+.5)/4294967296}}
function gaussian(rand){return Math.sqrt(-2*Math.log(rand()))*Math.cos(TAU*rand())}
function line(c,points,color,width=1.5){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function text(c,t,x,y,color="#DCE7E3",size=13,align="left"){c.font=size+"px system-ui";c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y)}
function dot(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
function glow(c,x,y,s,a=1){const r=Math.max(1,s*3),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(190,255,208,"+clamp(a,0,1)+")");g.addColorStop(.333,"rgba(83,235,164,"+clamp(a*.606,0,1)+")");g.addColorStop(.667,"rgba(36,191,138,"+clamp(a*.135,0,1)+")");g.addColorStop(1,"rgba(36,191,138,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function background(c,w,h){c.fillStyle="#102537";c.fillRect(0,0,w,h);c.lineCap="round";c.lineJoin="round"}
const visualIds=new Set([4,9,15,16,22,31,33,34,41,43,47,48,55,57,61,62,73,75]);
function drawVisual(canvas,lab,x,z){
const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height; background(c,w,h);const rand=rng(82651);let caption="";
if(lab.id===4){
const sep=250,d=.61*x/z,sigma=.21*x/z,k=.72,cy=105,a=310-sep*k/2,b=310+sep*k/2;
c.save();c.globalCompositeOperation="lighter";glow(c,a,cy,sigma*k,.85);glow(c,b,cy,sigma*k,.85);c.restore();dot(c,a,cy,2,"#F4CB86");dot(c,b,cy,2,"#F4CB86");
const pts=Array.from({length:300},(_,i)=>{let u=70+i*1.6;return [u,272-61*(Math.exp(-((u-a)**2)/(2*(sigma*k)**2))+Math.exp(-((u-b)**2)/(2*(sigma*k)**2)))]});line(c,[[70,272],[550,272]],"#536C79");line(c,pts,"#7BE1BA",2);text(c,"Two emitters, fixed separation 250 nm",18,22);text(c,"Rayleigh estimate: "+fmt(d)+" nm",18,42,"#F4CB86");caption="Gaussian intensity illustration and summed profile; fixed 250 nm separation. The numerical Rayleigh criterion uses a circular-pupil diffraction model, not this Gaussian drawing.";
}else if(lab.id===9||lab.id===47){
let f=lab.id===9?z/100:1,ex=lab.id===47?x:1;const count=lab.id===9?Math.min(300,Math.round(x)):72;
const center=[190,145],other=[500,145];text(c,"Underlying targets",190,24,"#DCE7E3",13,"center");text(c,lab.id===47?"Expanded targets (fit to view)":"Detected labels",500,24,"#DCE7E3",13,"center");
for(let i=0;i<count;i++){let a=TAU*i/count,rr=45+20*Math.sin(3*a),dx=rr*Math.cos(a),dy=rr*Math.sin(a);dot(c,center[0]+dx,center[1]+dy,2,"#B9C7CA");if(rand()<f){const factor=lab.id===47?Math.min(1.9,1+Math.log(ex)/3):1;dot(c,other[0]+dx*factor,other[1]+dy*factor,2.4,"#6DE7B4")}}
text(c,lab.id===47?"Expansion factor "+fmt(ex)+"×":"Expected labelled fraction "+fmt(100*f)+"%",350,270,"#F4CB86",13,"center");caption=lab.id===47?"Same synthetic pattern with view scaling compressed to fit the screen. True physical magnification is shown numerically; this is not a distortion simulation.":"Deterministic random labelling of synthetic targets; realised counts fluctuate around the expected count.";
}else if(lab.id===15){
const f1=z,f2=x,k=360/(f1+f2),a=150,b=a+(f1+f2)*k,mid=145,focus=a+f1*k,scale=Math.min(28,44*f1/f2);const hs=[-scale,-scale/2,0,scale/2,scale];
for(const y of hs){line(c,[[30,mid+y],[a,mid+y],[focus,mid],[b,mid-y*f2/f1],[675,mid-y*f2/f1]],"#F4CB86",1.35)}
for(const [lx,f] of [[a,f1],[b,f2]]){c.strokeStyle="#7BD9E4";c.lineWidth=2;c.beginPath();c.ellipse(lx,mid,9,75,0,0,TAU);c.stroke();text(c,"f = "+fmt(f)+" mm",lx,238,"#C4E4E9",12,"center")}
line(c,[[30,mid],[675,mid]],"#4B6372",.8);text(c,"Collimated input",22,31);text(c,"Collimated output",675,31,"#DCE7E3",13,"right");text(c,"Afocal separation "+fmt(f1+f2)+" mm",350,273,"#F4CB86",13,"center");caption="Paraxial thin-lens ray trace; lens spacing equals f₁ + f₂. The diagram fits to the display and does not model Gaussian beam waists or aberrations.";
}else if(lab.id===16){
const d=x*z,ys=clamp(d*15,-95,95),y=146;line(c,[[30,y],[660,y]],"#55717F");line(c,[[30,y],[660,y+ys]],"#F4CB86",2);
for(let a of [70,635]){line(c,[[a,45],[a,y-12]],"#A9C3CE",4);line(c,[[a,y+12],[a,247]],"#A9C3CE",4)}
text(c,"Reference iris",70,31,"#DCE7E3",13,"center");text(c,"Second iris",635,31,"#DCE7E3",13,"center");text(c,"Displacement "+fmt(d)+" mm",350,271,"#F4CB86",13,"center");caption="Virtual beam-pointing geometry. Vertical angle exaggerated; the numeric displacement uses the small-angle relation.";
}else if(lab.id===22){
let n=x,b=z,mu=n/64,sd=Math.sqrt((n+b)/64),m=0;
for(let i=0;i<64;i++){let v=Math.max(0,mu+sd*gaussian(rand));let bh=clamp(v/(mu+4*sd)*170,0,210);c.fillStyle="#69D6AE";c.fillRect(20+i*10.3,240-bh,7,bh);m+=v}
text(c,"Synthetic signal bins (Gaussian approximation to count noise)",20,24);text(c,"Expected signal "+fmt(n)+" photons, illustrative total "+fmt(m),20,265,"#F4CB86");caption="Illustrates fluctuations around equal signal bins using a normal approximation. At low count rates a Poisson draw is more appropriate. The displayed SNR uses the analytical model.";
}else if(lab.id===31){
const r=x,t1=1-Math.exp(-r*r/2),t2=1-Math.exp(-r*r/(2*z*z));for(let k=0;k<2;k++){let cx=180+k*340,s=22*(k?z:1);c.save();c.beginPath();c.rect(k*340+12,37,320,205);c.clip();glow(c,cx,140,s,.95);c.restore();c.strokeStyle="#F4CB86";c.lineWidth=2;c.beginPath();c.arc(cx,140,r*22,0,TAU);c.stroke();text(c,k?"Defocused Gaussian spot":"In-focus Gaussian spot",cx,22,"#DCE7E3",13,"center");text(c,"Transmitted "+fmt(100*(k?t2:t1))+"%",cx,270,"#F4CB86",13,"center")}
caption="Same circular pinhole over in-focus and defocused Gaussian spots. Throughput is the fraction inside the aperture. The ratio can improve as the total collected light falls.";
}else if(lab.id===33){
const depth=lab.formula(x,z);for(let j=0;j<230;j++){let a=Math.exp(-j*2/depth);c.fillStyle="rgba(74,221,164,"+a+")";c.fillRect(70,46+j*.9,560,1)}line(c,[[70,46],[630,46]],"#F4CB86",2);text(c,"Glass / water interface",70,31);text(c,"Depth 0 nm",55,50,"#DCE7E3",12,"right");text(c,"460 nm",55,252,"#DCE7E3",12,"right");text(c,"1/e depth = "+fmt(depth)+" nm",350,277,"#F4CB86",13,"center");caption="Exponential evanescent intensity decay, with depth shown from 0 to 460 nm. No propagating HILO model.";
}else if(lab.id===34){
const zr=lab.formula(x,z),px=300/Math.max(zr,1),x0=350,k=Math.min(10,36/x);let top=[],bot=[];for(let i=0;i<=500;i++){let xx=100+i,zz=(xx-x0)/px,waist=x*Math.sqrt(1+(zz/zr)**2)*k;top.push([xx,150-waist]);bot.push([xx,150+waist])}c.beginPath();[...top,...bot.reverse()].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle="rgba(93,230,178,.35)";c.fill();line(c,top,"#71DFB8",1.3);line(c,bot,"#71DFB8",1.3);line(c,[[100,150],[600,150]],"#7FA3AB");text(c,"Gaussian sheet envelope (normalised longitudinal view)",18,26);text(c,"Rayleigh range "+fmt(zr)+" µm",350,270,"#F4CB86",13,"center");caption="The horizontal view rescales with the Rayleigh range. The thickness–field-length trade-off is represented by the numerical value.";
}else if(lab.id===41){
const r=100,cx=350,cy=146,dx=x*r;for(let a of [-1,0,1]){c.beginPath();c.arc(cx+a*dx,cy,r,0,TAU);c.fillStyle=a===0?"rgba(82,160,210,.30)":"rgba(111,229,177,.16)";c.fill();c.strokeStyle=a===0?"#83C6F0":"#7BE1BA";c.lineWidth=1.5;c.stroke()}text(c,"Frequency-space support (one pattern orientation)",20,25);text(c,"Ideal support "+fmt(lab.formula(x,z))+" cycles/µm",350,273,"#F4CB86",13,"center");caption="Shifted detection supports illustrate frequency mixing for one illumination orientation. Multiple phases and orientations are required for reconstruction.";
}else if(lab.id===43||lab.id===48){
const s=lab.formula(x,z),cx=350,cy=144;line(c,[[cx-145,cy],[cx+145,cy]],"#486675");line(c,[[cx,cy-106],[cx,cy+106]],"#486675");const k=4.4;for(let i=0;i<160;i++){dot(c,cx+gaussian(rand)*s*k,cy+gaussian(rand)*s*k,2,"rgba(109,231,180,.48)")}dot(c,cx,cy,4,"#F4CB86");text(c,"Synthetic repeat localisation cloud",20,25);text(c,"Teaching σ = "+fmt(s)+" nm",350,269,"#F4CB86",13,"center");caption="Repeated unbiased Gaussian coordinate estimates around a known target, at 4.4 screen units/nm. For patterned localisation this uses illustrative scaling, not an experimentally validated CRLB.";
}else if(lab.id===55||lab.id===57){
const N=20,sz=9,gap=2;let A=52,B=390; text(c,"Synthetic reference",A,24);text(c,"Thresholded / predicted mask",B,24);
for(let i=0;i<N;i++)for(let j=0;j<N;j++){let v=rand(),inside=((i-7)**2+(j-8)**2<23)||((i-14)**2+(j-13)**2<16),truth=inside?1:0,keep=lab.id===55?(v*z>=x):(truth?v<x/100:v<z/300);c.fillStyle=truth?"#76D6B0":"#223D4E";c.fillRect(A+i*(sz+gap),38+j*(sz+gap),sz,sz);c.fillStyle=keep?(truth?"#76D6B0":"#EDAA73"):(truth?"#BD6579":"#223D4E");c.fillRect(B+i*(sz+gap),38+j*(sz+gap),sz,sz)}
caption=lab.id===55?"Uniform random intensities illustrate threshold retention; colours show agreement with an independent illustrative reference.":"Synthetic example of true positives (green), false positives (amber), false negatives (rose). The analytical IoU uses the specified counts, not these illustrative pixels.";
}else if(lab.id===61||lab.id===62){
const dt=lab.id===61?x:Math.max(.01,x/20),D=z,sd=Math.sqrt(2*D*dt),factor=24;for(let k=0;k<6;k++){let px=90+k%3*250,py=85+Math.floor(k/3)*135,pts=[[px,py]],color=["#7BE1BA","#F4CB86","#79B9EE","#DAB1E9","#EF8E9F","#B2D28D"][k];for(let t=0;t<18;t++){px+=gaussian(rand)*sd*factor;py+=gaussian(rand)*sd*factor;pts.push([px,py])}line(c,pts,color,1.5);for(let i=0;i<pts.length;i++)dot(c,...pts[i],i===0?3:1.6,color)}text(c,"Six independent synthetic Brownian trajectories",20,24);text(c,"Δt = "+fmt(dt)+" s   D = "+fmt(D)+" µm²/s",20,274,"#F4CB86");caption="Deterministic seed, Gaussian increments in 2D, fixed screen scale (24 units/µm). Trajectories can leave the view. This displays true tracks, not a linking algorithm.";
}else if(lab.id===73){
let v=z,pts=[];for(let i=0;i<=12;i++){pts.push([45+i*50,145-clamp(v,-20,20)*5]);v*=1-x}line(c,[[40,145],[665,145]],"#8BA4AE");line(c,pts,"#71DFB8",2);for(let p of pts)dot(c,...p,3,"#F4CB86");text(c,"Iterative focus error (12 updates)",20,23);text(c,"Zero error",675,149,"#DCE7E3",12,"right");caption="Ideal error recursion eₙ₊₁ = (1−gain)eₙ, without delay or noise. Values outside ±20 µm would be clipped in the view.";
}else if(lab.id===75){
const events=Array.from({length:40},(_,i)=>i%7===2||i%11===3),fixed=events.map((_,i)=>i%4===0),adaptive=events.map((e,i)=>e||i%10===0);
function strip(steps,y,col){steps.forEach((v,i)=>{let xx=40+i*15;c.fillStyle=v?col:"#263E4D";c.fillRect(xx,y,12,23);if(events[i])dot(c,xx+6,y-7,3,"#F4CB86")});}
text(c,"Fixed schedule",20,28);strip(fixed,51,"#79B9EE");text(c,"Event-triggered example (perfect preview)",20,122);strip(adaptive,145,"#7BE1BA");
const result=a=>a.reduce((n,v,i)=>n+(v&&events[i]?1:0),0)-z*a.filter(Boolean).length;
text(c,"Fixed reward "+fmt(result(fixed))+"   Event-triggered reward "+fmt(result(adaptive)),20,235,"#F4CB86");text(c,"Gold dots = synthetic event; coloured boxes = acquired frame",20,262);caption="Illustrative rule-based policy comparison, not trained RL. Event-triggered policy assumes perfect, cost-free preview; real systems must account for preview cost and errors. The main reward curve is a separate fixed-frame model.";
}
return caption;
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500)}
function notebook(lab,x,z){
const formula=expr(lab).replace(/\bPI\b/g,"pi");
const py=["from math import sqrt, exp, log, log10, sin, cos, asin, pi","import matplotlib.pyplot as plt","","def model(x, z):","    return "+formula,"","x = "+x,"z = "+z,"print("+JSON.stringify(lab.output+" =")+", model(x, z))","xs = ["+lab.x.min+" + ("+lab.x.max+" - "+lab.x.min+")*i/160 for i in range(161)]","ys = [model(v, z) for v in xs]","plt.plot(xs, ys)","plt.scatter([x], [model(x, z)])","plt.xlabel("+JSON.stringify(lab.x.label)+")","plt.ylabel("+JSON.stringify(lab.output)+")","plt.grid(alpha=0.25)","plt.show()"].join("\n");
const md="# "+lab.title+"\n\n"+lab.question+"\n\n"+lab.explanation+"\n\n**Teaching assumption:** "+lab.caution+"\n\n**Exercise:** "+lab.exercise;
const nb={cells:[{cell_type:"markdown",metadata:{},source:md.split("\n").map(s=>s+"\n")},{cell_type:"code",execution_count:null,metadata:{},outputs:[],source:py.split("\n").map(s=>s+"\n")}],metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"},language_info:{name:"python",version:"3"}},nbformat:4,nbformat_minor:4};
download("micrographia-lab-"+lab.id+".ipynb",JSON.stringify(nb,null,2),"application/x-ipynb+json");
}
function mount(root,lab,accent){
let x=lab.x.value,z=lab.z.value;
const field=(key,p)=>'<div class="control"><label for="sim-'+key+'"><span>'+escape(p.label)+'</span><output id="out-'+key+'">'+fmt(p.value)+'</output></label><input id="sim-'+key+'" type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+p.value+'"><div class="legend"><span>'+fmt(p.min)+'</span><span style="margin-left:auto">'+fmt(p.max)+'</span></div></div>';
root.style.setProperty("--accent",accent);
root.innerHTML='<div class="experiment"><div class="eyebrow">Interactive analytical model · synthetic / idealised</div><div class="controls">'+field("x",lab.x)+field("z",lab.z)+'</div><div class="measure"><span>'+escape(lab.output)+'</span><b id="result" aria-live="polite"></b></div><div class="mg-experiment-views"><div id="curve"></div>'+(visualIds.has(lab.id)?'<div class="visual"><canvas width="700" height="285" id="visual" role="img" aria-label="Synthetic scientific illustration"></canvas><p id="visual-caption"></p></div>':'')+'</div><div class="actions"><button id="reset" type="button">Reset model</button><button id="csv" type="button">Export CSV</button><button id="svg" type="button">Save plot SVG</button>'+(visualIds.has(lab.id)?'<button id="png" type="button">Save illustration PNG</button>':'')+'<button id="notebook" type="button">Download Python notebook</button></div><p class="muted" style="font-size:.8rem;margin:12px 0 0">The curve varies the first parameter while holding the second fixed. The marker shows the selected settings. No experimental data are implied.</p></div>';
const update=()=>{x=Number($(root,"#sim-x").value);z=Number($(root,"#sim-z").value);$(root,"#out-x").textContent=fmt(x);$(root,"#out-z").textContent=fmt(z);$(root,"#result").textContent=fmtResult(lab.formula(x,z));$(root,"#curve").innerHTML=svgPlot(lab,x,z,accent);if(visualIds.has(lab.id)){$(root,"#visual-caption").textContent=drawVisual($(root,"#visual"),lab,x,z)}};
$(root,"#sim-x").addEventListener("input",update);$(root,"#sim-z").addEventListener("input",update);$(root,"#reset").onclick=()=>{$(root,"#sim-x").value=lab.x.value;$(root,"#sim-z").value=lab.z.value;update()};
$(root,"#csv").onclick=()=>download("micrographia-lab-"+lab.id+".csv","x,z,value\n"+sample(lab,z).map(p=>[p[0],z,p[1]].join(",")).join("\n"),"text/csv");
$(root,"#svg").onclick=()=>download("micrographia-lab-"+lab.id+"-plot.svg",$(root,"#curve svg").outerHTML,"image/svg+xml");
if(visualIds.has(lab.id))$(root,"#png").onclick=()=>{const a=document.createElement("a");a.download="micrographia-lab-"+lab.id+"-synthetic.png";a.href=$(root,"#visual").toDataURL("image/png");a.click()};
$(root,"#notebook").onclick=()=>notebook(lab,x,z);update();
}
MG.sim={mount,expr,fmt,fmtResult,escape,visualIds,drawVisual,plotDomain,svgPlot};
})(window.MG);
