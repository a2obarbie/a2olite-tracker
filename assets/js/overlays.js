// Search, Notices & Alerts panels, Choose Your Bias, Install app (PWA), visitor counter.
import { D, esc, safeUrl, photo, member, ICON, store, getBias, setBias, biasChosen, openModal, closeModal, openPlayer,
  generalNotices, alertItems, unread, markRead, ago, fmtDate, LOCAL_TZ, KST, VIDEO_CATS, vcat, thumbOf } from './core.js';
import { allEvents, eventModal, cat as evCat } from './views/calendar.js';

// =============================================================== SEARCH
const TYPES = [['member', 'Members'], ['song', 'Songs'], ['album', 'Albums'], ['video', 'Videos'], ['fancam', 'Fancams'], ['photocard', 'Photocards'],
  ['event', 'Events'], ['vote', 'Votes'], ['guide', 'Guides'], ['post', 'Posts'], ['notice', 'News & notices'], ['tip', 'Tips']];
let INDEX = null;
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
function buildIndex() {
  const I = [];
  const add = (type, title, sub, go, icon, extra = '') => I.push({ type, title, sub, go, icon, text: norm(`${title} ${sub} ${extra}`) });
  D.memberList.forEach(m => add('member', m.stage_name, [m.native_name, m.nationality].filter(Boolean).join(' · '), { href: `#member-${m.id}` },
    photo(m.photo, '', { letter: m.stage_name[0], color: m.color, note: '' }), `${m.full_name} ${(m.search_names || []).join(' ')}`));
  const songs = new Map();
  (D.albums.albums || []).forEach(a => {
    add('album', a.title, `${a.type || 'Release'}${a.release_date ? ' · ' + a.release_date : ''}`, { href: `#album-${a.id}` }, '💿');
    (a.tracklist || []).forEach(t => t.title && songs.set(norm(t.title), { title: t.title, sub: `from ${a.title}`, href: `#album-${a.id}` }));
  });
  (D.stats.songs || []).forEach(s => !songs.has(norm(s.title)) && songs.set(norm(s.title), { title: s.title, sub: 'Song stats', href: '#status' }));
  songs.forEach(s => add('song', s.title, s.sub, { href: s.href }, '🎵'));
  D.allVideos.forEach(v => { const mem = (v.members || []).map(member).filter(Boolean).map(m => m.stage_name).join(' ');
    add(['fancam', 'groupcam'].includes(v.category) ? 'fancam' : 'video', v.title, `${vcat(v.category)[1]} · ${v.channel || ''}`, { video: v.id }, `<img src="${esc(thumbOf(v))}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">`, mem); });
  D.memberList.forEach(m => (m.photocards || []).forEach(p => add('photocard', p.name || `${m.stage_name} photocard`, `${m.stage_name}${p.release ? ' · ' + p.release : ''}`, { href: `#member-${m.id}` }, '🃏', m.stage_name)));
  allEvents().forEach(e => add('event', e.title, `${evCat(e.cat)[1]} · ${e.allDay ? e.date : fmtDate(e.start, LOCAL_TZ)}`, { event: e.id }, '📅', e.location || ''));
  (D.votes.votes || []).forEach(v => add('vote', `${v.show}${v.title ? ' — ' + v.title : ''}`, `${v.app || ''} · ${v.type === 'award' ? 'Award' : 'Music show'}`, { href: '#voting' }, '🗳️'));
  (D.guides.guides || []).filter(g => g.published !== false).forEach(g => add('guide', g.title, g.intro || '', { href: `#guide-${g.slug}` }, '📖'));
  D.allPosts.forEach(p => add('post', (p.text || p.url).slice(0, 90), `${p.platform} · ${p.date ? ago(p.date) : ''}`, { url: p.url }, '💬'));
  [...generalNotices(), ...alertItems()].forEach(n => add('notice', n.title, n.body || '', { href: '#notices' }, n.kind === 'alert' ? '🔔' : '📣'));
  (D.tips.tips || []).forEach(t => add('tip', t.title, t.text, { href: '#tips' }, t.icon || '💡'));
  return I;
}
export function openSearch() {
  INDEX = INDEX || buildIndex();
  const el = document.getElementById('search');
  el.innerHTML = `<div class="search-box"><div class="search-input">${ICON.search}<input id="sq" type="search" placeholder="Search members, songs, videos, events, guides…" autocomplete="off" aria-label="Search">
    <button class="icon-btn" data-sclose aria-label="Close search">${ICON.close}</button></div><div class="search-res" id="sres" role="listbox"></div></div>`;
  el.hidden = false; document.body.style.overflow = 'hidden';
  const input = el.querySelector('#sq'), res = el.querySelector('#sres');
  let sel = 0, flat = [];
  const hl = (t, q) => { let out = esc(t); q.forEach(w => { if (w) out = out.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>'); }); return out; };
  function draw() {
    const q = norm(input.value).split(/\s+/).filter(Boolean);
    if (!q.length) {
      res.innerHTML = `<h4>Jump to</h4>${[['#support', 'Support hub', '💚'], ['#voting', 'Voting', '🗳️'], ['#goals', 'Streaming goals', '🎯'], ['#calendar', 'Calendar', '📅'], ['#videos-fancam', 'Fancams', '🎥'], ['#members', 'Members', '👥']]
        .map(([h, t, i]) => `<a class="sr" href="${h}" data-sclose><span class="ico">${i}</span><b>${t}</b></a>`).join('')}`;
      flat = []; return;
    }
    const hits = INDEX.filter(x => q.every(w => x.text.includes(w)))
      .map(x => ({ ...x, score: norm(x.title).startsWith(q[0]) ? 0 : norm(x.title).includes(q[0]) ? 1 : 2 })).sort((a, b) => a.score - b.score);
    flat = []; let html = '';
    TYPES.forEach(([t, label]) => { const g = hits.filter(h => h.type === t).slice(0, t === 'member' ? 9 : 5); if (!g.length) return;
      html += `<h4>${label}</h4>` + g.map(h => { flat.push(h); const i = flat.length - 1;
        return `<button class="sr ${i === sel ? 'sel' : ''}" data-i="${i}" role="option"><span class="ico">${h.icon}</span><span><b>${hl(h.title, q)}</b><small>${esc(h.sub)}</small></span></button>`; }).join(''); });
    res.innerHTML = html || `<p class="empty" style="margin:10px">No result for “${esc(input.value)}”.</p>`;
  }
  function go(h) {
    closeSearch();
    if (h.go.href) location.hash = h.go.href.slice(1);
    else if (h.go.video) { const v = D.allVideos.find(x => x.id === h.go.video); if (v) openPlayer(v); }
    else if (h.go.event) { const e = allEvents().find(x => x.id === h.go.event); if (e) eventModal(e); }
    else if (h.go.url && safeUrl(h.go.url)) window.open(h.go.url, '_blank', 'noopener');
  }
  input.addEventListener('input', () => { sel = 0; draw(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, flat.length - 1); draw(); res.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); res.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && flat[sel]) { e.preventDefault(); go(flat[sel]); }
  });
  el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) return go(flat[+b.dataset.i]); if (e.target === el || e.target.closest('[data-sclose]')) closeSearch(); };
  draw(); setTimeout(() => input.focus(), 30);
}
export function closeSearch() { const el = document.getElementById('search'); if (el.hidden) return; el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; }

