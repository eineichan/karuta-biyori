'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), dlg=$('#dialog'), voice=$('#voice');
const ids=Object.values(poems).map(p=>p.id);
const first=[87,18,57,22,70,81,77],order=[...first,...ids.filter(n=>!first.includes(n)).sort((a,b)=>poems[a].key.length-poems[b].key.length||a-b)];
const any=a=>a[Math.floor(Math.random()*a.length)];
const swap=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1));[b[i],b[k]]=[b[k],b[i]]}return b};
const tickDay=()=>{const t=new Date();return Math.floor(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000)};
const kana=s=>s.normalize('NFD').replace(/[\u3099\u309a]/g,'');
const face=n=>kana(poems[n].lower.join(''));
function mark(n,list=ids){let t=face(n);for(let i=1;i<=t.length;i++)if(!list.some(k=>k!==n&&face(k).startsWith(t.slice(0,i))))return t.slice(0,i);return t}
const anchor=n=>face(n).slice(0,Math.max(2,mark(n).length));
function fresh(){return {pet:'usagi',speed:1,sound:true,picks:[],scores:{},log:[],last:null,study:null}}
let user=KarutaPark.open(),local=KarutaPark.available();
const player=()=>user.players[user.num];
let st=fresh(),g={},aKey=0,banner,readTimer,flowTimer;
function save(){
 if(!player())return;
 try{KarutaPark.write(player(),st);local=true}catch{
  if(local)toast('きろくを ほぞん できなかったよ。');
  local=false;
 }
}
addEventListener('pagehide',stop);
addEventListener('pageshow',event=>{if(event.persisted)startPage()});
const score=n=>st.scores[n]||{seen:0,look:0,listen:0,attempts:0,days:[],meaning:0,err:0,review:0};
function learn(n){let s=score(n);s.seen++;s.last=tickDay();st.scores[n]=s;save()}
const icons={
 pencil:['.........kk..','........krrk.','.......kwrrrk','......kookwk.','.....kooykk..','....kooyk....','...kooyk.....','..kooyk......','.kwwyk.......','.kwwk........','kkkk.........'],
 cards:['......kkkkkkkk.','......kggggggk.','......kgwwwwgk.','..kkkkkkkkgwgk.','..kggggggkwwgk.','..kgwwwwgkawgk.','..kgwrwagkwwgk.','..kgwrwagkgggk.','..kgwwwwgkkkkk.','..kgwaawgk.....','..kgwwwwgk.....','..kggggggk.....','..kkkkkkkk.....'],
 flower:['....rrr....','...rooor...','...rooorr..','.rrooooorr.','rooooyoooor','roooyyyooor','.roooyooor.','..rooooor..','.rooorooor.','.roor.roor.','..rr...rr..'],
 game:['..kkkkkkkk...','..kggggggk...','..kgwwwwgkkk.','..kgwkwkgkak.','..kgwwwwgkak.','..kgwkkwgkak.','..kgwwwwgkak.','..kgwkwkgkak.','..kgwwwwgkak.','..kggggggkak.','..kkkkkkkkak.','.....kkkkkkk.'],
 book:['.............','.kkkk...kkkk.','kwwwwkkkwwwwk','kwwwawkwawwwk','kwaaaakwaaawk','kwwwwwkwwwwwk','kwaaawkwaaawk','kwwwwwkwwwwwk','kwwwwwkwwwwwk','kkkkkwkwkkkkk','kggggkkkggggk','.kkkkkkkkkkk.'],
 house:['......k......','.....krk..kk.','....kork..kk.','...koorokkak.','..koooorooak.','.koooooooork.','koorrkkkrrokk','kkwwwwwwwwwkk','..kwwwwyywk..','..kwkkwyywk..','..kwkawwwwk..','..kkkakkkkk..'],
 volume:['......k......','.....kk...k..','....kak....k.','...kggk..k..k','.kkgggk...k.k','.kggggk...k.k','.kggggk...k.k','.kkgggk...k.k','...kggk..k..k','....kak....k.','.....kk...k..','......k......'],
 off:['......k......','.....kk......','....kak......','...kggk......','.kkgggk.r...r','.kggggk..r.r.','.kggggk...r..','.kkgggk..r.r.','...kggk.r...r','....kak......','.....kk......','......k......'],
 bulb:['....kkkk....','...kyyyyk...','..kywwyyyk..','.kywyyyyyyk.','.kywyyyyyyk.','.kyyyyyyyyk.','..kyyyyyyk..','...kyyyyk...','...kkkkkk...','...kwwwwk...','...kkkkkk...','....kkkk....'],
 eye:['....kkkkk....','..kkwwwwwkk..','.kwwkkgkkwwk.','kwwkgwwkgkwwk','kwwkgwkkgkwwk','kwwkgggggkwwk','.kwwkkkkkwwk.','..kkwwwwwkk..','....kkkkk....'],
 heart:['.kkk...kkk.','krrrk.krrrk','krwrrkrrrrk','krwrrrrrrrk','krrrrrrrrrk','.krrrrrrrk.','..krrrrrk..','...krrrk...','....krk....','.....k.....'],
 play:['..g.......','..gg......','..gggg....','..gggggg..','..ggggggg.','..gggggg..','..gggg....','..gg......','..g.......']
};
function pixel(name){let data=icons[name],cols={r:'#b63d2a',o:'#ee653d',k:'#48352b',y:'#ffc83e',g:'#40836b',a:'#c29561',w:'#fff8df'};return '<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 '+data[0].length+' '+data.length+'">'+data.map((row,y)=>[...row].map((v,x)=>v==='.'?'':'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+cols[v]+'"/>').join('')).join('')+'</svg>'}
$$('[data-icon]').forEach(el=>el.innerHTML=pixel(el.dataset.icon));
const ico=n=>'<i>'+pixel(n)+'</i>';
const btn=(a,title,style='',icon='')=>'<button class="btn '+style+'" data-act="'+a+'">'+(icon?ico(icon):'')+title+'</button>';
const opts=(name,items,active)=>'<div class="row">'+items.map(([v,l])=>'<button class="choice '+(active==v?'sel':'')+'" aria-pressed="'+(active==v)+'" data-act="'+name+':'+v+'">'+l+'</button>').join('')+'</div>';
function toast(s){let b=$('#notice');clearTimeout(banner);b.textContent=s;b.hidden=false;banner=setTimeout(()=>b.hidden=true,3000)}
// Keep the card tap independent of stop(), which also runs when the poem starts.
// Use a separate Web Audio channel on touch devices. The small WAV is also
// preloaded as an audio element for first taps and browsers without Web Audio.
const takeSound={audio:$('#take-sound')},startSound={audio:$('#start-sound')};
let tapContext;
function primeTakeSound(){
 if(!player()||!st.sound)return;
 const Engine=window.AudioContext||window.webkitAudioContext;
 if(!Engine||!window.fetch)return;
 try{
  if(!tapContext)tapContext=new Engine({latencyHint:'interactive'});
  if(tapContext.state!=='running')tapContext.resume().catch(()=>{});
  for(const fx of [takeSound,startSound]){
   if(fx.buffer||fx.loading)continue;
   fx.loading=true;
   fetch(fx.audio.src).then(r=>r.arrayBuffer()).then(bytes=>tapContext.decodeAudioData(bytes))
     .then(buffer=>{fx.buffer=buffer}).catch(()=>{}).finally(()=>{fx.loading=false});
  }
 }catch{}
}
function stopTakeSound(){
 for(const fx of [takeSound,startSound]){
  if(fx.source){try{fx.source.stop()}catch{}fx.source=null}
  fx.audio.pause();
 }
}
function playEffect(fx){
 stopTakeSound();
 try{
  if(fx.buffer&&tapContext.state==='running'){
   fx.source=tapContext.createBufferSource();fx.source.buffer=fx.buffer;
   fx.source.connect(tapContext.destination);fx.source.start();return
  }
 }catch{}
 try{fx.audio.currentTime=0;fx.audio.play()?.catch(()=>{})}catch{}
}
function playTakeSound(){playEffect(takeSound)}
function playStartSound(){playEffect(startSound)}
addEventListener('pointerdown',primeTakeSound,{passive:true});
addEventListener('pointerup',primeTakeSound,{passive:true});
addEventListener('keydown',primeTakeSound);
addEventListener('pagehide',stopTakeSound);
function soundIcon(){$('#volume').innerHTML=ico(st.sound?'volume':'off');$('#volume').setAttribute('aria-label',st.sound?'おとを けす':'おとを だす')}
function stop(){aKey++;clearTimeout(flowTimer);voice.onplaying=voice.onended=voice.onerror=null;voice.pause();clearTimeout(readTimer)}
function speak(n,part='voice',start,fail,ended){
 stop();let key=aKey,bad=()=>{if(key!==aKey)return;stop();if(fail)fail();else toast('こえが でなかったよ。もういちど おしてね。')};
 if(!st.sound){if(fail)fail();return}
 const src=narration(n,part);
 if(!src){
  const pack=$('#recordings');
  if(!pack||document.readyState==='complete'){bad();return}
  toast('こえを じゅんび しているよ。');
  pack.addEventListener('load',()=>{
   if(key!==aKey)return;
   $('#notice').hidden=true;
   if(narration(n,part))speak(n,part,start,fail,ended);else bad()
  },{once:true});
  pack.addEventListener('error',bad,{once:true});
  readTimer=setTimeout(bad,8000);
  return
 }
 voice.src=src;voice.playbackRate=st.speed;voice.onerror=bad;
 if(ended)voice.onended=()=>{if(key===aKey)ended()};
 readTimer=setTimeout(()=>{if(key===aKey&&voice.readyState<2)bad()},6500);
 voice.onplaying=()=>{if(key!==aKey)return;clearTimeout(readTimer);if(start)start();voice.onplaying=null};
 try{voice.play()?.catch(bad)}catch{bad()}
}
function say(top,sub='',sm=false){$('#say').innerHTML='<h1 class="'+(sm?'long':'')+'">'+top+'</h1><p>'+sub+'</p>'}
function frame(title,idx=0,total=0,icon='flower'){
 if(g.direct)trail(title,icon);
 else $('#steps').innerHTML='<span>'+ico(icon)+title+'</span>'+(total?'<span aria-label="'+(idx+1)+'もんめ">'+(total<=6?Array.from({length:total},(_,i)=>'<i class="pip '+(i===idx?'cur':i<idx?'done':'')+'"></i>').join(''):(idx+1)+' / '+total)+'</span>':'');
 $('#field').innerHTML='';$('#actions').innerHTML='';
}
function act(s){
 $('#actions').innerHTML=s+(g.direct?btn('pause','ひとやすみ','plain'):'');
}
function trail(title,icon){
 const total=g.run.taken,count=Math.min(g.events.length,g.done?4:3);
 const petals=Array.from({length:4},(_,i)=>'<i class="'+(i>=count?'bud':i===count-1&&g.locked?'bloom':'')+'">'+pixel('flower')+'</i>').join('');
 $('#steps').innerHTML='<span>'+ico(icon)+title+'</span><span class="trail" aria-hidden="true">'+petals+'</span><span>'+total+'まい</span>';
}
function card(n,accent=0,dim=false,locked=false){
 let s=face(n),cols=[s.slice(0,5),s.slice(5,10),s.slice(10)];
 return '<button data-act="take:'+n+'" aria-label="'+s+'" class="fuda '+(dim?'dim':'')+'" '+(locked?'disabled':'')+'><span class="paper">'+cols.map((v,j)=>'<i class="'+(v.length>5?'six':'')+'">'+[...v].map((k,t)=>'<b class="'+(j*5+t<accent?'focus':'')+'">'+k+'</b>').join('')+'</i>').join('')+'</span></button>'
}
function layout(){
 let board=$('.board');if(!board)return;
 let n=g.board.length, W=$('#field').clientWidth,H=innerHeight-$('#mat').getBoundingClientRect().top-window.scrollY;
 let low=innerHeight<=630&&innerWidth>innerHeight,available=H-(low?125:Math.min(250,Math.max(174,innerHeight*.244)));
 if(g.mode==='random')return layoutRandom(board,W,available);
 let gap=n<=2?Math.max(18,Math.min(W*.064,76)):n<6?16:10,gy=n>4?16:22;
 let best=0,cols=2;
 for(let k=2;k<=n;k++){let rows=Math.ceil(n/k);if(n%k!==0)continue;
 let m=Math.min((W-(k-1)*gap)/k,(Math.max(130,available)-(rows-1)*gy)*.706/rows,255);
 if(m>best){best=m;cols=k}}
 if(innerWidth<590&&n===4){cols=2;best=Math.min((W-gap)/2,Math.max(109,(available-gy)*.353))}
 if(innerWidth<570&&n>=6){cols=n===8?4:3;best=Math.min((W-(cols-1)*gap)/cols,Math.max(82,(available-gy*(n/cols-1))*.706*cols/n))}
 best=Math.min((W-(cols-1)*gap)/cols,Math.max(n>4?66:88,best));
 for(let [k,v] of Object.entries({cols:cols,wide:Math.floor(best)+'px',gap:gap+'px',rowgap:gy+'px'}))board.style.setProperty('--'+k,v)
}
addEventListener('resize',layout);
function board(){
 if(g.mode==='random')return randomBoard();
 let isLook=g.phase==='look',hl=isLook&&(g.mode==='lesson'||g.help)?mark(g.n,g.board).length:0;
 $('#field').innerHTML='<div class="board">'+g.board.map(n=>g.removed.includes(n)?'<div class="empty-slot" aria-hidden="true"></div>':card(n,hl,isLook&&g.mode==='lesson'&&g.step===0,!isLook&&!g.ready)).join('')+'</div>';layout();
}
function waka(n,show=true,k=false){
 let p=poems[n],up=p.upper.slice(),low=p.lower.slice();
 if(k){up=p.kanji[1].split(' ');low=p.kanji[2].split(' ')}
 let left=p.key.length;
 let lines=up.map(v=>{let cut=k?0:Math.min(left,v.length);left-=cut;return '<span><b class="accent">'+v.slice(0,cut)+'</b>'+v.slice(cut)+'</span>'}).join('');
 return '<div class="waka">'+lines+'<br>'+(show?low.map(v=>'<span>'+v+'</span>').join(''):'<span>　　　＊　＊　＊</span>')+'</div>'
}
const seen=()=>order.filter(n=>score(n).seen||score(n).attempts);
function plan(){
 const untried=order.filter(n=>!score(n).seen&&!score(n).attempts);
 const chosen=st.picks.filter(n=>!score(n).listen&&!score(n).seen);
 const weak=seen().filter(n=>score(n).err>0||score(n).listen===0)
  .sort((a,b)=>score(a).last-score(b).last || score(b).err-score(a).err);
 const today=tickDay(), carry=weak.filter(n=>score(n).last!==today || !st.last?.cards?.includes(n));
 const pool=[...new Set([...chosen,...(st.sound?[...dueToday(),...carry.slice(0,1)]:[]),...untried,...weak,...swap(order)])];
 let one=pool[0],two=pool[1];
 if(!chosen.length){
  let pair=pool.slice(1).find(n=>face(n)[0]!==face(one)[0]&&!score(n).listen);
  if(pair)two=pair;
 }
 return [one,two];
}
// A run spans many two-card lessons. Never advance while waiting for a tap.
function quickLesson(pair=null,run={taken:0,pairs:0}){
 // A replay of the last two should not cost the child the newly dealt pair.
 if(!pair){
  pair=run.waiting||KarutaPark.drawPair(player(),ids,swap,st.study?.cards);
  run.waiting=null;
 }
 begin('lesson',pair,2,false,run);
}
function later(ms,fn){
 const key=aKey,round=g;
 clearTimeout(flowTimer);
 flowTimer=setTimeout(()=>{
  if(g===round&&g.direct&&key===aKey&&!dlg.open&&!document.hidden)fn();
 },ms);
}
function advance(){
 if(!g.locked)return;
 g.step++;next();
}
function modelVoice(part='kami'){
 g.modelPart=part;g.heard=false;
 speak(g.n,part,null,()=>later(3000,advance),()=>{g.heard=true;later(300,advance)});
}
function afterCatch(){
 later(g.done?2300:850,advance);
}
function pausePractice(){
 if(!g.direct)return;
 const {taken,pairs,last}=g.run;
 const previous=last&&last.some(n=>!g.pool.includes(n));
 const message=pairs>=4?'はなかんむりが できたよ！':'はなかんむりまで あと '+(4-pairs)+'こ！';
 popup('pause','ひとやすみ','<p>'+(taken?taken+'まい とれたよ。<br>':'')+message+'</p>'+
  '<div class="row">'+btn('close','つづける','main')+
  (g.events.length?btn('again','この 2まいを もういちど'):'')+
  (previous?btn('lastPair','まえの 2まいを もういちど'):'')+'</div>'+
  '<div class="row">'+btn('grove:'+Math.floor(order.indexOf(g.n)/10),'うたの にわ','plain','flower')+btn('endRun','おしまい','plain')+'</div>');
}
function resumePractice(){
 if(g.phase==='teach'){
  if(g.heard)later(400,advance);else modelVoice(g.modelPart);
 }else if(g.phase==='listen'){
  if(g.locked)afterCatch();else readyToRead();
 }
}
function begin(mode='auto',pool=null,count=2,opposed=false,run=null){
 if(mode==='auto')({pool,mode,count}=automatic());
 stop();if(dlg.open)dlg.close();
 let list=Array.from(new Set(pool));
 if(list.length<count)list.push(...swap(order.filter(n=>!list.includes(n))).slice(0,count-list.length));
 let b=mode==='lesson'||mode==='memory'?list.slice(0,2):swap(list).slice(0,count);
 const takeAll=mode==='match'||mode==='paper'||mode==='random';
 let seq=mode==='memory'?[...b,...b,...swap(b)]:mode==='lesson'?[...b,...swap(b)]:swap(b).slice(0,takeAll?b.length:Math.min(6,b.length));
 g={mode,direct:!!run,run,source:[...pool],seq,board:swap(b),step:0,events:[],n:seq[0],again:[],removed:[],bloomed:[],pool:b,count:b.length};
 if(mode==='random'){
  g.opposed=opposed;
  if(pool.length===count)g.board=[...pool];
 }
 Garden.crown?.(run?.pairs||0);Garden.set(st.pet);soundIcon();window.scrollTo(0,0);next();
}
function next(){
 if(g.step===0){showScreen('game');modal=''}
 stop();Garden.mood(null);Object.assign(g,{help:false,wrong:false,repeat:false,ready:false,played:false,t0:0,locked:false,byText:false});
 if(g.step>=g.seq.length){
  if(g.direct)return quickLesson(null,g.run);
  if(g.mode==='paper')return paperEnd();
  if(g.mode==='lesson'||g.mode==='recall'){
   const ask=[...g.pool].sort((a,b)=>score(a).meaning-score(b).meaning || (score(a).askDay??-1)-(score(b).askDay??-1));
   return question(ask[0]);
  }
  return summary()
 }
 g.n=g.seq[g.step];let n=g.n;
 if(g.mode==='memory'){
  if(g.step<2){g.locked=true;return teach(n)}
  if(g.step<4)return guideCard();
  if(g.step===4)g.board.reverse();
 }
 if(routeTask())return;
 if(g.mode==='look'||g.mode==='lesson'&&g.step<2){
 g.phase='look';
 let key=mark(n,g.board);
 say('「<span>'+key+'</span>」は '+(g.board.length>2?'どこ':'どっち')+'？',key.length>5?'つぎの ぎょうまで みてね':'ふだの みぎうえを みてね',key.length>2);
 frame('もじさがし',g.step,g.mode==='lesson'?2:g.seq.length,'eye');g.ready=true;board();
 act(btn('hint','ヒント','','bulb')+(g.direct&&g.step===0?btn('fresh',g.run.waiting?'つぎの 2まい':'ひきなおす','plain'):'')+
  (g.mode==='lesson'?'':btn('finish','ここまで','plain')));
 g.t0=performance.now();return
 }
 g.phase='listen';
 if(g.mode==='lesson'&&g.step===2)g.board=swap(g.board);
 readyToRead()
}
function read(){
 if(g.locked||g.phase!=='listen')return;
 if(g.played)g.repeat=true;
 let n=g.n,p=poems[n];g.played=true;g.ready=false;g.t0=0;
 $$('.board .fuda').forEach(b=>b.disabled=true);
 function enable(text){
 if(g.n!==n||g.phase!=='listen')return;
 g.ready=true;g.byText=g.byText||text;
 g.t0=performance.now()+(text?0:(p.bounds[0]-.022)*1000/st.speed);
 $$('.board .fuda').forEach(b=>b.disabled=false);
 if(g.direct)trail(text?'よんで とろう':'きいて とろう',text?'book':'volume');
 if(text){
  // Classical spelling can differ from the opening sound the child just learned.
  const cue=g.direct&&!p.upper.join('').startsWith(p.key)?'よみはじめは「'+p.key+'」':'この うたの ふだは どれ？';
  say(p.upper.join(' '),st.sound?'こえが でないので もじで あそぼう':cue,true);
 }
 else say('どの ふだかな？','きこえたら とってね');
 act(btn('read',st.sound?'もういちど':'もういちど みる','',st.sound?'volume':'book')+btn('hint','ヒント','','bulb'))
 }
 say('みみを すまして…','',true);act(btn('read','もういちど','','volume'));
 speak(n,'kami',()=>enable(false),()=>enable(true))
}
function hint(){
 if(!g.ready||g.locked||!['look','listen'].includes(g.phase))return;
 const more=g.help,key=mark(g.n,g.board);g.help=true;
 if(g.phase==='listen')say('「<span>'+poems[g.n].key+'</span>」なら「<span>'+anchor(g.n)+'</span>」',g.opposed&&g.board.indexOf(g.n)<g.count/2?'むこうの ふだの ひだりしただよ':anchor(g.n).length>5?'つぎの ぎょうまで みてね':'みぎうえを よくみてね',true);
 else say('「<span>'+key+'</span>」を さがして','みぎうえの あかい もじだよ',key.length>2);
 $$('.board .fuda').forEach(el=>{
 let n=Number(el.dataset.act.split(':')[1]);
 el.querySelectorAll('.paper i b').forEach((b,i)=>b.classList.toggle('focus',i<(g.phase==='look'?key.length:anchor(g.n).length)));
 if(more&&n===g.n){el.classList.add('flash');say('ここに あったよ','おなじ ふだを とってみよう',true)}
 });
}
function log(){
 const n=g.n,s=score(n),phase=g.phase,day=tickDay(),elapsed=performance.now()-g.t0;
 const before=medal(n);
 const activeSize=g.count-g.removed.length;
 const solo=phase==='listen'&&activeSize===1;
 const clean=!g.help&&!g.wrong&&!g.repeat&&!g.byText&&!solo&&elapsed>=0;
 const ms=clean&&elapsed<30000?Math.round(elapsed):null;
 if(phase==='look'&&clean)s.look++;
 if(phase==='position'&&clean)s.position=(s.position||0)+1;
 if(phase==='listen'&&!solo&&!g.byText){
  s.attempts++;s.last=day;
  if(clean){
   s.listen++;s.err=0;
   if(!s.days.includes(day))s.days.push(day);
   s.review=day+[1,1,3,7,14][Math.min(4,s.days.length)];
  }else{s.err++;s.review=day}
 }
 if(phase==='meaning'){s.askDay=day;if(clean)s.meaning++}
 if(g.direct){
  g.run.taken++;
  g.done=g.step===g.seq.length-1;
  st.study={cards:[...g.pool],day,complete:g.done};
 }
 st.scores[n]=s;
 let e={n,phase,clean,ms,day,size:activeSize,help:g.help,wrong:g.wrong,byText:g.byText,solo,speed:st.speed};
 st.log=[...st.log.slice(-399),e];g.events.push(e);grow(n,before);save();
}
function take(n,el){
 if(g.phase==='guide')return guidedTake(n,el);
 if(g.phase==='position')return placeTake(n,el);
 if(!g.ready||g.locked||!['look','listen'].includes(g.phase))return;
 if(!soundInputOpen()){g.repeat=true;say('ちょっと きいてみよう','こえが したら とってね',true);return}
 if(n!==g.n){g.wrong=true;hint();return}
 // Schedule a second chance before saving, so the pair stays unfinished until then.
 const practice=g.direct||g.mode==='memory'||g.mode==='retest';
 if(g.phase==='listen'&&g.mode!=='match'&&(g.wrong||g.help||g.repeat)&&!g.again.includes(n)&&(practice||!g.byText)){
  if(practice&&g.seq.at(-1)===n)g.seq.push(g.pool.find(m=>m!==n));
  g.seq.push(n);g.again.push(n)
 }
 g.locked=true;stop();if(st.sound)playTakeSound();log();Garden.bounce();el.classList.add('win');
 let was=g.phase;
 if(was==='look'&&g.mode==='lesson')return teach(n);
 $$('.board .fuda').forEach(b=>b.disabled=true);let p=poems[n];say(g.wrong||g.help?'みつかったね！':'とれた！',was==='look'?'みぎうえは「'+mark(n,g.board)+'」だね':'「'+p.key+'」で「'+anchor(n)+'」');
 if(was==='listen'){
 learn(n);Garden.mood(p);
 if(g.mode==='match')g.removed.push(n);
 }
 if(g.direct){
  if(g.done){
   g.run.last=g.pool;
   g.run.pairs++;Garden.crown?.(g.run.pairs);
   const message=g.run.pairs===4?'はなかんむり！':g.run.pairs>4?'いろが かわった！':'はなが さいた！';
   say(message,'「'+p.key+'」で「'+anchor(n)+'」');
  }
  if(g.done)trail('とれた！','flower');
  else trail(g.byText?'よんで とろう':'きいて とろう',g.byText?'book':'volume');
  act(g.done?btn('again','もういちど')+btn('fresh','つぎの 2まい','main'):btn('next','つぎへ','main'));
  return afterCatch();
 }
 act((was==='listen'?btn('full','うたを きく','','volume'):'')+btn('next',g.step+1===g.seq.length&&!['lesson','recall'].includes(g.mode)?'できた！':'つぎへ','main'))
}
function teach(n){
 g.phase='teach';let p=poems[n];learn(n);Garden.mood(p);
 say('「<span>'+p.key+'</span>」で「<span>'+anchor(n)+'</span>」',pairLine(n,g.pool),p.key.length+anchor(n).length>4);
 frame(g.mode==='memory'?'おてほん':g.direct&&!st.sound?'うたを よもう':'うたを きこう',g.step,2,'book');
 $('#field').innerHTML='<div class="note"><div class="single">'+card(n,anchor(n).length,false,true)+'</div><div class="sheet">'+waka(n)+'<div class="short">'+p.q[0]+'</div></div></div>';
 if(g.direct){
  act(btn('full','ぜんぶ きく','','volume')+btn('next','つぎへ','main'));
  return modelVoice();
 }
 act(btn('full','もういちど','','volume')+btn('next',g.step===0?'つぎの うた':g.mode==='memory'?'いっしょに とる':'とってみる','main'));speak(n)
}
function question(n){
 stop();let p=poems[n];Object.assign(g,{n,phase:'meaning',ready:true,locked:false,help:false,wrong:false,byText:false,repeat:false,t0:performance.now()});
 Garden.mood(p);frame('うたの なぞなぞ',0,0,'book');
 say(p.q[1],'「'+p.upper[0]+'」の うた',true);
 $('#field').innerHTML=swap([2,3]).map(i=>btn('answer:'+i,p.q[i],'answer')).join('');
 act(btn('full','うたを きく','','volume')+btn('skip','あとで','plain'));
 speak(n);
}
function answer(i,el){
 if(g.phase!=='meaning'||g.locked)return;
 let p=poems[g.n];
 if(i!==2){g.wrong=true;say('もういちど きいてみよう',p.q[0],true);speak(g.n);return}
 g.locked=true;log();stop();Garden.bounce();el.classList.add('good');$$('.answer').forEach(b=>b.disabled=true);say('そう、'+p.q[2]+'！',p.q[0],true);act(btn('finish','できた！','main'))
}
function praise(events){
 const e=events.filter(a=>a.clean).reverse(),a=e.find(v=>v.phase==='listen'),m=e.find(v=>v.phase==='meaning'),f=e.find(v=>v.phase==='look');
 if(a)return '「'+poems[a.n].key+'」を きいて、「'+anchor(a.n)+'」を じぶんで とれたね。';
 let place=e.find(v=>v.phase==='position');
 if(place)return '「'+anchor(place.n)+'」の ばしょを おぼえていたね。';
 if(m)return '「'+poems[m.n].upper[0]+'」の うたの いみを おもいだせたね。';
 if(f)return '「'+face(f.n)[0]+'」の ふだを じぶんで みつけたね。';
 if(events.length)return 'じっくり さがして、ふだを みつけたね。';return 'いっしょに ふだを ならべよう。'
}
function summary(){
 stop();g.phase='summary';g.locked=true;
 if(g.mode==='memory'||g.mode==='retest')return memoryResult();
 let counts=[...new Set(g.events.filter(v=>v.phase!=='meaning').map(v=>v.n))];
 let label=praise(g.events);if(counts.length){st.last={label,day:tickDay(),cards:counts};save()}
 Garden.bounce();
 if(!counts.length){
  say('また あそぼうね','すきな ときに はじめよう');
  frame('ひとやすみ',0,0,'heart');
  $('#field').innerHTML='<div class="sheet summary"><h2>ちょっと ひとやすみ</h2></div>';
  if(g.mode==='random')return randomActions();
  act(btn('again','もういちど','main')+btn('menu','れんしゅう'));return
 }
 let size=suggestBoard();
 say(g.mode==='match'&&g.removed.length===g.count?'ぜんぶ とれたね！':'ありがとう！','いっしょに みつけたね');
 frame('きょうの おけいこ',0,0,'heart');
 $('#field').innerHTML='<div class="sheet summary"><h2>'+label+'</h2><div class="row badges">'+counts.slice(0,4).map(n=>btn('detail:'+n,poems[n].key+' ・ '+anchor(n))).join('')+'</div></div>';
 showGarden(counts);
 if(g.mode==='random')return randomActions();
 let chosen=g.mode==='look'||g.mode==='position'?btn('sameSound','この ふだを きく','main','volume'):
   size>2?btn('challenge',size+'まいで あそぶ','main','game'):btn('fresh','つぎの 2まい','main');
 act(btn('again','もういちど')+chosen+(size>2&&!['look','position'].includes(g.mode)?btn('fresh','おまかせ 2まい'):'')+btn('rest','おやすみ','plain'))
}

let modal='',backPage='',find='',filter='all',sel=0,hideLow=false,useK=false;
let cfg={type:'listen',range:'one',count:4};
function popup(key,title,html){
 stop();if(g.phase==='listen'&&g.played&&!g.locked)g.repeat=true;
 if(g.phase==='look'&&!g.locked)g.t0=-999999;
 modal=key;
 dlg.innerHTML='<div class="bar"><h2 id="dialog-title">'+title+'</h2><button class="close" data-act="close" aria-label="とじる">×</button></div><div class="inner">'+html+'</div>';
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function close(){
 stop();dlg.close();modal='';
 if(g.direct)return resumePractice();
 if(g.phase==='modes'&&g.choice==='random')updateChoice('random');
 if(g.phase==='listen'&&g.played&&!g.locked){g.ready=false;g.played=false;g.repeat=true;$$('.board .fuda').forEach(b=>b.disabled=true);say('もういちど きいてね','じゅんびが できたら おしてね',true);act(btn('read',st.sound?'よんで！':'もじで みる','sun','volume'))}}
const entry=(k,ic,t,l)=>'<button data-act="'+k+'" class="item">'+ico(ic)+'<b>'+t+'<small>'+l+'</small></b></button>';

// The animal is the save slot. Opening the page never picks one for a child.
function showScreen(screen){
 $('body').dataset.screen=screen;
 $('#switchLabel').textContent=screen==='modes'?'どうぶつ':'モード';
 $('#modeButton').dataset.act=screen==='modes'?'friend':'menu';
}
function resetView(){
 stop();stopTakeSound();Garden.crown?.(0);
 if(dlg.open)dlg.close();
 modal='';backPage='';find='';filter='all';sel=0;hideLow=false;useK=false;
 paperIds=[];returnPaper=false;gardenIndex=0;cfg={type:'listen',range:'suggest',count:2};
 $('#printout').innerHTML='';$('#notice').hidden=true;
 Garden.mood(null);window.scrollTo(0,0);
}
const playerLabel=p=>p.nickname?p.nickname+'（'+p.name+'）':p.name;
function animalTiles(){
 return user.players.map((p,i)=>{
  const label=KarutaPark.html(playerLabel(p));
  return '<div class="animal-slot"><button class="animal '+p.id+'" data-act="pet:'+p.id+'" aria-label="'+label+'"'+(i===user.num?' aria-current="true"':'')+'>'+
   '<span class="portrait"><canvas width="48" height="52" aria-hidden="true" data-portrait="'+p.id+'"></canvas></span>'+
   '<span class="animal-name'+(p.nickname.length>4?' long-name':'')+'">'+KarutaPark.html(p.nickname||p.name)+'</span></button>'+
   '<button class="name-tag" data-act="nickname:'+p.id+'" aria-label="'+label+'の なまえを '+(p.nickname?'かえる':'つける')+'">'+
   ico('pencil')+(p.nickname?'へんしゅう':'なまえ')+'</button></div>';
 }).join('');
}
function editNickname(id,confirmDelete=false){
 const p=user.players.find(item=>item.id===id);
 if(!p)return;
 if(confirmDelete&&p.nickname){
  popup('clearName','なまえだけ けす？','<p>「'+KarutaPark.html(p.nickname)+'」を けして「'+p.name+'」に もどすよ。れんしゅうの きろくは のこるよ。</p>'+
   '<div class="row">'+btn('nickname:'+id,'もどる')+btn('clearName:'+id,'なまえを けす','main')+'</div>'+
   '<p class="name-error" role="alert"></p>');
  return
 }
 popup('nickname',p.name+'で あそぶ ひと',
  '<label for="nickname">なまえ（8もじまで）</label>'+
  '<input id="nickname" maxlength="8" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ニックネームで いいよ">'+
  '<p class="name-error" role="alert"></p>'+
  '<div class="row">'+btn('cancelName','やめる')+btn('saveName:'+id,'きめた','main')+'</div>'+
  (p.nickname?btn('askClear:'+id,'なまえだけ けす','plain'):'')+
  '<p class="detail">このブラウザにだけ ほぞんするよ。なまえを かえても きろくは のこるよ。</p>');
 const field=$('#nickname');
 field.value=p.nickname;
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();saveNickname(id)}};
 field.focus();
}
function saveNickname(id,clear=false){
 const p=user.players.find(item=>item.id===id);
 if(!p||modal!==(clear?'clearName':'nickname'))return;
 const value=clear?'':$('#nickname').value.trim();
 if(!clear&&!value){$('.name-error').textContent='なまえを いれてね。';$('#nickname').focus();return}
 if(!KarutaPark.rename(p,value)){
  $('.name-error').textContent='なまえを ほぞん できなかったよ。';
  return
 }
 if(player()){
  $('.pet').setAttribute('aria-label',playerLabel(player())+' ・ どうぶつを かえる');
  friendPicker();
 }else startPage();
 $('[data-act="pet:'+id+'"]').focus();
}
function paintAnimals(){
 $$('[data-portrait]').forEach(el=>Garden.portrait(el,el.dataset.portrait));
}
function startPage(){
 resetView();user=KarutaPark.open();st=fresh();g={phase:'animals',events:[]};
 showScreen('animals');
 say('どの こで あそぶ？','えらぶと すぐ はじまるよ');
 frame('');
 $('#field').innerHTML='<div class="animals">'+animalTiles()+'</div>';
 act('<div class="start-tip">'+ico('flower')+(KarutaPark.available()?'どうぶつごとに きろくが のこるよ':'いまは きろくを のこせないよ')+'</div>');
 paintAnimals();
}
function friendPicker(){
 if(g.phase==='modes')return startPage();
 popup('friend','どの こで あそぶ？','<p>いまは '+KarutaPark.html(playerLabel(player()))+' だよ。ちがう こを えらぶと、れんしゅうが かわるよ。</p><div class="animals">'+animalTiles()+'</div><div class="row">'+btn('close','いまの つづき','main')+'</div>');
 paintAnimals();
}
function chooseAnimal(id){
 const index=user.players.findIndex(p=>p.id===id);
 if(index<0)return;
 if(index===user.num){if(dlg.open)close();return}
 resetView();user.num=index;
 Object.assign(randomCfg,{count:2,facing:'opposed'});
 st=KarutaPark.read(player());local=KarutaPark.available();
 Garden.set(id);soundIcon();
 $('.pet').setAttribute('aria-label',playerLabel(player())+' ・ どうぶつを かえる');
 if(st.sound){primeTakeSound();playStartSound()}
 quickLesson();
}
function howTo(){
 popup('how','あそびかた','<div class="steps-help">'+
 '<p>'+ico('heart')+'<b>すきな こを えらぼう</b><br>つぎも おなじ こを えらぶと、きろくが のこるよ。</p>'+
 '<p>'+ico('eye')+'<b>ふだの みぎうえを みよう</b><br>「き」は どっち？ みつけたら ふだを おしてね。</p>'+
 '<p>'+ico('volume')+'<b>おなじ 2まいを こえで とろう</b><br>「む」と きこえたら「きり」の ふだ。まよったら「ヒント」を おしてね。</p>'+
 '<p>'+ico('flower')+'<b>おはなを あつめよう</b><br>こえで 2まい とると、はなが ひとつ。4つで はなかんむり！「ひとやすみ」で まえの 2まいに もどれるよ。</p>'+
 '<p>'+ico('game')+'<b>ほかの あそびは「モード」から</b><br>おてほんを ききたい ときは「うたを おぼえる」を えらぼう。</p></div>'+
 btn('close','わかった！','main'));
}
// Choosing a tile never starts a round. A child can switch choices freely.
const practiceModes={
 study:['cards','うたを おぼえる','おなじ 2まいを くりかえそう'],
 quick:['game','すぐ とる','もじさがし や ランダム'],
 random:['cards','100まいから ランダム','こえを きいて とる'],
 look:['eye','もじさがし','みぎうえの もじを さがす'],
 position:['game','ばしょあて','ふせた ふだを めくる'],
 listen:['volume','きいて かるた','こえを きいて とる'],
 match:['cards','とりきり かるた','ぜんぶ とったら おしまい'],
 similar:['book','にている ふだ','ちがいを みつける']
};
function modeButtons(){
 const due=dueToday();
 const tip=st.study&&(!st.study.complete||st.study.day===tickDay())?'まえの 2まいを もういちど':
  studyPair().some(n=>due.includes(n))?'まえの うたを おさらいしよう':practiceModes.study[2];
 const tile=name=>{
  const [icon,title,line]=practiceModes[name];
  return '<button data-act="mode:'+name+'" aria-pressed="'+(g.choice===name)+'" class="'+(name==='study'?'study-main':'item')+'">'+
   ico(icon)+'<b>'+title+'<small>'+(name==='study'?tip:line)+'</small></b></button>';
 };
 return '<div class="mode-list" role="group" aria-label="モードを えらぶ">'+
  '<div class="mode-top">'+tile('study')+tile('quick')+'</div>'+
  '<div class="quick-options" hidden>'+
  '<div class="quick-row"><button data-act="mode:quick" aria-pressed="false">もじから</button>'+
  '<button data-act="mode:random" aria-pressed="false">100まいから ランダム</button></div>'+
  '<details class="other-modes"><summary>ほかの れんしゅう</summary>'+
  '<div class="modes-grid">'+['look','position','listen','match','similar'].map(tile).join('')+'</div></details></div></div>';
}
function modeActions(){
 return '<div class="mode-actions">'+btn('modeOptions',modeSettingText(),'plain','cards')+
 btn('start','スタート','sun start-button','play')+btn('grove:0','うたの にわ','plain','flower')+'</div>';
}
function modeSettingText(){
 return g.choice==='random'?'まいすう・むき':g.choice==='similar'?'くみあわせ':['quick','study'].includes(g.choice)?'ふだを えらぶ':'ふだ・まいすう';
}
function updateChoice(name){
 if(!Object.prototype.hasOwnProperty.call(practiceModes,name)||(g.phase!=='modes'&&modal!=='menu'))return;
 g.choice=name;
 $$('.quick-options').forEach(panel=>panel.hidden=name==='study');
 $$('.mode-list button').forEach(el=>el.setAttribute('aria-pressed',String(
   el.dataset.act==='mode:'+name||el.dataset.act==='mode:quick'&&name!=='study'&&el.parentElement.classList.contains('mode-top')
 )));
 $$('.other-modes').forEach(panel=>panel.open=false);
 $$('.other-modes summary').forEach(el=>el.textContent=['quick','study','random'].includes(name)?'ほかの れんしゅう':practiceModes[name][1]+'　を えらんだよ');
 $('[data-act="modeOptions"]').innerHTML=ico('cards')+modeSettingText();
 if(g.phase==='modes'&&!dlg.open){
  let sub='えらんだら スタート！';
  if(name==='random')sub=randomCfg.count+'まい・'+(randomCfg.facing==='opposed'?'むかいあわせ':'じぶんむき');
  say(practiceModes[name][1],sub,true);
 }
}
function modePage(){
 resetView();g={phase:'modes',choice:'study',events:[]};
 showScreen('modes');
 say('なにして あそぶ？','えらんだら スタート！',true);
 frame('');
 $('#field').innerHTML=modeButtons();
 act(modeActions());
}
function menu(){
 if(g.phase==='modes'){
  if(dlg.open)close();
  updateChoice(g.choice);return
 }
 g.choice='study';
 popup('menu','モードを えらぶ','<div class="row top-row">'+btn('close','いまの つづき','main')+btn('friend','どうぶつを かえる','plain')+'</div>'+modeButtons()+modeActions());
}
function startSelected(){
 if(g.phase!=='modes'&&modal!=='menu')return;
 const type=g.choice;
 if(!Object.prototype.hasOwnProperty.call(practiceModes,type))return;
 if(st.sound)playStartSound();
 if(type==='study'){
  const pair=studyPair();
  // Try recalling familiar cards before showing today's model again.
  const review=st.sound&&pair.every(n=>score(n).listen>0)&&pair.some(n=>dueToday().includes(n));
  return startStudy(pair,review);
 }
 if(type==='quick')return quickLesson();
 if(type==='random')return startRandom();
 if(type==='similar')return begin('lesson',any(similarPairs));
 const pool=nextSet();begin(type,pool,pool.length);
}
function modeOptions(){
 const type=g.choice;
 if(type==='random')return randomSetup();
 if(type==='similar')return similarMenu();
 if(type==='study'||type==='quick'){
  cfg.type=type;returnPaper=false;filter='all';find='';book(true);return
 }
 cfg.type=type;cfg.range='suggest';cfg.count=suggestBoard();setup();
}


// Import by request only. The old scores remain unchanged, even after a switch.
let importList=[],importChoice=null;
function familyHelp(){
 const old=KarutaPark.sources();
 popup('family','おうちの方へ','<h3>動物がひとり分の目印です</h3>'+
 '<p>同じ動物を選ぶと、練習した札と「うたのにわ」が続きます。動物の下の鉛筆から名前を付けたり、変更・削除したりできます。名前を消しても練習記録は残ります。この端末のブラウザだけに保存します。</p>'+
 (old.length?'<div class="tip"><b>前の記録が見つかりました</b><p>まだ練習していない動物に記録をコピーできます。</p>'+btn('imports','記録を引き継ぐ','main')+'</div>':'')+
 '<h3>まずは同じ2枚で</h3><p>動物ごとに全100首を混ぜて2枚ずつ配ります。文字を探して上の句を聞き、声だけで同じ札を取ると次の2枚に進みます。一巡したらまた混ぜます。「ひとやすみ」で中断や同じ2枚の繰り返しができます。先にお手本を聞く練習は「モード」から「うたを おぼえる」を選んでください。</p>'+
 '<p>動物を選んだあとに「おうちの方」を開くと、練習の記録や読み上げの速さを確認できます。</p>'+btn('close','とじる','main'));
}
function imports(){
 importList=KarutaPark.sources();
 popup('imports','前の記録を引き継ぐ','<p>コピーする記録を選んでください。元の記録は残ります。</p><div class="vlist">'+
  importList.map((p,i)=>btn('from:'+i,KarutaPark.html(p.name)+'　声で取れた '+p.count+' 枚')).join('')+'</div>'+
 '<div class="row">'+btn('parent','もどる')+'</div>');
}
function importInto(index){
 importChoice=importList[index];if(!importChoice)return;
 const empty=user.players.filter(KarutaPark.canImport);
 popup('destination','どの動物にコピーしますか？','<p>「'+KarutaPark.html(importChoice.name)+'」の記録を引き継ぎます。練習済みの動物は選べません。</p>'+
 (empty.length?'<div class="vlist">'+empty.map(p=>btn('copyTo:'+p.id,KarutaPark.html(playerLabel(p))+' にコピー','main')).join('')+'</div>':'<p>すべての動物に記録があるためコピーできません。以前の記録はそのまま残ります。</p>')+
 '<div class="row">'+btn('imports','もどる')+'</div>');
}
function copyRecord(id){
 const p=user.players.find(a=>a.id===id);
 if(!p||!importChoice||modal!=='destination')return;
 if(!KarutaPark.importFrom(p,importChoice.key)){
  popup('notice','コピーできませんでした','<p>元の記録は残っています。コピー先が未使用か、保存できる空き容量があるかを確認してください。</p>'+btn('parent','もどる'));
  return;
 }
 importChoice=null;user.num=-1;chooseAnimal(id);
 toast(p.name+' に きろくを うつしたよ');
}


function source(){
 return {suggest:nextSet(),one:first,all:ids,pick:st.picks,review:seen().filter(n=>score(n).err||score(n).review<=tickDay()),seen:seen()}[cfg.range]||first
}
function setup(){
 let pool=source(),counts=[2,4,6,8,12].filter(x=>x<=pool.length);
 if(!counts.includes(cfg.count))cfg.count=counts.at(-1)||2;
 const titles={look:'もじさがし',position:'ばしょあて',match:'とりきり かるた',listen:'きいて かるた'};
 const info={look:'みほんと おなじ もじを さがしてね。',position:'ばしょを おぼえたら、うらがえして あてよう。',match:'とった ふだは きえるよ。さいごの 1まいまで とってみよう。',listen:'ばしょを おぼえて「よんで！」を おしてね。'};
 popup('setup',titles[cfg.type],'<p>'+info[cfg.type]+'</p><h3>どの ふだに する？</h3>'+
 opts('range',[['suggest','おすすめ'],['one','一字決まり 7まい'],['seen','であった ふだ'],['pick','えらんだ ふだ'],['review','おさらい'],['all','100しゅ ぜんぶ']],cfg.range)+
 (cfg.range==='pick'?btn('picker','ふだを えらぶ（'+st.picks.length+'）','', 'book'):'')+
 (pool.length<2?'<div class="tip">ふだが 2まい そろったら あそべるよ。</div>':'<h3>ならべる まいすう</h3>'+opts('amount',counts.map(n=>[n,n+'まい']),cfg.count)+(cfg.type==='match'?'':'<p class="detail">1かいに 6もんまで。'+(cfg.type==='listen'?'まよった ふだは もういちど でるよ。':'')+'</p>'))+
 '<div class="row">'+btn('menu','もどる')+(pool.length>=2?btn('go','スタート','sun','play'):'')+(cfg.range==='pick'&&pool.length>=2?btn('pickedLesson','2まいずつ おぼえる','sun'):'')+'</div>')
}
function pickingForMode(){return !returnPaper&&['quick','study'].includes(cfg.type)}
function pickLabel(){
 const chosen=st.picks.length;
 if(pickingForMode()&&chosen>=2)return 'スタート（'+chosen+'まいから 2まい）';
 return chosen<2?'あと '+(2-chosen)+'まい えらんでね':'きめた（'+chosen+'）';
}
function book(picker=false){
 let total=ids.filter(n=>score(n).listen).length;
 popup(picker?'picker':'book',picker?'れんしゅうする ふだ':'うたずかん','<p>'+(picker?'2まい いじょう えらんでね。':'こえを きいて とれた ふだ　<b>'+total+' / 100</b>')+'</p>'+
 '<input id="find" type="search" autocomplete="off" aria-label="うたを さがす" placeholder="うた・さくしゃ・ばんごう で さがす">'+
 opts('filter',[['all','ぜんぶ'],['one','一字決まり'],['seen','であった'],['pick','えらんだ']],filter)+
 '<div class="row">'+(picker?btn('setupBack',pickLabel(),'main'):btn('picker','ふだを えらんで れんしゅう','main')+btn('grove:0','うたの にわ','','flower'))+'</div><div class="list" id="entries"></div>'+
 (picker?'<div class="row">'+btn('setupBack',pickLabel(),'main')+'</div>':''));
 $('#find').value=find;$('#find').oninput=e=>{find=e.target.value;renderList()};renderList()
}
function renderList(){
 let picker=modal==='picker';
 let a=filter==='one'?first:filter==='pick'?st.picks:filter==='seen'?seen():ids;
 let q=find.trim().normalize('NFKC').replace(/\s/g,'');
 let items=a.filter(n=>{let p=poems[n];return !q||(/^\d+$/.test(q)?Number(q)===n:[p.upper.join(''),p.lower.join(''),face(n),p.key,p.read.join(''),p.poet,...p.kanji].some(s=>s.replace(/\s/g,'').includes(q)))});
 $('#entries').innerHTML=items.map(n=>{
 let p=poems[n],is=picker?st.picks.includes(n):score(n).listen>0;
 return '<button class="'+(is?'collected':'')+'" data-act="'+(picker?'choose:':'detail:')+n+'"><em>'+n+'ばん</em>'+p.upper[0]+(is?' ✓':'')+'<span class="detail">'+p.key+' ・ '+anchor(n)+'</span></button>'
 }).join('')||'<div>ふだが ないよ。</div>';
 if(picker)$$('[data-act="setupBack"]').forEach(b=>{b.textContent=pickLabel();b.disabled=st.picks.length<2})
}
function detail(n){
 sel=n;let p=poems[n],has=st.picks.includes(n);
 popup('detail',n+'ばん　'+p.poet,'<div class="poem"><img alt="'+p.kanji[0]+'の よみふだ" src="./karuta/images/'+('00'+n).slice(-3)+'.jpg"><div>'+waka(n,!hideLow,useK)+'</div></div>'+
 '<div class="row">'+btn('dplay',hideLow?'うえのくを きく':'ぜんぶ きく','main','volume')+btn('flip',hideLow?'こたえを みる':'したを かくす')+btn('letters',useK?'かな':'かんじ')+'</div>'+
 (hideLow?'':'<div class="tip">きまりじ「'+p.key+'」　ふだの あたま「'+anchor(n)+'」</div><p>'+p.q[0]+'</p>')+
 '<div class="row">'+btn('single','この ふだで あそぶ','sun')+btn('pickOne',has?'えらんだ ふだから はずす':'れんしゅうに くわえる')+'</div>'+
 '<div class="row">'+btn('previous','まえの うた')+btn('following','つぎの うた')+(backPage==='garden'?btn('grove:'+gardenIndex,'にわへ','plain'):btn('bookBack','ずかんへ','plain'))+'</div>')
}
function togglePick(n){st.picks=st.picks.includes(n)?st.picks.filter(v=>v!==n):[...st.picks,n];save()}
function median(a){a.sort((a,b)=>a-b);let l=a.length;return l?(a[(l-1)>>1]+a[l>>1])/2000:null}
function parent(){
 if(!player())return familyHelp();
 const logged=st.log,counts=ids.map(n=>score(n)),win=counts.filter(a=>a.listen>0).length,twice=counts.filter(a=>a.days.length>=2).length;
 const recent=logged.filter(a=>a.day===tickDay());
 const metric=(phase,label)=>{
 let all=recent.filter(a=>a.phase===phase&&!a.solo&&!a.byText),clean=all.filter(a=>a.clean);
 let timing=phase==='listen'&&[...clean].reverse().find(v=>v.ms!==null);
 let samples=timing?clean.filter(a=>a.ms!==null&&a.size===timing.size&&a.speed===timing.speed).map(a=>a.ms):[];
 return '<p>'+label+'　'+(all.length?'<b>'+clean.length+' / '+all.length+' 回</b>':'まだ記録なし')+(samples.length>=3?'<span class="detail">音声開始からの中央値 '+median(samples).toFixed(1)+'秒（'+timing.size+'枚・'+timing.speed+'倍速、'+samples.length+'問）</span>':'')+'</p>'
 };
 let latest=st.last?.day===tickDay()?st.last.label:praise(recent);
 let m=st.picks[0]||st.last?.cards?.[0]||87;
 let f=anchor(m),word=poems[m].upper[0];
 popup('parent','おうちの方へ','<h3>'+KarutaPark.html(playerLabel(player()))+' の記録</h3>'+
 '<p class="detail">'+(local?'このブラウザの中で、動物ごとに保存します。まなびランドとは別の記録です。':'保存できない環境です。画面を閉じると新しい記録は消えます。')+'</p>'+
 '<div class="row">'+btn('friend','動物をかえる')+(KarutaPark.sources().length?btn('imports','記録を引き継ぐ'):'')+'</div>'+
 '<div class="row">'+btn('picker','知っている歌を選ぶ','main')+btn('paperSetup','紙の札で遊ぶ')+'</div>'+
 '<div class="tip"><b>今日の声かけ</b><p>'+KarutaPark.html(latest)+'</p></div>'+
 '<p>まずは紙の札も2枚だけ。読む前に「'+f+'の札はどこだっけ？」と指で確かめてから「'+word+'」と読んでみてください。場所を入れ替えてもう一回。子どもが見つけるまで待ちます。</p>'+
 '<h3>今日、自力でできた回数</h3>'+metric('look','文字を探す')+metric('position','場所を思い出す')+metric('listen','声で札を取る')+metric('meaning','意味を思い出す')+
 '<p class="detail">最初の回答で、ヒントや再生し直しを使わなかった回数です。文字での出題や、残り1枚で取った回は、声で取れた数に含めません。記録は直近400回から集計します。</p>'+
 '<h3>これまでに声だけで取れた札</h3><p>自力で取れた　<b>'+win+' / 100 枚</b>　　別の日にも　<b>'+twice+' 枚</b></p>'+
 '<p>同じ日に何度取っても、別の日の成功には数えません。「うたを おぼえる」では同じ2枚を繰り返します。翌日以降は復習の時期が来た札を優先します。2枚とも声で取れたことがあれば、先にお手本なしで試せます。</p>'+
 '<h3>朗読の速さ</h3>'+opts('speed',[[.8,'ゆっくり'],[1,'ふつう'],[1.2,'はやめ']],st.speed)+
 '<div class="row">'+btn('challenge','おすすめの'+suggestBoard()+'枚で練習')+(st.picks.length>=2?btn('pickedLesson','選んだ歌を2枚ずつ覚える','main'):'')+btn('setup:listen','耳で取る練習')+'</div>'+
 '<details><summary>札と音声の仕様・資料</summary><p class="detail">取り札は縦書きで、濁点を外した表記です。決まり字は全100首が残っているときの音を基準にしています。読みや歌の表記は版によって異なります。44番と74番は元のまなびランドの読みを使っています。全首から選べる少数札の練習用で、対戦や空札はありません。</p><p class="detail">本文・朗読　まなびランド ／ <a href="https://github.com/fumiama/OguraHyakuninIsshu" target="_blank" rel="noopener">読み札画像と漢字表記</a> ／ <a href="https://akinotakai.net/about_karuta/kimariji/" target="_blank" rel="noopener">大津あきのた会の決まり字</a></p></details>')
}
function full(n,part='voice'){
 if(!st.sound){st.sound=true;save();soundIcon()}
 if(g.direct&&!dlg.open&&g.phase==='teach')modelVoice(part);
 else speak(n,part);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&g.direct&&!dlg.open)pausePractice();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-act]');if(!el||el.disabled)return;
 let [a,b]=el.dataset.act.split(':'),n=Number(b);
 if(!player()&&!['how','parent','imports','from','copyTo','close','pet','nickname','saveName','askClear','clearName','cancelName'].includes(a))return;
 switch(a){
 case 'nickname':editNickname(b);break;
 case 'saveName':saveNickname(b);break;
 case 'askClear':editNickname(b,true);break;
 case 'clearName':saveNickname(b,true);break;
 case 'cancelName':if(player())friendPicker();else close();break;
 case 'how':howTo();break;
 case 'imports':imports();break;
 case 'from':importInto(n);break;
 case 'copyTo':copyRecord(b);break;
 case 'modes':modePage();break;
 case 'mode':updateChoice(b);break;
 case 'modeOptions':modeOptions();break;
 case 'start':startSelected();break;
 case 'retest':startStudy(g.pool,true);break;
 case 'relearn':startStudy(g.pool);break;
 case 'studyNext':startStudy(studyPair(g.pool));break;
 case 'guideHint':guideHint();break;
 case 'guidePlay':full(g.n,'kami');break;
 case 'playPair':if(g.pool?.includes(n))full(n);break;
 case 'meaningPair':meaningPair();break;
 case 'menu':menu();break;
 case 'book':returnPaper=false;find='';filter='all';book();break;
 case 'bookBack':book();break;
 case 'friend':friendPicker();break;
 case 'similar':similarMenu();break;
 case 'pair':if(st.sound)playStartSound();begin('lesson',b.split(',').map(Number));break;
 case 'cover':placeCover();break;
 case 'peek':g.help=true;placeStart();break;
 case 'grove':gardenPage(n);break;
 case 'plant':useK=false;hideLow=false;backPage='garden';detail(n);break;
 case 'gardenPlay':{
  let group=order.slice(n*10,n*10+10);
  group.sort((a,b)=>medal(a)-medal(b));begin('lesson',group.slice(0,2));break;
 }
 case 'challenge':{let list=nextSet();begin('listen',list,list.length);break}
 case 'sameSound':begin('listen',g.board,g.board.length);break;
 case 'paperSetup':paperSetup();break;
 case 'paperBegin':begin('paper',paperIds,paperIds.length);break;
 case 'paperRead':paperRead();break;
 case 'paperAnswer':paperAnswer();break;
 case 'paperEnd':paperEnd();break;
 case 'pickPaper':returnPaper=true;filter='all';find='';book(true);break;
 case 'print':printCards();break;
 case 'parent':parent();break;
 case 'sound':
 st.sound=!st.sound;stop();if(!st.sound)stopTakeSound();else primeTakeSound();save();soundIcon();
 if(g.phase==='listen'&&g.played&&!g.locked){g.repeat=true;read()}
 else if(g.phase==='listen'&&!g.locked)readyToRead()
 else if(g.direct)resumePractice();
 else if(st.sound&&g.phase==='teach')speak(g.n);
 else if(st.sound&&g.phase==='guide'&&!g.locked)speak(g.n,'kami');
 toast(st.sound?'おとを だすよ':'おとを けしたよ');break;
 case 'take':take(n,el);break;
 case 'next':advance();break;
 case 'pause':pausePractice();break;
 case 'lastPair':
  if(g.direct&&modal==='pause'&&g.run.last){
   g.run.waiting=g.pool;
   quickLesson(g.run.last,g.run);
  }
  break;
 case 'endRun':startPage();break;
 case 'answer':answer(n,el);break;
 case 'full':full(g.n);break;
 case 'hint':hint();break;
 case 'read':read();break;
 case 'skip':case 'finish':summary();break;
 case 'random':randomSetup();break;
 case 'randomAmount':randomCfg.count=n;randomSetup();break;
 case 'randomFacing':randomCfg.facing=b;randomSetup();break;
 case 'randomGo':if(st.sound)playStartSound();startRandom();break;
 case 'randomSame':begin('random',g.board,g.count,g.opposed);break;
 case 'again':
  if(g.direct)quickLesson(g.pool,g.run);
  else if(g.mode==='random')begin('random',ids,g.count,g.opposed);
  else begin(g.mode,g.mode==='lesson'?g.pool:g.board,g.count);
  break;
 case 'fresh':if(g.direct)quickLesson(null,g.run);else startStudy(studyPair(g.pool||[]));break;
 case 'rest':
 stop();Garden.mood(poems[81]);say('また あそぼうね','おやすみなさい');frame('おしまい',0,0,'heart');$('#field').innerHTML='<div class="sheet summary"><h2>きょうは ここまで</h2><p class="short">'+praise(g.events)+'</p></div>';act(btn('modes','また あそぶ','main'));break;
 case 'pickedLesson':if(st.sound)playStartSound();startStudy(swap(st.picks).slice(0,2));break;
 case 'close':close();break;
 case 'pet':chooseAnimal(b);break;
 case 'speed':st.speed=n;save();parent();break;
 case 'filter':filter=b;book(modal==='picker');break;
 case 'detail':backPage='';useK=false;hideLow=false;detail(n);break;
 case 'single':{let alt=order.find(a=>a!==sel&&face(a)[0]!==face(sel)[0]);startStudy([sel,alt])}break;
 case 'previous':case 'following':hideLow=false;detail((sel+(a==='previous'?98:100))%100+1);break;
 case 'letters':useK=!useK;detail(sel);break;
 case 'dplay':full(sel,hideLow?'kami':'voice');break;
 case 'flip':hideLow=!hideLow;detail(sel);break;
 case 'pickOne':togglePick(sel);detail(sel);break;
 case 'picker':returnPaper=false;if(modal!=='setup')cfg.type='listen';filter='all';find='';book(true);break;
 case 'choose':togglePick(n);renderList();break;
 case 'setupBack':
  if(returnPaper){if(st.picks.length<2){$('[data-act="setupBack"]').textContent='2まい えらんでね';break}returnPaper=false;paperSetup()}
  else if(pickingForMode()){
   if(st.picks.length<2)break;
   if(st.sound)playStartSound();
   const pair=swap(st.picks).slice(0,2);
   if(cfg.type==='quick')begin('lesson',pair);else startStudy(pair);
  }else{cfg.range='pick';setup()}break;
 case 'setup':cfg.type=b;cfg.range='suggest';cfg.count=suggestBoard();setup();break;
 case 'range':cfg.range=b;setup();break;
 case 'amount':cfg.count=n;setup();break;
 case 'go':if(st.sound)playStartSound();begin(cfg.type,source(),cfg.count);break;
 }
});
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
dlg.addEventListener('click',e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
startPage();
