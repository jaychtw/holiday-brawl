/* Holiday Brawl – painted arcs and ice.  Events retain their world-space point
   of contact. Particle paths are a pure function of event age, so the two
   layers, held frames and paused redraws stay in exact agreement. */
(function (root) {
'use strict';
const PI=Math.PI, TAU=2*PI, {sin,cos}=Math;
const white='#ffffff', frost='#dfffff', gold='#ffff99';
const palette=[
  ['#52dfff','#2372dc','#ff364b'], // Santa • peppermint and winter sky
  ['#aaff39','#218839','#fed238'],
  ['#ff6321','#9e0639','#ffca31'],
  ['#44edff','#184ed5','#e5ffff'],
  ['#ffd138','#ce4822','#e5264b'],
  ['#ff61a1','#781a86','#ffc554'],
  ['#e169ff','#551fea','#ffc44b'],
  ['#95faff','#3256cc','#bcafff']
];
const impact=['#ffb20e','#d02319','#fff87b'],shield=['#75f5ff','#2251ff',white];
const clamp=n=>Math.min(1,Math.max(0,n)),out=n=>1-(1-n)**3;
const hash=Array.from({length:256},(_,i)=>Math.abs(sin((i+1)*78.233)*43758.53)%1);
const rnd=i=>hash[i&255];
function finish(c,color,edge,w=2) {
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
  if(color){c.fillStyle=color;c.fill()}
}
function polygon(c,col,pts,stroke,w) {
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();finish(c,col,stroke,w);
}
function oval(c,x,y,w,h,color,edge,sw) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);finish(c,color,edge,sw);
}
function glow(c,x,y,r,color,w=r) {
  c.save();c.translate(x,y);c.scale(w,r);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(.27,color+'a0');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function star(c,x,y,r,col=white,w=1) {
  const u=r*w;
  c.beginPath();c.moveTo(x,y-r);
  c.quadraticCurveTo(x+.055*u,y-.08*r,x+u,y);
  c.quadraticCurveTo(x+.055*u,y+.08*r,x,y+r);
  c.quadraticCurveTo(x-.055*u,y+.08*r,x-u,y);
  c.quadraticCurveTo(x-.055*u,y-.08*r,x,y-r);
  finish(c,col);
}
function flake(c,x,y,r,angle,col) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  c.lineCap='round';c.beginPath();
  for(let i=0;i<6;i++) {
    const dx=cos(i*PI/3),dy=sin(i*PI/3);
    c.moveTo(0,0);c.lineTo(dx,dy);
    c.moveTo(.84*dx-.24*dy,.84*dy+.24*dx);
    c.lineTo(.59*dx,.59*dy);c.lineTo(.84*dx+.24*dy,.84*dy-.24*dx);
  }
  finish(c,null,col,.085);c.restore();
}
// Two curved splines meet on a tapered brush tip.
function brush(c,x,y,len,bow,width,angle,col,outline) {
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(-len,0);
  c.bezierCurveTo(-.63*len,bow-width,-.15*len,bow-width,0,0);
  c.bezierCurveTo(-.16*len,bow+width,-.4*len,bow+.25*width,-len,0);
  finish(c,col,outline,2);c.restore();
}
function bolt(c,x,y,angle,len,pal,k) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(len,len);
  const q=(rnd(k)-.5)*.2;
  c.beginPath();c.moveTo(0,0);c.lineTo(.39,q-.07);
  c.lineTo(.33,q+.02);c.lineTo(.72,-q-.12);
  c.lineTo(.64,-q-.03);c.lineTo(1,-.16);
  c.lineTo(.565,-q+.014);c.lineTo(.64,-q-.08);
  c.lineTo(.24,q+.06);c.lineTo(.3,q-.02);c.closePath();
  finish(c,white,pal[0],.024);c.restore();
}
function burst(c,e,t,pal) {
  const heavy=e.heavy||e.type==='clash', superHit=e.super&&e.last;
  const size=(heavy?1.05:.73)*(superHit?1.32:1)*(e.counter?1.15:1)*(e.last===false?.75:1);
  const k=e.seed, u=out(t),a=1-t;
  c.scale(size,size);
  c.globalAlpha*=clamp(a*1.7);
  const core=clamp(1-t*2.45);
  if(core) {
    c.save();
    c.globalAlpha*=clamp(core*3);
    glow(c,0,0,205*core,pal[0]);
    const pts=[], pts2=[];
    for(let i=0;i<24;i++) {
      const b=i*PI/12+.11, r=(i%2?31+27*rnd(i+k):67+100*rnd(k+i))*(.62+.38*core);
      pts.push(cos(b)*r,sin(b)*r);pts2.push(cos(b)*r*.73,sin(b)*r*.73);
    }
    polygon(c,pal[0],pts,pal[1],5);polygon(c,'#fffee0',pts2);
    star(c,0,0,96*core,white,1.8);c.restore();
  }
  if(heavy && t<.46) {
    c.save();c.globalAlpha*=1-t/.46;
    const r=48+u*115;
    oval(c,0,0,r,r,null,pal[0],10*(1-t/.46));
    oval(c,0,0,r+4,r+4,null,white,3);
    for(let i=0;i<3;i++) {
      const ang=i*TAU/3+rnd(k)*3;
      bolt(c,.6*r*cos(ang),.6*r*sin(ang),ang,155*(1-t*1.6),pal,k+i);
    }
    c.restore();
  }
  // Ember heads separate from streaks and fall away under gravity.
  for(let i=0,n=heavy?24:15;i<n;i++) {
    let ang=(i+rnd(k+i))*TAU/n,dx=cos(ang),dy=sin(ang);
    const r=(65+rnd(k+i*15)*156)*(u+.05)+58-38*u;
    const x=r*dx+40*t, y=r*dy+t*t*90;
    const len=(.2+.45*rnd(i*3+k))*r*a*a, w=(2+rnd(i+k)*5)*a;
    const col=i%3===0?white:i%3===1?pal[0]:pal[2];
    if(i%4===0)star(c,x,y,21*a,col);
    else {
      polygon(c,col,[x+dx*w,y+dy*w,x-dy*w-dx*6,y+dx*w-dy*6,x-dx*len,y-dy*len,x+dy*w-dx*6,y-dx*w-dy*6],
        i%2?pal[1]:undefined,1.65);
    }
  }
}
function parry(c,t) {
  c.globalAlpha*=1-t*t;
  const r=90+out(t)*60;
  glow(c,8,0,r*1.25,shield[0],92);
  c.save();c.scale(.44,1);c.rotate(t*.52);
  for(let ring=0;ring<3;ring++) {
    const pts=[];
    for(let i=0;i<6;i++) {
      const angle=i*PI/3+PI/6,r2=r*(1-ring*.12);
      pts.push(cos(angle)*r2,sin(angle)*r2);
    }
    polygon(c,ring?null:'#287aff44',pts,ring===1?shield[0]:white,ring?3:7);
  }
  c.restore();
  for(let i=0;i<7;i++) {
    const a=PI*.55+i*.48,d=r*(.46+.7*t);
    star(c,d*cos(a),d*sin(a)*1.3,20*(1-t));
  }
  star(c,-21,0,114*(1-t),white,.57);
}
function ground(c,e,t,front) {
  const dash=e.type==='dash', big=e.type==='down', a=1-t, u=out(t);
  const size=big?1.3:dash?.8:.85;
  c.scale(size,size);c.globalAlpha*=a;
  if(!front) {
    oval(c,0,0,65+161*u,12+32*u,null,'#d7f6ffb8',5*a);
    oval(c,0,2,80+198*u,11+24*u,null,white,2*a);
    if(dash)for(let i=0;i<8;i++)brush(c,50+u*150,-40-i*49,200+rnd(i)*180,5,1+8*a,-.07,i%2?white:'#aceaffaa');
  }
  for(let i=front?1:0;i<18;i+=2) {
    const k=i*7+e.seed, d=(dash?-1:i%4<2?1:-1);
    const x=d*(20+(80+165*rnd(k))*u),y=-rnd(k+1)*(big?144:86)*sin(t*PI);
    if(i%3===0) {
      glow(c,x,y*.46,(26+u*45),front?'#e3f4ff':'#b1dbf9',67);
    } else {
      polygon(c,white,[x,y,x+6*d*a,y+2,x-23*d*a,y+18*a]);
    }
  }
}
function swing(c,e,t) {
  const pal=palette[e.id],a=1-t,u=out(t);
  const sp=e.move==='special',strong=e.heavy;
  c.globalAlpha*=clamp(1.32*a);
  const ang=e.move==='sweep'||e.move==='low'?.07:e.move==='air'||e.move==='dive'?.64:strong?-.32:-.08;
  c.translate(22+u*66,0);
  if(!sp) {
    c.rotate(ang);
    const len=strong?255:193;
    const bow=strong?55:23;
    brush(c,0,-5,len,bow,24*a,0,pal[0]+'af');
    brush(c,1,-7,len+40,bow-3,11*a,0,white);
    brush(c,-16,8,len*.8,bow+9,4*a,0,pal[2]);
    brush(c,4,-19,len*.76,bow*.67,2*a,0,frost);
    return;
  }
  if(e.super)c.scale(1.13,1.13);
  glow(c,-22,0,100*a+18,pal[0]);
  switch(e.id) {
    case 0: // alternating streaks of frost and holly
      c.rotate(e.beat%2?-.17:.18);
      for(const d of [-1,1]) {
        brush(c,0,0,275,84*d,24*a,0,d===1?pal[0]:pal[2]);
        brush(c,12,0,319,93*d,9*a,0,white);
        brush(c,-60,32*d,205,77*d,4*a,0,pal[0]);
      }
      flake(c,0,0,63*a,u*1.4,white);
      break;
    case 1: // overhead sweep, green splatter dripping from the tip
      for(let i=0;i<3;i++) {
        brush(c,6-i*12,20,342+i*29,-137+i*14,(29-i*11)*a,1.24,[pal[1],pal[0],gold][i]);
      }
      for(let i=0;i<9;i++) {
        const r=(4+rnd(i)*8)*a,x=(rnd(i+6)-.5)*255*u,y=(rnd(i+30)-.42)*145*u+t*t*98;
        oval(c,x,y,r,r*1.5,pal[0],pal[1],1.8);
        oval(c,x+r*.18,y-r*.6,r*.45,r*.5,white);
      }
      break;
    case 2: // rising infernal uppercut
      for(let i=0;i<6;i++) {
        const ang=-1.5+i*.11;
        brush(c,56-i*7,-95+62*sin(i*9)-u*43,351-i*9,90+i*7,(38-i*4)*a,ang,[pal[1],pal[0],pal[2],pal[0],gold,white][i]);
      }
      bolt(c,-65,142,-1.24,303*a,pal,e.seed);
      break;
    case 4: // saber's point and gold inlay
      c.rotate(e.beat%2?-.18:.17);
      brush(c,55,0,386,0,19*a,0,pal[1]);
      brush(c,55,0,430,0,11*a,0,gold);
      brush(c,64,0,361,0,5*a,0,white);
      star(c,17,0,120*a,pal[0],.49);star(c,17,0,82*a,white,.66);
      for(let i=0;i<5;i++)star(c,-80*i,55*sin(i+u*2),20*a,gold);
      break;
    case 5: // three parallel claw marks
      c.rotate(e.beat%2?.94:-.94);
      for(let i=-1;i<=1;i++) {
        brush(c,144-i*i*34,i*48,337,23,17*a,0,pal[0],pal[1]);
        brush(c,160-i*i*26,i*48,347,23,8*a,0,white);
        brush(c,130-i*i*34,i*48+11,285,22,3*a,0,pal[2]);
      }
      break;
  }
}
// Faceted crystal pointing right. The high-contrast edge stays readable
// against both the dark colosseum and the bright avenue.
function crystal(c,x,y,len,r,angle,pal) {
  c.save();c.translate(x,y);c.rotate(angle);
  polygon(c,pal[1],[len,0,-len*.13,r,-len*.45,r*.48,-len*.51,-r*.2,-len*.23,-r],white,3);
  polygon(c,'#4164df',[len,0,-len*.13,r,len*.07,r*.13]);
  polygon(c,pal[0],[len,0,len*.07,r*.13,-len*.23,-r]);
  polygon(c,frost,[len,0,-len*.23,-r,-len*.32,-.57*r]);
  polygon(c,'#addaff',[-len*.32,-r*.57,-len*.51,-r*.2,len*.07,r*.13]);
  polygon(c,white,[-len*.51,-r*.2,-len*.13,r,len*.07,r*.13]);
  c.restore();
}
function projectile(c,p,t) {
  const pal=palette[p.id];
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  if(p.id===6)c.rotate(Math.atan2(p.vy,Math.abs(p.vx)));
  const s=p.r/61;
  c.scale(s,s);
  glow(c,-18,0,98+sin(t*.5)*8,pal[0],127);
  for(let i=0;i<12;i++) {
    const q=((t+15*i)%22)/22;
    const x=-(23+133*q), y=(rnd(i*7)-.5)*146+8*sin(t*.24+i);
    star(c,x,y,(1-q)*(5+12*rnd(i*8)),i%2?white:pal[0],1+q*2);
  }
  if(p.id===3) {
    for(let i=-1;i<=1;i++) {
      brush(c,18,i*24,208,7*i,16,-i*.09,pal[0]+'bb');
      brush(c,7,i*19,225,10*i,6,-i*.09,white);
    }
    crystal(c,-33,-28,57,21,-.24,pal);
    crystal(c,-29,32,57,20,.22,pal);
    crystal(c,-7,0,95,33,0,pal);
    flake(c,-25,0,31,t*.11,white);
    star(c,78,0,31+12*cos(t*.48));
  } else if(p.id===6) {
    for(const d of [-1,1])brush(c,-7,0,179,77*d*cos(t*.31),22,0,d>0?pal[0]:pal[1]);
    oval(c,0,0,51,51,pal[1],pal[0],4);
    glow(c,-6,2,47,pal[0]);
    c.save();c.rotate(t*.068);
    c.beginPath();c.arc(0,0,40,-1.1,1.1,true);
    c.bezierCurveTo(-25,34,-25,-34,40*cos(1.1),-40*sin(1.1));
    finish(c,gold,white);
    star(c,13,-3,26,white);c.restore();
    for(let i=0;i<3;i++){
      const a=t*.12+TAU*i/3;
      star(c,50*cos(a),50*sin(a),16,i%2?gold:white);
    }
  } else {
    // Snow Queen's procession of spires. Their bases stay on the floor.
    const y=(795-p.y)/s;
    glow(c,-15,y,21,pal[0],113);
    brush(c,33,y-4,205,-14,13,0,white);
    const slide=(t%5)/5;
    for(let i=3;i>=1;i--) {
      const q=(i-1+slide)/3;
      crystal(c,-18-100*q,y-15,(1-q)*77+9,19*(1-q)+4,-1.35,pal);
    }
    crystal(c,-24,y-21,81,28,-1.89,pal);
    crystal(c,1,y-30,98,30,-1.17,pal);
    crystal(c,10,y-14,67,21,-.64,pal);
    flake(c,4,2,28,t*.055,white);
    star(c,37,y-111,24+6*cos(t*.35));
  }
  c.restore();
}
function charge(c,f,t,front) {
  const a=f.action,pal=palette[f.id],q=f.frame/a.start;
  c.save();c.translate(f.x,f.y);c.scale(f.dir,1);
  if(!front) {
    if(f.super) {
      c.globalAlpha*=.74;
      glow(c,0,-228,384,pal[0],288);
      for(let i=0;i<14;i++) {
        const d=(i%2?1:-1), x=(62+117*rnd(i))*d;
        brush(c,x,-127-478*((i*13+t)%26)/26,312,52*d,10,-PI/2,i%3===0?white:pal[0]);
      }
    }
    oval(c,0,0,175+35*q,32+5*q,null,pal[0],4);
    oval(c,0,0,158+35*q,29+5*q,null,white,3);
  } else {
    const y=a.leap?-264:-a.alt;
    c.translate(129,y);
    const r=24+q*44+(f.super?26:0);
    glow(c,0,0,r*1.7,pal[0]);
    star(c,0,0,r,white,1.43);
    for(let i=0;i<9;i++) {
      const ang=i*TAU/9+t*.065,dist=(1-q)*(114+rnd(i)*75)+26;
      star(c,dist*cos(ang),dist*sin(ang),7+12*rnd(i),i%2?white:pal[0]);
    }
    if(f.super) {
      for(let i=0;i<3;i++)bolt(c,0,0,i*TAU/3+t*.07,109+sin(t/3+i)*52,pal,i+Math.floor(t/3));
    }
  }
  c.restore();
}
const life={hit:22,clash:24,block:16,jump:17,land:16,down:24,dash:14,swing:11};
class BrawlEffects {
  constructor() {this.tick=0;this.events=[];this.serial=0}
  push(event,sim) {
    let ttl=life[event.type];
    if(!ttl)return;
    if(event.type==='swing'&&event.move==='special')ttl=15;
    if(event.type==='hit'&&event.heavy)ttl=event.last===false?16:event.super?31:25;
    if(this.events.length>=42)this.events.shift();
    this.events.push({...event,seed:(++this.serial*29)&255,age:0,ttl});
  }
  step() {
    ++this.tick;
    const es=this.events;let j=0;
    for(let i=0;i<es.length;i++)if(++es[i].age<es[i].ttl)es[j++]=es[i];
    es.length=j;
  }
  draw(c,sim,front) {
    c.save();c.lineJoin='round';
    for(const f of sim.fighters)if(f.action?.special&&f.phase==='windup')charge(c,f,this.tick,front);
    if(front)for(const p of sim.shots)projectile(c,p,this.tick);
    for(const e of this.events) {
      if(!front&&['swing','hit','block','clash'].includes(e.type))continue;
      const t=e.age/e.ttl;
      c.save();c.translate(e.x,e.y);c.scale(e.dir,1);
      switch(e.type) {
        case 'swing':swing(c,e,t);break;
        case 'clash':burst(c,e,t,shield);break;
        case 'hit':burst(c,e,t,e.armor?shield:e.move==='special'?palette[e.id]:impact);break;
        case 'block':parry(c,t);break;
        default:ground(c,e,t,front);
      }
      c.restore();
    }
    c.restore();
  }
}
root.BrawlEffects=BrawlEffects;
})(globalThis);