// =============================================================== NOTICES & ALERTS
export function updateBadges() {
  const n = unread(generalNotices(), 'seen.notices'), a = unread(alertItems(), 'seen.alerts');
  document.querySelectorAll('[data-badge=notices]').forEach(b => { b.textContent = n; b.hidden = !n; });
  document.querySelectorAll('[data-badge=alerts]').forEach(b => { b.textContent = a; b.hidden = !a; });
}
export const noticeCard = (n, seen) => `<div class="nitem ${seen.has(n.id) ? '' : 'new'} ${n.urgent ? 'urgent' : ''}">
  <div class="spread"><span class="pill">${n.kind === 'alert' ? '🔔 Alert' : '📣 Notice'}${n.pinned ? ' · 📌 Pinned' : ''}</span><span class="tiny mute">${n.date ? ago(n.date) : ''}</span></div>
  <h3>${esc(n.title)}</h3>${n.body ? `<p>${esc(n.body)}</p>` : ''}
  ${n.link ? `<a class="btn sm ghost" style="margin-top:10px" href="${esc(n.link.startsWith('#') ? n.link : safeUrl(n.link))}" ${n.link.startsWith('#') ? 'data-pclose' : 'target="_blank" rel="noopener"'}>${esc(n.link_label || 'Open')} →</a>` : ''}</div>`;
export function openPanel(kind = 'notices') {
  const el = document.getElementById('panel');
  const items = kind === 'alerts' ? alertItems() : generalNotices(), key = kind === 'alerts' ? 'seen.alerts' : 'seen.notices';
  const seen = new Set(store.get(key, []));
  el.innerHTML = `<div class="panel-box"><div class="panel-head"><div class="seg" role="tablist"><button data-kind="notices" aria-pressed="${kind === 'notices'}">📣 Notices</button><button data-kind="alerts" aria-pressed="${kind === 'alerts'}">🔔 Alerts</button></div>
    <button class="icon-btn" data-pclose aria-label="Close">${ICON.close}</button></div>
    <div class="panel-body">${kind === 'alerts' ? '<p class="small mute" style="margin-bottom:12px">Urgent and priority information: votes closing soon, newly opened votes, imminent events and streaming priorities.</p>' : '<p class="small mute" style="margin-bottom:12px">Announcements about A2O LITE and the site.</p>'}
      ${items.length ? items.map(n => noticeCard(n, seen)).join('') : `<div class="empty"><b>Nothing here right now</b>${kind === 'alerts' ? 'No urgent item at the moment.' : 'No announcement yet.'}</div>`}
      <a class="btn ghost sm" href="#notices" data-pclose style="margin-top:8px">See all notices →</a></div></div>`;
  el.hidden = false;
  markRead(items, key); updateBadges();
  el.onclick = e => { const t = e.target.closest('[data-kind]'); if (t) return openPanel(t.dataset.kind); if (e.target === el || e.target.closest('[data-pclose]')) closePanel(); };
}
export function closePanel() { const el = document.getElementById('panel'); el.hidden = true; el.innerHTML = ''; }

