'use strict';
const keys=new Set(),pointers=new Map(),taps=[{},{}],menuButtons=new Map();
let running=false,prevPad=[],padInput=[{},{}],idlePaint=0;
function validKey(k){return /^(Arrow(Left|Up|Right|Down)|Space|Enter|Escape|Key[WASDQRGHTFIVJKLMP]|NumpadEnter)$/.test(k)}
function say(s){$('status').textContent=s}
function storePrefs(){
 try{localStorage.setItem('holiday-brawl-v1',JSON.stringify([G.zh,G.mute,G.difficulty,G.reduced]))}catch{}
}
function preferences(){
 try{
  const pref=JSON.parse(localStorage.getItem('holiday-brawl-v1'));
  if(pref&&pref.length===4){G.zh=!!pref[0];G.mute=!!pref[1];G.difficulty=clamp(+pref[2]||2,1,3);G.reduced=!!pref[3]}
 }catch{}
 SFX.mute(G.mute);translateUI()
}
function translateUI(){
 document.documentElement.lang=G.zh?'zh-Hant':'en';
 $('turn').textContent=tr('Rotate for a larger play area','橫向遊玩，畫面更大');
 $('buttons').setAttribute('aria-label',tr('Game controls','遊戲操作'));
 $('tips').textContent=tr('Choose with the arrows. Q switches sides. H shows controls. Enter starts the fight. Escape pauses.','方向鍵選角，Q 切換玩家，H 操作說明，Enter 開戰，Escape 暫停。')
}
function language(){G.zh=!G.zh;storePrefs();translateUI();SFX.play('select')}
function mute(){G.mute=!G.mute;SFX.mute(G.mute);storePrefs();SFX.play('select');say(G.mute?tr('Muted','靜音'):tr('Sound on','音效開啟'))}
async function fullscreen(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else{const el=document.documentElement;await(el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
 }catch{G.toast=tr('Fullscreen is unavailable here. Open the file in a browser.','此處無法切換全螢幕，請用瀏覽器開啟檔案。');G.toastUntil=G.t+210}
}
function choose(i,quiet=false){
 const s=G.editing;G.ids[s]=i;G.changed[s]=G.t;
 SFX.play(quiet?'hover':'select',i);say(player(s)+' · '+nameOf(i,true)+' · '+special(i))
}
function setSide(s){G.editing=s;SFX.play('select');say(player(s)+' · '+nameOf(G.ids[s],true))}
function randomFighter(){choose((G.ids[G.editing]+1+Math.floor(Math.random()*7))%8,true);SFX.play('random')}
function changeColor(){let s=G.editing;G.slots[s]=(G.slots[s]+1)%3;G.changed[s]=G.t-7;SFX.play('select')}
function clearInput(){keys.clear();pointers.clear();for(let s of [0,1]){taps[s]={};padInput[s]={}}}
function scene(name){G.scene=name;G.ticks=0;G.hover='';G.overlay='';G.cursor=0}
function begin(){
 if(G.mode===3&&G.scene==='select'){
   const rivals=names.map((_,i)=>i).filter(i=>i!==G.ids[0]&&i!==G.ids[1]);
   for(let i=rivals.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rivals[i],rivals[j]]=[rivals[j],rivals[i]]}
   if(G.ids[0]!==G.ids[1])rivals.unshift(G.ids[1]);
   G.tour={rivals,index:0};G.ids[1]=rivals[0]
 }
 G.round=1;G.score=[0,0];G.keep=[0,0];G.winner=null;clearInput();SFX.music('off');SFX.play('start');
 if(G.mode===2)return startRound();
 scene('vs');say(nameOf(G.ids[0],true)+' VS '+nameOf(G.ids[1],true))
}
function startRound(){
 clearInput();scene('intro');
 const drill=G.mode===2;
 const opponentLevel=G.mode===0||G.mode===3?G.difficulty:0;
 G.sim=new BrawlSim(...G.ids,{cpu:[0,opponentLevel],seed:Math.floor(Math.random()*4294967296),meter:drill?[3,0]:G.keep});
 Object.assign(G,{trail:[1,1],zoom:1.09,shake:0,flash:0,cinema:null,center:800,callouts:[{life:0},{life:0}],fx:new BrawlEffects()});
 SFX.music('fight');SFX.play('round');say(drill?tr('Practice','練習模式'):tr('Round ','第 ')+G.round+tr('',' 回合'))
}
function restart(){G.mode===2?startRound():begin()}
function quit(){G.tour=null;scene('select');G.editing=0;clearInput();SFX.music('menu');SFX.play('cancel');say(tr('Select your fighter','選擇角色'))}
function openMenu(name){
 clearInput();G.overlay=name;G.hover='';G.cursor=name==='difficulty'?G.difficulty-1:name==='mode'?G.mode:name==='venue'?G.stage:0;
 if(G.scene!=='select')SFX.music('off');SFX.play(name==='pause'?'pause':'select')
}
function pause(help=false){
 if(!['fight','intro'].includes(G.scene)||G.overlay)return;
 openMenu(help?'help':'pause');say(tr('Paused','已暫停'))
}
function resume(){
 G.overlay='';G.hover='';clearInput();
 if(G.scene!=='select')SFX.music('fight');SFX.play('cancel')
}
function back(){
 if(G.overlay==='help'&&G.scene!=='select')return openMenu('pause');
 if(G.overlay)return resume();
 if(G.scene==='select'){setSide(1-G.editing);return}
 if(G.scene==='result'||G.scene==='vs')return quit();
 pause()
}
function hitEvent(e){
 const side=e.side,sim=G.sim,pan=e.x/800-1;
 let sound=e.type;G.fx.push(e,sim);
 if(e.type==='special'){
  if(e.super){G.cinema={id:e.id,side,life:32};sound='super'}
 }else if(e.type==='hit'){
  G.shake=e.super?15:e.heavy?9:4;G.flash=e.super?6:e.heavy?2:0;
  sound=e.heavy?'heavy':'light';
  if(e.combo===3)SFX.play('combo');
  if(e.counter||e.armor)G.callouts[e.armor?1-side:side]={label:e.armor?tr('ARMOR','霸體'):tr('COUNTER!','反擊！'),life:43}
 }else if(e.type==='block'){G.shake=3}
 else if(e.type==='down'){sound='land';G.shake=4}
 else if(e.type==='clash'){sound='block';G.flash=2}
 else if(e.type==='full'){sound='combo'}
 else if(e.type==='ko'){
  scene('outro');G.shake=17;G.flash=5;G.cinema=null;
  sound=e.finish==='TIME'?'time':'ko';if(sim.winner!==2)G.score[sim.winner]++;
  say(e.finish+' · '+(sim.winner===2?tr('Draw','平手'):nameOf(G.ids[sim.winner])+tr(' wins',' 勝出')));
  SFX.music('off')
 }
 SFX.play(sound,e.id,pan)
}
function tick(){
 G.t++;
 if(G.overlay)return;
 G.ticks++;
 if(G.scene==='vs'){
  if(G.ticks===11)SFX.play('vs');if(G.ticks>=111)startRound();return
 }
 if(G.scene==='intro'){
  if(G.ticks===56)SFX.play('fight');
  if(G.ticks>=89){scene('fight');say(tr('Fight!','開戰！'))}
  return
 }
 if(!['fight','outro'].includes(G.scene))return;
 const sim=G.sim,drill=G.mode===2;
 G.shake*=.82;G.flash=Math.max(0,G.flash-1);G.fx.step();
 if(G.cinema&&!--G.cinema.life)G.cinema=null;
 for(let o of G.callouts)if(o.life>0)o.life--;
 if(drill){
  sim.remaining=5400;sim.fighters[0].meter=3;
  const dummy=sim.fighters[1];if(!dummy.chain&&dummy.state==='idle')dummy.hp=1000;
  if(dummy.hp<400)dummy.hp=1000
 }
 const events=sim.step(input(0),input(1));for(let e of events)hitEvent(e);
 for(let s of [0,1]){
  taps[s]={};
  let hp=sim.fighters[s].hp/1000;
  if(hp>G.trail[s])G.trail[s]=hp;
  if(!sim.freeze)G.trail[s]+=Math.max(-.014,(hp-G.trail[s])*.12)
 }
 let [a,b]=sim.fighters;
 const gap=Math.abs(a.x-b.x),air=Math.max(0,795-Math.min(a.y,b.y));
 let z=clamp(1.24-gap*.00016-Math.max(0,air-65)*.00064,1,1.195);
 if(G.cinema)z+=.038;
 G.zoom+=(z-G.zoom)*.105;
 // Track a corner exchange as it moves, with some breathing room outside the ring.
 const half=800/G.zoom-172;
 G.center+=(clamp((a.x+b.x)/2,half,1600-half)-G.center)*.16;
 G.center=clamp(G.center,half,1600-half);
 if(G.scene==='outro'&&G.ticks>=143){
  if(Math.max(...G.score)===2){
    G.winner=sim.winner;scene('result');SFX.music('victory');SFX.play('victory')
  }else{
    if(sim.winner!==2)G.round++;
    G.keep=sim.fighters.map(f=>f.meter);startRound()
  }
 }
}
function modalBox(w,h,title,close=true){
 regions=[];fill(0,0,1600,900,'#010814bb');
 let x=800-w/2,y=450-h/2;
 rect(x,y,w,h,vert(y,h,'#13304c','#081932','#050e20'),vert(y,h,'#fff0af','#ad7240','#eac579'),4,21);
 rect(x+8,y+8,w-16,h-16,null,'#7397b977',1.25,17);
 ornament(title,800,y+61,w-148,42);
 if(close)chip('close',x+w-81,y+28,54,tr('Back','返回'),back,'close')
}
function options(){
 switch(G.overlay){
 case 'venue':return [[tr('HOLIDAY PARADE','聖誕大遊行'),()=>{G.stage=0;resume()}],[tr('FROST RING','冰霜競技場'),()=>{G.stage=1;resume()}]];
 case 'mode':return [tr('VS CPU','人機對戰'),tr('LOCAL VS','雙人對戰'),tr('PRACTICE','練習模式'),tr('ARCADE','街機模式')].map((label,i)=>[label,()=>{G.mode=i;resume()}]);
 case 'difficulty':return [tr('EASY','簡單'),tr('NORMAL','普通'),tr('HARD','困難')].map((label,i)=>[label,()=>{G.difficulty=i+1;storePrefs();resume()}]);
 case 'pause':return [[tr('RESUME','繼續對戰'),resume],[tr('CONTROLS','操作說明'),()=>openMenu('help')],[G.mode===2?tr('RESET','重設'):tr('RESTART MATCH','重新比賽'),restart],[tr('CHARACTER SELECT','重新選角'),quit]];
 case 'help':return [[tr('BACK','返回'),back]];
 default:{
   const next=G.mode===3&&G.winner===0&&G.tour.index<6;
   return [[next?tr('NEXT RIVAL','下一位對手'):G.mode===3?(G.winner===0?tr('PLAY AGAIN','再玩一次'):tr('CONTINUE','再挑戰')):tr('REMATCH','再戰一場'),()=>{
     if(next)G.ids[1]=G.tour.rivals[++G.tour.index];
     else if(G.mode===3&&G.winner===0)G.tour.index=0,G.ids[1]=G.tour.rivals[0];
     begin()
   }],[tr('CHARACTER SELECT','重新選角'),quit]]
 }
 }
}
function helpScreen(){
 modalBox(1190,814,tr('CONTROLS','操作說明'));const local=G.mode===1;
 const actions=tr(['MOVE','JUMP / CROUCH','LIGHT','HEAVY','SPECIAL','GUARD'],['移動','跳躍／蹲下','輕擊','重擊','必殺技','防禦']);
 const cols=[[tr('ACTION','動作'),...actions],['P1','A   D','W   S',...(local?['F','G','H','T']:['J','K','L','I'])],
  [local?'P2':tr('GAMEPAD','手把'),...(local?['←   →','↑   ↓','J','K','L','I']:['←   →','↑   ↓','A','B','Y','X'])]];
 for(let i=0;i<7;i++){
   const y=169+46*i;fill(256,y-22,514,44,i%2?'#243b59':'#152d4b');
   for(let j=0;j<3;j++)text(cols[j][i],[278,563,690][j],y,25,!i?gold:j===0?'white':col[j-1],!j?'left':'center',!j?212:130,.02)
 }
 const info=[
  [tr('COMBO','連擊'),tr('Light → Light → Heavy → Special','輕擊 → 輕擊 → 重擊 → 必殺技')],
  [tr('DASH & SWEEP','衝刺與掃腿'),tr('Double-tap a direction to dash. Crouch + Heavy sweeps.','連按兩次方向鍵衝刺。蹲下＋重擊可掃腿。')],
  [tr('DEFENSE','防禦'),tr('Hold back or Guard. Crouch to block lows. Stand for jump attacks.','按住後退或防禦。蹲防下段，站防跳躍攻擊。')],
  [tr('SUPER','超必殺技'),tr('Fill all three bars, then press Special for a stronger attack.','蓄滿三格能量後，按必殺技即可使出強化攻擊。')]
 ];
 for(let j=0;j<4;j++){
  let y=164+j*82;text(info[j][0],829,y,27,gold,'left',493,.05);text(info[j][1],829,y+34,25,'#f0f7ff','left',517)
 }
 line(256,482,1343,482,'#576f8f');
 for(let s=0;s<2;s++){
   let id=G.ids[s],x=257+s*557;
   portrait(id,x,511,87,87,s);rect(x,511,87,87,null,col[s],2,0);
   text(player(s)+'   '+special(id),x+106,530,29,col[s],'left',413,.08);
   text(tr(moveInfo[id],moveCN[id]),x+106,573,25,'white','left',421)
 }
 text(tr('First to two rounds wins. Esc pauses. In practice, the opponent stands still and your meter stays full.','先贏兩回合者獲勝。Esc 暫停。練習模式的對手不會反擊，能量保持全滿。'),800,645,26,'#ddeeff','center',1100);
 text(G.touch?tr('Slide your thumb to move. Tap L, H, S or G for Light, Heavy, Special or Guard.','滑動拇指移動。L 輕擊、H 重擊、S 必殺技、G 防禦。'):tr('Use a gamepad or keyboard. Hold Light to keep jabbing. Jump and attack for an overhead.','可用手把或鍵盤。按住輕擊連續出拳，跳起攻擊可破解蹲防。'),800,683,25,'#b8cce4','center',1080);
 button('motion',tr('REDUCED MOTION  ','減少動態效果  ')+(G.reduced?tr('ON','開'):tr('OFF','關')),373,741,408,69,()=>{G.reduced=!G.reduced;storePrefs();SFX.play('select')});
 button('back',tr('BACK','返回'),838,741,359,69,back,true)
}
function modal(){
 if(G.overlay==='help')return helpScreen();
 if(G.overlay==='venue'){
   modalBox(1080,504,tr('SELECT STAGE','選擇場地'));
   options().forEach(([label,action],s)=>{
      const x=324+s*490,y=323,w=462,h=260;
      const on=hotspot('opt'+s,label,x,y,w,h,action)||s===G.cursor;
      rect(x-3,y-3,w+6,h+6,ink,on?gold:'#7397b9',on?5:2,3);
      c.drawImage(s?art.select:art.arena,x,y,w,h);
      fill(x,y+156,w,104,vert(y+156,104,'#06132800','#061328f9'));
      text(label,x+w/2,y+217,39,on?gold:'white','center',400,.09,5);
      if(s===G.stage){star(x+37,y+37,24,gold,ink,3)}
   });
   text(tr('In Arcade, the stage changes after each win.','街機模式每次獲勝後會切換場地。'),800,643,27,'#d9edff');
   return
 }
 let type=G.overlay,list=options(),paused=type==='pause',w=686,h=paused||type==='mode'?616:457;
 modalBox(w,h,paused?tr('PAUSED','暫停'):type==='mode'?tr('BATTLE MODE','對戰模式'):tr('DIFFICULTY','難度'));
 list.forEach(([label,act],i)=>button('opt'+i,label,560,450-h/2+121+92*i,480,71,act,i===G.cursor));
 if(type==='mode')text(tr('Arcade • Defeat all seven rivals.','街機模式 • 擊敗七名對手。'),800,671,29,gold,'center',572,.04);
 if(paused){
   chip('sound',555,655,172,tr(G.mute?'MUTED':'SOUND',G.mute?'靜音':'音效'),mute,'sound');
   chip('lang',744,655,111,tr('繁中','EN'),language);
   chip('screen',874,655,174,tr('SCREEN','全螢幕'),fullscreen,'screen')
 }
}
function result(){
 const w=G.winner,id=G.ids[w];
 c.drawImage(art.select,0,0,1600,900);fill(0,0,1600,900,'#01091ddb');snow();
 glow(465,426,501,col[w]+'70');hero(w,442,1270,1225,693,false);
 fill(0,775,1600,125,vert(775,125,'#02091c00','#02091cf5'));
 const x=1110;
 const wonTour=G.mode===3&&G.winner===0&&G.tour.index===6;
 ornament(wonTour?tr('ARCADE CLEAR','闖關成功'):G.mode===3?tr('ARCADE ','街機 ')+(G.tour.index+1)+' / 7':tr('MATCH RESULT','比賽結果'),x,151,623,38);
 if(wonTour)for(let i=0;i<7;i++)star(x+(i-3)*55,77,19,gold,ink,2);
 punch(nameOf(id,true),x,281,112,772,['#fff','#ffe596','#ffa331']);
 text(player(w)+'  '+tr('WINS','獲勝'),x,390,73,col[w],'center',493,.13,8);
 text('P1    '+G.score[0]+'   –   '+G.score[1]+'    '+player(1),x,491,52,'#fff4d8','center',475,.02,6);
 options().forEach(([label,act],i)=>button('opt'+i,label,x-246,590+103*i,492,79,act,i===G.cursor));
 snow(true)
}
function navigate(key){
 if(G.overlay||G.scene==='result'){
   const items=options(),n=items.length;
   if(key==='Escape'||key==='KeyP')back();
   else if(/^(Arrow(Up|Left)|Key[WA])$/.test(key)){G.cursor=(G.cursor+n-1)%n;SFX.play('hover')}
   else if(/^(Arrow(Down|Right)|Key[SD])$/.test(key)){G.cursor=(G.cursor+1)%n;SFX.play('hover')}
   else if(['Enter','Space','NumpadEnter'].includes(key))items[G.cursor][1]();
   return
 }
 if(key==='KeyM'){mute();return}
 if(G.scene==='select'){
   const i=G.ids[G.editing];
   if(key==='KeyQ'||key==='Escape')setSide(1-G.editing);
   if(key==='KeyR')randomFighter();
   if(key==='KeyV')changeColor();
   if(key==='KeyH')openMenu('help');
   if(key==='KeyP')openMenu('mode');
   if(key==='ArrowLeft'||key==='KeyA')choose((i+7)%8,true);
   if(key==='ArrowRight'||key==='KeyD')choose((i+1)%8,true);
   if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(key))choose((i+4)%8,true);
   if(['Enter','Space','NumpadEnter'].includes(key))begin();
 }else if(key==='Escape'||key==='KeyP')back();
 else if(key==='Enter'||key==='Space'){
   if(G.scene==='vs')startRound();
   else if(G.scene==='intro'){G.ticks=88;SFX.play('fight')}
   else if(G.scene==='outro'&&G.ticks>61)G.ticks=142
 }else if(key==='KeyR'&&G.mode===2)startRound();
}
const codes=['left','right','up','down','light','heavy','special','guard'];
const pc=['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','KeyI'],
 second=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyI'],
 first=pc.slice(0,4).concat(['KeyF','KeyG','KeyH','KeyT']);
