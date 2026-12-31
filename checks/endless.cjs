// Drive the game's actual click handler, audio events and timers without a browser.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const noop=()=>{}, timers=new Map(), nodes=new Map(), store=new Map(), listeners={};
let now=1000, serial=0, seed=257;
function schedule(fn,delay=0){
 timers.set(++serial,{fn,at:now+delay});return serial;
}
function advance(until=()=>false){
 const end=now+60000;
 for(let i=0;i<100;i++){
  if(until())return;
  const [id,job]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]||[];
  if(!job||job.at>end){now=end;return}
  timers.delete(id);now=job.at;job.fn();
 }
 assert.fail('Timer loop');
}
function widget(){
 const classes=new Set();
 return {style:{setProperty:noop},dataset:{},innerHTML:'',clientWidth:640,
  classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:noop},
  setAttribute:noop,addEventListener:noop,querySelectorAll:()=>[],getBoundingClientRect:()=>({top:240}),
  showModal(){this.open=true},close(){this.open=false},
  plays:0,paused:true,readyState:4,pause(){this.paused=true},
  play(){this.plays++;this.paused=false;this.currentTime=0;this.ended=false;return Promise.resolve()}};
}
function get(key){if(!nodes.has(key))nodes.set(key,widget());return nodes.get(key)}
const ctx=vm.createContext({
 document:{body:get('body'),documentElement:get('html'),querySelector:get,querySelectorAll:()=>[],
  createElement:widget,addEventListener:(name,fn)=>listeners[name]=fn},
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
 window:{scrollTo:noop,scrollY:0},innerHeight:920,innerWidth:980,addEventListener:noop,
 performance:{now:()=>now},setTimeout:schedule,clearTimeout:id=>timers.delete(id),
 Garden:{set:noop,mood:noop,bounce:noop,portrait:noop},Orchard:{paint:noop},
 random:()=> (seed=seed*16807%2147483647)/2147483647
});
const evaluate=js=>vm.runInContext(js,ctx);
evaluate('Math.random=random');
for(const file of ['karuta/poems','karuta/practice','karuta/park','karuta/play','hyakunin-audio']){
 vm.runInContext(source(file+'.js'),ctx,{filename:file+'.js'});
}
const game=()=>evaluate('g'), voice=get('#voice'), dlg=get('#dialog'), page=source('index.html');
function press(act){
 const html=dlg.open?dlg.innerHTML:page+get('#field').innerHTML+get('#actions').innerHTML;
 assert(html.includes('data-act="'+act+'"'),'Missing button '+act+' in '+game().phase);
 const button=widget();button.dataset.act=act;
 listeners.click({target:{closest:()=>button}});
}
function playUpper(phase){
 advance(()=>!voice.paused);
 assert.equal(game().phase,phase);
 assert(!voice.paused,'Expected automatic audio in '+phase);
 assert(voice.src===evaluate("narration(g.n,'kami')"),'Expected the upper verse of the current card');
 if(phase==='listen')assert(!game().ready);
 voice.currentTime=1;voice.onplaying();
 if(phase==='listen')assert(game().ready&&!game().byText);
 else assert.equal(typeof voice.onended,'function');
}
function endVoice(){
 voice.paused=true;voice.ended=true;voice.onended?.();
}
function staysPut(){
 const snapshot=()=>[game().phase,game().step,game().n,game().ready,game().locked,voice.plays,evaluate('modal')];
 const before=snapshot();advance();assert.deepEqual(snapshot(),before);
}
function pair(){
 const g=game();assert(g.direct&&g.ready&&!g.locked);assert.equal(g.phase,'look');
 assert.equal(g.board.length,2);assert.notEqual(g.board[0],g.board[1]);
 return Array.from(g.board).sort();
}
function complete(cards){
 for(const phase of ['look','listen']){
  const taken=[];
  for(let i=0;i<2;i++){
   if(phase==='listen'){playUpper('listen');if(i===1)endVoice()}
   assert.equal(game().phase,phase);
   if(phase==='look'||i===1)staysPut();
   taken.push(game().n);press('take:'+game().n);
   if(phase==='look'){playUpper('teach');endVoice();if(i===0)advance()}
   else assert(voice.paused);
  }
  assert.deepEqual(taken.sort(),cards);
 }
}

