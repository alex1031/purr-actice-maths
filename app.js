const $ = id => document.getElementById(id);
const CAT = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M14 45L18 6l24 17h16L82 6l4 39c8 56-80 56-72 0" fill="#e9a66f"/><path d="M22 18l2 17 13-9M78 18l-2 17-13-9" fill="#f3d3ca"/><g fill="#4a3327"><circle cx="35" cy="48" r="5"/><circle cx="65" cy="48" r="5"/><path d="M45 59h10l-5 6"/></g><path d="M50 65q-6 9-12 2M50 65q6 9 12 2M28 62L4 58M28 68L6 74M72 62l24-4M72 68l22 6" fill="none" stroke="#4a3327" stroke-width="2" stroke-linecap="round"/></svg>';
document.querySelectorAll('.cat').forEach(e => e.innerHTML = CAT);
let chapter, cards = [], at = 0, state = [], timer, mode = 'free';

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
  $('err').textContent = ''; state = []; mode = document.querySelector('[name=mode]:checked').value; $('start').hidden = true; $('practice').hidden = false; show();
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
  $('prev').disabled = !at; const run = mode !== 'free', last = at === cards.length - 1;
  $('prev').hidden = mode === 'challenge';
  $('next').disabled = !run && last;
  $('next').textContent = run && last ? 'Finish' : 'Next';
  $('home').textContent = run ? 'End session' : 'Choose sections';
  lock();
}
const reveal = c => c.answer ? `<p><b>Book answer:</b> ${rich(c.answer)}</p>` : '<p>The PDF gives no answer for this one.</p>';
function say(html) { state[at].feedback = html; $('feedback').innerHTML = html; }

const lock = () => $('check').disabled = $('answer').disabled = !!state[at].done;
function mark(right) {
  const s = state[at];
  s.r = right; s.missed ||= !right;
  s.done = mode === 'challenge' || (mode === 'session' && right);
  lock();
}
$('check').onclick = () => {
  const c = cards[at];
  if (!c.accept) return say(reveal(c) + '<button data-do="yes">I got it right</button><button data-do="no">I got it wrong</button>');
  if (!$('answer').value.trim()) return say('<p>Type an answer first.</p>');
  const ok = c.accept.some(a => norm(a) === norm($('answer').value));
  mark(ok);
  if (ok) { say('<p><b>Correct!</b></p>' + reveal(c)); party(); }
  else if (mode === 'challenge') say('<p><b>Not quite.</b> This question is now locked.</p>' + reveal(c));
  else say(`<p>Not quite. Check the form the question asks for and try again.</p><button data-do="show">Show answer${mode === 'session' ? ' (locks question)' : ''}</button>`);
};
$('feedback').onclick = e => {
  const act = e.target.dataset.do, c = cards[at];
  if (!act) return;
  if (act === 'show') { say(reveal(c)); if (mode === 'session') { state[at].done = true; lock(); } return; }
  mark(act === 'yes');
  say(reveal(c) + `<p><b>Marked ${act === 'yes' ? 'right' : 'wrong'}.</b></p>`);
  if (act === 'yes') party();
};
$('answer').oninput = e => state[at].text = e.target.value;
$('answer').onkeydown = e => { if (e.key === 'Enter') $('check').click(); };
$('prev').onclick = () => { at--; show(); };
$('next').onclick = () => { if (at === cards.length - 1) return finish(); at++; show(); };
const toStart = () => { $('practice').hidden = true; $('start').hidden = false; };
$('home').onclick = () => {
  if (mode === 'free') toStart();
  else if (confirm('End this session and see your results?')) finish();
};
$('done').onclick = () => $('summary').close();
$('summary').onclose = toStart;

// [minimum %, cat name, accessory, message, fur colour]
const GRADES = [
  [100, 'Royal Cat', '<path d="M30 24L27-8l12 14 11-22 11 22 12-14-3 32z" fill="#e8b730" stroke="#4a3327"/><path d="M8-12v12M2-6h12M92-12v12M86-6h12" stroke="#e8b730" stroke-width="3"/>', 'A perfect score! Every question you tried was right. All hail the maths monarch!', '#f6cf6a'],
  [90, 'Superstar Cat', '<path d="M50-18l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#e8b730"/>', 'Outstanding work! You’ve really got this.'],
  [80, 'Cool Cat', '<path d="M22 43h24v7q-12 12-24 0zM54 43h24v7q-12 12-24 0zM44 44h12v3H44z" fill="#222"/>', 'Great job! A little polish and you’ll be at the top.'],
  [70, 'Dapper Cat', '<path d="M50 87L32 77v20zM50 87l18-10v20z" fill="#a9563a"/>', 'Good going. You’re building solid skills.'],
  [60, 'Determined Cat', '<path d="M17 33q33-14 66 0" fill="none" stroke="#c0392b" stroke-width="7"/>', 'Nice effort. Keep at it and you’ll climb higher.'],
  [0, 'Study Buddy Cat', '<g fill="none" stroke="#4a3327" stroke-width="2"><circle cx="35" cy="48" r="11"/><circle cx="65" cy="48" r="11"/><path d="M46 48h8"/></g>', 'Every mistake teaches something. Let’s tackle the tricky ones together.']
];
function finish() {
  const tried = state.filter(s => s.r !== undefined), right = tried.filter(s => s.r).length;
  const pct = tried.length ? Math.floor(100 * right / tried.length) : null;
  const [, name, extra, msg, fur = '#e9a66f'] = GRADES.find(g => (pct ?? 0) >= g[0]);
  const groups = {};
  cards.forEach((c, i) => { if (state[i]?.missed) (groups[c.number] ||= []).push(c); });
  const tips = Object.values(groups).sort((a, b) => b.length - a.length).slice(0, 3).map(g => {
    const parts = g.map(c => c.part).filter(Boolean).join(', ');
    return `<li><b>Question ${g[0].number}${parts && ` (${parts})`}</b>: ${rich(g[0].question.split('\n')[0])}<details><summary>Review the explanation</summary>${rich(g[0].helpExplanation) + rich(g[0].workedExample)}</details></li>`;
  }).join('');
  const fixed = state.filter(s => s.missed && s.r).length, skipped = cards.length - tried.length;
  const art = CAT.replace('0 0 100 90', '0 -20 100 125').replaceAll('#e9a66f', fur).replace('</svg>', extra + '</svg>');
  $('result').innerHTML = `<div class="jumper"><span class="cat">${art}</span><h2>${name}</h2></div>` +
    (pct === null ? '<p>No questions were marked this time, so there’s no score yet. Give one a go!</p>'
      : `<p><b>You got ${right} out of ${tried.length} attempted questions right (${pct}%).</b></p><p>${msg}</p>`) +
    (tips ? `<h3>Worth revisiting</h3><ul>${tips}</ul>` : pct === null ? '' : '<p>No mistakes to revisit. Try another section or Challenge mode.</p>') +
    (fixed ? `<p>You fixed ${fixed} on a retry.</p>` : '') +
    (skipped ? `<p>${skipped} not attempted (not counted in your score).</p>` : '');
  $('party').hidden = true;
  $('summary').showModal(); $('summary').scrollTop = 0;
}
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
