'use strict';
// Every pose has its own foot anchor, including the displaced hip of a long lunge.
const anchors=[
 [.50,.5,.5,.5,.42,.39,.29,.47,.5,.60,.50,.5],
 [.45,.50,.46,.5,.38,.40,.32,.52,.5,.58,.50,.5],
 [.47,.47,.42,.49,.45,.39,.30,.47,.50,.57,.50,.49],
 [.48,.52,.47,.48,.44,.43,.32,.44,.47,.58,.50,.50],
 [.46,.48,.48,.51,.42,.33,.29,.32,.48,.59,.50,.48],
 [.50,.53,.49,.56,.49,.43,.40,.39,.52,.55,.50,.5],
 [.50,.52,.50,.5,.43,.39,.37,.36,.50,.53,.5,.50],
 [.50,.53,.5,.56,.46,.44,.34,.45,.5,.56,.50,.48]
];
const altAnchors=[.5,.55,.54,.44,.32,.34,.45,.49,.45,.49,.4,.5];
const poses=['idle','step','crouch','jump','light','heavy','kick','special','guard','hurt','down','win'];
const energy=['#ff4035','#9aff40','#ff743e','#66dbff','#ffce5c','#ff4775','#cb72ff','#80edff'];
function spriteNumber(f){
 const a=f.action,t=f.frame;
 if(G.scene==='intro'&&G.ticks<21)return G.ticks<14?23:8;
 if(f.state==='win')return t<11?0:t<21?23:11;
 if(f.state==='step'){
   const frames=f.vx*f.dir<0?[0,0,12,12,8,8,12,12]:[1,1,13,13,12,12,0,0];
   return frames[Math.floor(t/2.8)%frames.length]
 }
 if(f.state==='dash')return t<3?19:t<8?13:1;
 if(f.state==='guard'||f.state==='block')return f.low?20:8;
 if(f.state==='jump'&&f.y>705)return f.vy<0?2:12;
 if(f.state==='hurt'&&f.knock&&t>5)return 21;
 if(f.state==='down'&&f.stun-t<=10&&G.sim.winner===null)return f.stun-t<=4?2:22;
 if(!a)return Math.max(0,poses.indexOf(f.pose));
 const u=t-a.start,v=t-a.end;
 if(u<0){
   if(a.leap)return u< -7?3:7;
   if(a.air)return 3;
   if(f.low)return t<4?2:20;
   if(a.special)return u< -4?19:14;
   return a.heavy?(u< -3?14:15):(u< -2?8:15)
 }
 if(v>Math.round(a.recovery*.40)){
    if(a.air)return 3;
    if(f.low)return 2;
    if(v>a.recovery-5)return 0;
    return a.special?19:a.heavy?15:8
 }
 if(a.air)return a.heavy?18:17;
 if(f.low)return 16;
 if(a.special){
   if(f.id===0)return a.beat===a.hits?7:u%a.gap>=4?15:a.beat%2?4:5;
   if(f.id===1)return u<2?7:5;
   if(f.id===4&&a.beat<a.hits&&u%a.gap>=5)return 5;
   if(f.id===5&&a.beat<a.hits&&u%a.gap>=5)return 4;
 }
 return poses.indexOf(a.pose)
}
function sprite(f,trail=0,reflect=false){
 let i=spriteNumber(f),id=f.id,idx=i%12,root=i<12?anchors[id][i]:altAnchors[idx];
 const name=(i<12?'f':'m')+id,box=ATLAS[name][idx],scale=1.06*f.stats.height/ATLAS['f'+id][0][3];
 let h=box[3]*scale,w=box[2]*scale,x=f.x,y=f.y,angle=0;
 let t=G.sim.frame+f.side*17;
 if(i===0&&f.state==='idle'&&!G.reduced){
   const breath=Math.sin((t+G.ticks*(G.scene==='intro'))*.115);
   h*=1+breath*.013;w*=1-.006*breath;x+=f.dir*Math.cos(t*.115)*4;angle=Math.cos(t*.115)*.009;
 }
 if(f.state==='step'){let cycle=(f.frame%22)/22*Math.PI*2;h*=1+.024*Math.sin(cycle*2);y-=Math.max(0,5*Math.sin(cycle*2))}
 if(f.state==='hurt'){
   if(i===21)angle=-.23+.012*clamp(f.vy,-17,17);
   if(i===9){angle=-.12*Math.max(0,1-f.frame/15);y+=6}
 }
 if(f.state==='attack'){
   let a=f.action,n=f.frame-a.start;
   if(n<0&&!a.air&&!a.leap){x-=f.dir*14*Math.sin(f.frame/a.start*Math.PI);angle=-.036}
   if(n>=0&&f.frame<a.end+7){let s=Math.max(0,1-(n%a.gap)/8);x+=f.dir*15*s;angle=.025*s}
 }
 if(f.state==='jump')angle=clamp(f.vy/175,-.13,.13);
 if(i===10){w*=1.14;root=.5}
 c.save();
 if(reflect){c.translate(0,1590);c.scale(1,-1);c.globalAlpha=.19}
 c.translate(x-f.vx*trail*1.6,y-(trail?f.vy*trail*1.15:0));c.scale(f.dir,1);c.rotate(angle);
 if(trail){c.globalAlpha=.28/(trail*.6+.7);c.globalCompositeOperation='lighter'}
 if(costume(f.side))c.filter=costumeFilter(f.side);
 if(f.state==='hurt'&&G.sim.freeze>0&&!G.reduced)c.filter='brightness(1.52) saturate(.82)';
 c.drawImage(art[name],...box,-w*root,-h,w,h);c.restore()
}
function actor(f){
 // Close-range sprites include clothing and extended weapons outside the hurtbox.
 // Keep both silhouettes readable and preserve cross-ups above the opponent.
 const other=G.sim.fighters[1-f.side],dx=f.x-other.x;
 const offset=Math.sign(dx)*clamp((304-Math.abs(dx))*.43,0,55)*clamp(1-Math.abs(f.y-other.y)/180,0,1);
 c.save();c.translate(offset,0);
 glow(f.x,795,f.stats.body*2.5,'#020918e9',.14);
 if(f.y>649)sprite(f,0,true);
 if((f.state==='dash'||f.action?.special)&&Math.abs(f.vx)>10&&!G.reduced){sprite(f,3);sprite(f,1)}
 if(f.super)glow(f.x,f.y-221,265,energy[f.id]+'9f',1.4);
 sprite(f);c.restore()
}
function hud(s){
 const f=G.sim.fighters[s],id=f.id,me=player(s),hp=f.hp/1000,score=G.score[s],color=col[s];
 c.save();if(s){c.translate(1600,0);c.scale(-1,1)}
 const frame=(x,y,w,h,sl,paint,stroke,b)=>poly([x,y,x+w,y,x+w+sl,y+h,x+sl,y+h],paint,stroke,b);
 frame(118,43,562,48,27,'#081628','#020711',9);
 frame(118,43,562,48,27,vert(43,48,'#fdfbfa','#7395ac','#d9f0ff'),'#e7fbff',2);
 frame(127,49,550,35,20,'#17263b','#0b121f',3);
 frame(129,51,546*G.trail[s],31,18,'#ba2949');
 if(hp>.002){
  const g=gradient(129,0,675,0,hp<.22?['#e32d49','#ff7332']:['#fb245c','#ff713e','#ffdf50','#a4ec58','#4ce2bd']);
  frame(129,51,hp*546,31,18,g);
  frame(129,51,hp*546,12,6,vert(51,12,'#ffffffbc','#ffffff18'))
 }
 if(G.mode!==2)for(let i=0;i<2;i++)frame(652-46*i,103,32,20,12,i<score?vert(103,20,'#fff5ab','#ff9500'):'#24334a',i<score?gold:'#dfeeff',3);
 let pts=[27,22,128,22,163,76,126,143,27,143,13,82];
 poly(pts,ink,ink,10);poly(pts,null,color,5);
 c.save();c.clip();portrait(id,13,20,146,130);c.restore();poly(pts,null,color,3);
 poly([141,96,308,96,327,133,121,133],'#071324b0');
 c.save();c.translate(157,117);if(s)c.scale(-1,1);
 text(nameOf(id),0,0,37,'#ffffff',s?'right':'left',300,s?-.085:.085,6,ink);c.restore();
 c.save();c.translate(77,140);if(s)c.scale(-1,1);
 text(me,0,0,27,color,'center',90,.075,5,ink);c.restore();
 // Three charge segments. Bright ends indicate the automatic enhanced special.
 const meter=f.meter,full=meter>=3;
 if(full)glow(255,853,272,color+'8a',.18);
 frame(78,850,336,30,18,'#0a1a30','#051322',8);
 frame(78,850,336,30,18,'#16253c',full?gold:'#afc6de',3);
 for(let j=0;j<3;j++){
  let x=87+107*j,p=clamp(meter-j,0,1);
  frame(x,855,104,20,12,'#27384c');
  if(p)frame(x,855,104*p,20,12,full?vert(855,20,'#fffacd','#ffc035','#ff891f'):vert(855,20,'#fff',color,deep[s]))
 }
 c.save();c.translate(68,847);if(s)c.scale(-1,1);
 glow(0,0,60,color+'9a');flake(0,0,32,'#fff');c.restore();
 c.save();c.translate(106,828);if(s)c.scale(-1,1);text(special(id),0,0,27,full?gold:'white',s?'right':'left',292,.06,6,ink);c.restore();
 if(full){c.save();c.translate(417,831);if(s)c.scale(-1,1);text('MAX',0,0,34,'#fff25a','center',96,.15,7,ink);c.restore()}
 c.restore();
 if(f.comboTime>0&&f.combo>1&&G.scene!=='outro'){
  c.save();c.translate(s?1455:145,219);c.rotate(s?.1:-.1);let scale=1+Math.max(0,f.comboTime-74)*.021;c.scale(scale,scale);
  punch(f.combo+' HIT',0,0,66,231);punch(tr('COMBO!','連擊！'),0,57,43,224,['#fff','#ffd6dd','#ff7a9d']);c.restore()
 }
 if(G.callouts[s].life>0)text(G.callouts[s].label,s?1433:167,337,38,gold,'center',282,.12,7,ink)
}
function fightHud(){
 fill(0,0,1600,180,vert(0,180,'#000b1b92','#03162a00'));
 fill(0,784,1600,116,vert(784,116,'#02091e00','#020613ab'));
 hud(0);hud(1);
 poly([702,24,898,24,859,101,741,101],'#061223af');
 punch(G.mode===2?'∞':String(G.sim.time).padStart(2,'0'),800,54,93,160,G.sim.time<10?['#fff','#ff6339','#f42131']:['#fff','#fff4c4','#ffb73b'],ink,.06);
 text(G.mode===2?tr('PRACTICE','練習'):tr('ROUND ','第 ')+G.round+tr('',' 回合'),800,123,29,'#fff4d0','center',184,.05,6,ink);
 if(!G.overlay&&['intro','fight'].includes(G.scene)){
  if(G.touch)touchHUD();
  else{
   const hint=G.gamepad?tr('A  LIGHT      B  HEAVY      Y  SPECIAL      X  GUARD','A  輕擊     B  重擊     Y  必殺技     X  防禦'):
    G.mode===1?tr('P1   WASD  ·  F G H T      /      P2   ↑←↓→  ·  J K L I','P1   WASD  ·  F G H T      /      P2   ↑←↓→  ·  J K L I'):
    tr('WASD  MOVE     J  LIGHT     K  HEAVY     L  SPECIAL     I  GUARD','WASD 移動    J  輕擊     K  重擊     L  必殺技     I  防禦');
   text(hint,800,863,23,'white','center',622,.02,5,ink);
   hotspot('fighthelp',tr('Controls','操作說明'),494,833,612,62,()=>pause(true))
  }
  chip('pause',771,153,58,tr('Pause','暫停'),()=>pause(),'pause')
 }
}
function fightScreen(){
 const sim=G.sim,[a,b]=sim.fighters;
 const shake=G.reduced?0:G.shake;
 c.save();c.translate(800+Math.sin(G.t*4)*shake,795+Math.cos(G.t*5.7)*shake*.64);
 const z=G.reduced?1:G.zoom;
 c.scale(1+(z-1)*.36,1+(z-1)*.36);
 const dx=G.reduced?0:(800-G.center)*.16;
 c.drawImage(venue()?art.select:art.arena,-890+dx,-814,1780,931);
 if(venue())for(const x of [-731,731,-372,372])glow(x+dx,Math.abs(x)>600?-382:-336,161,'#ffa93a5a',1+Math.sin(G.t*.09+x)*.15);
 c.restore();
 fill(0,0,1600,900,venue()?'#08203828':'#0a25401d');snow();
 if(G.cinema&&!G.reduced)fill(0,0,1600,900,'#04102c88');
 c.save();c.translate(800+Math.sin(G.t*4)*shake,795+Math.cos(G.t*5.7)*shake*.64);
 c.scale(z,z);c.translate(G.reduced?-800:-G.center,-795);
 G.fx.draw(c,sim,false);
 if((a.state==='attack'&&b.state!=='attack')||b.state==='down'){actor(b);actor(a)}else{actor(a);actor(b)}
 G.fx.draw(c,sim,true);c.restore();snow(true);
 if(G.flash>0&&!G.reduced)fill(0,0,1600,900,'rgba(255,250,224,'+G.flash*.038+')');
 fightHud();
 if(G.cinema){
   const {id,life}=G.cinema;
   c.save();c.globalAlpha=Math.min(1,life/8);c.translate(800,210);
   let g=gradient(-746,0,746,0,['#00091b00',energy[id]+'cc','#061328f5',energy[id]+'cc','#00091b00']);
   poly([-782,-68,812,-68,734,62,-808,62],g);
   punch(special(id),0,-4,84,780,['#ffffff','#fff6cb',energy[id]],ink);c.restore();
 }
 if(G.scene==='intro'){
   let fight=G.ticks>55,title=fight?tr('FIGHT!','開戰！'):G.mode===2?tr('PRACTICE','練習'):tr('ROUND ','第 ')+G.round+tr('',' 回合');
   c.save();c.translate(800,390);let s=G.reduced?1:1+.6*(1-ease((G.ticks-(fight?56:0))/12));c.scale(s,s);
   c.globalAlpha=Math.min(1,(89-G.ticks)/10);punch(title,0,0,fight?141:94,580);c.restore()
 }else if(G.scene==='outro'){
   c.save();c.translate(800,390);
   let s=G.reduced?1:1+1.25*(1-ease(G.ticks/17));c.scale(s,s);
   if(G.ticks<78)punch(sim.winner===2?tr('DRAW','平手'):sim.finish==='TIME'?tr('TIME!','時間到'):'K.O.',0,0,178,710);
   else punch(sim.winner===2?tr('REPLAY','再戰'):nameOf(G.ids[sim.winner])+tr(' WINS',' 勝出'),0,0,94,907);
   c.restore()
 }
}
function faceOff(){
 const t=G.ticks; c.drawImage(venue()?art.select:art.arena,0,0,1600,900);fill(0,0,1600,900,'#020617da');
 for(let s=0;s<2;s++){
   let k=s?-1:1,px=(s?1165:435)-k*(G.reduced?0:520*(1-ease(t/24)));
   c.save();poly(s?[924,0,1600,0,1600,900,692,900]:[0,0,908,0,676,900,0,900],gradient(0,0,1600,0,s?['#011228ea','#026958c5']:['#0b4ea097','#030b1ce5']));c.clip();
   glow(px,365,529,col[s]+'7a');hero(s,px,1382,1340,770);
   fill(0,569,1600,331,vert(569,331,'#020e2300','#031128e6','#03091bf9'));
   text(player(s),px,668,54,col[s],'center',240,.12,7);
   punch(nameOf(G.ids[s],true),px,741,71,645,['#fff','#fff',col[s]],ink);
   text(special(G.ids[s]),px,821,34,gold,'center',490,.1,4);c.restore()
 }
 line(916,0,684,900,gold,6);snow(true);
 if(t>10){c.save();c.translate(800,412);c.rotate(-.08);punch('VS',0,0,186,340);c.restore()}
 ornament(venueTitle(),800,54,650);
 if(G.mode===3)text(tr('RIVAL ','對手 ')+(G.tour.index+1)+' / 7',800,115,36,'white','center',318,.1,7);
 hotspot('skip',tr('Skip','跳過'),0,0,1600,900,startRound)
}
