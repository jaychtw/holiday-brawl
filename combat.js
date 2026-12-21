/* Holiday Brawl • deterministic 60 Hz duel simulation.
   new BrawlSim(leftId, rightId, { cpu: [0,2], seed, time:90, meter:[0,0] })
   step(leftButtons, rightButtons) takes held inputs and returns this tick's events.
   No dependencies on browser APIs, graphics, time sources or audio. */
(function(root) {
  "use strict";
  const GROUND=795, LEFT=125, RIGHT=1475, GRAVITY=1.55;
  const EMPTY=Object.freeze({});
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  // Power, speed and reach are also the ratings on the select screen.
  const roster=[
    [5,2,4],[4,4,3],[5,1,5],[3,4,4],
    [3,3,5],[3,5,2],[3,3,4],[4,2,5]
  ].map(([power,speed,reach],i)=>({
    power,speed,reach,walk:7.4+1.18*speed,
    body:[107,89,112,94,96,89,91,94][i],
    height:[500,445,536,492,492,453,455,505][i],
    lag:Math.floor((6-speed)/2)
  }));
  function fighter(side,id,meter) {
    return {
      side,id,stats:roster[id],x:side?1125:475,y:GROUND,vx:0,vy:0,dir:side?-1:1,
      hp:1000,meter:clamp(meter||0,0,3),combo:0,comboTime:0,invuln:0,
      state:'idle',frame:0,pose:'idle',age:0,duration:0,phase:'',move:'',super:false,
      low:false,guarding:false,knock:false,stun:0,chain:0,action:null,
      last:{},input:{},queue:[],jumpBuffer:0,dashBuffer:0,dashDir:0,tap:0,tapClock:0,
      brain:{next:0,hold:{},recovering:false}
    };
  }

  // Each move has a startup, one or more hit windows and a recovery.
  // Distances are measured from the attacker's center to the nearest hurtbox edge.
  function attackData(f,key,link) {
    const {power:p,reach:r,lag}=f.stats;
    const air=f.y<GROUND || f.vy<0;
    const a={key,pose:key,link,start:5+lag,hits:1,gap:6,window:4,recovery:10,
      reach:188+18*r,alt:294,radius:60,kind:'mid',damage:39+5*p,stun:19,push:48,drive:37,
      heavy:false,special:false,super:false,launch:0,air,connected:false,
      done:0,beat:0,armor:0};
    if(air) {
      const hard=key==='heavy';
      Object.assign(a,{key:hard?'dive':'air',pose:hard?'heavy':'kick',start:hard?7+lag:4,
        window:hard?9:8,reach:217+16*r,alt:hard?148:116,radius:100,
        damage:(hard?75:48)+5*p,stun:hard?22:16,kind:'overhead',drive:0,push:69,
        heavy:hard,recovery:10});
    } else if(key==='light' || key==='low') {
      if(key==='low') Object.assign(a,{pose:'kick',alt:104,kind:'low',reach:194+17*r,stun:18,drive:26});
      else if(link===2) Object.assign(a,{pose:'kick',alt:266,reach:211+17*r,drive:46});
      if(link===2) a.recovery+=5;
    } else if(key==='heavy') {
      Object.assign(a,{start:9+lag,window:5,recovery:18,reach:228+18*r,damage:80+8*p,
        alt:269,radius:88,push:103,heavy:true,drive:77,stun:26});
    } else if(key==='sweep') {
      Object.assign(a,{pose:'kick',start:11+lag,window:5,recovery:21,reach:235+16*r,
        alt:79,radius:75,damage:68+7*p,kind:'low',push:133,drive:70,heavy:true,launch:12});
    } else {
      const s=f.meter>=3;
      Object.assign(a,{start:s?8:12,window:5,recovery:21,
        damage:s?250+16*p:114+10*p,alt:244,radius:116,push:173,
        heavy:true,special:true,super:s,launch:s?24:15,stun:25});
      switch(f.id) {
        case 0: // Merry Burst: a string of advancing punches.
          Object.assign(a,{hits:s?5:3,gap:6,drive:s?510:342,reach:280,start:s?7:10,
            launch:s?25:18,damage:s?358:181});
          break;
        case 1: // Leap over a low guard. Give the bat a wide downward arc.
          Object.assign(a,{hits:s?2:1,gap:7,start:s?13:15,drive:s?545:405,
            reach:261,kind:'overhead',alt:134,radius:147,window:7,leap:20,damage:s?330:170});
          break;
        case 2: // Absorb one blow, then launch. Committal on whiff.
          Object.assign(a,{armor:s?2:1,start:s?10:16,drive:s?303:165,reach:341,
            launch:s?30:27,damage:s?365:186,alt:295,radius:191,recovery:27});
          break;
        case 3: // Fast, straight ice bolts.
          Object.assign(a,{projectile:true,hits:s?3:1,gap:7,drive:0,
            speed:s?27:22,alt:169,radius:s?66:53,recovery:25,damage:s?273:113});
          break;
        case 4: // Advancing thrusts. The long reach compensates for slower startup.
          Object.assign(a,{hits:s?4:2,gap:7,reach:365,drive:s?326:208,start:s?8:11,
            alt:250,damage:s?327:164});
          break;
        case 5: // A fast, punishable lunge.
          Object.assign(a,{start:s?5:7,window:8,gap:8,hits:s?3:1,drive:s?555:429,
            reach:224,damage:s?285:127,launch:15,recovery:26});
          break;
        case 6: // A rising spell that curves back toward the ground.
          Object.assign(a,{projectile:true,hits:s?3:1,gap:8,start:s?8:14,
            drive:0,speed:s?19:16,alt:205,radius:73,recovery:27,damage:s?259:106});
          break;
        case 7: // A low traveling wall of ice.
          Object.assign(a,{projectile:true,hits:s?2:1,gap:9,start:s?10:15,kind:'low',
            drive:0,speed:s?23:18,alt:83,radius:82,recovery:28,damage:s?277:119});
          break;
      }
    }
    a.last=a.start+(a.hits-1)*a.gap;
    a.end=a.last+a.window;
    a.total=a.end+a.recovery;
    return a;
  }

  function state(f,name) {
    f.state=name; f.frame=0; f.age=0; f.phase=''; f.move=''; f.super=false; f.action=null;
  }
  function pose(f,name,duration=0) {
    if(f.pose!==name || f.duration!==duration) f.age=0;
    f.pose=name; f.duration=duration;
  }
  function grounded(f) {return f.y>=GROUND;}
  function canAct(f) {
    return ['idle','step','jump','guard','crouch'].includes(f.state);
  }
  function release(f) {
    state(f,grounded(f)?'idle':'jump');
    pose(f,grounded(f)?'idle':'jump');
    f.low=f.knock=false;
  }

  // Easy and Normal share Taiwan Brawl's timing (60 ticks per second).
  // Only CPU decisions change. Hard keeps its original ranged special odds.
  const cpuPace=[
    {opening:36,rest:13,jitter:12,notice:15,think:22,thinkJitter:16,
      confirm:.04,defend:.22,guardBreak:.12,farSuper:.18,farSpecial:.16,nearSuper:.14,nearSpecial:.12},
    {opening:26,rest:9,jitter:13,notice:9,think:16,thinkJitter:11,
      confirm:.22,defend:.42,guardBreak:.32,farSuper:.34,farSpecial:.23,nearSuper:.28,nearSpecial:.17},
    {opening:0,rest:0,jitter:0,notice:0,think:7,thinkJitter:5,
      confirm:.74,defend:.72,guardBreak:.8,farSuper:.78,farSpecial:.33,nearSuper:.66,nearSpecial:.14}
  ];

  class BrawlSim {
    constructor(id0=0,id1=1,opts={}) {
      const meter=opts.meter||[0,0];
      this.fighters=[fighter(0,id0,meter[0]),fighter(1,id1,meter[1])];
      this.cpu=opts.cpu?opts.cpu.slice():[0,2]; this.seed=(opts.seed??31337)>>>0;
      this.winner=null;this.finish='';this.frame=0;this.freeze=0;
      this.remaining=Math.round((opts.time??90)*60);this.time=Math.ceil(this.remaining/60);
      this.shots=[];this.events=[];this.endFrame=0;
    }
    random() {
      this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
      return this.seed/4294967296;
    }
    event(type,f,extra) {
      this.events.push({type,id:f.id,side:f.side,x:f.x,y:f.y,dir:f.dir,super:f.super,...extra});
    }
    step(p0,p1) {
      this.events=[];
      if(this.winner===null) {
        for(const f of this.fighters) {
          const level=this.cpu[f.side]||0;
          if(level && this.freeze) continue;
          this.read(f,level?this.bot(f,level):((f.side?p1:p0)||EMPTY));
        }
      }
      if(this.freeze>0) {this.freeze--;return this.events;}
      if(this.winner!==null) {this.settle();return this.events;}
      this.frame++;
      // Determine both facings and movement intentions before advancing either body.
      for(const f of this.fighters) {
        f.frame++;f.age++;
        if(f.invuln) f.invuln--;
        if(f.comboTime && !--f.comboTime) f.combo=0;
        if(f.state==='attack' && f.frame>=f.action.total) release(f);
        if(f.state==='dash' && f.frame>=12) release(f);
        if(f.state==='block' && f.frame>=f.stun) release(f);
        if(f.state==='hurt' && !f.knock && f.frame>=f.stun && grounded(f)) release(f);
        if(f.state==='down' && f.frame>=f.stun) {release(f);f.invuln=7;}
        if(canAct(f)) {
          const diff=this.fighters[1-f.side].x-f.x;
          if(Math.abs(diff)>8) f.dir=Math.sign(diff);
          f.chain=0;
        }
      }
      for(const f of this.fighters) this.update(f);
      this.space();
      this.projectiles();
      this.contacts();
      this.time=Math.max(0,Math.ceil(--this.remaining/60));
      const [a,b]=this.fighters;
      if(!a.hp || !b.hp || !this.time) {
        this.winner=a.hp===b.hp?2:(a.hp>b.hp?0:1);
        this.finish=!a.hp||!b.hp?'KO':'TIME';
        this.event('ko',this.fighters[this.winner===2?0:this.winner],{winner:this.winner,finish:this.finish});
        this.freeze=this.finish==='KO'?18:7;
        this.shots=[];
      }
      return this.events;
    }
    // Input edges survive hitstop. Directional taps and attack buffers expire in game frames.
    read(f,b) {
      const old=f.last;
      const h=+!!b.right-+!!b.left;
      if(h && (h===1?!old.right:!old.left)) {
        if(f.tap===h && f.tapClock>0) {
          f.dashDir=h;f.dashBuffer=6;f.tapClock=0;f.tap=0;
        } else {f.tap=h;f.tapClock=13;}
      }
      if(b.up && !old.up) f.jumpBuffer=7;
      for(const key of ['special','heavy','light']) {
        if(b[key]&&!old[key]) {
          const move=b.down && key!=='special'?(key==='light'?'low':'sweep'):key;
          f.queue.push({move,ttl:10});
          if(f.queue.length>2) f.queue.shift();
          break;
        }
      }
      f.input={h,up:!!b.up,down:!!b.down,guard:!!b.guard,light:!!b.light};
      f.last={...b};
    }
    update(f) {
      const b=f.input, groundedNow=grounded(f);
      f.guarding=false;
      const queued=f.queue[0];
      const chase=b.h===f.dir && Math.abs(this.fighters[1-f.side].x-f.x)>280+f.stats.reach*18;
      const key=queued?queued.move:(b.light&&!chase?(b.down?'low':'light'):'');
      const act=f.action;
      // A confirmed jab may link to one more jab, a heavy, or a special.
      // Only a special can cancel a confirmed heavy. A whiff must recover.
      const chain=act && act.connected && f.frame>=act.start+2 && f.frame<=act.last+10 &&
        ((act.key==='light'||act.key==='low')?
          (key==='heavy'||key==='sweep'||key==='special'||(act.link<2 && f.frame>=act.start+5)):
          (act.key==='heavy'&&key==='special'));
      const free=canAct(f);
      const dashCancel=f.state==='dash'&&f.frame>=4;
      if((free||dashCancel) && groundedNow && f.jumpBuffer && !b.guard) {
        state(f,'jump');pose(f,'jump');f.jumpBuffer=f.dashBuffer=0;f.low=false;
        f.vx=(b.h||0)*(f.stats.walk+5.2);f.vy=-29.3;
        this.event('jump',f);
      }
      if(key && (free||dashCancel||chain) && !(key==='special' && (f.y<GROUND||f.vy<0)) &&
          !(b.guard && !queued)) {
        if(queued) f.queue.shift();
        this.beginAttack(f,key,chain?act.link+1:1);
      } else if(f.dashBuffer && grounded(f) && !f.vy && free && !b.guard) {
        state(f,'dash');pose(f,'step',12);f.dashBuffer=0;
        f.vx=f.dashDir*(f.dashDir===f.dir?27:22);f.low=false;
        this.event('dash',f,{dir:f.dashDir});
      }
      if(f.state==='attack') this.attack(f);
      else if(f.state==='dash') f.vx*=0.926;
      else if(f.state==='jump') f.vx=0.888*f.vx+0.112*b.h*(f.stats.walk+5.2);
      else if(f.state==='hurt'||f.state==='block'||f.state==='down') {
        f.vx*=grounded(f)?0.84:0.952;
      } else {
        f.low=b.down;
        f.guarding=b.guard || b.h===-f.dir;
        const next=b.guard?'guard':b.down?'crouch':b.h?'step':'idle';
        if(f.state!==next) state(f,next);
        pose(f,b.down?'crouch':next);
        f.vx=b.guard||b.down?0:b.h*f.stats.walk*(b.h===f.dir?1:0.76);
      }
      this.moveBody(f);
      for(const o of f.queue) o.ttl--;
      while(f.queue.length && f.queue[0].ttl<=0) f.queue.shift();
      if(f.jumpBuffer) f.jumpBuffer--;
      if(f.dashBuffer) f.dashBuffer--;
      if(f.tapClock) f.tapClock--;
    }
    beginAttack(f,key,link) {
      const a=attackData(f,key,link);
      state(f,'attack');f.action=a;f.move=a.key;f.super=a.super;
      f.low=a.key==='low'||a.key==='sweep';f.dashBuffer=0;
      if(!a.air) f.vx=0;
      if(a.leap) f.vy=-a.leap;
      if(a.super) {
        f.meter=0;
        f.invuln=Math.max(f.invuln,a.start+2);
        this.freeze=Math.max(this.freeze,12);
      }
      if(a.special) this.event('special',f,{move:f.move,heavy:true});
    }
    attack(f) {
      const a=f.action,t=f.frame;
      f.phase=t<a.start?'windup':t<a.end?'active':'recovery';
      if(t<a.start) pose(f,a.air||a.leap?'jump':f.low?'crouch':'guard',a.start);
      else if(t<a.total-5) pose(f,a.pose,a.total-5-a.start);
      else pose(f,a.air?'jump':f.low?'crouch':'guard',5);
      if(!a.air) {
        // Smooth forward commitments. The early frames stay readable as a windup.
        const from=a.leap?0:Math.max(0,a.start-(a.special?6:4));
        const to=a.end-1;
        const u=clamp((t-from)/(to-from),0,1),v=clamp((t+1-from)/(to-from),0,1);
        f.vx=f.dir*a.drive*(v*v*(3-2*v)-u*u*(3-2*u));
      }
      if(t>=a.start && t<=a.last && (t-a.start)%a.gap===0) {
        a.beat=1+(t-a.start)/a.gap;
        if(a.projectile) {
          const shot={
            id:f.id,side:f.side,x:f.x+f.dir*150,y:f.y-a.alt,dir:f.dir,
            vx:f.dir*a.speed,vy:f.id===6?-10:0,r:a.radius,age:0,super:a.super,
            beat:a.beat,data:a
          };
          this.shots.push(shot);
          this.event('shot',f,{x:shot.x,y:shot.y,move:a.key,heavy:true});
        } else {
          this.event('swing',f,{x:f.x+f.dir*a.reach*0.76,y:f.y-a.alt,
            move:a.key,heavy:a.heavy,beat:a.beat});
        }
      }
    }
    moveBody(f) {
      f.x=clamp(f.x+f.vx,LEFT,RIGHT);
      if(!grounded(f)||f.vy<0) {
        f.y+=f.vy; f.vy+=GRAVITY;
        if(f.y>=GROUND) {
          f.y=GROUND; f.vy=0;
          if(f.knock) this.fall(f);
          else if(f.state==='jump' || f.action?.air) {
            release(f);this.event('land',f);
          } else if(f.action?.leap) this.event('land',f);
        }
      }
    }
    space() {
      let [l,r]=this.fighters;
      if(l.x>r.x) [l,r]=[r,l];
      const overlap=(l.stats.body+r.stats.body)*clamp((195-Math.abs(l.y-r.y))/94,0,1)-(r.x-l.x);
      if(overlap>0 && l.state!=='down' && r.state!=='down') {
        const left=clamp(overlap/2,Math.max(0,overlap-(RIGHT-r.x)),Math.min(overlap,l.x-LEFT));
        l.x-=left;r.x+=overlap-left;
      }
    }
    projectiles() {
      for(const p of this.shots) {
        p.age++; p.x+=p.vx;p.y+=p.vy;
        if(p.id===6) {
          p.vy+=0.37;
          if(p.y>GROUND-p.r) {p.y=GROUND-p.r;p.vy=0;}
        }
        if(p.x<-p.r || p.x>1600+p.r || p.age>102) p.dead=true;
      }
      for(let i=0;i<this.shots.length;i++) {
        const a=this.shots[i]; if(a.dead) continue;
        for(let j=i+1;j<this.shots.length;j++) {
          const b=this.shots[j];
          if(a.side===b.side || b.dead || Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r) continue;
          a.dead=!a.super||b.super;b.dead=!b.super||a.super;
          this.event('clash',a,{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
          this.freeze=Math.max(this.freeze,3);
          if(a.dead) break;
        }
      }
    }
    contacts() {
      // Collect both contacts from one snapshot so equal-frame trades are symmetric.
      const pending=[];
      for(const src of this.fighters) {
        const dst=this.fighters[1-src.side];
        if(dst.invuln || dst.state==='down' || dst.knock) continue;
        const at=src.action;
        const top=dst.y-dst.stats.height*(dst.low?0.66:1);
        // Tucked legs at the apex clear ordinary punches. Uppercuts still connect.
        const bottom=dst.y-96*clamp((GROUND-dst.y-130)/115,0,1);
        const x=dst.x-src.x,span=x*src.dir;
        let contact=null;
        if(at && !at.projectile && at.beat && at.beat>at.done &&
            src.frame-at.start-(at.beat-1)*at.gap<at.window &&
            span>=-30 && span<=at.reach+dst.stats.body &&
            src.y-at.alt+at.radius>=top && src.y-at.alt-at.radius<=bottom) {
          at.done=at.beat;
          contact={a:at,beat:at.beat,x:dst.x-src.dir*dst.stats.body*0.78,
            y:clamp(src.y-at.alt,top+12,dst.y-12),dir:src.dir};
        }
        if(!contact) for(const p of this.shots) {
          if(!p.dead && p.side===src.side && Math.abs(p.x-dst.x)<=p.r+dst.stats.body &&
              p.y+p.r>=top && p.y-p.r<=bottom) {
            p.dead=true;
            contact={a:p.data,beat:p.beat,x:p.x+p.dir*p.r*0.7,y:p.y,dir:p.dir};
            break;
          }
        }
        if(!contact) continue;
        const a=contact.a;
        const low=dst.state==='block'?dst.input.down:dst.low;
        const guard=grounded(dst)&&(dst.guarding||dst.state==='block') &&
          (a.kind==='mid'||(a.kind==='low'?low:!low));
        const armor=!guard && dst.action?.armor>0 && dst.phase==='windup' && !a.super;
        const counter=!armor && !guard && dst.phase==='windup';
        pending.push({...contact,src,dst,guard,armor,counter,low});
      }
      for(const hit of pending) this.strike(hit);
      this.shots=this.shots.filter(p=>!p.dead);
    }
    charge(f,amount) {
      if(f.meter>=3) return;
      f.meter=Math.min(3,f.meter+amount);
      if(f.meter===3) this.event('full',f);
    }
    strike({src,dst,a,beat,x,y,dir,guard,armor,counter,low}) {
      const last=beat===a.hits;
      const scaled=Math.max(0.54,1-0.082*dst.chain+0.059*Math.min(dst.chain,beat-1));
      const base=Math.round(0.79*a.damage/a.hits*(a.hits>1?(last?1.28:1-0.28/(a.hits-1)):1));
      const damage=guard?Math.min(dst.hp-1,Math.round(base*(a.special?0.15:0))):
        Math.round(base*(counter?1.16:1)*scaled*(armor?0.42:1));
      dst.hp=Math.max(0,dst.hp-damage);
      if(!a.super) this.charge(src,guard?0.09:damage*0.0046);
      this.charge(dst,guard?0.065:damage*0.0033);
      if(guard) {
        state(dst,'block');dst.low=low;dst.stun=last?(a.heavy?13:9):a.gap+2;
        dst.vx=dir*(last?(a.heavy?12:7):2);
        pose(dst,low?'crouch':'guard',dst.stun);
        if(!a.projectile && (dst.x<=LEFT+12 || dst.x>=RIGHT-12))
          src.x=clamp(src.x-dir*(last?46:8),LEFT,RIGHT);
      } else if(armor) {
        dst.action.armor--;
      } else {
        a.connected=true;
        src.combo=++dst.chain;src.comboTime=83;
        state(dst,'hurt');dst.low=false;
        dst.stun=(last?a.stun:a.gap+7)+(counter?3:0);
        dst.knock=(last&&a.launch>0) || !dst.hp || dst.chain>11;
        dst.vx=dir*(last?(dst.knock?a.push/15:a.push/5.1):2.2);
        if(dst.knock) dst.vy=-(a.launch||15);
        else if(!grounded(dst)) dst.vy=Math.max(dst.vy,3);
        pose(dst,'hurt',dst.knock||!grounded(dst)?0:dst.stun);
      }
      const stop=guard?3:!last?3:a.super?10:a.heavy?7:4;
      this.freeze=Math.max(this.freeze,stop);
      this.event(guard?'block':'hit',src,{
        x,y,dir,target:dst.side,super:a.super,damage,combo:guard||armor?0:src.combo,
        counter,armor:!!armor,heavy:a.heavy,move:a.key,beat,last,projectile:!!a.projectile
      });
    }
    fall(f) {
      state(f,'down');f.knock=false;f.stun=29;f.vx*=0.25;f.vy=0;
      pose(f,'down',this.winner===null?f.stun:0);
      this.event('down',f);
    }
    settle() {
      this.endFrame++;
      for(const f of this.fighters) {
        f.age++;f.frame++;
        if(f.side===this.winner) {
          if(f.state!=='win') {
            state(f,'win');pose(f,'win');f.vx*=0.2;f.low=f.knock=false;
          }
        } else if(f.state!=='down' && !f.knock) {
          if(grounded(f)) this.fall(f);else f.knock=true;
        }
        f.vx*=grounded(f)?0.7:0.95;
        this.moveBody(f);
      }
    }

    // The CPU commits to short plans. Reaction delays and mistakes scale with
    // difficulty. It sees current poses, projectiles and spacing, never queued input.
    bot(f,level) {
      const brain=f.brain,foe=this.fighters[1-f.side];
      const rnd=()=>this.random();
      const dist=Math.abs(foe.x-f.x),dir=foe.x>=f.x?1:-1;
      const move=(sense,extras={})=>({...extras,[sense*dir===1?'right':'left']:true});
      const difficulty=clamp(level|0,1,3);
      const hard=difficulty===3,easy=difficulty===1,pace=cpuPace[difficulty-1];
      const plan=(ticks,hold={},press={})=>{
        brain.next=this.frame+ticks;brain.hold=hold;return {...hold,...press};
      };
      // Give the player a short start and an opening after the CPU recovers.
      if(!hard){
        if(!this.frame)return plan(pace.opening+Math.floor(rnd()*9));
        if(f.state==='attack')brain.recovering=true;
        else if(f.state==='hurt'||f.state==='down')brain.recovering=false;
        if(brain.recovering && canAct(f) && grounded(f)){
          brain.recovering=false;
          return plan(pace.rest+Math.floor(rnd()*pace.jitter));
        }
      }
      if(f.state==='attack' && f.action.connected && !f.action.special) {
        if(f.frame===f.action.start+(hard?2:5) && rnd()<pace.confirm) {
          if(f.move==='light'||f.move==='low') {
            if(f.action.link===1 && rnd()<0.53) return plan(6,{}, {light:true});
            return plan(9,{}, {heavy:true});
          }
          if(f.move==='heavy') return plan(16,{}, {special:true});
        }
      }
      if(this.frame<brain.next) return brain.hold;
      const delay=pace.think+Math.floor(rnd()*pace.thinkJitter);
      if(!canAct(f) && !(hard && f.state==='block')) return plan(5);
      // Slower opponents need time to see an attack before reacting to it.
      const {notice,defend}=pace;
      const incoming=this.shots.find(p=>p.side!==f.side && p.age>=notice &&
        (f.x-p.x)*p.dir>0 && Math.abs(f.x-p.x)<p.r+f.stats.body+Math.abs(p.vx)*22);
      const threat=foe.action;
      const danger=threat && foe.frame>=notice && !threat.projectile && foe.frame<threat.end &&
        dist<threat.reach+f.stats.body+Math.min(240,threat.drive);
      if(grounded(f) && (incoming || danger) && rnd()<defend) {
        if(incoming && incoming.id!==6 && Math.abs(incoming.x-f.x)>305 && rnd()<0.58)
          return plan(17,move(1),{up:true});
        const low=(incoming?incoming.data.kind:threat.kind)==='low';
        return plan(Math.floor(delay*0.72)+5,{guard:true,down:rnd()<defend+0.12?low:false});
      }
      const reach=188+f.stats.reach*18+foe.stats.body+18;
      const ranged=[3,6,7].includes(f.id);
      const specialRange=ranged?1250:[611,665,513,0,613,660][f.id];
      const specialReady=!this.shots.some(p=>p.side===f.side);
      if(!grounded(f)) {
        if(f.vy>-8 && dist<reach+92) return plan(11,dist>300?move(1):{},rnd()<0.62?{heavy:true}:{light:true});
        return plan(4,move(1));
      }
      if(!hard && (foe.knock || foe.state==='down'))return plan(easy?28:17);
      if(foe.state==='down') return plan(Math.min(delay,10),dist>reach?move(1):{guard:true});
      if(rnd()<(easy?0.36:hard?0.12:0.21)) return plan(delay+8,rnd()<0.36?move(-1):{});
      if(dist>reach+72) {
        const chance=hard&&ranged?0.39:f.meter>=3?pace.farSuper:pace.farSpecial;
        if(specialReady && dist<specialRange && rnd()<chance)
          return plan(delay+6,{}, {special:true});
        if(dist<763 && rnd()<(easy?0.12:0.18)) return plan(16,move(1),{up:true});
        return plan(delay,move(1));
      }
      if(foe.state==='guard'||foe.state==='block'||foe.state==='crouch') {
        if(rnd()<pace.guardBreak) {
          if(foe.low) return f.id===1?plan(16,{},{special:true}):plan(15,dist>330?move(1):{},{up:true});
          return plan(delay,{down:true},rnd()<0.6?{heavy:true}:{light:true});
        }
      }
      if(rnd()<(easy?0.16:hard?0.25:0.21)) return plan(delay+3,rnd()<0.64?{guard:true}:move(-1));
      if(specialReady && rnd()<(f.meter>=3?pace.nearSuper:pace.nearSpecial)) return plan(delay+10,{}, {special:true});
      if(dist>reach || rnd()<(easy?0.56:hard?0.23:0.39))
        return plan(delay+6,rnd()<0.24?{down:true}:{},{heavy:true});
      return plan(delay+2,rnd()<0.22?{down:true}:{},{light:true});
    }
  }
  BrawlSim.roster=roster;
  root.BrawlSim=BrawlSim;
})(globalThis);
