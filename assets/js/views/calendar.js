import { D, esc, safeUrl, store, KST, getBias, heart, LOCAL_TZ, parts, ymd, dayKeyIn, todayKey, fromKey, addDays, diffDays, fmtTime, fmtDate, fmtKey,
  nextYearly, member, photo, openModal, bigCountdown, toAdd, ICON, inkOf } from '../core.js';

export const CATS = [
  ['birthday', 'Member birthdays', '#ff7ad9'], ['anniversary', 'Group anniversaries', '#ffe14d'], ['release', 'Releases', '#39ff14'],
  ['comeback', 'Comebacks', '#2bffc6'], ['musicshow', 'Music shows', '#00e5ff'], ['voting', 'Voting periods', '#9d7bff'],
  ['vote_deadline', 'Vote deadlines', '#ff3d6e'], ['performance', 'Performances', '#ff8a3d'], ['interview', 'Interviews', '#8ec5ff'],
  ['live', 'Lives', '#ff5c5c'], ['official', 'Official events', '#c6ff3d'], ['concert', 'Concerts', '#ffb86b'], ['fan', 'Fan events', '#b9a8ff'],
];
// a colour chosen in the admin (Site settings > Calendar colours) replaces the default one
export const cat = id => { const c = CATS.find(c => c[0] === id) || ['other', 'Event', '#8d978f'], o = D.site.category_colors?.[c[0]]; return o ? [c[0], c[1], o] : c; };
const evColor = e => e.color || cat(e.cat)[2];

const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const kstMidnight = k => new Date(`${k}T00:00:00+09:00`);

// ---------- build one normalized list from every source ----------
export function allEvents() {
  if (D._events) return D._events;
  const out = [];
  (D.events.events || []).forEach(e => {
    if (!e.start) return;
    const allDay = e.all_day || /^\d{4}-\d{2}-\d{2}$/.test(e.start);
    const base = { id: e.id || e.start + e.title, title: e.title, cat: e.category || 'official', color: e.color || '', allDay, important: !!e.important,
      location: e.location, description: e.description, link: e.link, members: e.members || [] };
    if (allDay) { const k = String(e.start).slice(0, 10); out.push({ ...base, date: k, endKey: e.end ? String(e.end).slice(0, 10) : k, start: kstMidnight(k) }); }
    else { const fx = t => new Date(String(t).trim().replace(/T(\d)(?=:)/, 'T0$1')), s = fx(e.start); if (isNaN(s)) return; const en = e.end ? fx(e.end) : null; out.push({ ...base, start: s, end: en && !isNaN(en) ? en : null }); }
  });
  const y = +todayKey(KST).slice(0, 4);
  D.memberList.forEach(m => {
    if (!/^\d{4}-\d{2}-\d{2}$|^\d{2}-\d{2}$/.test(m.birthday || '')) return;
    for (let yy = y - 1; yy <= y + 1; yy++) {
      const k = `${yy}-${m.birthday.slice(-5)}`;
      out.push({ id: `bday-${m.id}-${yy}`, title: `${m.stage_name}'s birthday`, cat: 'birthday', allDay: true, date: k, endKey: k, start: kstMidnight(k), important: true, members: [m.id], auto: true });
    }
  });
  const debut = D.site.group?.debut_date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(debut || '')) {
    for (let n = 1; n <= 10; n++) {
      const k = `${+debut.slice(0, 4) + n}${debut.slice(4)}`;
      out.push({ id: `anniv-${n}`, title: `${ord(n)} debut anniversary`, cat: 'anniversary', allDay: true, date: k, endKey: k, start: kstMidnight(k), important: true, auto: true });
    }
    [100, 200, 300, 500, 1000].forEach(n => {
      const k = addDays(debut, n - 1);
      out.push({ id: `day-${n}`, title: `Day ${n} since debut`, cat: 'anniversary', allDay: true, date: k, endKey: k, start: kstMidnight(k), important: n >= 100, auto: true });
    });
  }
  (D.votes?.votes || []).forEach(v => {
    const o = v.opens ? new Date(v.opens) : null, c = v.closes ? new Date(v.closes) : null;
    const title = `${v.show}${v.title ? ' — ' + v.title : ''}`;
    if (o && !isNaN(o) && c && !isNaN(c)) out.push({ id: `vote-${v.id}`, title: `Vote: ${title}`, cat: 'voting', allDay: false, start: o, end: c, important: v.priority !== 'low', link: v.vote_url, description: [v.app ? 'Voting app: ' + v.app : '', v.vote_type || ''].filter(Boolean).join(' · '), members: [], auto: true });
    else if (c && !isNaN(c)) out.push({ id: `vote-${v.id}`, title: `Vote deadline: ${title}`, cat: 'vote_deadline', allDay: false, start: c, end: null, important: true, link: v.vote_url, members: [], auto: true });
  });
  (D.todo.tasks || []).forEach(t => {
    if (!t.deadline || !/vote/.test(t.category || '')) return;
    const s = new Date(t.deadline); if (isNaN(s)) return;
    out.push({ id: `todo-${t.id}`, title: `Deadline: ${t.title}`, cat: 'vote_deadline', allDay: false, start: s, end: null, important: t.priority === 'high', link: t.link, description: t.description, members: [], auto: true });
  });
  return (D._events = out.sort((a, b) => a.start - b.start));
}
function keysOf(ev, tz) {
  if (ev.allDay) { const ks = []; for (let k = ev.date; k <= ev.endKey && ks.length < 62; k = addDays(k, 1)) ks.push(k); return ks; }
  const a = dayKeyIn(ev.start, tz), b = ev.end ? dayKeyIn(ev.end, tz) : a;
  const ks = []; for (let k = a; k <= b && ks.length < 62; k = addDays(k, 1)) ks.push(k); return ks;
}
// Countdown target: start if it hasn't begun, end if it is in progress (e.g. a voting period)
const endOf = ev => ev.allDay ? kstMidnight(addDays(ev.endKey, 1)) : ev.end;
export function cdTarget(ev) {
  const now = Date.now();
  if (ev.start > now) return { iso: ev.start.toISOString(), label: 'Starts in', ongoing: false };
  const e = endOf(ev);
  return e && e > now ? { iso: e.toISOString(), label: 'Ends in', ongoing: true } : null;
}
const isPast = ev => (ev.allDay ? kstMidnight(addDays(ev.endKey, 1)) : (ev.end || new Date(+ev.start + 2 * 36e5))) < Date.now();
export const upcoming = (n = 6, filter = () => true) => allEvents().filter(e => !isPast(e) && filter(e)).slice(0, n);

