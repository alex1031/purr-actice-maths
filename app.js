const $ = id => document.getElementById(id);
const CAT = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M14 45L18 6l24 17h16L82 6l4 39c8 56-80 56-72 0" fill="#e9a66f"/><path d="M22 18l2 17 13-9M78 18l-2 17-13-9" fill="#f3d3ca"/><g fill="#4a3327"><circle cx="35" cy="48" r="5"/><circle cx="65" cy="48" r="5"/><path d="M45 59h10l-5 6"/></g><path d="M50 65q-6 9-12 2M50 65q6 9 12 2M28 62L4 58M28 68L6 74M72 62l24-4M72 68l22 6" fill="none" stroke="#4a3327" stroke-width="2" stroke-linecap="round"/></svg>';
document.querySelectorAll('.cat').forEach(e => e.innerHTML = CAT);
let chapter, cards = [], at = 0, state = [], timer;

const rich = s => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\{([^{}/]+)\/([^{}]+)\}/g, '<span class="f"><span>$1</span><span>$2</span></span>')
  .replace(/\[([\w-]+)\]/g, (_, n) => `<img src="data/img/${chapter.chapterId}-${n}.jpg" alt="From the textbook: ${n}">`);
const norm = s => s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/ ?([<>\/]) ?/g, '$1').replace(/\.$/, '');
const get = url => fetch(url, {cache: 'no-cache'}).then(r => { if (!r.ok) throw Error(url); return r.json(); });
const fail = e => $('err').textContent = `Couldn’t load ${e.message}. Run the site through a web server (see README).`;

async function load(id) {
  chapter = await get(`data/${id}.json`);
  $('note').textContent = chapter.hardest === 'first' ? 'Question 1 is the hardest. Higher numbers are easier.' : 'In this chapter, Question 1 is the easiest. Higher numbers get harder.';
  $('sections').innerHTML = chapter.sections.map((s, i) => `<label><input type="checkbox" value="${i}" checked> ${rich(s.sectionTitle)} (${s.questions.length} cards)</label>`).join('');
  $('all').checked = true;
}
get('data/index.json').then(async ids => {
  const all = await Promise.all(ids.map(id => get(`data/${id}.json`)));
  $('chapter').innerHTML = all.map(c => `<option value="${c.chapterId}">${rich(c.chapterTitle)}</option>`).join('');
  await load(ids[0]);
}).catch(fail);

const boxes = () => [...$('sections').querySelectorAll('input')];
$('chapter').onchange = e => load(e.target.value).catch(fail);
$('all').onchange = e => boxes().forEach(b => b.checked = e.target.checked);
$('sections').onchange = () => $('all').checked = boxes().every(b => b.checked);

$('go').onclick = () => {
  cards = boxes().filter(b => b.checked).flatMap(b => {
    const s = chapter.sections[b.value];
    return s.questions.map(q => ({...q, section: s.sectionTitle}));
  });
  if (!cards.length) return $('err').textContent = 'Tick at least one section.';
  if ($('order').value === 'hard' && chapter.hardest !== 'first') cards.sort((a, b) => b.number - a.number);
  const n = +$('jump').value;
  at = n ? cards.findIndex(c => c.number === n) : 0;
  if (at < 0) return $('err').textContent = `Question ${n} isn’t in the sections you ticked.`;
  $('err').textContent = ''; state = []; $('start').hidden = true; $('practice').hidden = false; show();
};

function show() {
  const c = cards[at], s = state[at] ||= {text: '', feedback: ''};
  $('progress').textContent = `Question ${at + 1} of ${cards.length}`;
  $('bar').max = cards.length; $('bar').value = at + 1;
  $('meta').textContent = `${c.section}: Question ${c.number} ${c.part} (${chapter.hardest === 'first' ? 'lower' : 'higher'} numbers are harder)`;
  $('question').innerHTML = rich(c.question);
  $('answer').hidden = !c.accept;
  $('answer').value = s.text;
  $('answer').placeholder = c.accept && /^[<>]$/.test(c.accept[0]) ? 'Type < or >' : /^(True|False)$/.test(c.answer) ? 'True or False' : 'Type fractions with /, mixed numbers with a space';
  $('check').textContent = c.accept ? 'Check Answer' : 'Show answer to self-check';
  $('feedback').innerHTML = s.feedback;
  $('prev').disabled = !at; $('next').disabled = at === cards.length - 1;
}
const reveal = c => c.answer ? `<p><b>Book answer:</b> ${rich(c.answer)}</p>` : '<p>The PDF gives no answer for this one.</p>';
function say(html) { state[at].feedback = html; $('feedback').innerHTML = html; }

$('check').onclick = () => {
  const c = cards[at];
  if (!c.accept) return say(reveal(c) + '<button data-do="yes">I got it right</button>');
  if (!$('answer').value.trim()) return say('<p>Type an answer first.</p>');
  if (c.accept.some(a => norm(a) === norm($('answer').value))) { say('<p><b>Correct!</b></p>' + reveal(c)); party(); }
  else say('<p>Not quite. Check the form the question asks for and try again.</p><button data-do="show">Show answer</button>');
};
$('feedback').onclick = e => {
  if (e.target.dataset.do === 'show') say(reveal(cards[at]));
  if (e.target.dataset.do === 'yes') party();
};
$('answer').oninput = e => state[at].text = e.target.value;
$('answer').onkeydown = e => { if (e.key === 'Enter') $('check').click(); };
$('prev').onclick = () => { at--; show(); };
$('next').onclick = () => { at++; show(); };
$('home').onclick = () => { $('practice').hidden = true; $('start').hidden = false; };
$('help').onclick = () => {
  const c = cards[at];
  $('hintBody').innerHTML = rich(c.helpExplanation) + rich(c.workedExample);
  $('hint').showModal(); $('hint').scrollTop = 0;
};
$('close').onclick = () => $('hint').close();

function party() {
  const p = $('party'); clearTimeout(timer);
  p.querySelectorAll('.bit').forEach(b => b.remove());
  for (let i = 0; i < 30; i++) p.insertAdjacentHTML('beforeend', `<span class="bit" style="left:${Math.random() * 100}%;animation-delay:${Math.random()}s;color:${['#a9563a', '#7f9678', '#d98f86'][i % 3]}">${i % 2 ? '🐾' : '●'}</span>`);
  p.hidden = false; timer = setTimeout(() => p.hidden = true, 3200);
}
$('party').onclick = () => $('party').hidden = true;
