/* EPFL SRM Hub reference dataset index. Source URLs only; no private storage identifiers. */
(function(scope){
"use strict";
function sourceURL(value){try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="srm.epfl.ch"&&!u.username&&!u.password?u.href:null}catch{return null}}
function validate(data){
 if(!data||!Array.isArray(data.datasets)||!sourceURL(data.source))throw Error("Invalid EPFL catalogue");
 const rows=data.datasets.map(x=>{
  if(!x.name||!x.group||!sourceURL(x.url)||!["indexed","unavailable"].includes(x.status)||!Array.isArray(x.files))throw Error("Invalid dataset record");
  return {...x,files:x.files.map(f=>{if(!sourceURL(f.url))throw Error("Invalid source file URL");return f})};
 });
 return rows;
}
function filter(rows,term="",group="",status=""){
 const tokens=term.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return rows.filter(x=>(!group||x.group===group)&&(!status||x.status===status)&&tokens.every(t=>[x.name,x.group,x.url,...x.files.map(f=>f.label+" "+f.url)].join(" ").toLowerCase().includes(t)));
}
const previews={
"Dataset NPC-A647-3D • 3D":{image:"https://srm.epfl.ch/srm/dataset/challenge-3D-real/NPC-A647-3D/sample.png",credit:"Source sample · Courtesy of Jonas Ries (EMBL)",description:"3D astigmatic dSTORM; Nup107-SNAP-BG-AF647 in U-2 OS cells; 150,000 frames.",truth:"Calibration beads included"},
"Dataset Tubulins_II • 2D":{image:"https://srm.epfl.ch/srm/dataset/challenge-2D-simulation/Tubulins_II/sample.gif",credit:"Source sample · EPFL SRM Hub",description:"Simulated tubular structures with 100,000 fluorophores over 2,400 frames.",truth:"Ground-truth localisations available"}
};
function render(root){
 const doc=root.ownerDocument;
 const make=(tag,value,cls)=>{const n=doc.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n};
 const link=(label,url,cls)=>{const a=make("a",label,cls||"link");a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
 doc.title="EPFL SRM reference datasets | Micrographia";
 root.innerHTML='<div class="page-head"><div class="eyebrow">Research benchmarks · External reference datasets</div><h1>EPFL Super-Resolution Microscopy Hub</h1><p>Find experimental and simulated reference data for 2D and 3D single-molecule localisation microscopy, calibration, software comparison, SOFI and correlative imaging.</p></div><section class="section" id="epfl-source"><h2>Reference data from EPFL</h2><p>Data originate from the EPFL Super-Resolution Microscopy Hub (LIB and LBEN). Micrographia indexes original public source pages and listed downloads; the original providers retain their attribution and rights. Links are not a guarantee of individual file availability or licence.</p><div class="actions"><a class="button primary" href="https://srm.epfl.ch/srm/dataset/index.html" target="_blank" rel="noopener noreferrer">Open original EPFL catalogue ↗</a><a class="button" href="data/epfl-srm.json">Download catalogue JSON</a><a class="button" href="?view=datasets">SMLM Data Atlas</a></div><p class="muted">Source inventory checked 30 December 2026. Legacy source pages that returned HTTP 404 are listed separately.</p><div class="stats epfl-stats"><div class="stat"><b id="epfl-total">—</b><span>Dataset and result pages</span></div><div class="stat"><b id="epfl-files">—</b><span>Distinct file links</span></div><div class="stat"><b id="epfl-missing">—</b><span>Source pages unavailable</span></div></div></section><section class="section" id="epfl-catalogue"><h2>Dataset browser</h2><div class="toolbar"><div class="search"><label for="epfl-search">Search datasets or files</label><input id="epfl-search" type="search" placeholder="Microtubules, NPC, beads, ground truth…"></div><div><label for="epfl-group">Collection</label><br><select id="epfl-group"><option value="">All collections</option></select></div><div><label for="epfl-status">Source status</label><br><select id="epfl-status"><option value="">All</option><option value="indexed">Accessible page</option><option value="unavailable">Unavailable page</option></select></div><button type="button" id="epfl-clear">Clear filters</button></div><div class="mg-gallery-toolbar"><p id="epfl-count" role="status" class="status">Loading catalogue…</p><div role="group" aria-label="Dataset layout"><button id="epfl-grid" type="button" aria-pressed="true">Gallery</button><button id="epfl-rows" type="button" aria-pressed="false">List</button></div></div><div id="epfl-list" class="epfl-list mg-dataset-gallery"></div></section><section class="section" id="epfl-cite"><h2>Citation and data reuse</h2><p>For the SMLM challenges, cite the original work and individual dataset contributors. Check the original dataset page for acquisition parameters, ground truth, access conditions and any reuse licence. A private working archive is not a public redistribution of these files.</p><ul><li><a href="https://bigwww.epfl.ch/publications/sage1501.html" target="_blank" rel="noopener noreferrer">Sage et al. (2015), 2D SMLM software evaluation ↗</a></li><li><a href="https://www.nature.com/articles/s41592-019-0364-4" target="_blank" rel="noopener noreferrer">Sage et al. (2019), Super-resolution fight club ↗</a></li><li><a href="https://srm.epfl.ch/srm/dataset/index.html" target="_blank" rel="noopener noreferrer">EPFL catalogue with SOFI and correlative microscopy references ↗</a></li></ul><p>See <a href="?view=lab&id=43">SMLM laboratory</a>, <a href="?view=lab&id=44">3D localisation</a> and <a href="?view=lab&id=67">precision and resolution</a> for relevant scientific background.</p></section>';
 const q=doc.getElementById("epfl-search"),g=doc.getElementById("epfl-group"),s=doc.getElementById("epfl-status"),list=doc.getElementById("epfl-list"),count=doc.getElementById("epfl-count");
 let rows=[],state="loading",gallery=true;
 const gridButton=doc.getElementById("epfl-grid"),listButton=doc.getElementById("epfl-rows");
 function layout(){list.classList.toggle("mg-dataset-gallery",gallery);gridButton.setAttribute("aria-pressed",String(gallery));listButton.setAttribute("aria-pressed",String(!gallery))}
 gridButton.onclick=()=>{gallery=true;layout()};listButton.onclick=()=>{gallery=false;layout()};
 const update=()=>{
  list.replaceChildren();
  if(state!=="ready"){count.textContent=state==="loading"?"Loading catalogue…":"Unable to load catalogue. Use the original EPFL catalogue link above.";return}
  const shown=filter(rows,q.value,g.value,s.value);
  count.textContent=shown.length+" of "+rows.length+" dataset and result pages";
  if(!shown.length){list.append(make("p","No datasets match these filters.","notice"));return}
  for(const x of shown){
   const d=make("details","","epfl-entry card"),summary=make("summary");
   const label=make("span",x.name,"epfl-name"),tag=make("small",x.group+" · "+(x.status==="unavailable"?"Source page returned 404":x.files.length+" listed file links"),"muted");
   const meta=previews[x.name],tile=make("div","","mg-dataset-thumb");
   if(meta){const img=make("img");img.src=meta.image;img.alt=meta.credit;img.loading="lazy";tile.append(img,make("small",meta.credit,"mg-dataset-credit"));img.onerror=()=>{tile.replaceChildren(make("span","Source preview unavailable","mg-dataset-symbol"))}}
   else {const type=x.group.includes("simulated")?"SIMULATED":x.group.includes("experimental")?"EXPERIMENTAL":x.status==="unavailable"?"UNAVAILABLE":"REFERENCE";tile.append(make("span",type,"mg-dataset-symbol"),make("small","No verified image preview","mg-dataset-credit"))}
   const summaryText=make("div","","mg-dataset-summary");summaryText.append(label,tag);if(meta)summaryText.append(make("small",meta.description),make("small",meta.truth,"mg-dataset-truth"));summary.append(tile,summaryText);d.append(summary);
   const content=make("div","","epfl-body");
   content.append(link("Open source dataset page ↗",x.url));
   if(x.status==="unavailable")content.append(make("p","This original link was unavailable when checked. Consult the EPFL hub or the associated publication for updates.","notice"));
   else if(!x.files.length)content.append(make("p","No direct file links identified; visit the source page."));
   else{const ul=make("ul","","epfl-file-list");for(const f of x.files){const li=make("li");li.append(link(f.label||new URL(f.url).pathname.split("/").pop(),f.url),make("small",f.size?"Listed size: "+f.size:"Size not listed"));ul.append(li)}content.append(ul)}
   d.append(content);list.append(d);
  }
 };
 for(const input of [q,g,s])input.addEventListener(input===q?"input":"change",update);
 doc.getElementById("epfl-clear").onclick=()=>{q.value="";g.value="";s.value="";update();q.focus()};
 fetch("data/epfl-srm.json",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Catalogue unavailable");return r.json()}).then(data=>{
  rows=validate(data);state="ready";for(const group of [...new Set(rows.map(x=>x.group))]){const o=make("option",group);o.value=group;g.append(o)}
  doc.getElementById("epfl-total").textContent=rows.length;doc.getElementById("epfl-files").textContent=new Set(rows.flatMap(x=>x.files.map(f=>f.url))).size;doc.getElementById("epfl-missing").textContent=rows.filter(x=>x.status==="unavailable").length;update()
 }).catch(()=>{state="error";update()});
}
const api={validate,filter,render};if(typeof module==="object"&&module.exports)module.exports=api;else scope.MG.epflAtlas=api;
})(typeof window!=="undefined"?window:globalThis);