// ---------- small renderers reused on the home page ----------
export function evRow(ev, tz = LOCAL_TZ) {
  const c = cat(ev.cat);
  const p = ev.allDay ? (() => { const d = fromKey(ev.date); return { d: d.getUTCDate(), m: fmtKey(ev.date, { month: 'short' }), wd: fmtKey(ev.date, { weekday: 'short' }) }; })()
    : { d: parts(ev.start, tz).d, m: fmtDate(ev.start, tz, { month: 'short' }), wd: fmtDate(ev.start, tz, { weekday: 'short' }) };
  const when = ev.allDay ? 'All day' : `${fmtTime(ev.start, tz)} ${tz === KST ? 'KST' : 'your time'}${tz === KST ? '' : ` · ${fmtTime(ev.start, KST)} KST`}`;
  return `<div class="ev" data-ev="${esc(ev.id)}" role="button" tabindex="0" style="--c:${ev.color || c[2]}">
    <div class="ev-date"><span>${esc(p.m)}</span><b>${p.d}</b><span>${esc(p.wd)}</span></div>
    <div><div class="row" style="gap:8px"><span class="pill" style="color:${inkOf(c[2])}"><i></i>${esc(c[1])}</span>
      ${(() => { const t = cdTarget(ev); if (!t) return ''; if (t.ongoing) return `<span class="pill" style="color:var(--neon)">● Ongoing</span><span class="small mute">ends in <span class="cd" data-cd="${t.iso}"></span></span>`;
        return ev.important ? `<span class="small cd" data-cd="${t.iso}"></span>` : ''; })()}</div>
      <div class="ev-title" style="margin-top:5px">${esc(ev.title)}${(ev.members || []).includes(getBias()) ? heart(getBias()) : ''}</div><div class="small mute">${esc(when)}${ev.location ? ' · ' + esc(ev.location) : ''}</div></div></div>`;
}
export function bindEventClicks(root) {
  const open = el => { const ev = allEvents().find(e => e.id === el.dataset.ev); if (ev) eventModal(ev); };
  root.addEventListener('click', e => { const el = e.target.closest('[data-ev]'); if (el) open(el); });
  root.addEventListener('keydown', e => { const el = e.target.closest('[data-ev]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(el); } });
}
export function eventModal(ev) {
  const c = cat(ev.cat), link = safeUrl(ev.link);
  const mem = (ev.members || []).map(member).filter(Boolean);
  const when = ev.allDay
    ? `<div class="info-row"><dt>Date</dt><dd>${fmtKey(ev.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${ev.endKey !== ev.date ? ' → ' + fmtKey(ev.endKey) : ''}</dd></div>`
    : `<div class="info-row"><dt>Korea (KST)</dt><dd>${fmtDate(ev.start, KST, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${fmtTime(ev.start, KST)}${ev.end ? ' – ' + fmtTime(ev.end, KST) : ''}</dd></div>
       <div class="info-row"><dt>Your time</dt><dd>${fmtDate(ev.start, LOCAL_TZ, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${fmtTime(ev.start, LOCAL_TZ)}${ev.end ? ' – ' + fmtTime(ev.end, LOCAL_TZ) : ''} <span class="mute small">(${esc(LOCAL_TZ)})</span></dd></div>`;
  const gcal = (() => {
    const f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const dates = ev.allDay ? `${ev.date.replace(/-/g, '')}/${addDays(ev.endKey, 1).replace(/-/g, '')}` : `${f(ev.start)}/${f(ev.end || new Date(+ev.start + 36e5))}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('A2O LITE · ' + ev.title)}&dates=${dates}&details=${encodeURIComponent(ev.description || '')}&location=${encodeURIComponent(ev.location || '')}`;
  })();
  openModal(`<span class="pill" style="color:${inkOf(c[2])}"><i></i>${esc(c[1])}</span>
    <h2 style="margin:12px 40px 16px 0">${esc(ev.title)}</h2>
    ${(() => { const t = cdTarget(ev); return t ? `<p class="small mute" style="margin-bottom:6px">${t.ongoing ? '● In progress — ends in' : 'Starts in'}</p><div style="margin-bottom:16px">${bigCountdown(t.iso)}</div>` : '<p class="small mute" style="margin-bottom:12px">This event has passed.</p>'; })()}
    <dl class="info-table" style="margin:0">${when}
      ${ev.location ? `<div class="info-row"><dt>Where</dt><dd>${esc(ev.location)}</dd></div>` : ''}
      ${mem.length ? `<div class="info-row"><dt>Members</dt><dd>${mem.map(m => `<a href="#member-${esc(m.id)}" style="color:${inkOf(m.color)}">${esc(m.stage_name)}</a>`).join(', ')}</dd></div>` : ''}
    </dl>
    ${ev.description ? `<p style="margin-top:14px;color:var(--ink2)">${esc(ev.description)}</p>` : ''}
    <div class="row" style="margin-top:18px">${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">More info ↗</a>` : ''}
      <a class="btn ghost" href="${esc(gcal)}" target="_blank" rel="noopener">Add to Google Calendar</a></div>`);
}

// ---------- birthdays ----------
export function birthdayList() {
  const today = todayKey(KST);
  const b = getBias();
  return D.memberList.map(m => {
    const next = m.birthday ? nextYearly(m.birthday, today) : null;
    return { m, next, days: next ? diffDays(today, next) : Infinity };
  }).sort((x, y) => (y.m.id === b) - (x.m.id === b) || x.days - y.days);
}
export function birthdayCard({ m, next, days }) {
  return `<a class="card hover bcard" href="#member-${esc(m.id)}" style="--c:${esc(m.color)}">
    <div class="avatar">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '' })}</div>
    <b>${esc(m.stage_name)}${heart(m.id)}</b>
    ${next ? `<span class="small mute">${fmtKey(next, { day: 'numeric', month: 'long' })}</span>
      <span class="cd">${days === 0 ? 'Today! 🎉' : 'D-' + days}</span>` : toAdd('Birthday to add')}</a>`;
}

// ---------- page ----------
export function page(arg) {
  return {
    title: arg === 'birthdays' ? 'Birthdays' : 'Calendar',
    html: `<div class="page-head"><div><p class="kicker">Every activity in one place</p><h1>Calendar</h1>
        <p>Colour-coded by type. Times can be shown in your local time or in Korean time (KST). Tap an event for details.</p></div>
        <a class="btn ghost" href="calendar.ics" id="subscribe">${ICON.calendar} Subscribe</a></div>
      <div id="featured" class="grid g2"></div>
      <div class="chips" id="calFilters" style="margin-top:18px" aria-label="Filter by category"></div>
      <div class="cal-wrap" style="margin-top:8px">
        <section class="cal" id="cal"></section>
        <aside class="grid">
          <div class="card"><div class="section-head" style="margin-bottom:4px"><h2>Up next</h2></div><div id="upList"></div></div>
        </aside>
      </div>
      <section class="section" id="birthdays"><div class="section-head"><div><h2>Birthdays</h2><p>Countdown to each member's next birthday (Korean date).</p></div></div>
        <div class="grid g4" id="bdays" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))"></div></section>`,
    mount: root => { mount(root); if (arg === 'birthdays') setTimeout(() => root.querySelector('#birthdays')?.scrollIntoView({ behavior: 'smooth' }), 80); },
  };
}

