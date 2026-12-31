// Exercise the storage adapter independently of the DOM and the audio pack.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, '../karuta/park.js'), 'utf8');
const database = new Map();
const put = (k, value) => database.set(k, JSON.stringify(value));
let denyRead = false, denyWrite = false;
const storage = {
  getItem(k) {
    if (denyRead) throw new Error('storage unavailable');
    return database.get(k) ?? null;
  },
  setItem(k, value) {
    if (denyWrite) throw new Error('out of space');
    database.set(k, value);
  },
  removeItem(k) {
    if (denyWrite) throw new Error('storage unavailable');
    database.delete(k);
  }
};
function create() {
  const context = vm.createContext({localStorage: storage});
  const api = vm.runInContext(code + '\nKarutaPark;', context);
  // In the game the storage script loads before play.js.
  vm.runInContext(`function fresh(){return {pet:'usagi', speed:1, sound:true,
     picks:[], scores:{}, log:[], last:null, study:null}}`, context);
  return api;
}
const data = value => JSON.parse(JSON.stringify(value));
const old = 'hyakunin-isshu-v2:';
const guest = old + 'guest', person = old + 'utafuda:one';
const lesson = {cards:[87,18], day:20600, complete:false};
const before = {
  pet:'usagi', speed:0.8, sound:false, picks:[87,18],
  scores:{87:{seen:1, listen:4, days:[20599,20600]}, 18:{seen:1, listen:0, days:[]}},
  log:[{n:87, phase:'listen', day:20600, size:2, speed:0.8, ms:350, clean:true}],
  last:{label:'きり', day:20600, cards:[87,18]}
};
put('wakuwaku-park:players', [{id:'one', name:'しろ'}, {id:'two', name:'くろ'}]);
database.set('wakuwaku-park:current', 'one');
put(old+'players', [{id:'one', name:'シロ'}, {id:'three', name:'あお'}]);
put(old+'p:one', {cleared:{22:1}});
put(person, before);
put(old+'utafuda:two', {speed:1.2, picks:[1], scores:{}});
put(old+'utafuda:three', {scores:{3:{look:1,days:[]}}});
put(guest, before);
const original = new Map(database);

const api = create();
const {players, num} = api.open();
const [rabbit, cat, bear] = players;
assert.equal(num, -1);
assert.deepEqual(data(players.map(p=>[p.id,p.name])), [
  ['usagi','うさぎ'], ['neko','ねこ'], ['kuma','くま']
]);
for (const p of players) {
  assert.equal(api.read(p).pet,p.id);
  assert.deepEqual(data(api.read(p).scores), {});
  assert(api.canImport(p));
}
assert.deepEqual(database, original);
// Naming a slot never starts a round or prevents importing an earlier record.
assert(api.rename(rabbit, '  あお  '));
assert.equal(create().open().players[0].nickname,'あお');
assert(api.canImport(rabbit));
assert.equal(api.open().players[1].nickname,'');
assert(!api.rename(rabbit,'123456789'));
assert(!api.rename(rabbit,'　 '));
assert(!api.rename({id:'invalid'},'test'));
assert.equal(rabbit.nickname,'あお');
assert(api.rename(rabbit,''));
assert.deepEqual(database,original);
assert.equal(api.html('"<&>'),'&quot;&lt;&amp;&gt;');
assert.deepEqual(data(api.sources()), [
  {name:'しろ',key:person,count:1},
  {name:'あお',key:old+'utafuda:three',count:0},
  {name:'ゲスト',key:guest,count:1}
]);
assert.equal(api.canImport(null),false);
assert.throws(()=>api.write({id:'__proto__'},before));
assert(!api.importFrom(rabbit, 'wakuwaku-park:players'));
assert(!api.importFrom(rabbit, old+'p:one'));
assert(!api.importFrom(rabbit, old+'utafuda:two'));
assert.deepEqual(database,original);

