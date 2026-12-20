'use strict';
require('../combat.js');
function duel(a,b,seed,left,right) {
  const sim=new BrawlSim(a,b,{cpu:[left,right],seed});
  let combo=0,supers=0,blocks=0,damage=0,hits=0,at=0;
  for(;at<12000 && sim.winner===null;at++) {
    for(const e of sim.step()) {
      if(e.type==='hit') {
        combo=Math.max(combo,e.combo);damage+=e.damage;hits++;
      }
      if(e.type==='special'&&e.super) supers++;
      if(e.type==='block') blocks++;
    }
  }
  return {winner:sim.winner,duration:at/60,clock:90-sim.time,combo,supers,blocks,damage,hits,finish:sim.finish};
}
function bench(left,right,runs) {
  let first=Array(8).fill(0),second=Array(8).fill(0),all=[];
  for(let seed=0;seed<runs;seed++) for(let a=0;a<8;a++) for(let b=0;b<8;b++) {
    const result=duel(a,b,(seed+199)*162121+a*876543+b*99999,left,right);
    first[a]+=result.winner===0?1:result.winner===2?0.5:0;
    second[b]+=result.winner===1?1:result.winner===2?0.5:0;
    all.push(result);
  }
  const average=x=>+(all.reduce((p,c)=>p+(typeof x==='function'?x(c):c[x]),0)/all.length).toFixed(2);
  const rates=first.map((n,i)=>Math.round((n+second[i])/(runs*16)*100));
  console.log('CPU',left,'vs',right,'#',all.length,'side1 %',average(d=>d.winner===0?100:0),'roster %',rates,
    'seconds',average('duration'),'clock',average('clock'),'combo',average('combo'),
    'supers',average('supers'),'blocks',average('blocks'),'hits',average('hits'),
    'time %',average(r=>r.finish==='TIME'?100:0),'draw %',average(r=>r.winner===2?100:0));
}
for(const [a,b] of [[1,1],[2,2],[3,3],[1,2],[2,3],[1,3]]) bench(a,b,+process.argv[2]||4);
