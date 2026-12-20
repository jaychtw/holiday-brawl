'use strict';
const $=id=>document.getElementById(id), canvas=$('stage'), c=canvas.getContext('2d',{alpha:false}), art={};
const G={scene:'select',ticks:0,t:0,overlay:'',ids:[0,1],slots:[0,0],editing:0,mode:0,stage:0,difficulty:2,tour:null,zh:false,mute:false,
  reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,touch:matchMedia('(pointer:coarse)').matches,
  changed:[-100,-100],hover:'',cursor:0,score:[0,0],round:1,seed:0,gamepad:false};
const tr=(a,b)=>G.zh?b:a, player=s=>s?(G.mode===1?'P2':'CPU'):'P1';
const names=['SANTA CLAUS','THE GOBLIN','KRAMPUS','JACK FROST','NUTCRACKER','YULE CAT','BEFANA','SNOW QUEEN'];
const short=['SANTA','GOBLIN',...names.slice(2)];
const cn=['聖誕老人','哥布林','坎卜斯','傑克霜精','胡桃鉗','聖誕貓','貝法娜','冰雪女王'];
const moves=['MERRY BURST','GOB-SMASH','HELLSLEIGH','ICE LANCE','SABER RUSH','MIDNIGHT CLAW','WITCHFIRE','GLACIAL TIDE'];
const movesCN=['聖誕爆拳','飛躍重擊','地獄雪橇','冰晶長矛','軍刀突刺','午夜狂爪','魔女之火','極寒冰潮'];
const moveInfo=['Rush in with a flurry of punches','Leap over a low guard','Absorb a hit and launch your rival','Shoot a fast, straight ice bolt','Advance with a series of thrusts','Close the gap with a claw slash','Arc a spell to catch jumpers','Send a wave of ice along the ground'];
const moveCN=['向前突進，使出連環拳','躍起重擊，破解下段防禦','扛下一擊，再將對手打飛','發射高速直線冰矛','連續突刺，逼近對手','迅速撲向對手並揮爪','拋射魔法球，攔截跳躍的對手','沿著地面釋放冰浪'];
function venue(){return G.mode===3&&G.tour?G.stage^(G.tour.index%2):G.stage}
function venueTitle(){return venue()?tr('FROST RING','冰霜競技場'):tr('HOLIDAY PARADE','聖誕大遊行')}
const nameOf=(i,full=false)=>G.zh?cn[i]:(full?names:short)[i],special=i=>G.zh?movesCN[i]:moves[i];
const col=['#61daff','#89ff8a'], deep=['#026ce7','#009658'], ink='#031025',gold='#ffdc89';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=x=>1-(1-clamp(x,0,1))**3;
const fill=(x,y,w,h,a)=>{c.fillStyle=a;c.fillRect(x,y,w,h)};
function gradient(x1,y1,x2,y2,colors){
 const g=c.createLinearGradient(x1,y1,x2,y2);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g
}
const vert=(y,h,...colors)=>gradient(0,y,0,y+h,colors);
function poly(ps,f,s,w=1){
 c.beginPath();for(let i=0;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);c.closePath();
 if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
}
function line(x,y,u,v,s,w=2){c.lineWidth=w;c.strokeStyle=s;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function rect(x,y,w,h,f,s,b=2,cut=8){
 poly([x+cut,y,x+w-cut,y,x+w,y+cut,x+w,y+h-cut,x+w-cut,y+h,x+cut,y+h,x,y+h-cut,x,y+cut],f,s,b)
}
function glow(x,y,r,color,scale=1){
 c.save();c.translate(x,y);c.scale(1,scale);let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');fill(-r,-r,2*r,2*r,g);c.restore()
}
function text(str,x,y,size,color='white',align='center',max=1600,italic=0,stroke=0,border=ink,spaced=0){
 c.save();c.translate(x,y);if(italic)c.transform(1,0,-italic,1,0,0);
 const han=/[\u3400-\u9fff]/.test(str);
 c.font='700 '+(han?size*.85:size)+'px Display, "PingFang TC", "Microsoft JhengHei", Arial, sans-serif';
 c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
 if(spaced&&'letterSpacing' in c)c.letterSpacing=spaced+'px';
 let base=han?0:-size*.025;
 if(stroke){c.strokeStyle=border;c.lineWidth=stroke;c.strokeText(str,0,base,max)}
 c.fillStyle=color;c.fillText(str,0,base,max);c.restore()
}
function punch(str,x,y,size,w,palette=['#ffffed','#ffea7e','#ff7130'],border='#861626',skew=.15){
 c.save();c.translate(x,y);let s=size*.075;
 text(str,0,s*1.4,size,ink,'center',w,skew,s*3,ink);
 text(str,0,0,size,ink,'center',w,skew,s*2.8,'#fff9d7');
 text(str,0,0,size,vert(-size*.42,size*.82,...palette),'center',w,skew,s*1.85,border);c.restore()
}
function star(x,y,r,f,s='#251504',b=1.5,n=5){
 let pts=[];for(let i=0;i<n*2;i++){let a=i*Math.PI/n,l=r*(i%2?.47:1);pts.push(x+l*Math.sin(a),y-l*Math.cos(a))}
 poly(pts,f,s,b)
}
function flake(x,y,r,color){
 c.save();c.translate(x,y);for(let i=0;i<6;i++){
  c.rotate(Math.PI/3);line(0,0,0,-r,color,2.6);line(0,-r*.53,-r*.27,-r*.79,color,2.2);line(0,-r*.53,r*.27,-r*.79,color,2.2)
 }c.restore()
}
function ornament(label,x,y,width,size=36){
 let half=width/2,space=G.zh?size*Math.max(2.3,label.length*.48):size*4.37;
 for(let d of [-1,1]){
   let a=x+d*space,b=x+d*half;
   const g=gradient(a,y,b,y,[gold,'#f5c56e','#f6c66800']);line(a,y,b,y,g,2.2);line(a+d*13,y+6,b,y+6,g,1);
   poly([a-5,y,a,y-5,a+5,y,a,y+5],gold);flake(b-d*23,y,12,gold)
 }
 text(label,x,y,size,'#fff3c3','center',space*2-24,.065,5,ink,2)
}
const flakes=Array.from({length:175},(_,i)=>[Math.random()*1650,Math.random()*960,.48+Math.random()**3*2.4,Math.random()*6]);
function snow(front=false){
 const t=G.reduced?0:G.t; c.fillStyle='#effbff';
 for(const [a,b,r,z] of flakes){
   if((r>2.15)!==front)continue;
   const x=(a+1700+t*.26*r+19*Math.sin(z+t*.023))%1660-25,y=(b+t*.88*r)%960-30;
   c.globalAlpha=(front?.5:.27)+Math.sin(z+t*.035)*.16;c.beginPath();c.arc(x,y,r*1.48,0,Math.PI*2);c.fill()
 }c.globalAlpha=1
}
function portrait(id,x,y,w,h,flip=false){
 const im=art.portraits,u=im.width/4,src=u-7,v=src*Math.min(1,w/h),z=src*Math.min(1,h/w);
 c.save();if(flip){c.translate(x+w,y);c.scale(-1,1);x=y=0}
 c.drawImage(im,(id%4+.5)*u-v/2,(id<4?.5:1.5)*u-z/2,v,z,x,y,w,h);c.restore()
}
function costume(side){return (G.slots[side]+(side===1&&G.ids[0]===G.ids[1]&&G.slots[0]===G.slots[1]?1:0))%3}
function costumeFilter(s){return ['none','hue-rotate(165deg) saturate(1.3)','sepia(.65) contrast(1.15) saturate(1.65)'][costume(s)]}
function hero(s,x,floor,h,width,flip=s===1){
 const id=G.ids[s],key=id<4?'heroes':'rivals',box=ATLAS[key][id%4];
 const w=width||h*box[2]/box[3];
 c.save();c.translate(x,floor);if(flip)c.scale(-1,1);
 if(costume(s))c.filter=costumeFilter(s);
 c.drawImage(art[key],...box,-w/2,-h,w,h);c.restore()
}
let regions=[];
function hotspot(id,label,x,y,w,h,action){
 regions.push({id,label,x,y,w,h,action});return G.hover===id
}
function icon(name,x,y,r,color='#f5faff'){
 c.save();c.translate(x,y);c.scale(r/20,r/20);c.lineCap='round';c.lineJoin='round';
 const l=(a,b,d,e,s=3)=>line(a,b,d,e,color,s);
 if(name==='sound'){
   poly([-17,-6,-10,-6,0,-14,0,14,-10,6,-17,6],color);
   if(G.mute){l(6,-5,16,5);l(6,5,16,-5)}else for(let a of [10,17]){c.beginPath();c.arc(-1,0,a,-.8,.8);c.strokeStyle=color;c.lineWidth=3;c.stroke()}
 }else if(name==='screen'){
  for(let d of [-1,1])for(let k of [-1,1]){l(15*d,14*k,15*d,6*k);l(15*d,14*k,7*d,14*k)}
 }else if(name==='pad'){
   c.beginPath();c.moveTo(-16,-6);c.bezierCurveTo(-13,-16,-6,-10,0,-10);c.bezierCurveTo(6,-10,13,-16,16,-6);
   c.bezierCurveTo(23,13,17,18,9,8);c.lineTo(-9,8);c.bezierCurveTo(-17,18,-23,13,-16,-6);c.strokeStyle=color;c.lineWidth=3;c.stroke();
   l(-12,-2,-4,-2);l(-8,-6,-8,2);l(6,0,6,.5,4);l(11,-4,11,-3.5,4)
 }else if(name==='pause'){l(-6,-11,-6,11,7);l(6,-11,6,11,7)}
 else if(name==='close'){l(-10,-10,10,10);l(-10,10,10,-10)}
 else if(name==='check'){l(-11,0,-3,8,4);l(-3,8,12,-9,4)}
 else if(name==='down'){l(-6,-3,0,3);l(6,-3,0,3)}
 else if(name==='left'||name==='right'){let d=name==='left'?-1:1;l(-6*d,-11,5*d,0,5);l(-6*d,11,5*d,0,5)}
 c.restore()
}
function chip(id,x,y,w,label,act,symbol,dropdown=false){
 const over=hotspot(id,label,x,y,w,54,act);
 rect(x,y,w,54,over?'#235081':'#061329db',over?gold:'#93aabe',2,8);
 if(symbol)icon(symbol,x+(w<=72?w/2:31),y+27,19);
 if(!symbol||w>72)text(label,x+w/2+(symbol?17:0)-(dropdown?12:0),y+27,26,'white','center',w-18-(dropdown?20:0)-(symbol?32:0),.04);
 if(dropdown)icon('down',x+w-22,y+27,21,gold)
}
function button(id,label,x,y,w,h,fn,hot=false,accent=0){
 const on=hotspot(id,label,x,y,w,h,fn)||hot;
 const rim=on||accent?vert(y,h,'#fff6bd','#f6a12c','#ffe496'):'#7c93b2';
 const red=accent||on;
 c.save();c.translate(x+w/2,y+h/2);c.transform(1,0,-.105,1,0,0);x=-w/2;y=-h/2;
 const bg=red?vert(y,h,on?'#ff653b':'#f6442a','#cb1321','#870825'):vert(y,h,'#213856','#081327');
 rect(x-3,y-2,w+6,h+8,'#070b1c',ink,5,11);rect(x,y,w,h,bg,rim,red?4:2,9);
 rect(x+5,y+5,w-10,h-10,null,red?'#fff7b67d':'#afdaff39',1.5,6);
 if(accent){poly([x+10,y+6,-x-10,y+6,-x-6,0,x+6,6],'#ffffff19');
  for(let k of [-1,1])for(let i=0;i<2;i++)icon(k===-1?'right':'left',k*(w/2-43+i*15+(G.reduced?0:Math.sin(G.t*.09)*4)),0,17,i?'#ffba5d':gold)
 }
 text(label,0,0,accent?60:36,'#fff6d3','center',w-(accent?140:25),.02,accent?6:3,red?'#700720':ink,accent?2:0);c.restore()
}
function drawSide(s){
 const i=G.ids[s],active=G.editing===s,d=s?-1:1,x=s?1385:215,color=col[s],edge=s?1600:0;
 const n=G.reduced?0:1-ease((G.t-G.changed[s])/17),bounce=G.reduced?0:Math.sin(G.t*.065+s*1.4)*4;
 let height=[731,689,743,735,738,712,702,738][i],w=[444,404,444,403,374,421,389,384][i];
 glow(x,435,320,color+'50',1.3);glow(x,820,245,'#020619ae',.17);
 hero(s,x-d*n*89,846,height+bounce,w);
 if(n>0)glow(x,410,300,'#ffffff'+Math.round(n*170).toString(16).padStart(2,'0'),1.35);
 let g=gradient(edge,0,edge+d*448,0,['#031328fb','#04162aee','#031229d9','#030e1d00']);
 fill(s?1152:0,585,448,248,g);
 fill(s?1152:0,551,448,34,vert(551,34,'#02091600','#030d1b92'));
 const lineG=gradient(edge,0,edge+d*448,0,[color,color,color+'00']);
 c.save();c.shadowColor=color;c.shadowBlur=15;line(edge,584,edge+448*d,584,lineG,4);line(edge,831,edge+448*d,831,lineG,3);c.restore();
 const left=s?1211:35;
 const selected=hotspot('side'+s,player(s)+' '+nameOf(i,true),s?1168:0,130,432,700,()=>setSide(s));
 c.save();c.translate(edge+d*86,555);c.transform(1,0,-.12,1,0,0);
 rect(-62,-27,124,55,vert(-27,55,deep[s],s?'#043923':'#002870'),color,2,6);
 text(player(s),0,0,43,'white','center',95,.04,4,ink);
 c.restore();
 if(active||selected){
   const k=edge+d*181;
   poly([k-11*d,544,k+3*d,555,k-11*d,566],color);
   text(tr('SELECTING','選角中'),k+d*84,555,24,color,'center',132,.08,5,ink,1);
 }
 text(nameOf(i,true),left+167,619,46,'white','center',340,.09,5,ink);
 const stats=BrawlSim.roster[i];
 [stats.power,stats.speed,stats.reach].forEach((v,k)=>{
  let y=665+37*k;
  text([tr('POWER','力量'),tr('SPEED','速度'),tr('RANGE','距離')][k],left+13,y,27,'#edf6ff','left',128,.06);
  for(let j=0;j<5;j++)star(left+161+j*38,y,16,j<v?vert(y-15,30,'#fff8be','#ffdf70','#ff992e'):'#132c47',j<v?'#ffdb7c':'#92aec6',1.6)
 });
 line(left+12,767,left+338,767,'#afd5ee60',1.3);
 text(tr('SPECIAL','必殺技'),left+13,796,25,color,'left',108,.05);
 text(special(i),left+338,795,29,'#fff0bb','right',215,.09)
}
function card(i){
 const x=446+i%4*180,y=230+(i>>2)*229,w=168,h=215;
 const sides=[0,1].filter(s=>G.ids[s]===i),side=sides.includes(G.editing)?G.editing:sides[0],sel=side!=null;
 const over=hotspot('card'+i,nameOf(i,true),x,y,w,h,()=>choose(i));
 c.save();c.translate(x+w/2,y+h/2);
 if(over&&!G.reduced)c.scale(1.034,1.034);
 c.translate(-w/2,-h/2);
 if(sel||over){c.shadowColor=sel?col[side]:gold;c.shadowBlur=sel?22:15}
 const border=sel?col[side]:over?'#fff5d5':vert(0,h,'#fadf9b','#84603e','#fbd689');
 rect(-2,-2,w+4,h+4,'#041227','#071328',4,4);
 rect(0,0,w,h,ink,border,sel?5:3,3);
 c.shadowBlur=0;
 portrait(i,4,4,w-8,h-8);
 fill(4,119,w-8,h-123,vert(119,h-122,'#00061600','#01091b9c','#010819f8'));
 if(sel){
   let g=vert(4,h-8,col[side]+'38',col[side]+'00',col[side]+'00',col[side]+'45');fill(4,4,w-8,h-8,g)
   rect(3,3,w-6,h-6,null,'#eaffff',1.6,1);
   for(let s of sides){
    c.save();if(s){c.translate(w,0);c.scale(-1,1)}
    poly([0,0,79,0,63,38,0,38],vert(0,38,deep[s],s?'#006e42':'#09459c'),col[s],2);
    if(s)c.scale(-1,1);text(player(s),s?-33:32,18,27,'white','center',54,.10,3,ink);c.restore()
   }
   if(side===G.editing){glow(w/2,h,78,col[side]+'a0',.14);star(w/2,h,8,'#fff',col[side],1,4)}
 }
 text(nameOf(i),w/2,h-26,28,'#fff','center',w-12,.05,4,ink);
 c.restore()
}
function footer(){
 fill(0,835,1600,65,'#040d1ff2');line(0,835,1600,835,'#95b1c5',2);
 const actions=[
 ['Q',tr('SWITCH SIDE','切換玩家'),()=>setSide(1-G.editing),'switch',258],
 ['R',tr('RANDOM','隨機選角'),randomFighter,'random',217],
 ['V',tr('CHANGE COLOR','切換配色'),changeColor,'color',296],
 ['H',tr('CONTROLS','操作說明'),()=>openMenu('help'),'help',232]
 ];
 if(G.gamepad)actions.forEach((a,i)=>a[0]=['X','Y','RB','LB'][i]);
 let x=800-actions.reduce((n,a)=>n+a[4],0)/2;
 for(let [key,label,act,id,w] of actions){
  const over=hotspot(id,label,x,838,w,60,act);let a=x+17;
  const k=G.touch?0:44;
  if(k){rect(a,850,36,35,vert(850,35,'#354c69','#0c182c'),over?gold:'#bfd1de',1.8,6);text(key,a+18,867,24,gold,'center',29)}
  text(label,x+w/2+k*.43,868,G.touch?30:25,over?gold:'#f5faff','center',w-k-54,.025);
  x+=w;if(act!==actions[3][2])line(x,854,x,881,'#a2c7f24b',2)
 }
}
function selectScreen(){
 c.drawImage(art.select,0,0,1600,900);
 fill(0,0,1600,900,vert(0,900,'#040f2720','#03102616','#061b3844','#03112755'));
 for(let x of [65,1535,404,1196])glow(x,x===65||x===1535?425:475,128,'#ff8a293f',1.12+Math.sin(G.t*.165+x)*.2);
 snow();drawSide(0);drawSide(1);snow(true);
 c.drawImage(art.logo,432,4,736,164);
 ornament(tr('SELECT YOUR FIGHTER','選擇角色'),800,187,683,36);
 for(let i=0;i<8;i++)card(i);
 chip('mode',30,30,203,[tr('VS CPU','人機對戰'),tr('LOCAL VS','雙人對戰'),tr('PRACTICE','練習模式'),tr('ARCADE','街機模式')][G.mode],()=>openMenu('mode'),'pad',true);
 if(!G.mode||G.mode===3)chip('difficulty',244,30,146,['',tr('EASY','簡單'),tr('NORMAL','普通'),tr('HARD','困難')][G.difficulty],()=>openMenu('difficulty'),null,true);
 chip('venue',1199,30,140,tr('STAGE','場地'),()=>openMenu('venue'),null,true);
 chip('lang',1352,30,78,tr('繁中','EN'),language);
 chip('sound',1442,30,58,tr('Sound','音效'),mute,'sound');
 chip('screen',1512,30,58,tr('Fullscreen','全螢幕'),fullscreen,'screen');
 if(G.mode===3)text(tr('7 RIVALS','七戰挑戰'),502,755,27,gold,'center',140,.06,5,ink);
 button('fight',G.mode===2?tr('TRAIN','練習'):tr('FIGHT!','開戰！'),607,710,386,92,begin,false,1);
 footer()
}
