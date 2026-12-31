// Headless state transitions through the same handlers as the interactive game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = ()=>{};
function widget() {
 const classes = new Set();
 return {style:{setProperty:noop},dataset:{},innerHTML:'',clientWidth:640,
  classList:{add:cls=>classes.add(cls),remove:cls=>classes.delete(cls),contains:cls=>classes.has(cls),toggle:noop},
  setAttribute:noop,addEventListener:noop,focus:noop,prepend:noop,querySelector:()=>({}),querySelectorAll:()=>[],
  pause:noop,play(){this.currentTime=1;this.onplaying?.();return Promise.resolve()},
  getBoundingClientRect:()=>({top:240}),showModal(){this.open=true},close(){this.open=false}
 };
}
// Previous named results remain available for opt-in import only.
const oldStore={
 'wakuwaku-park:current':'x1',
 'wakuwaku-park:players':JSON.stringify([{id:'x1',name:'あおい'}]),
 'hyakunin-isshu-v2:utafuda:x1':JSON.stringify({pet:'kuma',sound:false,scores:{32:{listen:1,days:[1]}}}),
 'hyakunin-isshu-v2:guest':JSON.stringify({scores:{10:{listen:1,days:[1]}}})
};
const writes=[];
const scripts=['poems','practice','park','play'].map(file=>new vm.Script(fs.readFileSync('karuta/'+file+'.js','utf8'),{filename:file+'.js'}));
function createApp(store,seed){
 const listeners={},els=new Map(),get=s=>{if(!els.has(s))els.set(s,widget());return els.get(s)};
 const ctx=vm.createContext({
  document:{body:get('body'),documentElement:get('html'),querySelector:get,querySelectorAll:()=>[],createElement:widget,addEventListener:(key,fn)=>listeners[key]=fn},
  window:{scrollTo:noop,scrollY:0},localStorage:{store,getItem(k){return this.store[k]??null},setItem(k,v){writes.push(k);this.store[k]=String(v)},removeItem(k){writes.push(k);delete this.store[k]}},addEventListener:noop,
  performance:{now:()=>++ctx.t*1000},t:0,innerHeight:920,innerWidth:980,setTimeout:noop,clearTimeout:noop,
  console,Audio:widget,Garden:{set:noop,mood:noop,bounce:noop,portrait:noop},Orchard:{paint:noop},assert,
  press(act,button=widget()){button.dataset.act=act;listeners.click({target:{closest:()=>button}})}
 });
 ctx.random=()=> (seed=seed*16807%2147483647)/2147483647;
 vm.runInContext('Math.random=random',ctx);
 scripts.forEach(script=>script.runInContext(ctx));
 return ctx;
}
const ctx=createApp({...oldStore},23);
vm.runInContext(fs.readFileSync('hyakunin-audio.js','utf8'),ctx);
vm.runInContext(`
(()=>{
for(const n of ids){
 const all=narration(n,'voice').split(',')[1], upper=narration(n,'kami').split(',')[1];
 assert(all.startsWith(upper));assert(upper.length>=15000);
 assert.equal(upper.length%192,0);
 const seconds=upper.length*.024/192;
 assert(seconds>=poems[n].bounds[1]-.0001 && seconds<poems[n].bounds[2]);
}
// Choosing a new animal is enough to make the first two cards playable.
assert.equal(g.phase,'animals');assert.equal(user.num,-1);
function pickAnimal(id) {
 if(g.phase==='modes') {
  press('friend');assert.equal(g.phase,'animals');
 }
 if(g.phase==='animals') {
  assert.equal(user.num,-1);
  assert($('#field').innerHTML.includes('data-act="pet:'+id+'"'));
 }else{
  press('friend');
  assert(dlg.open&&dlg.innerHTML.includes('data-act="pet:'+id+'"'));
 }
 const drawKey='karuta-biyori:draw-v1:'+id;
 const saved={...localStorage.store};
 press('pet:'+id);
 assert(!dlg.open);
 assert.equal(player().id,id);assert.equal(st.pet,id);
 assert.equal(g.phase,'look');assert.equal(g.mode,'lesson');
 assert(g.direct&&modeControl('hint')&&modeControl('fresh'));
 assert(g.ready&&!g.locked);assert.equal(new Set(g.board).size,2);
 assert.equal($('#modeButton').dataset.act,'menu');
 assert(!modeControl('start'));
 for(const n of g.board)assert(modeControl('take:'+n));
 const current={...localStorage.store};
 assert.notEqual(current[drawKey],saved[drawKey],'The selected animal should advance its own draw pile');
 delete saved[drawKey];delete current[drawKey];
 assert.deepEqual(current,saved,'Showing the first cards must not change scores or other animals');
}
function modeControl(action){
 return ['#field','#actions'].some(sel=>$(sel).innerHTML.includes('data-act="'+action+'"'));
}
function selectMode(mode){
 const action='mode:'+mode;
 assert(modeControl(action),'Missing '+action);
 press(action);
 assert.equal(g.phase,'modes');assert.equal(g.choice,mode);
 assert(!dlg.open,'Selecting a mode should wait for Start');
 assert(modeControl('start'));
}
function finishListen(cards) {
 const asked=[];
 for(let i=0;i<cards.length;i++) {
  assert.equal(g.phase,'listen');
  asked.push(g.n);press('read');assert(g.ready&&!g.byText);
  press('take:'+g.n);assert(g.locked);press('next');
 }
 assert.deepEqual(asked.sort(),cards.slice().sort());
 assert.equal(g.phase,'summary');
}
assert(modeControl('nickname:usagi'));
press('nickname:usagi');assert.equal(modal,'nickname');
$('#nickname').value='　';press('saveName:usagi');assert(dlg.open);
$('#nickname').value='テスト';press('saveName:usagi');
assert.equal(g.phase,'animals');assert(!dlg.open);assert.equal(user.num,-1);
assert.equal(user.players[0].nickname,'テスト');
assert.equal(user.players[1].nickname,'');
pickAnimal('usagi');
assert.equal(known().length,0);assert(st.sound);
const opening=g.board.slice(), tapped=[];
for(let i=0;i<2;i++){
 assert.equal(g.phase,'look');tapped.push(g.n);
 press('take:'+g.n);assert.equal(g.phase,'teach');
 assert.equal(score(g.n).look,1);press('next');
}
assert.deepEqual(tapped.sort(),opening.sort());
assert.equal(g.phase,'listen');
const savedProgress=JSON.stringify(st);
press('friend');press('nickname:usagi');$('#nickname').value='テスト2';press('saveName:usagi');
assert.equal(player().nickname,'テスト2');
press('nickname:usagi');press('askClear:usagi');assert.equal(modal,'clearName');
assert.equal(player().nickname,'テスト2');
press('clearName:usagi');press('close');
assert.equal(player().nickname,'');assert.equal(g.phase,'listen');
assert.equal(JSON.stringify(st),savedProgress);
assert.deepEqual(st.study.cards.slice().sort(),opening);
assert.equal(st.study.complete,false);
press('menu');assert.equal(modal,'menu');assert(dlg.open);
assert.equal(g.choice,'study');assert(dlg.innerHTML.includes('data-act="start"'));
press('mode:quick');press('mode:study');assert.equal(g.phase,'listen');
press('start');assert.equal(g.mode,'memory');assert(!dlg.open);
press('modes');assert.equal(g.choice,'study');
for(const mode of ['quick','random','look','position','listen','match','similar','study'])selectMode(mode);
press('start');
assert.equal(g.mode,'memory');
const cards=g.board.slice();
assert.equal(new Set(cards).size,2);
const taught=[],guided=[];
for(let i=0;i<2;i++) {
 assert.equal(g.phase,'teach');taught.push(g.n);press('next');
}
const guidedBoard=g.board.slice();
for(let i=0;i<2;i++) {
 assert.equal(g.phase,'guide');guided.push(g.n);
 press('take:'+g.n);assert(g.locked);press('next');
}
assert.deepEqual(g.board,guidedBoard.reverse(),'Voice-only round swaps card positions');
assert.deepEqual(taught.sort(),cards.slice().sort());
assert.deepEqual(guided.sort(),cards.slice().sort());
assert.equal(known().length,0,'Viewing or following a hint is not independent recall');
finishListen(cards);
assert.equal(known().length,2);
press('retest');finishListen(cards);
for(const n of cards){
 assert.equal(score(n).listen,2);
 assert.equal(score(n).days.length,1,'Repeating a pair today is still one day');
}
press('meaningPair');assert.equal(g.phase,'meaning');assert(cards.includes(g.n));
press('answer:2');press('finish');assert.equal(g.phase,'summary');
press('retest');
const helpedCard=g.seq[1];
press('read');press('take:'+g.n);press('next');
assert.equal(g.n,helpedCard);
press('read');press('hint');press('take:'+g.n);press('next');
assert.equal(score(helpedCard).listen,2);
assert.notEqual(g.n,helpedCard,'Separate the prompted card and its retry');
finishListen(cards);
assert.equal(score(helpedCard).listen,3);
press('studyNext');
assert.equal(g.phase,'teach');
const nextPair=g.board.slice();
assert(nextPair.every(n=>!cards.includes(n)));
pickAnimal('neko');
assert.equal(known().length,0);assert.deepEqual(st.picks,[]);
press('sound');assert.equal(st.sound,false);
pickAnimal('usagi');
assert(st.sound);assert.equal(known().length,2);
assert(g.board.every(n=>!opening.includes(n)),'A new visit must advance the draw pile');
assert.deepEqual(st.study.cards.slice().sort(),nextPair.slice().sort(),'Keep the unfinished lesson until a new card is taken');
press('menu');press('mode:study');press('start');
assert.equal(g.mode,'memory');
assert.deepEqual(g.board.slice().sort(),nextPair.slice().sort(),'Resume the unfinished pair through the study menu');
pickAnimal('neko');assert.equal(st.sound,false);
pickAnimal('kuma');assert(st.sound);assert.equal(known().length,0);
console.log('Passed instant two-card starts, animal swaps, guided repetition, blind retest and isolated progress.');

press('modes');
selectMode('quick');press('start');
assert.equal(g.mode,'lesson');assert.equal(g.phase,'look');
assert(modeControl('hint'));press('hint');assert(g.help);
throughLesson(true);
press('modes');
selectMode('similar');press('start');
assert.equal(g.mode,'lesson');assert(similarPairs.some(pair=>pair.every(n=>g.board.includes(n))));
press('modes');
for(const mode of ['look','position','listen','match']) {
 selectMode(mode);press('start');assert.equal(g.mode,mode);
 press('modes');assert.equal(g.phase,'modes');
}
console.log('Passed mode selection, default and explicit starts.');

function throughLesson(direct=false){
 assert.equal(!!g.direct,direct);
 for(let i=0;i<2;i++){
   assert.equal(g.phase,'look');press('take:'+g.n);
   assert.equal(g.phase,'teach');assert(modeControl('next'));press('next');
 }
 const heard=[];
 for(let i=0;i<2;i++){
   assert.equal(g.phase,'listen');
   if(!g.played)press('read');
   assert(g.ready);heard.push(g.n);press('take:'+g.n);assert(g.locked);
   if(direct&&i===1)break;
   assert(modeControl('next'));press('next');
 }
 assert.deepEqual(heard.sort(),g.pool.slice().sort());
 if(direct){
   assert(!['meaning','summary'].includes(g.phase));
   assert(!modeControl('next'));
   for(const action of ['again','fresh','pause'])assert(modeControl(action),'Missing '+action);
   assert.equal(st.study.complete,true);
   return;
 }
 assert.equal(g.phase,'meaning');
 press('answer:2');assert(g.locked);press('finish');
 assert.equal(g.phase,'summary');
}
pickAnimal('kuma');
const skipped=g.board.slice(),untouched=JSON.stringify(st);
assert(modeControl('fresh'));press('fresh');
assert(g.board.every(n=>!skipped.includes(n)),'Redrawing immediately skips both opening cards');
assert.equal(JSON.stringify(st),untouched,'A redraw alone cannot change progress');
const firstDraw=g.board.slice().sort(),drawKey='karuta-biyori:draw-v1:kuma';
const afterDraw=localStorage.getItem(drawKey);
throughLesson(true);
assert(modeControl('again'));press('again');
assert.equal(g.phase,'look');assert.deepEqual(g.board.slice().sort(),firstDraw);
throughLesson(true);
assert.equal(localStorage.getItem(drawKey),afterDraw,'An explicit repeat should not draw more cards');
assert(modeControl('fresh'));press('fresh');
assert.equal(g.phase,'look');assert.equal(g.mode,'lesson');assert(g.direct);
assert(g.board.every(n=>!firstDraw.includes(n)),'Next should show a different pair');
assert.notEqual(localStorage.getItem(drawKey),afterDraw);
console.log('Passed manual progression, repeats and new draws in continuous practice.');
st=fresh();
begin('lesson',first,2);
for(let i=0;i<50;i++){throughLesson();if(i<49)begin()}
assert.equal(known().length,100);
assert.equal(known().filter(n=>score(n).meaning>0).length,50);
for(let j=0;j<10;j++)press('grove:'+j);
for(let n of ids)press('detail:'+n);
press('close');
press('pair:15,50');throughLesson();
press('pair:1,15');throughLesson();
begin('match',first,6);
for(let i=0;i<6;i++){
 press('read');assert.equal(g.removed.length,i);press('take:'+g.n);press('next')
}
assert.equal(g.phase,'summary');assert.equal(g.events.at(-1).clean,false);
begin('paper',first,7);
for (let i=0;i<7;i++){press('paperRead');press('paperAnswer');press('next')}
assert.equal(g.phase,'paperEnd');assert.equal(g.events.length,0);
st=fresh();st.sound=false;
begin();throughLesson();
assert.equal(known().length,0);begin();
assert(!g.board.includes(87));assert(!g.board.includes(18));
st=fresh();begin('listen',first,2);press('read');press('hint');press('take:'+g.n);
assert.equal(known().length,0);assert.equal(g.seq.length,3);
press('next');press('read');press('take:'+g.n);assert.equal(known().length,1);
press('next');press('read');press('take:'+g.n);assert.equal(known().length,2);
press('next');assert.equal(g.phase,'summary');
begin('look',first,4);press('take:'+g.n);press('next');assert.equal(g.phase,'look');

function checkRandom(count,opposed,previous) {
 assert.equal(g.mode,'random');assert.equal(g.phase,'listen');assert(!dlg.open);
 assert.equal(g.opposed,opposed);assert.equal(g.count,count);
 assert.equal(g.board.length,count);assert.equal(new Set(g.board).size,count);
 assert.deepEqual(g.seq.slice().sort(),g.board.slice().sort());
 if(previous)assert.deepEqual(g.board,previous,'Same cards keep their places');
 else{
  assert.equal(g.source.length,100);assert.deepEqual(new Set(g.source),new Set(ids));
 }
 const html=$('#field').innerHTML;
 assert.equal(html.includes('random-board opposed'),opposed);
 const sides=html.split('class="random-side"');
 assert.equal(sides.length,opposed?3:1);
 const rows=opposed?sides.slice(1):sides;
 rows.forEach((row,i)=>{
  const width=count/rows.length;
  const rendered=[...row.matchAll(/data-act="take:([0-9]+)"/g)].map(m=>Number(m[1]));
  assert.deepEqual(rendered,g.board.slice(i*width,(i+1)*width));
 });
}
// Use reproducible draws so that a coincidentally repeated pair cannot fail the test.
press('modes');selectMode('random');
const savedRandom=Math.random, drawn=new Set();
let seed=7;
Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
try {
 for(let i=0;i<3;i++){
  press(i?'again':'start');
  checkRandom(2,true);
  g.board.forEach(n=>drawn.add(n));
  finishListen(g.board.slice());
 }
 assert(drawn.size>2,'Again draws new cards from the whole deck');
}finally{Math.random=savedRandom}
for(const count of [2,4,6,8,12])for(const facing of ['opposed','upright']){
 press('modes');selectMode('random');press('modeOptions');
 const opposed=facing==='opposed';
 for(const action of ['randomAmount:'+count,'randomFacing:'+facing,'randomGo']){
  assert(dlg.open&&dlg.innerHTML.includes('data-act="'+action+'"'),'Missing '+action);
  press(action);
 }
 checkRandom(count,opposed);
 const original=g.board.slice();
 finishListen(original);
 assert(modeControl('randomSame'));press('randomSame');
 checkRandom(count,opposed,original);
 press('finish');assert(modeControl('again'));press('again');
 checkRandom(count,opposed);
}
console.log('Passed full-deck random practice, both orientations, all five board sizes, repeats and redraws.');


// The primary path itself must reach every card, and the second day
// should offer a recall attempt before showing yesterday's answers.
st=fresh();press('modes');press('start');
const covered=new Set();
for(let i=0;i<50;i++){
 assert.equal(g.mode,'memory');
 const pair=g.board.slice();
 pair.forEach(n=>{assert(!covered.has(n));covered.add(n)});
 for(let j=0;j<2;j++){assert.equal(g.phase,'teach');press('next')}
 for(let j=0;j<2;j++){assert.equal(g.phase,'guide');press('take:'+g.n);press('next')}
 finishListen(pair);
 if(i<49)press('studyNext');
}
assert.equal(known().length,100);
assert.equal(covered.size,100);
for(const n of ids){
 const s=score(n);s.last=tickDay()-1;s.days=[s.last];s.review=tickDay();
}
st.study.day=tickDay()-1;
press('modes');press('start');
assert.equal(g.mode,'retest');assert(modeControl('relearn'));
const reviewPair=g.pool.slice();
finishListen(reviewPair);
for(const n of reviewPair)assert.equal(medal(n),3);
console.log('Passed 50 two-card rounds, next-day recall and garden growth.');
console.log('Passed 100 whole and 100 trimmed recordings.');
})();
`,ctx,{timeout:15000});
assert(writes.length>0);
assert(!writes.some(key=>/^(wakuwaku-park|hyakunin-isshu-v2):/.test(key)),'Never write shared records');
for(const [key,value] of Object.entries(oldStore))assert.equal(ctx.localStorage.getItem(key),value);
console.log('Passed full lessons across all poems, scene choices, silent play, correct-answer transitions and paper reader.');

