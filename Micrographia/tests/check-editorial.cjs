const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const window={},context=vm.createContext({window,Math,document:{createElement:()=>({innerHTML:"",querySelectorAll:()=>[]})}});
for(const f of ["curriculum","simulators","handbook"]){vm.runInContext(fs.readFileSync("assets/"+f+".js","utf8"),context);}
const {labs,sim,handbook:H}=window.MG;
for(const l of labs){const values=Array.from({length:161},(_,i)=>l.formula(l.x.min+(l.x.max-l.x.min)*i/160,l.z.value)).filter(Number.isFinite);const d=sim.plotDomain(values);assert(d.high>d.low,l.title);assert(d.ticks.every(Number.isFinite),l.title);assert(d.low<=Math.min(...values)+1e-9&&d.high>=Math.max(...values)-1e-9,l.title);if(values.every(x=>x>=0))assert.equal(d.low,0,l.title);if(values.every(x=>x<=0)&&values.some(x=>x<0))assert.equal(d.high,0,l.title)}
const d=sim.plotDomain([-3,-2,1,5]);assert(d.low<0&&d.high>0);
assert.equal(sim.fmtResult(3.9031),"3.9");
const plot=sim.svgPlot(labs.find(l=>l.id===43),1000,120,"#52796f");assert.match(plot,/xmlns="http:\/\/www.w3.org\/2000\/svg"/);assert(!plot.includes("−0.86"));
const root={innerHTML:"",querySelectorAll:()=>[],querySelector:()=>({})};H.book(root);assert.equal((root.innerHTML.match(/class="hb-part-cover"/g)||[]).length,12);assert.match(root.innerHTML,/micrographia-developed-chapters\.pdf/);
for(const p of H.plates){assert(fs.existsSync(p.src),p.src);assert(p.original.startsWith("https://"));assert(fs.statSync(p.src).size>0)}
const html=fs.readFileSync("index.html","utf8");const nav=html.match(/<nav[^>]*id="nav">[\s\S]*?<\/nav>/)[0];assert.equal((nav.match(/data-nav=/g)||[]).length,6);assert.equal((html.match(/v=20261230-editorial-3/g)||[]).length,8);
assert.equal(fs.readFileSync("book/micrographia-developed-chapters.pdf").subarray(0,4).toString(),"%PDF");
console.log("PASS: 76 plot domains, signed/unsigned bounds, SVG export, 12 illustrated covers, local publication assets, 6-category navigation, cache versioning and PDF header.");