press('pet:usagi');
const seen=new Set();
for(let i=0;i<51;i++){
 const cards=pair();
 cards.forEach(n=>seen.add(n));
 if(i===49)assert.equal(seen.size,100,'First pass should include every poem');
 complete(cards);
 if(i===0){press('again');staysPut();assert.deepEqual(pair(),cards);complete(cards)}
 advance();
 if(i===0){
  const dealt=pair(),deck=store.get('karuta-biyori:draw-v1:usagi');
  press('pause');press('lastPair');assert.deepEqual(pair(),cards);
  complete(cards);advance();assert.deepEqual(pair(),dealt);
  assert.equal(store.get('karuta-biyori:draw-v1:usagi'),deck);
 }
 assert(pair().every(n=>!cards.includes(n)),'Consecutive pairs must be disjoint');
}

// Pausing suspends the pending transition. Closing resumes the same practice.
press('take:'+game().n);playUpper('teach');endVoice();
press('pause');assert.equal(evaluate('modal'),'pause');staysPut();
press('close');advance();assert.equal(game().phase,'look');assert.equal(game().step,1);
press('take:'+game().n);playUpper('teach');
const lateEnd=voice.onended;
press('menu');assert(voice.paused);assert.equal(evaluate('modal'),'menu');staysPut();
press('friend');press('pet:neko');assert.equal(evaluate('player().id'),'neko');
const next=pair();lateEnd();staysPut();assert.deepEqual(pair(),next);assert(voice.paused);

// Both silent play and a failed audio element should finish on text alone.
function textRound(muted){
 const cards=pair(),plays=voice.plays,effects=get('#take-sound').plays;
 for(const phase of ['look','look','listen','listen']){
  if(phase==='listen'){
   if(!muted){advance(()=>!voice.paused);voice.onerror()}
   assert(game().ready&&game().byText);
   assert(get('#say').innerHTML.includes(evaluate("poems[g.n].upper.join(' ')")));
   staysPut();
  }
  assert.equal(game().phase,phase);press('take:'+game().n);
  if(phase==='look'&&!muted)voice.onerror();
  advance();
 }
 assert.equal(voice.plays-plays,muted?0:4);
 assert.equal(get('#take-sound').plays-effects,muted?0:4);
 for(const n of cards)assert.equal(evaluate('score('+n+').listen'),0);
 assert(pair().every(n=>!cards.includes(n)));
}
press('sound');textRound(true);
press('sound');textRound(false);

// Hiding the tab pauses even mid-verse. Returning must wait for an explicit tap.
press('take:'+game().n);playUpper('teach');
const interrupted=game().n,finishHidden=voice.onended;
ctx.document.hidden=true;listeners.visibilitychange();finishHidden();
assert(voice.paused);assert.equal(evaluate('modal'),'pause');staysPut();
ctx.document.hidden=false;listeners.visibilitychange();staysPut();
press('close');playUpper('teach');assert.equal(game().n,interrupted);endVoice();advance();
press('take:'+game().n);playUpper('teach');endVoice();

// A hinted card returns after the other card. The pair counts only once.
playUpper('listen');
const hinted=game().n,flowers=game().run.pairs;
press('hint');press('take:'+hinted);
playUpper('listen');assert.notEqual(game().n,hinted);press('take:'+game().n);
assert.equal(game().run.pairs,flowers);assert.equal(evaluate('st.study.complete'),false);
playUpper('listen');assert.equal(game().n,hinted);press('take:'+hinted);
assert.equal(game().run.pairs,flowers+1);assert.equal(evaluate('st.study.complete'),true);
press('pause');press('endRun');assert.equal(game().phase,'animals');
assert(!dlg.open&&voice.paused);staysPut();
console.log('Passed continuous practice beyond 100, replay, pause, animal switching, text fallback, tab hiding, hint retries and exit.');