// Simulate a real reload by sharing just the browser store across fresh JS contexts.
const store={},deals={usagi:[],neko:[]};
// Seeds 17 and 82 would have card 14 on both sides of the boundary without the guard.
const reloadSeeds={0:17,11:28,49:66,50:82};
let game;
for(let turn=0;turn<=50;turn++){
 if(reloadSeeds[turn])game=createApp(store,reloadSeeds[turn]);
 for(const id of Object.keys(deals)){
  game.press('pet:'+id);
  const pair=Array.from(vm.runInContext('g.board',game));
  assert.equal(new Set(pair).size,2);
  const pile=deals[id];
  if(turn===50){
   assert.deepEqual(new Set(pile),new Set(Array.from({length:100},(_,i)=>i+1)));
   assert(pair.every(n=>!pile.slice(-2).includes(n)),'Avoid both previous cards at a cycle boundary');
  }
  pile.push(...pair);
  game.press('friend');
 }
}
assert.deepEqual(Object.keys(store).sort(),['karuta-biyori:draw-v1:neko','karuta-biyori:draw-v1:usagi']);
const starts=new Set([7,11,19,43].map(seed=>{
 const fresh=createApp({},seed);
 fresh.press('pet:usagi');
 return Array.from(vm.runInContext('g.board',fresh)).sort().join(',');
}));
assert(starts.size>1,'The first pair itself must vary, not just its left/right order');
console.log('Passed shuffled openings, two independent 100-card cycles, reloads and cycle boundaries.');

