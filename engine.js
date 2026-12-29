'use strict';
function parse(text,length,kerf) {
  if(!Number.isInteger(length)||length<1||length>100000||!Number.isInteger(kerf)||kerf<0||kerf>100)
    throw Error('Use a stock length of 1–100000 and kerf of 0–100 mm.');
  const parts=[],seen=new Set();
  for(const [i,row] of text.trim().split(/\n/).entries()) {
    const [label,len,qty,...rest]=row.trim().split(/\s+/);
    if(!/^[A-Za-z0-9_-]{1,15}$/.test(label)||seen.has(label)||rest.length||
       !/^\d+$/.test(len)||!/^\d+$/.test(qty)||+len<1||+qty<1)
      throw Error('Check line '+(i+1)+'. Use unique labels and positive integer dimensions and counts.');
    if(+len+kerf>length) throw Error(label+' exceeds stock with kerf.');
    if(parts.length+Number(qty)>120) throw Error('Limit this job to 120 pieces.');
    seen.add(label);
    for(let j=1;j<=+qty;j++) parts.push({label,index:j,length:+len,size:+len+kerf});
  }
  return parts;
}

function pack(parts,length,firstFit) {
  const bins=[];
  for(const part of parts) {
    let b=firstFit?bins.find(b=>b.left>=part.size):bins[bins.length-1];
    if(!b||b.left<part.size) {
      b={left:length,parts:[]};
      bins.push(b);
    }
    b.left-=part.size;
    b.parts.push(part);
  }
  return bins;
}

function solve(text,length,kerf,limit=100000) {
  const parts=parse(text,length,kerf);
  const baseline=pack(parts,length,false).length;
  parts.sort((a,b)=>b.size-a.size);
  const demand=parts.reduce((s,p)=>s+p.size,0);
  let lower=Math.max(Math.ceil(demand/length),parts.filter(p=>p.size>length/2).length);
  let bins=pack(parts,length,true),visited=0,stopped=false;
  // Test fixed bin counts from the lower bound. Equal residual capacities
  // represent symmetric choices, even when their assigned labels differ.
  while(lower<bins.length) {
    const trial=Array.from({length:lower},()=>({left:length,parts:[]}));
    function search(i) {
      if(i===parts.length) return true;
      if(visited>=limit) {stopped=true; return false;}
      visited++;
      const seen=new Set(),p=parts[i];
      for(const bin of trial) {
        if(bin.left<p.size||seen.has(bin.left)) continue;
        seen.add(bin.left);
        bin.left-=p.size;
        bin.parts.push(p);
        if(search(i+1)) return true;
        bin.parts.pop();
        bin.left+=p.size;
        if(stopped||bin.left===length) break;
      }
      return false;
    }
    if(search(0)) {bins=trial;break;}
    if(stopped) break;
    lower++;
  }
  if(baseline<bins.length) bins=pack(parse(text,length,kerf),length,false);
  return {length,kerf,baseline,bins,lower,visited,optimal:bins.length===lower,
    count:parts.length,loss:kerf*parts.length,offcut:bins.length*length-demand,
    yieldRate:(demand-kerf*parts.length)/(bins.length*length)};
}
function checklist(r) {
  return r.bins.flatMap((bin,i)=>{
    let offset=0;
    return bin.parts.map(p=>{
      const start=offset;
      offset+=p.size;
      return {stock:i+1,label:p.label,index:p.index,start,length:p.length,end:start+p.length,remaining:r.length-offset};
    });
  });
}
if(typeof module!=='undefined') module.exports={parse,pack,solve,checklist};
