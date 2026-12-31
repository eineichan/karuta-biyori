'use strict';

// Keep a saved preference separate from the temporary selections in a round.
const medal = n => {
 const s = score(n);
 return s.days.length >= 2 ? 3 : s.listen ? 2 : s.seen || s.look || s.position || s.attempts ? 1 : 0;
};
const known = () => order.filter(n=>score(n).listen);
const signature = (n, list) => face(n).slice(0,Math.max(2,mark(n,list).length));
const dueToday = () => seen().filter(n=>score(n).last<tickDay() && score(n).review<=tickDay())
 .sort((a,b)=>score(a).review-score(b).review || score(b).err-score(a).err);
const seasonalSteps=[2,4,6,8,12];
function suggestBoard(){
 const learned=known(), attempts=st.log.filter(e=>e.phase==='listen'&&!e.byText);
 let count=2;
 for (const size of seasonalSteps.slice(1)){
  const recent=attempts.filter(e=>e.size>=count).slice(-Math.min(6,count+2));
  if(learned.length<size || recent.length<Math.min(6,count+2) ||
     recent.filter(e=>e.clean).length < Math.ceil(.8*recent.length))break;
  count=size;
 }
 return count;
}
function nextSet(){
 const size=suggestBoard(), eligible=known();
 let candidates=[...new Set([...dueToday(),...swap(eligible.filter(n=>score(n).err)),...swap(eligible)])];
 if(candidates.length<2)candidates=[...new Set([...candidates,...seen(),...first])];
 return candidates.slice(0,size);
}
function automatic(){
 const due=dueToday();
 if(due.length && seen().length>=2 && st.sound){
  let n=Math.min(suggestBoard(),4);
  let list=Array.from(new Set([...due,...swap(known()),...swap(seen())])).slice(0,n);
  return {pool:list,mode:'recall',count:list.length};
 }
 return {pool:plan(),mode:'lesson',count:2};
}
function soundInputOpen(){
 if(g.phase!=='listen'||g.byText||!st.sound||voice.ended)return true;
 // Guard against taps on the recorded lead-in, without scoring children on speed.
 return voice.currentTime>=.34;
}
function readyToRead(){
 g.ready=false;g.played=false;
 let offset=g.mode==='memory'?4:g.mode==='lesson'?2:0;
 let firstTurn=g.step===offset;
 let label=g.mode==='random'?'ランダム':g.mode==='recall'||g.mode==='retest'?'おさらい':g.mode==='match'?'とりきり かるた':'きいて とろう';
 let index=g.step-offset,total=g.seq.length-offset;
 if(g.direct&&!st.sound)frame('よんで とろう',index,total,'book');
 else frame(label,index,total,'volume');
 if(g.direct){
  say(firstTurn?'ばしょを おぼえよう':'つぎの ふだだよ',st.sound?'もうすぐ よむよ':'うたの はじめが でるよ',true);
  board();act(btn('read',st.sound?'すぐ よむ':'すぐ みる','sun',st.sound?'volume':'book'));
  later(firstTurn?1350:500,read);
  return;
 }
 say(firstTurn?(g.mode==='memory'?'ばしょが かわったよ':g.mode==='recall'||g.mode==='retest'?'まえの ふだ、わかるかな？':'ばしょを おぼえよう'):'つぎの ふだだよ',
  firstTurn&&g.opposed?'むこうは さかさまの ふだだよ':firstTurn?(g.mode==='memory'?'おぼえたら したの ボタンを おしてね':'じゅんびが できたら おしてね'):g.mode==='match'?'のこった ふだを みてね':'ならんだ ふだを みてね',true);
 board();
 act(btn('read',st.sound?'よんで！':'もじで みる','sun',st.sound?'volume':'book')+
  (g.mode==='lesson'?'':g.mode==='retest'&&firstTurn?btn('relearn','おてほんを みる','plain'):btn('finish','ここまで','plain')));
}
function placeStart(){
 g.phase='position';g.ready=false;
 frame('ばしょあて',g.step,g.seq.length,'eye');
 say('どこに あるかな？','ふだの ばしょを おぼえてね',true);
 board();act(btn('cover','おぼえた！','sun','eye')+btn('finish','ここまで','plain'));
}
function placeCover(){
 if(g.phase!=='position'||g.locked||g.ready)return;
 const key=signature(g.n,g.board);
 say('「<span>'+key+'</span>」は どこ？','ふだを めくってみてね',key.length>2);
 $$('.board .fuda').forEach((b,i)=>{
  b.disabled=false;b.classList.add('covered');b.setAttribute('aria-label',(i+1)+'まいめを めくる');
 });
 g.ready=true;g.t0=performance.now();
 act(btn('peek','もういちど みる','','eye')+btn('finish','ここまで','plain'));
}
function placeTake(n,el){
 if(!g.ready||g.locked||g.phase!=='position'||!el.classList.contains('covered'))return;
 el.classList.remove('covered');el.setAttribute('aria-label',face(n));
 if(n!==g.n){
   g.wrong=true;g.help=true;
   say('ここは「'+signature(n,g.board)+'」','「'+signature(g.n,g.board)+'」も さがしてみよう',true);
   return;
 }
 g.locked=true;if(st.sound&&typeof playTakeSound==='function')playTakeSound();log();Garden.bounce();el.classList.add('win');
 $$('.board .fuda').forEach(b=>b.disabled=true);
 say(g.wrong||g.help?'みつけたね！':'そこだね！','「'+signature(n,g.board)+'」が あったね');
 act(btn('next',g.step+1===g.seq.length?'できた！':'つぎへ','main'));
}
function routeTask(){
 if(g.mode==='position') {placeStart();return true}
 if(g.mode==='paper'){paperTurn();return true}
 return false;
}
function pairLine(n,board){
 let k=poems[n].key,other=board.find(x=>x!==n&&k.length>1&&k.slice(0,-1)===poems[x].key.slice(0,-1));
 if(other) return 'さいごの「'+k.at(-1)+'」と「'+poems[other].key.at(-1)+'」を ききわけよう';
 return 'うたの はじめと ふだの はじめ';
}
const similarPairs=[[15,50],[31,64],[11,76],[7,12],[1,79],[27,49],[42,75],[83,93],[1,15],[20,88],[26,56]];
function similarMenu(){
 const list=similarPairs;
 popup('similar','にている ふだ','<p>いっしょに ならべて、ちがう ところを みつけよう。</p><div class="vlist">'+
 list.map(([a,b],i)=>{
  let near=i<8;
  let words=[a,b].map(n=>near?poems[n].key:anchor(n));
  let cut=0;while(cut<words[0].length&&words[0][cut]===words[1][cut])cut++;
  let pair=words.map(word=>word.slice(0,cut)+'<span class="accent">'+word.slice(cut)+'</span>').join('　と　');
  return entry('pair:'+a+','+b,near?'volume':'eye',pair,near?'こえを ききわけよう':'ふだの もじを みくらべよう')
 }).join('')+'</div><div class="row">'+btn('menu','もどる')+'</div>')
}
function paperSetup(){
 const board=st.picks.length>=2?[...st.picks]:(st.last?.cards?.length>=2?st.last.cards.slice(0,12):first.slice(0,2));
 paperIds=board.slice(0,12);
 popup('paper','紙の札で遊ぶ','<p>次の'+paperIds.length+'枚を机の上に並べます。上の句を読み上げたら、お子さんが札を取るのを待ってから答えを開いてください。</p>'+
 '<div class="tip">'+paperIds.map(n=>n+'番「'+anchor(n)+'」').join('　')+'</div>'+
 (board.length>12?'<p>選んだ順に最初の12枚で遊びます。</p>':'')+
 '<div class="row">'+btn('paperBegin','読み手をはじめる','main','volume')+btn('print','札を印刷する')+'</div>'+
 '<p class="detail">印刷用の札はA4縦、倍率100％を想定しています。切ってお使いください。紙の札で取った結果は画面の成績に入りません。</p>'+
 '<div class="row">'+btn('pickPaper','使う札を選ぶ')+btn('parent','もどる')+'</div>');
}
let paperIds=[],returnPaper=false;
function printCards(){
 const box=$('#printout');
 box.innerHTML=paperIds.map((n,i)=>(i%9===0?'<div class="page">':'')+card(n,0,false,true)+((i+1)%9===0||i===paperIds.length-1?'</div>':'')).join('');
 dlg.close();window.print();paperSetup();
}
function paperTurn(){
 g.phase='paper';g.locked=false;frame('かみの かるた',g.step,g.seq.length,'volume');
 say(g.step?'つぎを よむよ':'ふだを ならべてね','とれたら こたえを みてね',true);
 $('#field').innerHTML='<div class="sheet summary"><h2>みみを すましてね</h2><p>みつけたら ふだを とろう。</p></div>';
 act(btn('paperRead','よんで！','sun','volume')+btn('paperEnd','おしまい','plain'));
}
function paperRead(){
 if(g.phase!=='paper'||g.locked)return;
 full(g.n,'kami');
 say('どの ふだかな？','かみの ふだを とってね');
 act(btn('paperRead','もういちど','','volume')+btn('paperAnswer','こたえ','main')+btn('paperEnd','おしまい','plain'));
}
function paperAnswer(){
 if(g.phase!=='paper'||g.locked)return;
 stop();g.locked=true;let p=poems[g.n];Garden.mood(p);
 say('「'+p.key+'」で「'+anchor(g.n)+'」','「'+p.upper[0]+'」の うた',true);
 $('#field').innerHTML='<div class="note"><div class="single">'+card(g.n,0,false,true)+'</div><div class="sheet">'+waka(g.n)+'<div class="short">'+p.q[0]+'</div></div></div>';
 act(btn('full','ぜんぶ きく','','volume')+btn('next',g.step===g.seq.length-1?'おしまい':'つぎへ','main'));
}
function paperEnd(){
 stop();g.phase='paperEnd';g.locked=true;Garden.bounce();frame('かみの かるた',0,0,'flower');
 say('おつかれさま！','いっしょに あそんでくれて ありがとう',true);
 $('#field').innerHTML='<div class="sheet summary"><h2>きょうの ふだ</h2><div class="row">'+g.pool.map(n=>btn('detail:'+n,poems[n].key+' ・ '+anchor(n))).join('')+'</div></div>';
 act(btn('again','もういちど')+btn('fresh','がめんで あそぶ','main'));
}
function gardenPage(n=0){
 let start=Math.max(0,Math.min(9,n));
 let arr=order.slice(start*10,start*10+10),total=known().length;
 popup('garden','うたの にわ','<div class="garden-top"><strong>さいた はな　'+total+' / 100</strong><span>'+ (start+1)+' / 10 の にわ</span></div>'+
 '<canvas class="grove" role="img" aria-label="10この うたの はな"></canvas>'+
 '<p class="detail">であったら めが でるよ。こえだけで とれたら はな。ちがう ひにも とれたら きらきら。</p>'+
 '<div class="flowers">'+arr.map((k,i)=>{
  let stage=medal(k);
  return '<button class="plant state-'+stage+'" data-act="plant:'+k+'"><b>'+(i+1)+'</b> '+poems[k].upper[0]+'<small>'+['たね','ふたば','さいた！','きらきら'][stage]+'</small></button>'
 }).join('')+'</div><div class="row">'+(start?btn('grove:'+(start-1),'まえの にわ'):'')+(start<9?btn('grove:'+(start+1),'つぎの にわ'):'')+btn('gardenPlay:'+start,'ここで あそぶ','main')+'</div>');
 Orchard.paint($('.grove'),arr.map(medal),start%4);
 gardenIndex=start;
}
let gardenIndex=0;
function grow(n,before){
 const after=medal(n);
 if(after<2||after<=before)return;
 g.bloomed.push({n,stage:after});
}
function showGarden(counts){
 let target=g.bloomed.at(-1)?.n || counts[0] || 87;
 let page=Math.floor(order.indexOf(target)/10);
 let items=order.slice(10*page,10*page+10);
 let name=g.bloomed.length?(g.bloomed.some(e=>e.stage===3)?'おはなが かがやいたよ！':'おはなが さいたよ！'):'うたの にわ';
 let sheet=$('.summary');
 let open=document.createElement('button');open.className='garden-mini';open.dataset.act='grove:'+page;
 open.innerHTML='<canvas aria-hidden="true"></canvas><span>'+name+'　'+known().length+' / 100</span>';
 sheet.prepend(open);Orchard.paint(open.querySelector('canvas'),items.map(medal),page%4);
}

