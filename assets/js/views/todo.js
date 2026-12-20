import { D, esc, safeUrl, asset, store, KST, todayKey, addDays, fromKey, fmtDate, LOCAL_TZ, fmtTime } from '../core.js';
import { subnav, tipStrip } from './hub.js';

export const TASK_CATS = [
  ['musicshow_vote', 'Music show votes'], ['award_vote', 'Award votes'], ['app_vote', 'App votes'], ['streaming', 'Music streaming'], ['mv', 'MV views'],
  ['youtube', 'YouTube goals'], ['spotify', 'Spotify goals'], ['comeback', 'Comeback actions'], ['release', 'New release'], ['album', 'Albums'], ['fan_project', 'Fan projects'],
];
const FREQ = { daily: 'Daily', weekly: 'Weekly', once: 'One-time' };
const PRIO = { high: ['High', 0], medium: ['Medium', 1], low: ['Low', 2] };
// Generated badges stand in for logos until a real logo is uploaded in admin.
const PLATFORMS = {
  melon: ['Melon', '#00b33c', 'M'], spotify: ['Spotify', '#1db954', 'S'], youtube: ['YouTube', '#ff0033', 'YT'], applemusic: ['Apple Music', '#fa2d48', 'AM'],
  genie: ['Genie', '#1f6fe5', 'G'], bugs: ['Bugs', '#ff4b2b', 'B'], flo: ['FLO', '#3d3dff', 'F'], vibe: ['VIBE', '#7b3dff', 'V'],
  mnetplus: ['Mnet Plus', '#ff6a00', 'M+'], idolchamp: ['Idol Champ', '#ff4f9a', 'IC'], mubeat: ['Mubeat', '#7a5cff', 'MB'], starplay: ['Star Play', '#ffb400', 'SP'],
  weverse: ['Weverse', '#11c4a6', 'W'], fancast: ['FANCAST', '#2d6bff', 'FC'], higher: ['HIGHER', '#e8344e', 'H'], linc: ['LiNC', '#6b4dff', 'L'],
  bigc: ['BIGC', '#111', 'B'], whosfan: ['WHOSFAN', '#7a3cff', 'W'], coogoong: ['COOGOONG', '#ff7a00', 'C'], upick: ['UPICK', '#ff2d87', 'U'], podoal: ['Podoal', '#7b2cbf', 'P'],
  store: ['Store', '#3a424b', '🛒'], x: ['X', '#222', 'X'], instagram: ['Instagram', '#d62976', 'IG'], tiktok: ['TikTok', '#00a6aa', 'TT'], other: ['Link', '#3a424b', '↗'],
};
export const platformInfo = p => PLATFORMS[p] || PLATFORMS.other;

const periodKey = t => {
  const k = todayKey(KST);
  if (t.frequency === 'daily') return k;
  if (t.frequency === 'weekly') return addDays(k, -((fromKey(k).getUTCDay() + 6) % 7)); // Monday (KST)
  return 'once';
};
const doneMap = () => store.get('todo', {});
export const isDone = t => doneMap()[t.id] === periodKey(t);
export function setDone(t, v) { const m = doneMap(); if (v) m[t.id] = periodKey(t); else delete m[t.id]; store.set('todo', m); }
const expired = t => t.deadline && new Date(t.deadline) < Date.now();
export const activeTasks = () => (D.todo.tasks || []).filter(t => !expired(t));
export const sortTasks = list => [...list].sort((a, b) => isDone(a) - isDone(b) || (PRIO[a.priority]?.[1] ?? 1) - (PRIO[b.priority]?.[1] ?? 1)
  || (a.order ?? 99) - (b.order ?? 99) || String(a.deadline || '9').localeCompare(String(b.deadline || '9')));

