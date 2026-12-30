const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const window={}, context=vm.createContext({window,Math,document:{createElement:()=>({innerHTML:'',querySelectorAll:()=>[]})}});
vm.runInContext(fs.readFileSync('assets/curriculum.js','utf8'),context);
window.MG.sim={escape:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))};
vm.runInContext(fs.readFileSync('assets/handbook.js','utf8'),context);
const H=window.MG.handbook, root=()=>{const nodes={};return {innerHTML:'',querySelector:s=>nodes[s]??=( {value:s==='#hb-goal'?'0':'',innerHTML:'',querySelectorAll:()=>[]}),querySelectorAll:()=>[],prepend(x){this.child=x}}};
const book=root();H.book(book);assert.equal((book.innerHTML.match(/<li><span>/g)||[]).length,76);
for(const id of [4,31,43]){const p=root();H.chapter(p,id);assert.match(p.innerHTML,/Learning objectives/);assert.match(p.innerHTML,/role="math"/);assert.match(p.innerHTML,/CC BY 4.0/);assert.match(p.innerHTML,/Print \/ save PDF/);assert.match(p.innerHTML,new RegExp('view=lab&amp;id='+id));}
const atlas=root();H.visual(atlas);assert.equal((atlas.querySelector('#hb-plates').innerHTML.match(/<figure /g)||[]).length,4);
atlas.querySelector('#hb-image-type').value='Published simulation';atlas.querySelector('#hb-image-type').onchange();assert.equal((atlas.querySelector('#hb-plates').innerHTML.match(/<figure /g)||[]).length,2);
const select=root();H.selector(select);for(let i=0;i<6;i++){select.querySelector('#hb-goal').value=String(i);select.querySelector('#hb-goal').onchange();assert.match(select.querySelector('#hb-choice').innerHTML,/Candidate approaches/);}
const fault=root();H.troubleshooting(fault);fault.querySelector('#hb-fault').value='SMLM';fault.querySelector('#hb-fault').oninput();assert.match(fault.querySelector('#hb-faults').innerHTML,/SMLM false clusters/);
const home=root();H.home(home);assert.match(home.child.innerHTML,/Read the handbook/);
assert.equal(new Set(H.plates.map(p=>p.doi)).size,2);
console.log('PASS: 76 TOC entries, 3 chapters, 4 credited figures, 6 selector options, troubleshooting filter, homepage links.');
