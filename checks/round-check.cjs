// Headless state transitions through the same handlers as the interactive game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = ()=>{};
function widget() {
 const classes = new Set();
 return {style:{setProperty:noop},dataset:{},innerHTML:'',clientWidth:640,
  classList:{add:cls=>classes.add(cls),remove:cls=>classes.delete(cls),contains:cls=>classes.has(cls),toggle:noop},
  setAttribute:noop,addEventListener:noop,prepend:noop,querySelector:()=>({}),querySelectorAll:()=>[],
  pause:noop,play(){this.currentTime=1;this.onplaying?.();return Promise.resolve()},
  getBoundingClientRect:()=>({top:240}),showModal(){this.open=true},close(){this.open=false}
 };
}
const listeners={},els=new Map(),get=s=>{if(!els.has(s))els.set(s,widget());return els.get(s)};
const ctx=vm.createContext({
 document:{querySelector:get,querySelectorAll:()=>[],createElement:widget,addEventListener:(key,fn)=>listeners[key]=fn},
 window:{scrollTo:noop,scrollY:0},localStorage:{store:{},getItem(k){return this.store[k]??null},setItem(k,v){this.store[k]=String(v)}},addEventListener:noop,
 performance:{now:()=>++ctx.t*1000},t:0,innerHeight:920,innerWidth:980,setTimeout:noop,clearTimeout:noop,
 console,Audio:widget,Garden:{set:noop,mood:noop,bounce:noop},Orchard:{paint:noop},assert,
 press(act,button=widget()){button.dataset.act=act;listeners.click({target:{closest:()=>button}})}
});
vm.runInContext(fs.readFileSync('hyakunin-audio.js','utf8'),ctx);
for(const file of ['poems','practice','park','play'])vm.runInContext(fs.readFileSync('karuta/'+file+'.js','utf8'),ctx);
vm.runInContext(`
for(const n of ids){
 const all=narration(n,'voice').split(',')[1], upper=narration(n,'kami').split(',')[1];
 assert(all.startsWith(upper));assert(upper.length>=15000);
 assert.equal(upper.length%192,0);
 const seconds=upper.length*.024/192;
 assert(seconds>=poems[n].bounds[1]-.0001 && seconds<poems[n].bounds[2]);
}
function throughLesson(){
 for(let i=0;i<2;i++){
   assert.equal(g.phase,'look');press('take:'+g.n);
   assert.equal(g.phase,'teach');press('next');
 }
 while(g.phase==='listen'){
   press('read');assert(g.ready);press('take:'+g.n);assert(g.locked);
   press('next');
 }
 assert.equal(g.phase,'meaning');
 press('answer:2');assert(g.locked);press('finish');
 assert.equal(g.phase,'summary');
}
for(let i=0;i<50;i++){throughLesson();if(i<49)press('fresh')}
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
assert.equal(known().length,0);press('fresh');
assert(!g.board.includes(87));assert(!g.board.includes(18));
st=fresh();begin('listen',first,2);press('read');press('hint');press('take:'+g.n);
assert.equal(known().length,0);assert.equal(g.seq.length,3);
press('next');press('read');press('take:'+g.n);assert.equal(known().length,1);
press('next');press('read');press('take:'+g.n);assert.equal(known().length,2);
press('next');assert.equal(g.phase,'summary');
begin('look',first,4);press('take:'+g.n);press('next');assert.equal(g.phase,'look');

const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const sh='wakuwaku-park:',key='hyakunin-isshu-v2:';
put(sh+'players',[{id:'x1',name:'あおい'},{id:'x2',name:'そら'},{id:'x3',name:'あおいこ'},{id:'x4',name:'<em>hi</em>'}]);
put(key+'players',[{id:'abc',name:'ア オ イ'}]);
put(key+'p:abc',{cleared:{5:1,6:1},learned:{6:1}});
localStorage.setItem(sh+'current','x1');
user=KarutaPark.open();st=KarutaPark.read(player());assert.equal(player().id,'x1');
assert.equal(st.picks.length,0);assert.equal(player().legacy.length,2);assert.equal(known().length,0);begin();assert(g.board.includes(5)&&g.board.includes(6));throughLesson();
assert.equal(known().length,2);assert.equal(localStorage.getItem(key+'p:abc'),JSON.stringify({cleared:{5:1,6:1},learned:{6:1}}));
assert.equal(Object.keys(JSON.parse(localStorage.getItem(key+'utafuda:x1')).scores).length,2);
press('parent');assert(!dlg.innerHTML.includes('<em>hi</em>'));
press('who:1');assert.equal(known().length,0);assert.equal(localStorage.getItem(sh+'current'),'x2');
press('pet:kuma');press('parent');press('who:2');assert.equal(st.picks.length,0);assert.equal(st.pet,'usagi');
press('who:1');assert.equal(st.pet,'kuma');
press('who:0');assert.equal(known().length,2);assert.equal(st.pet,'usagi');
console.log('Passed 100 whole and 100 trimmed recordings, player switching, escaping, legacy, scopes and persistence.');
`,ctx,{timeout:15000});
console.log('Passed full lessons across all poems, scene choices, silent play, correct-answer transitions and paper reader.');

