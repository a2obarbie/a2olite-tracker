// Photocards, Magazines, Achievements & Milestones, Suggestions & bugs.
// Everything shown here comes from the admin space — nothing is generated.
import { D, esc, safeUrl, asset, thumb, inkOf, store, photo, member, fmtKey, openModal } from '../core.js';

const pub = l => (l || []).filter(x => x && x.published !== false);
const emptyBox = (t, s) => `<div class="empty"><b>${t}</b>${s}</div>`;
const headH = (kicker, title, text) => `<div class="page-head"><div><p class="kicker">${kicker}</p><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div></div>`;
const dateTxt = d => d ? fmtKey(String(d).slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const memberName = id => member(id)?.stage_name || id;
const memberChips = (sel, withGroup) => `<div class="chips" data-mf>${[['', 'All'], ...(withGroup ? [['group', 'Group']] : []), ...D.memberList.map(m => [m.id, m.stage_name])]
  .map(([k, l]) => `<button class="chip" data-m="${esc(k)}" aria-pressed="${k === sel}">${k && k !== 'group' ? `<i style="background:${esc(member(k)?.color || '#39ff14')}"></i>` : ''}${esc(l)}</button>`).join('')}</div>`;
function zoom(src, alt, caption) {
  openModal(`<figure class="zoom"><img src="${esc(src)}" alt="${esc(alt)}"><figcaption class="small mute">${caption}</figcaption></figure>`);
}

// ================= PHOTOCARDS =================
export const PC_SOURCES = { album: 'Album', pob: 'Pre-order benefit', lucky_draw: 'Lucky draw', fansign: 'Fansign', event: 'Event', broadcast: 'Broadcast', concert: 'Concert', merch: 'Merch', season: "Season's greetings", other: 'Other' };
const PCKEY = 'pc.have';
const haveSet = () => new Set(store.get(PCKEY, []));
const pcId = (set, i) => `${set.id}#${i}`;
export const pcSets = () => pub(D.photocards.sets);

function cardHtml(set, c, i, have) {
  const id = pcId(set, i), m = member(c.member), img = asset(c.image), sm = thumb(c.image), on = have.has(id);
  return `<div class="pc ${on ? 'have' : ''}" data-pcid="${esc(id)}">
    <button class="pc-img" data-zoom="${esc(img || '')}" data-cap="${esc(`${memberName(c.member)} · ${set.title}${set.version ? ' · ' + set.version : ''}`)}" ${img ? '' : 'disabled'} aria-label="Enlarge">
      ${img ? `<img src="${esc(sm)}" alt="${esc(memberName(c.member))} photocard" loading="lazy" decoding="async">` : photo('', '', { letter: (m?.stage_name || '?')[0], color: m?.color || '#39ff14', note: 'Photo to add' })}</button>
    <label class="pc-have"><input type="checkbox" ${on ? 'checked' : ''} data-have="${esc(id)}"><span>${esc(m?.stage_name || c.member || '—')}${c.label ? ` <em>${esc(c.label)}</em>` : ''}</span></label></div>`;
}
// Album box: one column group per origin (vertical label: ALBUM, BROADCAST, EVENTS…); each card captioned with its version / place.
function originGroup(type, sets, memberId, have) {
  const cards = sets.flatMap(set => (set.cards || []).map((c, i) => [set, c, i]).filter(([, c]) => !memberId || c.member === memberId));
  if (!cards.length) return '';
  const n = cards.filter(([set, , i]) => have.has(pcId(set, i))).length;
  return `<div class="pc-origin"><span class="pc-origin-l">${esc(PC_SOURCES[type] || type || 'Other')}</span>
    <div class="pc-origin-cards">${cards.map(([set, c, i]) => `<div class="pc-cell">${cardHtml(set, c, i, have)}<p class="pc-cap">${esc(set.version || set.source_name || '')}${set.version && set.source_name ? `<br>${esc(set.source_name)}` : ''}</p></div>`).join('')}</div>
    <span class="pc-count">${n}/${cards.length}</span></div>`;
}
// Groups sets by release ("album"), then by version / source inside it.
export function photocardsBlock(memberId = '', source = '') {
  const have = haveSet();
  const sets = pcSets().filter(s => !source || s.source_type === source);
  const groups = new Map();
  for (const s of sets) { const k = s.album || 'Other'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  const albumTitle = k => (D.albums.albums || []).find(a => a.id === k)?.title || k;
  const html = [...groups].map(([k, l]) => {
    const byType = new Map(); l.forEach(s => { const t = s.source_type || 'other'; if (!byType.has(t)) byType.set(t, []); byType.get(t).push(s); });
    const inner = [...byType].map(([t, ss]) => originGroup(t, ss, memberId, have)).join('');
    return inner ? `<section class="pc-album"><h2 class="pc-album-t">${esc(albumTitle(k))}</h2><div class="pc-box">${inner}</div></section>` : ''; }).join('');
  return html || emptyBox('No photocards yet', 'Photocards are added in the admin space (Photocards), sorted by album, version and where they come from.');
}
export function bindPhotocards(root, onChange) {
  root.addEventListener('change', e => {
    const cb = e.target.closest('[data-have]'); if (!cb) return;
    const s = haveSet(); cb.checked ? s.add(cb.dataset.have) : s.delete(cb.dataset.have); store.set(PCKEY, [...s]);
    cb.closest('.pc').classList.toggle('have', cb.checked);
    const box = cb.closest('.pc-origin'), cnt = box?.querySelector('.pc-count');
    if (cnt) cnt.textContent = `${box.querySelectorAll('.pc.have').length}/${box.querySelectorAll('.pc').length}`;
    onChange?.();
  });
  root.addEventListener('click', e => { const z = e.target.closest('[data-zoom]'); if (z && z.dataset.zoom) zoom(z.dataset.zoom, z.dataset.cap, esc(z.dataset.cap)); });
}
function pcProgress(memberId, source) {
  const have = haveSet(); let t = 0, n = 0;
  for (const s of pcSets()) if (!source || s.source_type === source) (s.cards || []).forEach((c, i) => { if (!memberId || c.member === memberId) { t++; if (have.has(pcId(s, i))) n++; } });
  return { t, n };
}
export function photocardsPage(arg) {
  const S = { m: arg && member(arg) ? arg : '', src: '' };
  const usedSources = [...new Set(pcSets().map(s => s.source_type).filter(Boolean))];
  return {
    title: 'Photocards',
    html: `${headH('Collection', 'Photocards', 'Every official A2O LITE photocard, sorted by album, version and origin. Tick the ones you own — your ticks stay in this browser only.')}
      ${memberChips(S.m)}
      ${usedSources.length > 1 ? `<div class="chips" data-sf><button class="chip" data-s="" aria-pressed="true">All origins</button>${usedSources.map(k => `<button class="chip" data-s="${esc(k)}" aria-pressed="false">${esc(PC_SOURCES[k] || k)}</button>`).join('')}</div>` : ''}
      <div class="pc-progress card"><span id="pcProg"></span><div class="progress"><div id="pcBar"></div></div></div>
      <div id="pcList"></div>`,
    mount(root) {
      const draw = () => { root.querySelector('#pcList').innerHTML = photocardsBlock(S.m, S.src); prog(); };
      const prog = () => { const { t, n } = pcProgress(S.m, S.src); root.querySelector('#pcProg').innerHTML = t ? `<b>${n}</b> / ${t} collected` : 'Nothing to collect yet'; root.querySelector('#pcBar').style.width = (t ? n / t * 100 : 0) + '%'; };
      root.querySelector('[data-mf]').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.m = b.dataset.m; root.querySelectorAll('[data-mf] .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      root.querySelector('[data-sf]')?.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; S.src = b.dataset.s; root.querySelectorAll('[data-sf] .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
      bindPhotocards(root.querySelector('#pcList'), prog);
      draw();
    },
  };
}

// ================= MAGAZINES =================
// Each cover can be linked to a member (or to the group). If not set, it is guessed from its label ("Oa cover").
export function coverWho(c) {
  if (c.member) return c.member;
  const l = String(c.label || '').toLowerCase();
  if (/\bgroup\b|단체/.test(l)) return 'group';
  const m = D.memberList.find(x => new RegExp(`(^|[^a-z])(${x.id}|${x.stage_name.toLowerCase()})([^a-z]|$)`).test(l));
  return m ? m.id : '';
}
const coversOf = g => (g.covers || []).filter(c => c && c.image).map(c => ({ ...c, who: coverWho(c) }));
export const magazines = () => pub(D.magazines.magazines).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
export const magazinesOf = id => magazines().filter(g => coversOf(g).some(c => c.who === id) || (g.members || []).includes(id));
const whoName = w => w === 'group' ? 'Group' : w ? memberName(w) : '';
// cover order: the one asked for, then group, then the bias, then the others
function orderCovers(g, focus) {
  const b = store.get('bias', ''), rank = c => c.who === focus ? 0 : c.who === 'group' ? 1 : c.who && c.who === b ? 2 : 3;
  return coversOf(g).map((c, i) => [c, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(x => x[0]);
}
export function magCard(g, focus = '') {
  const cov = orderCovers(g, focus), main = cov[0], b = store.get('bias', '');
  const who = g.group_cover ? 'A2O LITE' : (g.members || []).map(memberName).join(', ');
  return `<article class="mag" data-mag="${esc(g.id)}" data-focus="${esc(focus)}"><button class="mag-cover" data-cov="0" ${main ? '' : 'disabled'}>
      ${main ? `<img src="${esc(thumb(main.image))}" alt="${esc(g.magazine)} cover" loading="lazy" decoding="async">` : photo('', '', { note: 'Cover to add' })}
      ${main?.who ? `<span class="mag-who" style="--c:${esc(member(main.who)?.color || '#39ff14')}">${esc(whoName(main.who))}${main.who === b ? ' ♥' : ''}</span>` : ''}
      ${cov.length > 1 ? `<span class="mag-n">${cov.length} covers</span>` : ''}</button>
    <div class="mag-info"><b>${esc(g.magazine)}</b><span class="tiny mute">${esc(g.issue || '')}${g.issue && g.date ? ' · ' : ''}${dateTxt(g.date)}</span>
      ${who ? `<span class="tiny">${esc(who)}</span>` : ''}
      <div class="row" style="gap:6px;margin-top:6px">${safeUrl(g.buy_url) ? `<a class="btn sm" href="${esc(g.buy_url)}" target="_blank" rel="noopener">Buy ↗</a>` : ''}${safeUrl(g.source_url) ? `<a class="btn sm ghost" href="${esc(g.source_url)}" target="_blank" rel="noopener">Source ↗</a>` : ''}</div></div>
    ${cov.length > 1 ? `<div class="mag-more">${cov.slice(1).map((c, i) => `<button data-cov="${i + 1}" title="${esc(whoName(c.who) || c.label || '')}" ${c.who === b ? 'class="is-bias"' : ''}><img src="${esc(thumb(c.image))}" alt="" loading="lazy" decoding="async"><span>${esc(whoName(c.who) || c.label || '')}</span></button>`).join('')}</div>` : ''}</article>`;
}
// Full-screen cover gallery: all covers of the magazine, arrows / swipe, member name under each one
function openGallery(g, focus, start) {
  const cov = orderCovers(g, focus), b = store.get('bias', ''); let i = start;
  const html = () => { const c = cov[i];
    return `<figure class="zoom mag-zoom"><div class="mz-stage">${cov.length > 1 ? '<button class="mz-nav" data-mz="-1" aria-label="Previous">‹</button>' : ''}<img src="${esc(asset(c.image))}" alt="">${cov.length > 1 ? '<button class="mz-nav" data-mz="1" aria-label="Next">›</button>' : ''}</div>
      <figcaption><b>${esc(g.magazine)}</b>${g.issue ? ' · ' + esc(g.issue) : ''}<br><span style="color:${inkOf(member(c.who)?.color)};font-weight:800">${esc(whoName(c.who) || c.label || '')}${c.who === b ? ' ♥' : ''}</span> <span class="tiny mute">${i + 1}/${cov.length}</span></figcaption>
      ${cov.length > 1 ? `<div class="mz-thumbs">${cov.map((x, k) => `<button data-mzi="${k}" class="${k === i ? 'on' : ''}"><img src="${esc(thumb(x.image))}" alt=""><span>${esc(whoName(x.who) || '')}</span></button>`).join('')}</div>` : ''}</figure>`; };
  openModal(`<div id="mzBox">${html()}</div>`);
  const box = document.getElementById('mzBox'), pre = k => { const c = cov[(k + cov.length) % cov.length]; if (c) new Image().src = asset(c.image); };
  const go = n => { i = (n + cov.length) % cov.length; box.innerHTML = html(); pre(i + 1); pre(i - 1); };
  pre(i + 1); pre(i - 1);
  box.onclick = e => { const n = e.target.closest('[data-mz]'), t = e.target.closest('[data-mzi]'); if (n) go(i + +n.dataset.mz); if (t) go(+t.dataset.mzi); };
  let x0 = null; box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
  const key = e => { if (!document.getElementById('mzBox')) return removeEventListener('keydown', key); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
  addEventListener('keydown', key);
}
export const bindMagazines = root => root.addEventListener('click', e => {
  const btn = e.target.closest('[data-cov]'); if (!btn) return; const card = btn.closest('[data-mag]'); if (!card) return;
  const g = magazines().find(x => x.id === card.dataset.mag); if (g) openGallery(g, card.dataset.focus, +btn.dataset.cov);
});
export const bindZoom = root => root.addEventListener('click', e => { const z = e.target.closest('[data-zoom]'); if (z && z.dataset.zoom) zoom(z.dataset.zoom, z.dataset.cap, esc(z.dataset.cap)); });
export function magazinesPage(arg) {
  const S = { m: arg || '' };
  return {
    title: 'Magazines',
    html: `${headH('Covers', 'Magazines', 'Magazine covers featuring A2O LITE and its members.')}${memberChips(S.m, true)}<div id="magList"></div>`,
    mount(root) {
      const draw = () => { const l = !S.m ? magazines() : S.m === 'group' ? magazines().filter(g => g.group_cover || coversOf(g).some(c => c.who === 'group')) : magazinesOf(S.m);
        root.querySelector('#magList').innerHTML = l.length ? `<div class="mag-grid">${l.map(g => magCard(g, S.m)).join('')}</div>` : emptyBox('No magazine cover yet', 'Covers are added in the admin space (Magazines).'); };
      root.querySelector('[data-mf]').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.m = b.dataset.m; root.querySelectorAll('[data-mf] .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      bindMagazines(root.querySelector('#magList')); draw();
    },
  };
}

// ================= ACHIEVEMENTS & MILESTONES =================
export const ACH_TYPES = { win: ['🏆', 'Music show win'], award: ['🎖️', 'Award'], chart: ['📈', 'Chart'], views: ['▶️', 'Views'], sales: ['💿', 'Sales'], followers: ['👥', 'Followers'], milestone: ['✨', 'Milestone'], other: ['⭐', 'Other'] };
export function achievementsPage() {
  const all = pub(D.achievements.items).map((x, i) => [x, i]).sort((a, b) => String(b[0].date || '').localeCompare(String(a[0].date || '')) || a[1] - b[1]).map(x => x[0]);
  const used = Object.keys(ACH_TYPES).filter(k => all.some(x => (x.type || 'other') === k));
  const S = { t: '' };
  return {
    title: 'Achievements & Milestones',
    html: `${headH('A2O LITE', 'Achievements & Milestones', 'Wins, awards, chart records and milestones.')}
      ${used.length > 1 ? `<div class="chips" data-tf><button class="chip" data-t="" aria-pressed="true">All</button>${used.map(k => `<button class="chip" data-t="${k}" aria-pressed="false">${ACH_TYPES[k][0]} ${ACH_TYPES[k][1]}</button>`).join('')}</div>` : ''}
      <div id="achList"></div>`,
    mount(root) {
      const draw = () => {
        const l = all.filter(x => !S.t || (x.type || 'other') === S.t);
        if (!l.length) { root.querySelector('#achList').innerHTML = emptyBox('Nothing here yet', 'Achievements and milestones are added in the admin space (Achievements & Milestones).'); return; }
        const years = new Map(); l.forEach(x => { const y = String(x.date || '').slice(0, 4); if (!years.has(y)) years.set(y, []); years.get(y).push(x); });
        const dated = [...years.keys()].some(Boolean);
        root.querySelector('#achList').innerHTML = [...years].map(([y, items]) => `<section class="section">${dated ? `<h2 class="ach-year">${esc(y || 'More')}</h2>` : ''}<ol class="ach-tl">${items.map(x => { const t = ACH_TYPES[x.type] || ACH_TYPES.other, img = thumb(x.image);
          return `<li class="ach"><span class="ach-ic" aria-hidden="true">${t[0]}</span><div class="card ach-card">${img ? `<img class="ach-img" src="${esc(img)}" alt="" loading="lazy">` : ''}<div>
            <span class="tiny mute">${[dateTxt(x.date), t[1], (x.members || []).map(memberName).join(', ')].filter(Boolean).map(esc).join(' · ')}</span>
            <h3>${esc(x.title)}</h3>${x.description ? `<p class="small">${esc(x.description)}</p>` : ''}
            ${safeUrl(x.source_url) ? `<a class="tiny" style="color:var(--neon)" href="${esc(x.source_url)}" target="_blank" rel="noopener">Source ↗</a>` : ''}</div></div></li>`; }).join('')}</ol></section>`).join('');
      };
      root.querySelector('[data-tf]')?.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; S.t = b.dataset.t; root.querySelectorAll('[data-tf] .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
      draw();
    },
  };
}

// ================= SUGGESTIONS & BUGS =================
// Messages are sent to the form service set in the admin space (Site > Suggestions & bugs).
// If none is set, the page says so and offers the e-mail address instead — nothing is pretended.
export function feedbackPage() {
  const f = D.site.feedback || {}, endpoint = safeUrl(f.endpoint), email = f.email || '', gform = safeUrl(f.google_form);
  const ready = endpoint || gform || email;
  return {
    title: 'Suggestions & bugs',
    html: `${headH('Help improve the site', 'Suggestions & bugs', 'Have an idea, found a mistake or something that doesn’t work? Tell us here.')}
      ${!ready ? emptyBox('Not open yet', 'The suggestion form will be available soon.') : endpoint ? `
      <form class="card fb-form" id="fbForm">
        <div class="seg" role="radiogroup"><label><input type="radio" name="type" value="Suggestion" checked><span>💡 Suggestion</span></label><label><input type="radio" name="type" value="Bug"><span>🐞 Bug</span></label><label><input type="radio" name="type" value="Correction"><span>✏️ Wrong info</span></label></div>
        <label>Message<textarea name="message" required minlength="5" maxlength="3000" rows="6" placeholder="Describe your idea or the problem…"></textarea></label>
        <label>Page concerned <span class="mute">(optional)</span><input name="page" maxlength="200" placeholder="e.g. Voting, Members > Oa…"></label>
        <label>Your contact <span class="mute">(optional, if you want an answer)</span><input name="contact" maxlength="200" placeholder="X / Instagram handle or e-mail"></label>
        <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
        <div class="row" style="gap:10px;align-items:center"><button class="btn" type="submit">Send</button><span class="small" id="fbMsg" role="status"></span></div>
        <p class="tiny mute">Your device and browser info is added to bug reports to help fix them. Nothing else is collected.</p>
      </form>` : gform ? `<div class="card"><p>Our form opens on Google Forms.</p><div class="btn-row"><a class="btn" href="${esc(gform)}" target="_blank" rel="noopener">Open the form ↗</a></div></div>` : ''}
      ${email ? `<p class="small mute" style="margin-top:14px">You can also e-mail <a style="color:var(--neon)" href="mailto:${esc(email)}">${esc(email)}</a>.</p>` : ''}`,
    mount(root) {
      const form = root.querySelector('#fbForm'); if (!form) return;
      form.onsubmit = async e => {
        e.preventDefault();
        const msg = root.querySelector('#fbMsg'), btn = form.querySelector('button[type=submit]'), fd = new FormData(form);
        if (fd.get('_gotcha')) return;
        btn.disabled = true; msg.textContent = 'Sending…'; msg.style.color = '';
        const body = { type: fd.get('type'), message: fd.get('message'), page: fd.get('page') || location.hash, contact: fd.get('contact'), browser: navigator.userAgent, screen: `${innerWidth}×${innerHeight}`, sent: new Date().toISOString() };
        try {
          const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
          if (!r.ok) throw new Error(r.status);
          form.reset(); msg.textContent = '✓ Sent — thank you!'; msg.style.color = 'var(--neon)';
        } catch { msg.textContent = `Couldn’t send right now.${email ? ' Please e-mail ' + email + '.' : ' Please try again later.'}`; msg.style.color = 'var(--hot)'; }
        btn.disabled = false;
      };
    },
  };
}