// =============================================================== CHOOSE YOUR BIAS
export function biasButton() {
  const m = member(getBias());
  return m ? `<button class="bias-btn" id="biasBtn" style="--c:${esc(m.color)}" aria-label="Your bias: ${esc(m.stage_name)}. Change"><span class="avatar">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '' })}</span><span class="bl">${esc(m.stage_name)} <span class="heart">♥</span></span></button>`
    : `<button class="bias-btn" id="biasBtn" style="padding:0 14px"><span class="heart" style="margin:0">♥</span><span class="bl">Choose your bias</span></button>`;
}
export function openBiasChooser() {
  const cur = store.get('bias', '');
  openModal(`<p class="kicker">Personalise the site</p><h2>Choose your bias</h2>
    <p class="small mute" style="margin-top:6px">Content about your favourite member comes first everywhere. Nothing is hidden. Your choice is saved on this device.</p>
    <div class="bias-grid">
      <button class="bias-opt" data-bias="all" aria-pressed="${cur === 'all'}"><div class="ph-wrap"><div class="ph" style="--c:#39ff14"><div class="ph-in"><span class="ph-letter" style="font-size:2rem">ALL</span></div></div></div><b>All members</b><span class="tick">✓</span></button>
      ${D.memberList.map(m => `<button class="bias-opt" data-bias="${esc(m.id)}" style="--c:${esc(m.color)}" aria-pressed="${cur === m.id}"><div class="ph-wrap">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '' })}</div><b>${esc(m.stage_name)}</b><span class="tick">♥</span></button>`).join('')}
    </div>`, { wide: true });
  document.querySelector('#modal .bias-grid').onclick = e => {
    const b = e.target.closest('[data-bias]'); if (!b) return;
    document.querySelectorAll('#modal [data-bias]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    setBias(b.dataset.bias === 'all' ? '' : b.dataset.bias);
    setTimeout(closeModal, 350);
  };
}
export const needsBiasPrompt = () => !biasChosen();

// =============================================================== INSTALL APP (PWA)
let deferred = null;
const ua = navigator.userAgent || '';
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(ua);
export const canOfferInstall = () => !isStandalone() && (deferred || isIOS() || isAndroid());
export function initInstall(onChange) {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; onChange(); });
  window.addEventListener('appinstalled', () => { deferred = null; onChange(); });
  try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch { /* not available */ }
}
export async function openInstall() {
  if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch { /* ignore */ } deferred = null; return; }
  if (isIOS()) {
    const safari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    return openModal(`<p class="kicker">Install LITE Tracker</p><h2>Add to your Home Screen</h2>
      ${safari ? '' : '<p class="small" style="margin-top:8px;color:#ffd84d">Open this page in <b>Safari</b> first: other iPhone browsers can’t add it.</p>'}
      <ol class="ios-steps"><li><span>Tap the <span class="share-ic">${ICON.share}</span> <b>Share</b> button at the bottom (or top) of Safari.</span></li>
      <li><span>Scroll down and tap <b>Add to Home Screen</b> (“Sur l’écran d’accueil”).</span></li><li><span>Tap <b>Add</b>. LITE Tracker opens full screen like an app.</span></li></ol>`);
  }
  openModal(`<p class="kicker">Install LITE Tracker</p><h2>Use it like an app</h2>
    <ol class="ios-steps"><li><span>Open your browser menu (⋮ or ⋯).</span></li><li><span>Choose <b>Install app</b> or <b>Add to Home screen</b>.</span></li><li><span>Confirm. The site opens full screen from your home screen.</span></li></ol>
    <p class="small mute" style="margin-top:14px">Chrome, Edge and Samsung Internet support installation. If you don’t see the option, your browser doesn’t support it.</p>`);
}

// =============================================================== VISITORS (real counts only)
// Needs the free counter in /counter (Cloudflare Worker). Without it, nothing is shown.
export async function loadVisitors() {
  const ep = (D.site.analytics?.endpoint || '').replace(/\/$/, '');
  if (!safeUrl(ep)) return null;
  try {
    const k = 'lt.hit.' + new Date().toISOString().slice(0, 10);
    let first = false; try { first = !sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch { first = true; }
    const r = await fetch(`${ep}/${first ? 'hit' : 'today'}`, { method: first ? 'POST' : 'GET' });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.today === 'number' ? j : null;
  } catch { return null; }
}
export function lastUpdatedText() {
  const u = D.meta.updatedAt; if (!u) return '';
  return `${fmtDate(new Date(u), KST, { month: 'long', day: 'numeric', year: 'numeric' })}, ${new Intl.DateTimeFormat('en-GB', { timeZone: KST, hour: '2-digit', minute: '2-digit' }).format(new Date(u))} KST`;
}