const pref = api.read(cat);
pref.speed=1.2;pref.picks=[1,2];
api.write(cat,pref);
assert(api.canImport(cat));
assert(api.importFrom(cat, person));
assert(!api.canImport(cat));
assert(!api.importFrom(cat, guest));
const copy = create().read(cat);
const afterImport = new Map(database);
assert(api.rename(cat,'みどり'));
assert(api.rename(cat,'みずいろ'));
assert.equal(create().open().players[1].nickname,'みずいろ');
denyWrite=true;
assert(!api.rename(cat,''));
assert.equal(cat.nickname,'みずいろ');
denyWrite=false;
assert(api.rename(cat,''));
assert.equal(create().open().players[1].nickname,'');
assert.deepEqual(database,afterImport);
assert.equal(copy.pet,cat.id);
assert.equal(copy.sound,false);
assert.equal(copy.speed,.8);
assert.deepEqual(data(copy.picks),before.picks);
assert.deepEqual(data(copy.log),before.log);
assert.deepEqual(data(copy.last),before.last);
assert.equal(copy.scores[87].listen,4);
assert.deepEqual(data(copy.scores[87].days),[20599,20600]);
assert(!api.read(rabbit).scores[87]);
assert(!api.read(bear).scores[87]);
assert(api.importFrom(bear,guest));
copy.scores[87].listen=7;
api.write(cat,copy);
assert.equal(api.read(bear).scores[87].listen,4);
assert.equal(api.read(cat).scores[87].listen,7);
for (const [k,v] of original) assert.equal(database.get(k),v);

const inProgress=api.read(rabbit);
inProgress.study=lesson;
api.write(rabbit,inProgress);
assert.deepEqual(data(create().read(rabbit).study),lesson);
assert(!api.importFrom(rabbit,guest));
inProgress.study={...lesson,complete:true};
api.write(rabbit,inProgress);
assert.equal(create().read(rabbit).study.complete,true);
for (const invalid of [
  {cards:[87]}, {cards:[87,18,9]}, {cards:[18,18]}, {cards:[0,101]},
  {cards:['87',18]}, {cards:null}, {day:-2}, {day:'20600'}, {complete:1}
]) {
  api.write(rabbit,{...inProgress,study:{...lesson,...invalid}});
  assert.equal(api.read(rabbit).study,null);
}

const all=Array.from({length:100},(_,i)=>i+1);
const draw=app=>data(app.drawPair(rabbit,all,nums=>nums,[1,2]));
const drawKey='karuta-biyori:draw-v1:usagi';
for(const broken of [{deck:all,at:1},{deck:all,at:102},{deck:all.map(()=>1),at:0},{deck:[],at:0}]){
  put(drawKey,broken);
  assert.deepEqual(draw(create()),[3,4]);
}
const blocked=create();
denyRead=denyWrite=true;
assert.deepEqual(draw(blocked),[3,4]);
assert.deepEqual(draw(blocked),[1,2]);
assert(!blocked.available());
assert(!blocked.canImport(rabbit));
assert.equal(blocked.sources().length,0);
assert.throws(()=>blocked.write(rabbit,{...inProgress,study:lesson}));
assert.throws(()=>blocked.write(cat,{...copy,pet:bear.id}));
assert.deepEqual(data(blocked.read(rabbit).study),lesson);
assert.equal(blocked.read(cat).pet,cat.id);
assert.equal(blocked.read(cat).scores[87].listen,7);
assert(!blocked.read(bear).scores[87]);
denyRead=false;
assert(!blocked.canImport(rabbit));
assert.deepEqual(data(blocked.read(rabbit).study),lesson);
denyWrite=false;
assert.deepEqual(draw(blocked),[5,6]);
assert.deepEqual(draw(create()),[7,8]);
blocked.write(rabbit,blocked.read(rabbit));
blocked.write(cat,blocked.read(cat));
assert(blocked.available());
assert.deepEqual(data(create().read(rabbit).study),lesson);
for(const [k,v] of original) assert.equal(database.get(k),v);
console.log('Passed animal slots, optional import, study recovery, old record isolation, and storage fallback.');
