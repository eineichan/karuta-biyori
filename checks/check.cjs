const assert=require('node:assert/strict');
const fs=require('fs');
const {runInNewContext}=require('vm');
const code=p=>fs.readFileSync('karuta/'+p,'utf8');
let app=code('play.js');
let shell=[code('poems.js'),code('practice.js'),app.slice(app.indexOf('const ids='),app.indexOf('function fresh')),app.slice(app.indexOf('function fresh'),app.indexOf('let user=')),app.slice(app.indexOf('const score='),app.indexOf('function learn(')),app.slice(app.indexOf('const seen='),app.indexOf('function next(')),app.slice(app.indexOf('function log(){'),app.indexOf('function take('))].join('\n');
let tests=`
const player=()=>({legacy:[]});let day=0,st=fresh(),dlg={open:false},g={},Garden={set(){}},window={scrollTo(){}},performance={now:()=>1200};
function next(){} function stop(){} function save(){} function soundIcon(){}
assert.equal(ids.length,100);assert.equal(new Set(ids.map(face)).size,100);
assert.deepEqual([...new Set(order)].sort((a,b)=>a-b),ids);
const keys=ids.map(n=>poems[n].key);for(const k of keys)assert.equal(keys.filter(s=>s.startsWith(k)).length,1,k)
assert.equal(keys.filter(k=>k.length===1).length,7);
for(let n of ids){
 const p=poems[n];
 assert.ok(p.q.length===4&&p.q.every(Boolean)&&p.q[2]!==p.q[3]);
 for(let file of ['karuta/images/'+('00'+n).slice(-3)+'.jpg'])assert.ok(fs.statSync(file).size>10000);
 assert.ok(face(n).length>=14&&face(n).length<=16);
 assert.ok(p.bounds[2]>p.bounds[1]);
}
begin();assert.equal(g.mode,'lesson');assert.equal(g.seq[0],87);assert.equal(g.seq[1],18);
for(let n of g.board){Object.assign(g,{n,t0:0,phase:'listen'});log();log();assert.equal(score(n).days.length,1)}
begin();assert.equal(g.mode,'lesson');assert.equal(g.seq[0],57);
day++;begin();assert.equal(g.mode,'recall');assert.equal(g.board.length,2);
Object.assign(g,{n:87,t0:0,phase:'listen',help:true});log();assert.equal(score(87).days.length,1);
Object.assign(g,{help:false});log();assert.equal(score(87).days.length,2);assert.equal(score(87).review,day+3);
st=fresh();for(let i=0;i<50;i++){begin();for(let n of g.board){Object.assign(g,{n,t0:0,phase:'listen'});log()}}
assert.equal(seen().length,100);
assert.equal(known().length,100);
assert.equal(suggestBoard(),4);
begin('match',ids,12);
assert.equal(g.seq.length,12);
assert.equal(new Set(g.seq).size,12);
st=fresh();begin('match',first,4);
for(let n of g.seq){Object.assign(g,{n,t0:0,phase:'listen'});log();g.removed.push(n)}
assert.equal(known().length,3);
assert.equal(st.log.at(-1).clean,false);
assert.equal(st.log.at(-1).solo,true);
st=fresh();st.picks=[15,50];begin();
assert.equal(g.seq[0],15);assert.equal(g.seq[1],50);
for(const n of g.board){Object.assign(g,{n,t0:0,phase:'position'});log();assert.equal(medal(n),1)}
assert.equal(known().length,0);
begin('paper',ids,12);assert.equal(g.seq.length,12);
st=fresh();begin('position',first,4);assert.equal(g.seq.length,4);
for(const n of g.board){Object.assign(g,{n,t0:0,phase:'listen'});log();assert.equal(medal(n),2)}
day++;begin();assert.equal(g.mode,'recall');assert.equal(g.count,4);
Object.assign(g,{n:g.seq[0],phase:'listen',t0:0});log();assert.equal(medal(g.n),3);
const started=g.n;day++;assert(!dueToday().includes(started));
let voice={currentTime:.22};assert.equal(soundInputOpen(),false);
voice.currentTime=.6;assert.equal(soundInputOpen(),true);
assert.equal(known().length,4);
for(const s of [2,4,6,8,12]){
 begin('match',ids,s);
 assert.equal(g.board.length,s);
 for(let n of g.board){assert(g.board.filter(x=>face(x).startsWith(signature(n,g.board))).length===1)}
}

`;
shell=shell.replace(/const tickDay=.*?\n/,'const tickDay=()=>day;\n');
runInNewContext(shell+tests,{fs,assert});
console.log('Passed 100 cards, 100 prompts, 100 illustrations, first session, assisted recall, day changes, 50 rounds.');
