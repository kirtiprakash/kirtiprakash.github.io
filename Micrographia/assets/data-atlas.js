/* Public SMLM catalogue: data and credentials remain outside GitHub. */
(function(scope){
"use strict";
const techniques=["STORM","PALM","DNA-PAINT","MINFLUX","Simulated"];
const str=v=>typeof v==="string"?v.trim():"";
function httpsURL(v){
  try{const u=new URL(str(v));return u.protocol==="https:"&&!u.username&&!u.password?u.href:null}catch{return null}
}
function publicRecords(manifest){
  if(!manifest||manifest.schemaVersion!==1||!Array.isArray(manifest.datasets))throw new Error("Unsupported catalogue format");
  const ids=new Set(),out=[];
  for(const x of manifest.datasets){
    if(!x||x.visibility!=="public"||!str(x.id)||ids.has(x.id)||!str(x.title)||!techniques.includes(x.technique)||!str(x.licence)||!str(x.attribution)||!str(x.description)||!["experimental","simulated"].includes(x.kind)||!Array.isArray(x.files))continue;
    const files=x.files.filter(f=>f&&str(f.label)&&str(f.format)&&httpsURL(f.url)).map(f=>({label:str(f.label),format:str(f.format),url:httpsURL(f.url)}));
    if(!files.length)continue;
    ids.add(x.id);
    out.push({...x,files});
  }
  return out;
}
function search(records,query="",technique="",kind=""){
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter(x=>(!technique||x.technique===technique)&&(!kind||x.kind===kind)&&terms.every(t=>[x.title,x.technique,x.kind,x.specimen,x.description,x.attribution,x.licence,x.doi,...x.files.map(f=>f.format)].join(" ").toLowerCase().includes(t)));
}
function render(root){
  const doc=root.ownerDocument;
  const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
  const link=(label,url)=>{const a=make("a",label,"link");a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
  root.innerHTML='<div class="page-head"><div class="eyebrow">Research data repository</div><h1>SMLM Data Atlas</h1><p>Explore approved single-molecule localisation microscopy datasets, raw acquisitions, localisation tables and reconstructions.</p></div><section class="section" id="dataset-catalogue"><h2>Browse approved datasets</h2><div class="mg-data-feature"><div><h3>EPFL benchmark gallery</h3><p>Explore experimental and simulated datasets, calibration files and original source pages.</p></div><a class="button primary" href="?view=epfl">Browse 41 source pages →</a></div><div class="toolbar"><div class="search"><label for="dataset-search">Search datasets</label><input id="dataset-search" type="search" placeholder="Search specimen, technique, author or format"></div><div><label for="dataset-technique">Technique</label><br><select id="dataset-technique"><option value="">All techniques</option><option>STORM</option><option>PALM</option><option>DNA-PAINT</option><option>MINFLUX</option><option>Simulated</option></select></div><div><label for="dataset-kind">Data type</label><br><select id="dataset-kind"><option value="">All types</option><option value="experimental">Experimental</option><option value="simulated">Simulated</option></select></div><button id="dataset-clear" type="button">Clear filters</button></div><p class="status" id="dataset-status" role="status">Loading catalogue…</p><div id="dataset-results" class="grid two mg-approved-gallery"></div></section><section class="section" id="dataset-learning"><h2>Explore the science</h2><div class="grid two"><article class="card"><h3>Localisation microscopy</h3><p>Learn the principles behind PALM, STORM and localisation precision.</p><a class="link" href="?view=lab&id=43">Laboratory 43 →</a></article><article class="card"><h3>DNA-PAINT</h3><p>Explore transient binding and quantitative imaging.</p><a class="link" href="?view=lab&id=45">Laboratory 45 →</a></article><article class="card"><h3>MINFLUX and patterned localisation</h3><p>Explore position estimation using illumination patterns.</p><a class="link" href="?view=lab&id=48">Laboratory 48 →</a></article><article class="card"><h3>Uncertainty and resolution</h3><p>Understand the limitations of localisation-based measurements.</p><a class="link" href="?view=lab&id=67">Laboratory 67 →</a></article></div></section><section class="section" id="dataset-policy"><h2>Data access and reuse</h2><p>Files are stored in a managed Google Drive repository or linked from their original archival source. Only explicitly approved, publicly accessible datasets appear here. Each record includes attribution, licensing and provenance; access to a file does not itself grant reuse rights.</p><p>Browse the complete <a href="?view=epfl">EPFL SRM reference dataset index</a> with source links.</p><p>For additional open resources, visit the <a href="?view=resources">resources library</a>. To propose a dataset, <a href="https://github.com/kirtiprakash/Micrographia/issues/new" target="_blank" rel="noopener noreferrer">open a project issue</a>; do not include private or restricted files in a public issue.</p><p><a href="data/datasets.json">View public catalogue metadata (JSON)</a></p></section>';
  doc.title="SMLM Data Atlas | Micrographia";
  const q=doc.getElementById("dataset-search"),tech=doc.getElementById("dataset-technique"),kind=doc.getElementById("dataset-kind"),clear=doc.getElementById("dataset-clear"),status=doc.getElementById("dataset-status"),results=doc.getElementById("dataset-results");
  let records=[],ready=false,failed=false;
  function update(){
    results.replaceChildren();
    if(!ready){status.textContent=failed?"The catalogue could not be loaded. Please try again later.":"Loading catalogue…";return}
    const visible=search(records,q.value,tech.value,kind.value);
    status.textContent=visible.length+" of "+records.length+" published datasets";
    if(!visible.length){const p=make("p",records.length?"No datasets match these filters.":"No datasets have been published yet. As approved datasets are added, they will appear here.","notice");results.append(p);return}
    for(const x of visible){
      const card=make("article","","card mg-data-card");
      const preview=make("div","","mg-dataset-thumb");const safePreview=httpsURL(x.preview?.url);
      if(safePreview&&str(x.preview?.attribution)&&str(x.preview?.licence)){const img=make("img");img.src=safePreview;img.alt=x.preview.alt||x.title;img.loading="lazy";preview.append(img,make("small",x.preview.attribution+" · "+x.preview.licence,"mg-dataset-credit"));img.onerror=()=>preview.replaceChildren(make("span","Source preview unavailable","mg-dataset-symbol"))}
      else preview.append(make("span",x.technique,"mg-dataset-symbol"),make("small","No verified image preview","mg-dataset-credit"));
      card.append(preview);
      card.append(make("p",x.technique+" · "+x.kind,"eyebrow"),make("h3",x.title),make("p",x.description));
      const details=make("dl","","dataset-meta");
      for(const [label,value] of [["Specimen",x.specimen],["Attribution",x.attribution],["Licence",x.licence],["Acquisition",x.acquisition],["Provenance",x.provenance],["DOI",x.doi]]){
        if(str(value)){details.append(make("dt",label),make("dd",value))}
      }
      card.append(details);
      const links=make("ul","","dataset-files");
      for(const f of x.files){const li=make("li");li.append(link(f.label+" ("+f.format+") ↗",f.url));links.append(li)}
      card.append(links);results.append(card);
    }
  }
  q.addEventListener("input",update);tech.addEventListener("change",update);kind.addEventListener("change",update);clear.addEventListener("click",()=>{q.value="";tech.value="";kind.value="";update();q.focus()});
  fetch("data/datasets.json",{credentials:"same-origin"}).then(res=>{if(!res.ok)throw new Error("Catalogue unavailable");return res.json()}).then(data=>{records=publicRecords(data);ready=true;update()}).catch(()=>{failed=true;update()});
}
const api={publicRecords,search,render};
if(typeof module==="object"&&module.exports)module.exports=api;else scope.MG.dataAtlas=api;
})(typeof window!=="undefined"?window:globalThis);