// Keep today's two cards together unless the child asks to change pairs.
function studyPair(skip=[]){
 const previous=st.study;
 if(!skip.length&&previous&&(!previous.complete||previous.day===tickDay()))return [...previous.cards];
 if(!skip.length&&!previous&&g.direct&&!st.picks.length&&!dueToday().length)return [...g.pool];
 const pool=[...new Set([...dueToday(),...st.picks.filter(n=>!score(n).listen),
   ...order.filter(n=>score(n).err>0),...order.filter(n=>!score(n).listen&&!score(n).seen),
   ...order.filter(n=>!score(n).listen),...order.slice().sort((a,b)=>(score(a).last||0)-(score(b).last||0))])].filter(n=>!skip.includes(n));
 const one=pool[0],second=pool.slice(1).find(n=>face(n)[0]!==face(one)[0]&&score(n).listen===0);
 return [one,second&&!dueToday().includes(pool[1])&&!st.picks.includes(pool[1])?second:pool[1]];
}
function startStudy(cards=studyPair(),testOnly=false){
 const pair=cards.slice(0,2);
 if(pair.length<2||pair[0]===pair[1]||pair.some(n=>!ids.includes(n)))return;
 st.study={cards:pair,day:tickDay(),complete:false};
 save();begin(testOnly?'retest':'memory',pair,2);
}
function guideCard(){
 const p=poems[g.n];
 g.phase='guide';g.ready=true;g.help=true;
 frame('いっしょに とろう',g.step-2,2,'cards');
 say('「<span>'+p.key+'</span>」で「<span>'+anchor(g.n)+'</span>」','あかい もじを みて とってね',true);
 $('#field').innerHTML='<div class="board">'+g.board.map(n=>card(n,anchor(n).length,true)).join('')+'</div>';layout();
 act(btn('guidePlay','もういちど','','volume')+btn('guideHint','ヒント','','bulb'));
 speak(g.n,'kami');
}
function guideHint(){
 if(g.phase!=='guide'||g.locked)return;
 const target=$('[data-act="take:'+g.n+'"]');
 if(target)target.classList.add('flash');
 say('「<span>'+anchor(g.n)+'</span>」は ここ！','ひかる ふだを とってみよう',true);
}
function guidedTake(n,el){
 if(!g.ready||g.locked)return;
 if(n!==g.n)return guideHint();
 g.locked=true;stop();
 if(st.sound)playTakeSound();
 Garden.bounce();el.classList.add('win');
 $$('.board .fuda').forEach(b=>b.disabled=true);
 say('みつけたね！','「'+poems[n].key+'」で「'+anchor(n)+'」');
 act(btn('next',g.step===2?'つぎの ふだ':st.sound?'こえだけで とる':'じぶんで とる','main'));
}
function memoryResult(){
 const wins=new Set(g.events.filter(e=>e.phase==='listen'&&e.clean).map(e=>e.n));
 const complete=g.step>=g.seq.length;
 st.study={cards:g.pool.slice(0,2),day:tickDay(),complete};
 if(g.events.length)st.last={label:praise(g.events),day:tickDay(),cards:[...g.pool]};
 save();
 const both=wins.size===2;
 say(both?'2まい とれたね！':'いっしょに おさらい','ふだを おすと うたが きけるよ',true);
 frame('きょうの 2まい',0,0,'book');
 $('#field').innerHTML='<div class="sheet summary"><div class="pair-replay">'+g.pool.map(n=>
  '<button class="btn" data-act="playPair:'+n+'">'+ico('volume')+'<b>'+poems[n].key+'</b> → '+anchor(n)+'</button>').join('')+'</div>'+
  '<details class="recap"><summary>もっと おさらい</summary>'+btn('relearn','おてほんを みる','plain')+btn('meaningPair','うたの いみ','plain')+'</details></div>';
 showGarden(g.pool);
 act(btn('retest','もういちど とる','main','game')+
   btn('studyNext','つぎの 2まい')+btn('modes','おしまい','plain'));
}
function meaningPair(){
 if(!['memory','retest'].includes(g.mode)||g.phase!=='summary')return;
 const list=[...g.pool].sort((a,b)=>score(a).meaning-score(b).meaning||(score(a).askDay||0)-(score(b).askDay||0));
 question(list[0]);
}

