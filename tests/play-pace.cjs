require('../combat.js');
for(const [name,style] of Object.entries({
  idle:()=>({}), guard:()=>({guard:true}),
  light:(t,forward)=>({[forward]:true,light:true}),
  heavy:(t,forward)=>({[forward]:true,heavy:t%25===0}),
  special:(t,forward)=>({[forward]:true,special:t%30===0}),
  random:(t,forward)=>({[forward]:true,light:t%41===0,heavy:t%24===0,special:t%65===0,guard:t%70>58,up:t%131===0})
})) for(let level=1;level<=3;level++){
 let wins=0,duration=0,dmg=0,meter=0,min=1e9,count=0;
 for(let i=0;i<64;i++) {
  const sim=new BrawlSim(i%8,Math.floor(i/8),{cpu:[0,level],seed:301+i*59381});
  let t=0;
  for(;t<12000&&sim.winner===null;t++) sim.step(style(t,sim.fighters[0].dir===1?'right':'left'));
  wins+=sim.winner===0?1:0;duration+=t/60;dmg+=1000-sim.fighters[1].hp;min=Math.min(min,t/60);
  count++;
 }
 console.log(name,level,'seconds',Math.round(duration/count),'min',Math.round(min*10)/10,'wins',Math.round(wins/count*100),'damage',Math.round(dmg/count));
}
