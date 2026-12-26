// Phase L5: an exam rehearsal. One exam in Free, question by question, with an optional timer (the run and its bar are
// in app.js, `startRun`); at the end a report: how far each question got, the time, and the skills missed in this exam
// (the change in `pl-gaps`, js/gaps.js); then the twin exam (4A ↔ 4B, FA ↔ FB) as "do a similar one".
import { ranked, gapRow } from './gaps.js';

// an exam's name as shown: the final's sample forms FA and FB read "Final A", "Final B"; the others "Exam 4A"
export const examName = (x) => /^F[A-Z]$/.test(x) ? `Final ${x[1]}` : `Exam ${x}`;

// the twin of an exam: the same name with another last letter (4A → 4B, 4B → 4A); the next one in order, wrapping round
export function twinOf(exam, names){
  const m = /^(.*\d|F)([A-Za-z])$/.exec(exam || '');   // 4A, 12B, and the final's FA
  if (!m) return null;
  const same = [...new Set(names)].filter(n => n !== exam && n.length === exam.length && n.slice(0, -1) === m[1] && /[A-Za-z]$/.test(n)).sort();
  return same.find(n => n > exam) || same[0] || null;
}

// the misses counted between two `pl-gaps` stores (both already validated by gaps.read): only what grew
export function gapDelta(was, now){
  const out = { v: 1, skills: {} };
  for (const [label, s] of Object.entries(now.skills)){
    const w = was.skills[label] || { by: {}, topics: {}, refs: [] }, by = {}, topics = {};
    for (const [k, n] of Object.entries(s.by)) if (n > (w.by[k] || 0)) by[k] = n - (w.by[k] || 0);
    for (const [t, n] of Object.entries(s.topics)) if (n > (w.topics[t] || 0)) topics[t] = n - (w.topics[t] || 0);
    const n = Object.values(by).reduce((a, b) => a + b, 0);
    if (n) out.skills[label] = { n, by, topics, refs: s.refs.filter(r => !w.refs.includes(r)) };
  }
  return out;
}

// the bar's clock: the time left, counted down in whole seconds; past the end, how far over
export function clockText(used, limit){
  const left = Math.ceil((limit - used) / 1000);
  if (left <= 0) return `Time’s up · ${Math.floor(-left / 60)} min over`;
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
}
const took = ms => ms < 60e3 ? 'under a minute' : `${Math.round(ms / 60e3)} min`;

// how far one question got: { kind: 'mc', wrong, right } | { kind: 'paper', done, total } | { kind: 'sheet' } | undefined
export function stateText(st){
  if (!st) return 'Not reached';
  if (st.kind === 'sheet') return 'Worked on the sheet: not checked, so not counted';
  if (st.kind === 'mc'){
    const w = `${st.wrong} wrong pick${st.wrong === 1 ? '' : 's'}`;
    return st.right ? (st.wrong ? `Right after ${w}` : 'Right first time') : st.wrong ? `Not answered (${w})` : 'Not answered';
  }
  return st.done >= st.total ? 'Solved' : `${st.done} of ${st.total} parts`;
}
// the better of two visits to a question (Previous reopens it fresh)
export function better(a, b){
  if (!a || !b) return a || b;
  if (a.kind === 'mc' && b.kind === 'mc') return { kind: 'mc', right: a.right || b.right, wrong: a.wrong + b.wrong };
  return (b.done || 0) >= (a.done || 0) ? b : a;
}

// the report page: opts { exam, qs, status: { ref: state }, delta, used, limit, twin, titleOf(topic), read(topic),
// fresh(row) → card, open(card), onTwin(), onGaps() }
export function reportPage(o){
  const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of kids) e.append(k); return e; };
  const qs = o.qs.map(x => {
    const st = o.status[x.ref], ok = st && (st.kind === 'mc' ? st.right : st.kind === 'paper' && st.done >= st.total);
    const li = mk('li', { className: 'qrow' + (ok ? ' ok' : '') },
      [mk('b', { textContent: `Q${x.q}` }), mk('span', { textContent: ` ${x.title} ` }), mk('span', { className: 'qstate', textContent: stateText(st) })]);
    // a question not finished leaves no miss to count: its topic's reading is offered here instead
    const t = !ok && x.topic && o.titleOf(x.topic);
    if (t){ const b = mk('button', { className: 'qread', textContent: `Read: ${t}` }); b.dataset.read = x.topic; b.onclick = () => o.read(x.topic); li.append(b); }
    li.dataset.ref = x.ref; return li;
  });
  const time = o.limit ? `You took ${took(o.used)} of ${Math.round(o.limit / 60e3)} min${o.used > o.limit ? `: ${took(o.used - o.limit)} over` : ''}.` : `You took ${took(o.used)} (no timer).`;
  const r = ranked(o.delta), opts = { titleOf: o.titleOf, read: o.read, fresh: o.fresh, open: o.open };
  const list = (title, rows) => rows.length ? [mk('h4', { textContent: title }), mk('ol', { className: 'gaplist' }, rows.map(x => gapRow(x, opts)))] : [];
  const gaps = r.concept.length + r.mechanics.length
    ? [...list('Concepts', r.concept), ...list('Mechanics', r.mechanics)]
    : [mk('p', { className: 'hsoon', id: 'reportNone', textContent: 'No miss counted in this exam. A question you didn’t finish is not counted: it shows above with its reading.' })];
  const go = [];
  if (o.twin){ const b = mk('button', { id: 'reportTwin', className: 'go', textContent: `Do a similar one: ${examName(o.twin)}`, title: 'The twin exam: the same topics with new questions, as a rehearsal again' }); b.onclick = o.onTwin; go.push(b); }
  const g = mk('button', { id: 'reportMyGaps', textContent: 'All my gaps', title: 'Every skill you have missed, on any problem, weakest first' }); g.onclick = o.onGaps; go.push(g);
  return mk('article', { className: 'hread', id: 'rehearsalReport' }, [
    mk('h2', { textContent: `${examName(o.exam)}: your rehearsal` }),
    mk('p', { id: 'reportTime', textContent: time }),
    mk('h3', { className: 'hpart', textContent: 'Each question' }), mk('ol', { id: 'reportQs', className: 'reportqs' }, qs),
    mk('section', { id: 'reportGaps' }, [mk('h3', { className: 'hpart', textContent: 'Missed in this exam' }),
      mk('p', { className: 'small', textContent: 'Each wrong pick, wrong force or typing slip, under the skill it tests, most first. Concepts are the physics ideas; mechanics are the moves (drawing, algebra). Read the topic, then try a fresh one or the similar exam.' }), ...gaps]),
    mk('div', { className: 'hgo' }, go)]);
}