function binding(key,side){return codes[(G.mode===1?(side?second:first):key.startsWith('Arrow')?second:pc).indexOf(key)]}
function input(s){
 if(s===1&&G.mode!==1)return {};
 const b={...padInput[s],...taps[s]};
 for(let k of keys){let a=binding(k,s);if(a)b[a]=true}
 for(let p of pointers.values())if(p.s===s)Object.assign(b,p.held);
 return b
}
function keyDown(e){
 if(e.ctrlKey||e.metaKey||e.altKey||!running||!validKey(e.code))return;
 if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;SFX.unlock();G.gamepad=false;
 if(e.target.tagName==='BUTTON')canvas.focus({preventScroll:true});
 keys.add(e.code);
 if(G.scene==='fight'&&!G.overlay){
   for(let s of [0,1]){const a=binding(e.code,s);if(a)taps[s][a]=true}
 }
 navigate(e.code)
}
function pads(){
 if(!navigator.getGamepads)return;
 let controllers;try{controllers=Array.from(navigator.getGamepads()).filter(Boolean).slice(0,2)}catch{return}
 for(let s=0;s<2;s++){
   const p=controllers[s];if(!p){padInput[s]={};prevPad[s]={};continue}
   const b=i=>!!p.buttons[i]?.pressed,held={left:b(14)||p.axes[0]<-.44,right:b(15)||p.axes[0]>.44,up:b(12)||p.axes[1]<-.56,down:b(13)||p.axes[1]>.56,
    light:b(0),heavy:b(1),special:b(3),guard:b(2)||b(7),start:b(9),lb:b(4),rb:b(5)};
   for(let k of Object.keys(held))if(held[k]&&!prevPad[s]?.[k]){
      SFX.unlock();G.gamepad=true;
      const menu=G.scene==='select'||G.overlay||G.scene==='result';
      const btn={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',light:'Enter',heavy:'Escape',special:'KeyR',guard:'KeyQ',start:'Enter',lb:'KeyH',rb:'KeyV'}[k];
      if(menu)navigate(btn);else if(k==='start')navigate(G.scene==='vs'?'Enter':'Escape')
   }
   prevPad[s]=held;padInput[s]=held
 }
}
// Multitouch controls use independent pointer capture and allow diagonal drags.
function touchLayout(s){
 const dual=G.mode===1;
 return {x:dual?(s?955:144):182,y:641,r:dual?111:136,ax:dual?(s?1441:613):1410,ay:630,spread:dual?79:95,btn:dual?47:55}
}
const buttons=[['light','L',-1,0],['heavy','H',0,-1],['special','S',1,0],['guard','G',0,1]];
function circle(x,y,r,fill,stroke,b=3){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=b;c.stroke()
}
function touchHUD(){
 for(let s=0;s<=(G.mode===1?1:0);s++){
  let {x,y,r,ax,ay,spread,btn}=touchLayout(s),b=input(s);
  circle(x,y,r,'#06163464','#e4f5ffd4',4);
  circle(x+((+!!b.right)-(+!!b.left))*r*.42,y+((+!!b.down)-(+!!b.up))*r*.42,r*.38,'#152f50cb',col[s]);
  c.save();c.translate(x,y);
  for(let k of ['up','right','down','left']){
    poly([-19,-r+36,0,-r+13,19,-r+36],b[k]?gold:'white',ink,2);c.rotate(Math.PI/2)
  }c.restore();
  for(let [key,letter,dx,dy] of buttons){
    let u=ax+spread*dx,v=ay+spread*dy;
    circle(u,v,btn,b[key]?'#ec9b18e9':key==='special'?'#a5102bbf':'#06132b9f',key==='special'?gold:'#d6f0ff',3);
    text(letter,u,v,btn*.92,'white','center',79,.12,5)
  }
  if(G.mode===1)text(player(s),x,y,32,col[s],'center',77,.09,4,ink)
 }
}
function pointerPos(e){
 const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*1600/b.width,(e.clientY-b.top)*900/b.height]
}
function beginPointer(e){
 if(G.overlay||!['fight','intro'].includes(G.scene))return;
 const [u,v]=pointerPos(e);
 if(!G.touch&&e.pointerType==='mouse')return;
 G.touch=true;
 const s=G.mode===1&&u>800?1:0,{x,y,r,ax,ay,btn,spread}=touchLayout(s);
 let p={s,held:{},stick:false};
 if(Math.hypot(x-u,y-v)<r*1.45){p.stick=true}
 else{
   let best=btn*1.45;
   for(let [k,,dx,dy] of buttons){
    const d=Math.hypot(u-ax-dx*spread,v-ay-dy*spread);
    if(d<best){best=d;p.held={[k]:true}}
   }
   if(!Object.keys(p.held).length)return
 }
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);movePointer(e);
 if(G.scene==='fight')Object.assign(taps[s],p.held)
}
function movePointer(e){
 let p=pointers.get(e.pointerId);if(!p?.stick)return;
 let [u,v]=pointerPos(e),{x,y,r}=touchLayout(p.s);
 let dx=(u-x)/r,dy=(v-y)/r;
 p.held={left:dx<-.24,right:dx>.24,up:dy<-.4,down:dy>.37}
}
function syncButtons(){
 const seen=new Set();
 for(const area of regions){
   seen.add(area.id);let el=menuButtons.get(area.id);
   if(!el){
     el=document.createElement('button');el.type='button';el.id='action-'+area.id;
     el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){G.hover=area.id;if(area.id.startsWith('card'))SFX.play('hover')}});
     el.addEventListener('pointerleave',()=>{if(G.hover===area.id)G.hover=''});
     el.addEventListener('click',e=>{
      e.preventDefault();SFX.unlock();if(e.detail!==0)canvas.focus({preventScroll:true});
      const target=regions.find(o=>o.id===area.id);if(target)target.action()
     });
     $('buttons').appendChild(el);menuButtons.set(area.id,el)
   }
   if(el.getAttribute('aria-label')!==area.label)el.setAttribute('aria-label',area.label);
   const pos=[area.x,area.y,area.w,area.h].join(',');
   if(el.dataset.rect!==pos){el.dataset.rect=pos;Object.assign(el.style,{left:area.x/16+'%',top:area.y/9+'%',width:area.w/16+'%',height:area.h/9+'%'})}
 }
 for(let [id,el] of menuButtons)if(!seen.has(id)){el.remove();menuButtons.delete(id)}
}
function draw(){
 regions=[];
 if(G.scene==='select')selectScreen();
 else if(G.scene==='vs')faceOff();
 else if(G.scene==='result')result();
 else fightScreen();
 if(G.overlay)modal();
 if(G.toastUntil>G.t){rect(340,690,920,66,ink,gold);text(G.toast,800,723,27,'white','center',890)}
 syncButtons()
}
let then=0,acc=0;
function loop(now){
 if(!then)then=now;
 acc+=Math.min(100,now-then);then=now;
 pads();
 let steps=0;
 while(acc>=1000/60){tick();acc-=1000/60;steps++}
 if(steps){
   // An idle menu has no input-sensitive simulation. Keep the arena at full refresh.
   if((!G.overlay&&G.scene!=='select'&&G.scene!=='result')||now-idlePaint>30){draw();idlePaint=now}
 }
 requestAnimationFrame(loop)
}
function loseFocus(){
 clearInput();then=0;
 if(['fight','intro'].includes(G.scene)&&!G.overlay)pause()
}
async function boot(){
 preferences();
 const files=['select','arena','portraits','logo',...Object.keys(ATLAS)];
 $('loaded').max=files.length;
 try{
  await Promise.all([...files.map(async key=>{
   const img=new Image();img.src=globalThis.PACK?.[key]||'assets/'+key+'.webp';await img.decode();
   art[key]=img;$('loaded').value++
  }),document.fonts.load('700 30px Display')])
 }catch(err){$('notice').textContent='Could not load game art. Please reopen the complete game.';console.error(err);return}
 window.addEventListener('keydown',keyDown);
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',loseFocus);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()});
 document.addEventListener('pointerdown',e=>{SFX.unlock();if(e.pointerType==='touch'){G.touch=true;G.gamepad=false}},{passive:true});
 canvas.addEventListener('pointerdown',beginPointer);
 canvas.addEventListener('pointermove',movePointer);
 for(let k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>pointers.delete(e.pointerId));
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 SFX.music('menu');running=true;draw();$('loading').remove();
 requestAnimationFrame(loop)
}
boot();
