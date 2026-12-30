// Exercise the production click handlers. Replace only the audio output in memory.
// Run directly from any directory with Node, without speakers or browser APIs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const noop = () => {};
const load = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const buttons = [], nodes = new Map(), listeners = {}, sounds = [], starts = [];
function widget() {
  const classes = new Set();
  return {
    style: {setProperty: noop}, dataset: {}, classList: {
      add: c => classes.add(c), remove: c => classes.delete(c),
      contains: c => classes.has(c), toggle: noop
    },
    clientWidth: 640, disabled: false, innerHTML: '',
    focus: noop, prepend: noop, setAttribute: noop, addEventListener: noop,
    querySelector: () => ({}), querySelectorAll: () => [],
    getBoundingClientRect: () => ({top: 240}),
    pause: noop, play() { this.currentTime = 2; this.onplaying?.(); return Promise.resolve(); },
    showModal() { this.open = true; }, close() { this.open = false; }
  };
}
function get(s) {
  if (!nodes.has(s)) nodes.set(s, widget());
  return nodes.get(s);
}
// Keep real covered/disabled state on each card for the position exercise.
Object.defineProperty(get('#field'), 'innerHTML', {
  set(html) {
    buttons.length = 0;
    for (const [, act, attrs] of html.matchAll(/<button data-act="(take:\d+)"([^>]*)>/g)) {
      const b = widget();
      b.dataset.act = act;
      b.disabled = attrs.includes('disabled');
      buttons.push(b);
    }
  }
});
const ctx = vm.createContext({
  document: {
    body: get('body'), documentElement: get('html'),
    querySelector: get, querySelectorAll: s => s === '.board .fuda' ? buttons : [],
    createElement: widget, addEventListener: (k, f) => listeners[k] = f
  },
  window: {scrollTo: noop, scrollY: 0}, addEventListener: noop, Audio: widget,
  localStorage: {store: {}, getItem(k) { return this.store[k] ?? null; },
    setItem(k, value) { this.store[k] = String(value); }},
  performance: {now: () => ++ctx.t * 1000}, t: 0, innerHeight: 920, innerWidth: 980,
  setTimeout: noop, clearTimeout: noop, Garden: {set: noop, mood: noop, bounce: noop, portrait: noop},
  Orchard: {paint: noop}, record: (phase, n, sound) => sounds.push({phase, n, sound}),
  recordStart: sound => starts.push(sound)
});
const run = code => vm.runInContext(code, ctx, {timeout: 3000});
for (const file of ['hyakunin-audio.js', 'karuta/poems.js', 'karuta/practice.js', 'karuta/park.js']) {
  run(load(file));
}
// Without Web Audio the real effects use these two separate audio elements.
run("document.querySelector('#take-sound').play = async () => { record(g.phase, g.n, st.sound) }");
run("document.querySelector('#start-sound').play = async () => { recordStart(st.sound) }");
run(load('karuta/play.js'));
assert.equal(sounds.length + starts.length, 0, 'Loading must be silent');

let checks = 0;
function tap(act, expected = false, button = widget()) {
  const phase = run('g.phase'), n = run('g.n'), before = sounds.length;
  const priorStarts = starts.length;
  const starting = act === 'start' && (phase === 'modes' || run("modal === 'menu'")) ||
    act === 'randomGo' && run("modal === 'random'");
  const changingAnimal = act.startsWith('pet:') && act.slice(4) !== run('player()?.id');
  button.dataset.act = act;
  listeners.click({target: {closest: () => button}});
  // The destination animal owns the sound setting for its first chime.
  const shouldStart = (starting || changingAnimal) && run('st.sound');
  assert.deepEqual(starts.slice(priorStarts), shouldStart ? [true] : [],
    phase + ' / ' + act + ' / start chime');
  assert.deepEqual(sounds.slice(before), expected ? [{phase, n, sound: true}] : [],
    phase + ' / ' + act + ' / sound=' + run('st.sound'));
  checks++;
}
function take(expected, wrong = false) {
  const n = run(wrong ? 'g.board.find(n => n !== g.n)' : 'g.n');
  const act = 'take:' + n;
  const b = buttons.find(b => b.dataset.act === act);
  assert(b && !b.disabled, 'Expected an active card: ' + act);
  tap(act, expected, b);
  if (expected) assert(run('g.locked'), 'A winning tap must lock the round');
  if (!wrong && run('g.locked')) {
    // A queued click might arrive even after the board was replaced or disabled.
    const repeated = widget();
    repeated.classList.add('covered');
    tap(act, false, repeated);
  }
}
function begin(mode) {
  const before = sounds.length + starts.length;
  run('begin(' + JSON.stringify(mode) + ',first,2)');
  assert.equal(sounds.length + starts.length, before, 'Internal round changes must be silent');
}

