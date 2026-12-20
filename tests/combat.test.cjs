/* Run with node --test tests/combat.test.cjs */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../combat.js');
const local=(a=0,b=1,opts={})=>new BrawlSim(a,b,{cpu:[0,0],...opts});
const near=(a,b,opts={})=>{
  const sim=local(a,b,opts);
  sim.fighters[0].x=665;sim.fighters[1].x=935;
  return sim;
};
function run(sim,frames,input=()=>[]) {
  const events=[];
  for(let i=0;i<frames;i++) events.push(...sim.step(...input(i)));
  return events;
}
const count=(events,type)=>events.filter(e=>e.type===type).length;
test('clock, timeout decision and double timeout draw',()=>{
  const sim=local(3,0,{time:2});
  run(sim,59);assert.equal(sim.time,2);
  sim.step();assert.equal(sim.time,1);
  assert.equal(sim.winner,null);
  const events=run(sim,60);
  assert.equal(count(events,'ko'),1);
  assert.equal(sim.time,0);assert.equal(sim.winner,2);assert.equal(sim.finish,'TIME');
  run(sim,48);assert.deepEqual(sim.fighters.map(f=>f.pose),['down','down']);
  const lead=local(2,5,{time:1});lead.fighters[1].hp=999;
  run(lead,110);assert.equal(lead.winner,0);assert.equal(lead.fighters[0].pose,'win');
});
test('same-frame trades can cause a double knockout',()=>{
  const sim=near(0,0);
  sim.fighters.forEach(f=>f.hp=1);
  const events=run(sim,170,i=>[{light:!i},{light:!i}]);
  assert.equal(sim.winner,2);assert.equal(sim.finish,'KO');
  assert.deepEqual(sim.fighters.map(f=>f.hp),[0,0]);
  assert.deepEqual(sim.fighters.map(f=>f.pose),['down','down']);
  assert.equal(count(events,'hit'),2);assert.equal(count(events,'ko'),1);
});
test('dash is double-tap only, jump has a natural apex and landing',()=>{
  const sim=local();
  const ev=run(sim,17,i=>[{right:i!==2}]);
  assert.equal(count(ev,'dash'),1);assert.ok(sim.fighters[0].x>670);
  const jumps=run(sim,19,i=>[{up:i===0}]);
  assert.equal(count(jumps,'jump'),1);assert.ok(sim.fighters[0].y<520);
  const land=run(sim,25);
  assert.equal(count(land,'land'),1);assert.equal(sim.fighters[0].y,795);
});
test('guarded mids, low sweeps, overheads and guard chip',()=>{
  const strike=(id,button,hold)=>{
    const sim=near(id,0);
    const events=run(sim,100,i=>[i?{}:button,hold]);
    return [count(events,'hit'),count(events,'block'),count(events,'down')];
  };
  assert.deepEqual(strike(2,{heavy:true},{guard:true}),[0,1,0]);
  assert.deepEqual(strike(2,{heavy:true},{right:true}),[0,1,0]);
  assert.deepEqual(strike(2,{heavy:true,down:true},{guard:true}),[1,0,1]);
  assert.deepEqual(strike(2,{heavy:true,down:true},{guard:true,down:true}),[0,1,0]);
  assert.deepEqual(strike(1,{special:true},{guard:true,down:true}),[1,0,1]);
  assert.deepEqual(strike(1,{special:true},{guard:true}),[0,1,0]);
  assert.deepEqual(strike(7,{special:true},{guard:true}),[1,0,1]);
  assert.deepEqual(strike(7,{special:true},{guard:true,down:true}),[0,1,0]);
  const sim=near(3,0);sim.fighters[1].hp=1;
  run(sim,80,i=>[{special:!i},{guard:true}]);
  assert.equal(sim.fighters[1].hp,1);assert.equal(sim.winner,null);
});
test('hitstop freezes actors but preserves attack edges and combo cancels',()=>{
  for(let id=0;id<8;id++) {
    const sim=near(id,0);
    const keys=['light','light','heavy','special'];
    let input={[keys.shift()]:true};const contacts=[];
    for(let t=0;t<170;t++) {
      const f=sim.fighters[0],before=[sim.frame,f.frame,f.age,f.x];
      const frozen=sim.freeze>0;
      const events=sim.step(input); input={};
      if(frozen) assert.deepEqual([sim.frame,f.frame,f.age,f.x],before);
      for(const h of events) if(h.type==='hit') {
        contacts.push(h);
        if(keys.length) input={[keys.shift()]:true};
      }
    }
    const first=contacts.slice(0,4);
    assert.deepEqual(first.map(h=>h.move),['light','light','heavy','special'],'fighter '+id);
    assert.deepEqual(first.map(h=>h.combo),[1,2,3,4],'fighter '+id);
    assert.equal(sim.fighters[0].hp,1000);
  }
});
test('regular and enhanced specials work for all eight fighters',()=>{
  for(let id=0;id<8;id++) {
    let previous=0;
    for(const full of [false,true]) {
      const sim=near(id,1,{meter:[full?3:2.5,0]});
      const events=run(sim,200,i=>[{special:!i}]);
      assert.equal(count(events,'special'),1);
      assert.equal(events.find(e=>e.type==='special').super,full);
      assert.equal(count(events,'down'),1);
      const hits=events.filter(e=>e.type==='hit');
      assert.ok(hits.length>0 && hits.every(e=>e.super===full));
      if(full) assert.equal(sim.fighters[0].meter,0);
      const damage=1000-sim.fighters[1].hp;
      assert.ok(damage>previous,'fighter '+id);previous=damage;
      if([3,6,7].includes(id)) assert.ok(count(events,'shot')>=1);
    }
  }
});
test('anti-air, projectile collisions, armor, counter and jumping sweep evasion',()=>{
  const same=local(3,3);
  assert.equal(count(run(same,70,i=>[{special:!i},{special:!i}]),'clash'),1);
  assert.ok(same.fighters.every(f=>f.hp===1000));
  const armor=near(2,5);
  const e=run(armor,80,i=>[{special:!i},{light:!i}]);
  assert.ok(e.some(x=>x.type==='hit'&&x.armor));assert.ok(e.some(x=>x.type==='hit'&&x.side===0));
  const counter=near(5,2);
  assert.ok(run(counter,40,i=>[{light:!i},{heavy:!i}]).some(x=>x.type==='hit'&&x.counter));
  const jump=near(4,5);
  const aerial=run(jump,70,i=>[{up:!i,heavy:i===15},{down:true,heavy:i===5}]);
  assert.ok(aerial.some(x=>x.move==='dive'&&x.type==='hit'));assert.equal(jump.fighters[0].hp,1000);
  const upper=near(4,2);
  assert.ok(run(upper,80,i=>[{up:!i},{special:!i}]).some(x=>x.type==='hit'&&x.side===1));
});
test('a seed and same controls produce identical events',()=>{
  const left=new BrawlSim(0,7,{cpu:[2,2],seed:777});
  const right=new BrawlSim(0,7,{cpu:[2,2],seed:777});
  for(let i=0;i<2400;i++) assert.deepEqual(left.step(),right.step());
  assert.deepEqual(left.fighters,right.fighters);
});
test('all 192 ordered bot matchups finish with finite, bounded state',()=>{
  let total=0;
  const poses=new Set(['idle','step','crouch','jump','light','heavy','kick','special','guard','hurt','down','win']);
  for(let level=1;level<=3;level++)for(let a=0;a<8;a++)for(let b=0;b<8;b++) {
    const sim=new BrawlSim(a,b,{cpu:[level,level],seed:level*483+849*a+6398*b});
    let steps=0,finishes=0;
    while(sim.winner===null&&steps++<12200) {
      for(const e of sim.step()) {
        assert.ok(Number.isFinite(e.x)&&Number.isFinite(e.y));
        if(e.type==='ko') finishes++;
      }
      for(const f of sim.fighters) {
        assert.ok(poses.has(f.pose));
        assert.ok(f.x>=125-1e-6&&f.x<=1475+1e-6&&f.y>0&&f.y<=795);
        assert.ok(f.hp>=0&&f.hp<=1000&&f.meter>=0&&f.meter<=3);
        assert.ok(f.duration===0||f.age<f.duration, f.pose+' age '+f.age+' duration '+f.duration);
      }
    }
    assert.equal(finishes,1);
    assert.ok([0,1,2].includes(sim.winner));
    run(sim,120);
    for(const f of sim.fighters) {
      assert.equal(f.y,795);
      assert.equal(f.pose,f.side===sim.winner?'win':'down');
    }
    total++;
  }
  assert.equal(total,192);
});
