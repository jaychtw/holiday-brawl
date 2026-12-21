/* Verify the menu, controller state and match lifecycle in the real scripts.
 * Stub only platform services. This test does not verify pixels or browser audio. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const noop=()=>{};
const mock=()=>({style:{},dataset:{},events:{},attr:{},setAttribute(k,v){this.attr[k]=v},
 getAttribute(k){return this.attr[k]},appendChild:noop,remove:noop,focus:noop,setPointerCapture:noop,
 addEventListener(k,f){this.events[k]=f},getBoundingClientRect(){return {left:0,top:0,width:1600,height:900}}});
async function game(){
 const draw=new Proxy({},{get:(obj,key)=>obj[key]||(()=>({addColorStop:noop}))});
 const canvas={...mock(),getContext:()=>draw};
 const elements={stage:canvas};
 const obj={...mock(),console,navigator:{},matchMedia:()=>({matches:false}),requestAnimationFrame:noop,
   setTimeout,clearTimeout,clearInterval,setInterval,
   Image:class {width=1440;decode(){assert.ok(fs.existsSync(path.join(root,this.src)))}},
   document:{...mock(),documentElement:{},fonts:{load:noop},getElementById:id=>elements[id]??(elements[id]=mock()),createElement:mock}};
 obj.window=obj;
 const ctx=vm.createContext(obj),run=code=>vm.runInContext(code,ctx);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))await run(fs.readFileSync(path.join(root,file),'utf8'));
 const click=id=>run('menuButtons.get('+JSON.stringify(id)+').events.click({preventDefault(){},detail:1});draw()');
 const advance=n=>run('for(let i=0;i<'+n+';i++)tick();draw()');
 return {obj,canvas,run,click,advance}
}
test('start, skip, pause, controls, reset and return to select',async()=>{
 const {run,click,advance}=await game();
 click('lang');assert.equal(run('G.zh'),true);click('card4');click('side1');click('card2');
 click('venue');click('opt1');click('fight');advance(33);click('skip');advance(93);
 assert.equal(run('venue()'),1);assert.equal(run('G.ids.join()'),'4,2');
 click('pause');const n=run('G.sim.frame');advance(120);assert.equal(run('G.sim.frame'),n);
 click('opt1');click('motion');click('back');click('opt2');assert.equal(run('G.scene'),'vs');
 click('skip');click('pause');click('opt3');assert.equal(run('G.scene'),'select')
});
test('independent fingers and keyboard input in local mode',async()=>{
 const {obj,canvas,run,click,advance}=await game();
 click('mode');click('opt1');click('fight');click('skip');advance(95);
 assert.equal(run('G.sim.cpu[1]'),0);
 const tap=(pointerId,clientX,clientY)=>canvas.events.pointerdown({pointerId,clientX,clientY,pointerType:'touch'});
 tap(1,235,641);tap(2,1441,551);
 assert(run('input(0).right && input(1).heavy'));advance(1);canvas.events.pointercancel({pointerId:1});assert(run('!input(0).right && input(1).heavy'));
 advance(2);assert.equal(run('G.sim.fighters[1].move'),'heavy');canvas.events.pointerup({pointerId:2});
 obj.events.keydown({target:{},code:'KeyH',preventDefault:noop});advance(1);assert.equal(run('G.sim.fighters[0].move'),'special')
});
test('practice is untimed and a charged super is always available',async()=>{
 const {run,click,advance}=await game();click('mode');click('opt2');click('fight');advance(95);
 assert.equal(run('G.sim.cpu[1]'),0);
 run('taps[0].special=true');advance(2);assert(run('G.sim.fighters[0].super'));
 advance(5500);assert.equal(run('G.scene'),'fight');assert.equal(run('G.sim.fighters[0].meter'),3)
});
test('VS CPU and Arcade both use the selected level and an active opponent',async()=>{
 for(const mode of [0,3])for(const level of [1,2,3]){
   const {run,click,advance}=await game();
   click('mode');click('opt'+mode);click('difficulty');click('opt'+(level-1));
   click('fight');click('skip');advance(89);
   assert.equal(run('G.sim.cpu[1]'),level);
   run('G.sim.seed=4321');
   advance(420);
   assert.ok(run('G.sim.fighters[0].hp < 1000'),'CPU should attack an idle player');
 }
});
test('arcade continues at the same opponent on a loss, then visits seven unique rivals',async()=>{
 const {run,click,advance}=await game();click('mode');click('opt3');click('fight');
 function finish(winner){
   for(let round=0;round<2;round++){
    run("for(let n=0;n<230 && G.scene!=='fight';n++)tick()");
    assert.equal(run('G.scene'),'fight');
    assert.equal(run('G.sim.cpu[1]'),run('G.difficulty'));
    run('G.sim.fighters['+(1-winner)+'].hp=0');advance(144)
   }
   assert.equal(run('G.scene'),'result');assert.equal(run('G.winner'),winner)
 }
 const rivals=new Set();finish(1);click('opt0');assert.equal(run('G.ids[1]'),1);
 for(let i=0;i<7;i++){
   assert.equal(run('venue()'),i%2);rivals.add(run('G.ids[1]'));finish(0);click('opt0')
 }
 assert.equal(rivals.size,7);assert(!rivals.has(0));assert.equal(run('G.tour.index'),0)
});
