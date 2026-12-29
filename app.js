'use strict';
const el=id=>document.getElementById(id);
const palette=['#86d4c4','#ffa77d','#adbef3','#eec1db','#d1df8b','#fcdb80'];
let worker,plan,rows,checked=new Set();
function invalidate(){
  if(worker) worker.terminate(); worker=null;
  el('save').disabled=true;
  el('notice').textContent='Inputs changed. Replan before cutting.';
  el("sheet").querySelectorAll("input").forEach(box=>box.disabled=true);
}
function run(){
  invalidate();
  el('notice').textContent='Searching arrangements…';
  const task=worker=new Worker('worker.js');
  task.onerror=()=>{el('notice').textContent='Start the local server to enable the solver.';};
  task.onmessage=({data})=>{
    if(task!==worker) return;
    task.terminate();
    if(data.error){el('notice').textContent=data.error+' Previous layout is stale.';return;}
    plan=data.result;
    rows=checklist(plan);
    checked.clear();
    draw();
    el('notice').textContent='Ready · '+plan.count+' pieces';
    el('save').disabled=false;
  
  };
  task.postMessage({text:el('data').value,length:+el('length').value,kerf:+el('kerf').value});
}
function inspect(i) {
  const r=rows[i];
  el('selection').textContent='Bar '+r.stock+' / '+r.label+' #'+r.index+'　·　'+r.start+'–'+r.end+' mm　·　'+r.remaining+' mm left after kerf';
}
function update(){
  el('progress').textContent=checked.size+' / '+rows.length+' done';
}
function draw(){
  const names=[...new Set(rows.map(r=>r.label))];
  const color=name=>palette[names.indexOf(name)%palette.length];
  el('proof').textContent=plan.optimal?'Minimum proven':'Best found · lower bound '+plan.lower;
  el('result').innerHTML='<strong>'+plan.bins.length+' bars　·　'+(plan.yieldRate*100).toFixed(1)+'% yield</strong><p>'+
    (plan.baseline-plan.bins.length)+' saved vs input order　 /　 '+plan.offcut+' mm offcuts　 /　 '+plan.loss+' mm kerf</p>';
  el('legend').innerHTML=names.map(name=>'<span><i style="background:'+color(name)+'"></i>'+name+'</span>').join('')+'<span>▧ Offcut</span>';
  let i=0;
  el('bars').innerHTML=plan.bins.map((b,k)=>'<div class="strip"><b>#'+(k+1)+'</b><div>'+
    b.parts.map(p=>'<button data-i="'+(i++)+'" title="'+p.label+' #'+p.index+'" style="background:'+color(p.label)+
    ';width:'+100*p.size/plan.length+'%">'+p.length+'</button>').join('')+'</div></div>').join('');
  el('sheet').innerHTML='<table><tr><th>Done</th><th>Bar</th><th>Piece</th><th>Start</th><th>End</th><th>Length</th><th>Left</th></tr>'+
    rows.map((r,k)=>'<tr><td><input type="checkbox" aria-label="Complete '+r.label+' '+r.index+'" data-i="'+k+'"></td><td>'+r.stock+
      '</td><td>'+r.label+' #'+r.index+'</td><td>'+r.start+'</td><td>'+r.end+'</td><td>'+r.length+'</td><td>'+r.remaining+'</td></tr>').join('')+'</table>';
  inspect(0);
  update();
}
el('bars').onclick=e=>{if(e.target.dataset.i!==undefined) inspect(+e.target.dataset.i);};
el('sheet').onchange=e=>{
  const i=+e.target.dataset.i;
  if(e.target.checked) checked.add(i);else checked.delete(i);
  e.target.closest('tr').classList.toggle('done',e.target.checked);
  inspect(i);
  update();
};
el('save').onclick=()=>{
  const csv=['bar,label,piece,start_mm,length_mm,end_mm,remaining_mm,kerf_mm,done',...rows.map((r,i)=>
    [r.stock,'part_'+r.label,r.index,r.start,r.length,r.end,r.remaining,plan.kerf,checked.has(i)].join(','))].join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='cuts.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
for(const id of ['length','kerf','data']) el(id).oninput=invalidate;
el('go').onclick=run;
el('sample').onclick=()=>{
  el('length').value=2400;
  el('kerf').value=3;
  el('data').value='Rail 1510 3\nLeg 1290 2\nBrace 1040 2\nShelf 840 3\nTie 570 4';
  run();
};
el('sample').click();