assert.equal(run('g.phase'), 'animals');
tap('pet:usagi');
assert.equal(run('g.phase'), 'look');
assert.equal(buttons.length, 2); assert(buttons.every(b => !b.disabled));
tap('pet:usagi'); // A delayed second tap cannot start the lesson again.
take(true); tap('next'); take(true); tap('next');
assert.equal(run('g.phase'), 'listen');
tap('friend'); tap('pet:neko'); tap('sound');
assert.equal(run('st.sound'), false);
tap('friend'); tap('pet:usagi');
assert.equal(run('st.sound'), true);
tap('friend'); tap('pet:neko');
assert.equal(run('st.sound'), false);
assert.equal(starts.length, 3, 'Animal starts honor each individual sound setting');
take(false); tap('sound'); tap('menu');
tap('mode:quick'); tap('mode:random'); tap('mode:study');
assert.equal(run('modal'), 'menu');
tap('start');
assert.equal(run('g.phase'), 'teach');
tap('start'); // A queued second click must not replay the chime.
tap('next'); tap('next');
assert.equal(run('g.phase'), 'guide');
take(false, true); take(true); tap('next'); take(true); tap('next');
assert.equal(run('g.phase'), 'listen');
begin('lesson');
assert.equal(run('g.phase'), 'look');
take(true);
assert.equal(run('g.phase'), 'teach');
tap('full'); tap('next');
take(false, true); tap('hint'); take(true); tap('next');
for (let i = 0; i < 2; i++) {
  assert.equal(run('g.phase'), 'listen');
  tap('take:' + run('g.n'));         // Before pressing read.
  tap('read'); take(true); tap('next');
}
assert.equal(run('g.phase'), 'meaning');
tap('answer:3'); tap('full'); tap('answer:2'); tap('answer:2'); tap('finish');
assert.equal(run('g.phase'), 'summary');

begin('look'); tap('hint'); take(true);
begin('listen'); tap('read');
run('voice.currentTime=.10'); take(false); assert(!run('g.locked'));
run('voice.currentTime=2'); take(false, true); tap('hint'); take(true);
tap('next'); tap('read'); tap('read'); take(true);

begin('position'); tap('take:' + run('g.n')); tap('cover');
take(false, true); take(true);
tap('next'); tap('cover'); tap('peek'); tap('cover'); take(true);
begin('match');
for (let i = 0; i < 2; i++) { tap('read'); take(true); tap('next'); }
begin('paper'); tap('paperRead'); tap('paperAnswer'); tap('paperEnd');

tap('menu'); tap('mode:random'); tap('modeOptions');
tap('randomAmount:4'); tap('randomFacing:opposed'); tap('randomGo');
assert.equal(run('g.mode'), 'random');
tap('read'); take(true); tap('next'); tap('finish');
tap('randomSame'); tap('finish'); tap('again');

tap('sound'); assert.equal(run('st.sound'), false);
tap('modes'); tap('mode:look'); tap('start');
assert.equal(run('g.phase'), 'look');
take(false); assert(run('g.locked'));
begin('position'); tap('cover'); take(false); assert(run('g.locked'));
begin('listen'); tap('read'); take(false);
assert(run('g.byText && g.locked'));
tap('sound'); assert.equal(run('st.sound'), true);
tap('modes'); tap('mode:look'); tap('start'); take(true);
assert.equal(starts.length, 6, 'Six audible starts and two muted starts');
console.log('Passed ' + checks + ' click checks, ' + starts.length + ' start chimes and ' +
  sounds.length + ' single successful take sounds.');