export function taskCard(t, { compact = false } = {}) {
  const p = platformInfo(t.platform), done = isDone(t), link = safeUrl(t.link), logo = asset(t.logo);
  const steps = (t.instructions || []).filter(Boolean);
  const resets = t.frequency === 'daily' ? 'Resets at midnight KST' : t.frequency === 'weekly' ? 'Resets Monday 00:00 KST' : '';
  return `<article class="card task ${done ? 'done' : ''}" data-task="${esc(t.id)}">
    <div class="logo" style="background:${p[1]}" title="${esc(p[0])}">${logo ? `<img src="${esc(logo)}" alt="${esc(p[0])}">` : esc(p[2])}</div>
    <div>
      <div class="row" style="gap:6px;margin-bottom:6px"><span class="pill">${esc(FREQ[t.frequency] || 'One-time')}</span>
        <span class="pill prio-${esc(t.priority || 'medium')}">${esc(PRIO[t.priority]?.[0] || 'Medium')} priority</span><span class="tiny mute">${esc(p[0])}</span></div>
      <h3 class="task-title">${esc(t.title)}</h3>
      ${t.description ? `<p class="small mute" style="margin-top:4px">${esc(t.description)}</p>` : ''}
      ${!compact && steps.length ? `<details><summary>How to do it (${steps.length} step${steps.length > 1 ? 's' : ''})</summary><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>` : ''}
      ${t.deadline ? `<p class="small" style="margin-top:8px">Ends ${fmtDate(new Date(t.deadline), LOCAL_TZ, { day: 'numeric', month: 'short' })}, ${fmtTime(new Date(t.deadline), LOCAL_TZ)} your time ·
        <span class="cd" data-cd="${esc(t.deadline)}"></span> left</p>` : resets && !compact ? `<p class="tiny mute" style="margin-top:8px">${resets}</p>` : ''}
      <div class="task-foot"><label class="check"><input type="checkbox" ${done ? 'checked' : ''} data-check="${esc(t.id)}"> ${done ? 'Done' : 'Mark as done'}</label>
        ${link ? `<a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">${esc(t.button_label || 'Open ' + p[0])} ↗</a>` : ''}</div>
    </div></article>`;
}
export function checkRow(t) {
  const p = platformInfo(t.platform), done = isDone(t), link = safeUrl(t.link), logo = asset(t.logo);
  return `<div class="check-row ${done ? 'done' : ''}" data-task="${esc(t.id)}"><label class="check" aria-label="Mark ${esc(t.title)} as done"><input type="checkbox" ${done ? 'checked' : ''} data-check="${esc(t.id)}"><span hidden>${done ? 'Done' : 'Mark as done'}</span></label>
    <div class="logo" style="background:${p[1]}">${logo ? `<img src="${esc(logo)}" alt="">` : esc(p[2])}</div>
    <div><div class="t" style="font-weight:700">${esc(t.title)}</div><div class="tiny mute">${esc(FREQ[t.frequency] || '')}${t.deadline ? ` · <span class="cd" data-cd="${esc(t.deadline)}"></span> left` : ''}</div></div>
    ${link ? `<a class="btn sm ghost" href="${esc(link)}" target="_blank" rel="noopener" aria-label="${esc(t.button_label || 'Open ' + p[0])}">Go ↗</a>` : '<span></span>'}</div>`;
}
export function bindChecks(root, onChange) {
  root.addEventListener('change', e => {
    const box = e.target.closest('[data-check]'); if (!box) return;
    const t = (D.todo.tasks || []).find(x => x.id === box.dataset.check); if (!t) return;
    setDone(t, box.checked);
    const row = box.closest('.check-row'); if (row) row.classList.toggle('done', box.checked);
    onChange?.(t, box);
  });
}

export function page() {
  return {
    title: 'Fan To-Do',
    html: `${subnav('todo')}<div class="page-head"><div><p class="kicker">Support A2O LITE</p><h1>Fan To-Do</h1>
        <p>Votes, streaming goals and fan actions. Tick each task when it's done — your progress is saved on this device.</p></div></div>
      <div class="card" id="prog"></div>
      <div class="chips" id="freq" style="margin-top:18px" role="tablist" aria-label="Frequency"></div>
      <div class="toolbar" style="margin:0"><div class="chips" id="cats" aria-label="Category" style="flex:1"></div>
        <select id="tsort" aria-label="Sort tasks"><option value="priority">Sort: priority</option><option value="deadline">Sort: deadline</option><option value="category">Sort: category</option><option value="frequency">Sort: frequency</option></select></div>
      <div class="grid g2" id="list" style="margin-top:6px"></div>
      <details class="section" id="expiredBox"><summary class="mute small" style="cursor:pointer">Ended tasks</summary><div class="grid g2" id="expired" style="margin-top:12px"></div></details>
      ${tipStrip('support', 3, 'Quick tips')}
      <p class="small mute" style="margin-top:28px">Your ticks are stored only in this browser. <button class="btn ghost sm" id="reset" style="margin-left:6px">Reset my progress</button></p>`,
    mount,
  };
}

function mount(root) {
  const S = { freq: 'all', cat: 'all', confirm: false, sort: store.get('todo.sort', 'priority') };
  root.querySelector('#tsort').value = S.sort;
  root.querySelector('#tsort').addEventListener('input', e => { S.sort = e.target.value; store.set('todo.sort', S.sort); draw(); });
  const order = l => { const base = sortTasks(l);
    if (S.sort === 'deadline') return [...base].sort((a, b) => isDone(a) - isDone(b) || String(a.deadline || '9').localeCompare(String(b.deadline || '9')));
    if (S.sort === 'category') return [...base].sort((a, b) => isDone(a) - isDone(b) || TASK_CATS.findIndex(c => c[0] === a.category) - TASK_CATS.findIndex(c => c[0] === b.category));
    if (S.sort === 'frequency') return [...base].sort((a, b) => isDone(a) - isDone(b) || ['daily', 'weekly', 'once'].indexOf(a.frequency) - ['daily', 'weekly', 'once'].indexOf(b.frequency));
    return base; };
  function draw() {
    const act = activeTasks();
    const inFreq = S.freq === 'all' ? act : act.filter(t => t.frequency === S.freq);
    const shown = order(S.cat === 'all' ? inFreq : inFreq.filter(t => t.category === S.cat));
    const done = act.filter(isDone).length, pct = act.length ? Math.round(done / act.length * 100) : 0;
    root.querySelector('#prog').innerHTML = `<div class="spread"><div><h2 style="font-size:1.1rem">Today's progress</h2>
      <p class="small mute" style="margin-top:4px">${done} of ${act.length} tasks done</p></div><b class="cd" style="font-size:1.8rem">${pct}%</b></div>
      <div class="progress" style="margin-top:12px" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
      <div class="row small mute" style="margin-top:12px">${Object.entries(FREQ).map(([k, l]) => { const a = act.filter(t => t.frequency === k); return `<span>${l}: <b style="color:var(--ink)">${a.filter(isDone).length}/${a.length}</b></span>`; }).join(' · ')}</div>`;
    root.querySelector('#freq').innerHTML = [['all', 'All tasks'], ...Object.entries(FREQ)].map(([k, l]) =>
      `<button class="chip" role="tab" data-freq="${k}" aria-pressed="${S.freq === k}">${l} <span class="mute">${k === 'all' ? act.length : act.filter(t => t.frequency === k).length}</span></button>`).join('');
    const usedCats = TASK_CATS.filter(([k]) => inFreq.some(t => t.category === k));
    root.querySelector('#cats').innerHTML = usedCats.length > 1 ? [['all', 'All categories'], ...usedCats].map(([k, l]) => `<button class="chip" data-cat="${k}" aria-pressed="${S.cat === k}">${l}</button>`).join('') : '';
    root.querySelector('#list').innerHTML = shown.length ? shown.map(t => taskCard(t)).join('')
      : `<div class="empty" style="grid-column:1/-1"><b>No tasks here right now</b>New votes and streaming goals will appear here as soon as they are added.</div>`;
    const ex = (D.todo.tasks || []).filter(expired);
    root.querySelector('#expiredBox').hidden = !ex.length;
    root.querySelector('#expired').innerHTML = ex.map(t => taskCard(t, { compact: true })).join('');
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('.subnav')) return;
    if (b.dataset.freq) { S.freq = b.dataset.freq; S.cat = 'all'; draw(); }
    else if (b.dataset.cat) { S.cat = b.dataset.cat; draw(); }
    else if (b.id === 'reset') {
      if (!S.confirm) { S.confirm = true; b.textContent = 'Tap again to confirm'; setTimeout(() => { S.confirm = false; b.textContent = 'Reset my progress'; }, 4000); return; }
      store.set('todo', {}); S.confirm = false; b.textContent = 'Reset my progress'; draw();
    }
  });
  bindChecks(root, draw);
  draw();
}