function mount(root) {
  const S = { view: store.get('cal.view', 'month'), tz: store.get('cal.tz', 'local'), off: new Set(store.get('cal.off', [])), sel: null };
  const TZ = () => S.tz === 'kst' ? KST : LOCAL_TZ;
  S.cursor = todayKey(TZ());
  const sub = root.querySelector('#subscribe');
  sub.href = new URL('calendar.ics', location.href).href.replace(/^https?:/, 'webcal:');
  const visible = e => !S.off.has(e.cat);

  function drawFilters() {
    root.querySelector('#calFilters').innerHTML = `<button class="chip" data-all aria-pressed="${S.off.size === 0}">All</button>` +
      CATS.map(([k, l, c]) => `<button class="chip" data-cat="${k}" aria-pressed="${!S.off.has(k)}"><i style="background:${c}"></i>${l}</button>`).join('');
  }
  function drawSide() {
    const up = upcoming(8, visible);
    root.querySelector('#upList').innerHTML = up.length ? up.map(e => evRow(e, TZ())).join('') : '<p class="empty">No upcoming events in these categories.</p>';
    const feat = upcoming(2, e => e.important && visible(e));
    root.querySelector('#featured').innerHTML = feat.map(e => { const c = cat(e.cat);
      return `<div class="card hover" data-ev="${esc(e.id)}" role="button" tabindex="0" style="cursor:pointer;border-color:${c[2]}55">
        <div class="spread"><span class="pill" style="color:${inkOf(c[2])}"><i></i>${esc(c[1])}</span><span class="small mute">${e.allDay ? fmtKey(e.date, { day: 'numeric', month: 'short' }) : fmtDate(e.start, TZ(), { day: 'numeric', month: 'short' }) + ' · ' + fmtTime(e.start, TZ())}</span></div>
        <h3 style="margin:10px 0 4px;font-size:1.1rem">${esc(e.title)}</h3>${(() => { const t = cdTarget(e); return t ? `<p class="small mute" style="margin-bottom:10px">${t.ongoing ? '● In progress — ends in' : 'Starts in'}</p>${bigCountdown(t.iso)}` : ''; })()}</div>`; }).join('');
  }
  function eventsByDay(fromK, toK) {
    const map = {};
    allEvents().filter(visible).forEach(e => keysOf(e, TZ()).forEach(k => { if (k >= fromK && k <= toK) (map[k] ||= []).push(e); }));
    return map;
  }
  function header(title) {
    return `<div class="cal-head"><div class="row"><button class="icon-btn" data-nav="-1" aria-label="Previous">${ICON.left}</button>
      <button class="icon-btn" data-nav="1" aria-label="Next">${ICON.right}</button><h2>${esc(title)}</h2><button class="btn ghost sm" data-today>Today</button></div>
      <div class="row"><div class="seg" role="group" aria-label="View"><button data-view="month" aria-pressed="${S.view === 'month'}">Month</button><button data-view="week" aria-pressed="${S.view === 'week'}">Week</button></div>
      <div class="seg" role="group" aria-label="Time zone"><button data-tz="local" aria-pressed="${S.tz === 'local'}">My time</button><button data-tz="kst" aria-pressed="${S.tz === 'kst'}">KST</button></div></div></div>`;
  }
  function drawMonth() {
    const [y, m] = S.cursor.split('-').map(Number);
    const first = ymd(y, m, 1), start = addDays(first, -fromKey(first).getUTCDay()), end = addDays(start, 41);
    const map = eventsByDay(start, end), today = todayKey(TZ());
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const k = addDays(start, i), evs = (map[k] || []).sort((a, b) => b.allDay - a.allDay || a.start - b.start);
      cells += `<div class="cal-day ${+k.slice(5, 7) !== m ? 'other' : ''} ${k === today ? 'today' : ''} ${k === S.sel ? 'sel' : ''}" data-day="${k}">
        <span class="n">${+k.slice(8)}</span>${evs.slice(0, 3).map(e => `<button class="ep" data-ev="${esc(e.id)}" style="--c:${evColor(e)}" title="${esc(e.title)}">${e.allDay ? '' : fmtTime(e.start, TZ()) + ' '}${esc(e.title)}</button>`).join('')}
        ${evs.length > 3 ? `<span class="more">+${evs.length - 3} more</span>` : ''}</div>`;
    }
    const selEvs = S.sel ? (map[S.sel] || []) : [];
    return header(fmtKey(first, { month: 'long', year: 'numeric' })) +
      `<div class="cal-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div>${d}</div>`).join('')}</div><div class="cal-grid">${cells}</div>
      ${S.sel ? `<div class="day-panel"><div class="spread"><h3>${fmtKey(S.sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><span class="small mute">${selEvs.length ? selEvs.length + ' event' + (selEvs.length > 1 ? 's' : '') : 'No events'}</span></div>${selEvs.map(e => evRow(e, TZ())).join('')}</div>` : ''}`;
  }
  function drawWeek() {
    const start = addDays(S.cursor, -fromKey(S.cursor).getUTCDay()), end = addDays(start, 6);
    const map = eventsByDay(start, end), today = todayKey(TZ());
    const cols = Array.from({ length: 7 }, (_, i) => { const k = addDays(start, i), evs = (map[k] || []).sort((a, b) => b.allDay - a.allDay || a.start - b.start);
      return `<div class="week-col ${k === today ? 'today' : ''}"><h4>${fmtKey(k, { weekday: 'short' })}<b>${+k.slice(8)}</b></h4><div>
        ${evs.map(e => `<button class="wev" data-ev="${esc(e.id)}" style="--c:${evColor(e)}"><b>${e.allDay ? 'All day' : fmtTime(e.start, TZ())}</b>${esc(e.title)}</button>`).join('') || '<span class="tiny mute">—</span>'}</div></div>`; }).join('');
    return header(`${fmtKey(start, { day: 'numeric', month: 'short' })} – ${fmtKey(end, { day: 'numeric', month: 'short', year: 'numeric' })}`) + `<div class="week">${cols}</div>`;
  }
  const draw = () => { root.querySelector('#cal').innerHTML = S.view === 'month' ? drawMonth() : drawWeek(); drawSide(); };
  const save = () => { store.set('cal.view', S.view); store.set('cal.tz', S.tz); store.set('cal.off', [...S.off]); };

  root.addEventListener('click', e => {
    const t = e.target.closest('button,[data-day]'); if (!t || t.closest('[data-ev]')) return;
    if (t.dataset.nav) { const n = +t.dataset.nav; if (S.view === 'month') { const [y, m] = S.cursor.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); S.cursor = d.toISOString().slice(0, 10); } else S.cursor = addDays(S.cursor, 7 * n); S.sel = null; draw(); }
    else if (t.hasAttribute('data-today')) { S.cursor = todayKey(TZ()); S.sel = S.cursor; draw(); }
    else if (t.dataset.view) { S.view = t.dataset.view; save(); draw(); }
    else if (t.dataset.tz) { S.tz = t.dataset.tz; save(); draw(); }
    else if (t.dataset.cat) { S.off.has(t.dataset.cat) ? S.off.delete(t.dataset.cat) : S.off.add(t.dataset.cat); save(); drawFilters(); draw(); }
    else if (t.hasAttribute('data-all')) { S.off.clear(); save(); drawFilters(); draw(); }
    else if (t.dataset.day) { S.sel = S.sel === t.dataset.day ? null : t.dataset.day; draw(); }
  });
  bindEventClicks(root);
  root.querySelector('#bdays').innerHTML = birthdayList().map(birthdayCard).join('');
  drawFilters(); draw();
}