// Draw from all 100 poems, independently of saved picks and skill level.
const randomCfg={count:2,facing:'opposed'};
function randomSetup(){
 const preview='<span class="random-demo" aria-hidden="true"><i>む</i><i>す</i><i>め</i><i>ふ</i></span>';
 popup('random','100まいから ランダム',
  '<p>100まいから ふだを ひくよ。こえを きいて とってね。</p>'+
  '<h3>なんまい ならべる？</h3>'+opts('randomAmount',seasonalSteps.map(n=>[n,n+'まい']),randomCfg.count)+
  '<h3>ふだの むきは？</h3><div class="random-facing">'+
  opts('randomFacing',[['opposed',preview+'むかいあわせ'],['upright',preview+'ぜんぶ じぶんむき']],randomCfg.facing)+'</div>'+
  '<div class="row">'+btn('menu','もどる')+btn('randomGo',randomCfg.count+'まいで スタート','sun','play')+'</div>')
}
function startRandom(){
 begin('random',ids,randomCfg.count,randomCfg.facing==='opposed');
}
function randomActions(){
 act(btn('randomSame','おなじ ふだで')+btn('again','ひきなおす','main','game')+btn('random','まいすう・むき','plain'))
}
function randomBoard(){
 const half=g.count/2;
 const cards=list=>list.map(n=>card(n,0,false,!g.ready)).join('');
 const side=(list,far)=>'<div class="random-side" role="group" aria-label="'+(far?'むこうの ふだ':'てまえの ふだ')+'">'+cards(list)+'</div>';
 $('#field').innerHTML='<div class="board random-board'+(g.opposed?' opposed':'')+'">'+
  (g.opposed?side(g.board.slice(0,half),true)+side(g.board.slice(half),false):cards(g.board))+'</div>';
 layout();
}
function layoutRandom(board,width,available){
 // Keep equal sides and full rows. On short screens prefer scrolling to tiny kana.
 const sides=g.opposed?2:1, perSide=g.count/sides;
 const gap=width<410?10:16, rowGap=width<530?14:18, middle=width<530?25:34;
 const minimum=Math.min(88,Math.floor((width-2*gap)/3));
 // On a small portrait screen, fit four rows while keeping room for the controls.
 const minSize=perSide>=4&&width<530?Math.min(minimum,perSide===4?66:62):minimum;
 let cols=1,wide=0;
 for(let k=1;k<=perSide;k++){
  if(perSide%k!==0)continue;
  const across=(width-(k-1)*gap)/k;
  if(across<minSize)continue;
  const rows=g.count/k;
  const down=(available-(rows-sides)*rowGap-(sides-1)*middle)*.706/rows;
  const size=Math.floor(Math.min(255,across,Math.max(minSize,down)));
  if(size>=wide){wide=size;cols=k}
 }
 for(const [name,value] of Object.entries({cols,wide:wide+'px',gap:gap+'px',rowgap:rowGap+'px',middle:middle+'px'})){
  board.style.setProperty('--'+name,value)
 }
}
