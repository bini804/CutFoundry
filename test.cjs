const test=require('node:test');
const assert=require('node:assert/strict');
const {parse,solve,checklist}=require('./engine');
const sample='Rail 1510 3\nLeg 1290 2\nBrace 1040 2\nShelf 840 3\nTie 570 4';
const tricky='A 6 1\nB 5 1\nC 3 1\nD 2 3';
test('kerf applies to last piece',()=>assert.throws(()=>parse('A 100 1',100,2)));
test('reject duplicate labels and bad counts',()=>{
  for(const t of ['A 2 1\nA 3 1','X 1 0','X 1 121','']) assert.throws(()=>parse(t,100,0));
});
test('exact search improves first fit',()=>{
  const r=solve(tricky,10,0);
  assert.equal(r.bins.length,2);
  assert.ok(r.visited>0&&r.optimal);
});
test('budget explicitly limits certificate',()=>assert.equal(solve(tricky,10,0,0).optimal,false));
test('sample savings and material balance',()=>{
  const r=solve(sample,2400,3);
  assert.equal(r.baseline-r.bins.length,2);
  assert.equal(r.offcut,368);
  assert.equal(r.loss,42);
  assert.equal(r.bins.length,6);
});
test('cut sheet conserves every physical piece and length',()=>{
  const r=solve(sample,2400,3);
  const sheet=checklist(r);
  assert.equal(new Set(sheet.map(x=>x.label+x.index)).size,14);
  for(const row of sheet) {
    assert.equal(row.start+row.length,row.end);
    assert.equal(row.end+3+row.remaining,2400);
    assert.ok(row.remaining>=0);
  }
});
test('exact solver matches independent enumeration',()=>{
  function best(parts,used=[]) {
    if(!parts.length) return used.length;
    const [p,...rest]=parts;
    let count=best(rest,used.concat(p));
    used.forEach((s,i)=>{
      if(s+p<=10) count=Math.min(count,best(rest,used.map((v,j)=>v+(i===j?p:0))));
    });
    return count;
  }
  for(let i=0;i<80;i++){
    const parts=Array.from({length:6},(_,k)=>1+Math.floor(i/Math.pow(3,k)%3)*2+k%3);
    const r=solve(parts.map((p,j)=>'P'+j+' '+p+' 1').join('\n'),10,0);
    assert.equal(r.bins.length,best(parts));
    assert.ok(r.optimal);
  }
});
test('browser worker protocol returns plans and errors',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const results=[];
  const ctx=vm.createContext({self:{postMessage:m=>results.push(m)},importScripts:f=>vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,f),'utf8'),ctx)});
  vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'worker.js'),'utf8'),ctx);
  for(const text of [sample,'']) ctx.self.onmessage({data:{text,length:2400,kerf:3}});
  assert.equal(results[0].result.bins.length,6);
  assert.ok(results[1].error);
});
