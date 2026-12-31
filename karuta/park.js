'use strict';
// Animal slots belong to the standalone game. No player is selected at startup.
const KarutaPark = (()=>{
 const animals={usagi:'うさぎ',neko:'ねこ',kuma:'くま'};
 const prefix='karuta-biyori:animals-v1:';
 const oldPrefix='hyakunin-isshu-v2:';
 const pending=new Map();
 const html=text=>String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=100;
 const list=values=>Array.isArray(values)?[...new Set(values.filter(valid))]:[];
 function open(){
  return {players:Object.entries(animals).map(([id,name])=>({id,name,nickname:nickname({id})})),num:-1};
 }
 function key(p){
  return p&&Object.prototype.hasOwnProperty.call(animals,p.id)?prefix+p.id:null;
 }
 function raw(k){
  try{return localStorage.getItem(k)}catch{return undefined}
 }
 function parse(value){
  try{return JSON.parse(value)}catch{return null}
 }
 function available(){return !pending.size&&raw(prefix)!==undefined}

 // Labels are separate from progress. An edit must never rewrite a child's scores.
 function cleanName(value){
  return typeof value==='string'?value.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim():'';
 }
 function nickname(p){
  const k=key(p);
  const value=cleanName(k&&raw(k+':name'));
  return value.length<=8?value:'';
 }
 function rename(p,value){
  const k=key(p),name=cleanName(value);
  if(!k||typeof value!=='string'||name.length>8||(!name&&value!==''))return false;
  try{
   if(name)localStorage.setItem(k+':name',name);
   else localStorage.removeItem(k+':name');
   p.nickname=name;
   return true;
  }catch{return false}
 }

 function restore(p,data){
  const base=fresh();
  if(key(p))base.pet=p.id;
  if(!data||typeof data!=='object')return base;
  if([.8,1,1.2].includes(data.speed))base.speed=data.speed;
  if(typeof data.sound==='boolean')base.sound=data.sound;
  base.picks=list(data.picks);
  const study=data.study;
  if(Array.isArray(study?.cards)&&study.cards.length===2&&list(study.cards).length===2&&
     Number.isSafeInteger(study.day)&&study.day>=0&&typeof study.complete==='boolean'){
   base.study={cards:study.cards.slice(),day:study.day,complete:study.complete};
  }
  if(Array.isArray(data.log))base.log=data.log.filter(v=>valid(v?.n)&&[.8,1,1.2].includes(v.speed)&&valid(v.size)&&(v.ms===null||Number.isFinite(v.ms))).slice(-400);
  if(data.last&&typeof data.last.label==='string')base.last={day:data.last.day,label:data.last.label,cards:list(data.last.cards)};
  for(let n=1;n<=100;n++){
   const record=data.scores?.[n];
   if(!record||typeof record!=='object'||Array.isArray(record))continue;
   const s={days:Array.isArray(record.days)?[...new Set(record.days.filter(Number.isInteger))]:[]};
   for(const field of ['seen','look','position','listen','attempts','meaning','err','review','last','askDay']){
    if(Number.isSafeInteger(record[field])&&record[field]>=0)s[field]=record[field];
    else if(field!=='askDay')s[field]=0;
   }
   base.scores[n]=s;
  }
  return base;
 }
 function read(p){
  const k=key(p);
  return restore(p,k&&parse(pending.get(k)??raw(k)));
 }
 function write(p,state){
  const k=key(p);
  if(!k)throw new TypeError('Select an animal before saving');
  store(k,JSON.stringify({...state,pet:p.id}));
 }
 function store(k,value){
  try{
   localStorage.setItem(k,value);
   pending.delete(k);
  }catch(error){
   // Keep each child's session intact even if persistent storage is unavailable.
   pending.set(k,value);
   throw error;
  }
 }

 // The draw order is independent of scores and of the pair saved for review.
 function drawPair(p,all,shuffle,previous=[]){
  if(!key(p))throw new TypeError('Select an animal before drawing');
  const k='karuta-biyori:draw-v1:'+p.id;
  const saved=parse(pending.get(k)??raw(k));
  const usable=Array.isArray(saved?.deck)&&saved.deck.length===all.length&&
   list(saved.deck).length===all.length&&Number.isInteger(saved.at)&&
   saved.at>=0&&saved.at<=all.length&&saved.at%2===0;
  let deck=usable?saved.deck:[],at=usable?saved.at:0;
  if(at===deck.length){
   // Choose the first two uniformly without immediately repeating the last deal.
   const last=usable?deck.slice(-2):previous;
   const first=shuffle(all.filter(n=>!last.includes(n))).slice(0,2);
   deck=first.concat(shuffle(all.filter(n=>!first.includes(n))));
   at=0;
  }
  const pair=deck.slice(at,at+2);
  try{store(k,JSON.stringify({deck,at:at+2}))}catch{/* store keeps the deck in memory */}
  return pair;
 }

 // Only the optional import screen reads earlier player records. Never change them.
 function records(){
  const entries=new Map();
  for(const roster of ['wakuwaku-park:players',oldPrefix+'players']){
   const people=parse(raw(roster));
   if(!Array.isArray(people))continue;
   for(const person of people){
    if(!person?.id||!person.name)continue;
    const k=oldPrefix+'utafuda:'+person.id;
    if(!entries.has(k))entries.set(k,String(person.name).slice(0,10));
   }
  }
  entries.set(oldPrefix+'guest','ゲスト');
  return entries;
 }
 function played(state){
  return !!(state.study||state.log.length||state.last?.cards.length||Object.keys(state.scores).length);
 }
 function sources(){
  const result=[];
  for(const [key,name] of records()){
   const state=restore(null,parse(raw(key)));
   if(!played(state))continue;
   const count=Object.values(state.scores).filter(s=>s.listen>0).length;
   result.push({name,key,count});
  }
  return result;
 }
 function canImport(p){
  const k=key(p);
  if(!k||pending.has(k))return false;
  const value=raw(k);
  if(value===null)return true;
  const saved=parse(value);
  // Refuse to replace unreadable records, including data from unknown versions.
  return !!(saved&&typeof saved.scores==='object'&&saved.scores&&!Array.isArray(saved.scores)&&
   !Object.keys(saved.scores).length&&Array.isArray(saved.log)&&!saved.log.length&&!saved.last&&!saved.study);
 }
 function importFrom(p,source){
  if(!records().has(source))return false;
  const copy=restore(p,parse(raw(source)));
  if(!played(copy)||!canImport(p))return false;
  try{
   localStorage.setItem(key(p),JSON.stringify(copy));
   return true;
  }catch{return false}
 }
 return {html,open,read,write,drawPair,rename,available,sources,canImport,importFrom};
})();

// The original recordings are 24 kHz MPEG-2 Layer III at 48 kbps, with
// 144-byte (24 ms) frames. Trim in the silent gap before the lower verse.
// A complete frame is 192 Base64 characters, so no decode or re-encode is needed.
function narration(n,part){
 const src=window.HYAKUNIN_AUDIO?.[n];
 if(!src)return '';
 if(part!=='kami')return src;
 const firstFrame=src.indexOf(',')+1;
 const frames=Math.ceil(poems[n].bounds[1]/.024);
 return src.slice(0,firstFrame+frames*192);
}
