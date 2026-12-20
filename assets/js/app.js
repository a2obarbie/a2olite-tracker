import { D, loadAll, ICON, esc, closeModal, tickCountdowns, ago, safeUrl, store, member } from './core.js';
import * as home from './views/home.js';
import * as members from './views/members.js';
import * as todo from './views/todo.js';
import * as calendar from './views/calendar.js';
import * as videos from './views/videos.js';
import * as social from './views/social.js';
import * as guides from './views/guides.js';
import * as support from './views/support.js';
import * as voting from './views/voting.js';
import * as status from './views/status.js';
import * as streaming from './views/streaming.js';
import * as album from './views/album.js';
import { openSearch, closeSearch, openPanel, closePanel, updateBadges, biasButton, openBiasChooser, initInstall, openInstall, canOfferInstall, loadVisitors, lastUpdatedText } from './overlays.js';

// Routes use plain #names (e.g. #member-young, #videos-fancam) so links work everywhere.
const ROUTES = {
  home: home.page, notices: support.noticesPage, members: members.listPage, member: members.memberPage,
  support: support.overviewPage, todo: todo.page, voting: voting.page, status: status.page, streaming: streaming.page, goals: streaming.goalsPage,
  album: album.page, tips: support.tipsPage, cheer: support.cheerPage, fanevents: support.fanEventsPage,
  calendar: calendar.page, videos: videos.page, social: social.page, guides: guides.hubPage, guide: guides.guidePage,
};

// Side menu: sections and sub-sections
const MENU = () => [
  { id: 'home', label: 'Home', icon: ICON.home },
  { id: 'notices', label: 'Notices', icon: ICON.notices },
  { id: 'members', label: 'Members', icon: ICON.members, kids: [['members', 'All members'], ...D.memberList.map(m => [`member-${m.id}`, m.stage_name])] },
  { id: 'support', label: 'Support', icon: ICON.support, kids: [['support', 'Support overview'], ['todo', 'To-Do'], ['voting', 'Voting'], ['status', 'Status'], ['streaming', 'Streaming'],
    ['goals', 'Streaming goals'], ['album', 'Album'], ['tips', 'Streaming tips'], ['cheer', 'Cheer guide'], ['fanevents', 'Fan events'], ['guides-support', 'Support guides'], ['guides-streaming', 'Streaming guides']] },
  { id: 'calendar', label: 'Calendar', icon: ICON.calendar, kids: [['calendar', 'Calendar'], ['calendar-birthdays', 'Birthdays']] },
  { id: 'videos', label: 'Videos', icon: ICON.videos, kids: [['videos', 'All videos'], ['videos-mv', 'Music videos'], ['videos-musicshow', 'Music show stages'], ['videos-performance', 'Performances'], ['videos-fancam', 'Fancams'], ['videos-shorts', 'Shorts']] },
  { id: 'social', label: 'Social updates', icon: ICON.social },
  { id: 'guides', label: 'Guides', icon: ICON.guides, kids: [['guides', 'All guides'], ['guides-support', 'Support guides'], ['guides-streaming', 'Streaming guides'], ['tips', 'Streaming tips'], ['guides-site', 'How to use the site']] },
];
const SUPPORT_ROUTES = ['support', 'todo', 'voting', 'status', 'streaming', 'goals', 'album', 'tips', 'cheer', 'fanevents'];
const TABBAR = [['home', 'Home', ICON.home], ['support', 'Support', ICON.support], ['calendar', 'Calendar', ICON.calendar], ['videos', 'Videos', ICON.videos]];

const $main = document.getElementById('main');
let cleanup = null, current = { name: 'home', arg: '' }, visitors = null;

function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
  const i = h.indexOf('-');
  const [name, arg] = i > 0 ? [h.slice(0, i), h.slice(i + 1)] : [h, ''];
  return ROUTES[name] ? { name, arg } : { name: 'home', arg: '' };
}
const routeId = ({ name, arg }) => arg ? `${name}-${arg}` : name;

function render(first = false, keepScroll = false) {
  current = parse();
  const view = ROUTES[current.name];
  const swap = () => {
    if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
    const out = view(current.arg);
    $main.innerHTML = `<div class="page">${out.html}</div>`;
    document.title = out.title ? `${out.title} — LITE Tracker` : 'LITE Tracker — A2O LITE fan platform';
    cleanup = out.mount ? out.mount($main) || null : null;
    tickCountdowns($main);
    drawSide(); drawTabbar();
  };
  closeModal(); closeSearch(); closePanel(); closeDrawer();
  if (!first && !keepScroll && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
  if (!first && !keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });
}

// ---------------------------------------------------------------- side menu
function activeIds() {
  const id = routeId(current);
  const group = MENU().find(g => g.id === current.name || (g.kids || []).some(k => k[0] === id))
    || (SUPPORT_ROUTES.includes(current.name) ? MENU().find(g => g.id === 'support') : null)
    || (current.name === 'member' ? MENU().find(g => g.id === 'members') : null)
    || (current.name === 'guide' ? MENU().find(g => g.id === 'guides') : null);
  let kid = id;
  if (current.name === 'guide') { const g = (D.guides.guides || []).find(x => x.slug === current.arg); const c = (D.guides.categories || []).find(x => x.id === g?.category); kid = `guides-${c?.section || 'support'}`; }
  return { group: group?.id, kid };
}
function drawSide() {
  const { group, kid } = activeIds();
  const open = new Set(store.get('side.open', ['support']));
  if (group) open.add(group);
  const b = member(store.get('bias', ''));
  document.getElementById('side').innerHTML = `
    <div class="side-head"><a class="brand" href="#home" aria-label="LITE Tracker home"><span class="brand-mark"></span><span>LITE</span><em>Tracker</em></a>
      <button class="icon-btn collapse-btn" id="collapseBtn" aria-label="Collapse menu" title="Collapse menu">${ICON.collapse}</button>
      <button class="icon-btn close-btn" id="closeSide" aria-label="Close menu">${ICON.close}</button></div>
    <nav class="side-nav" aria-label="Sections">
      ${MENU().map(g => {
        const isActive = group === g.id, has = !!g.kids;
        if (!has) return `<div class="side-group"><a class="side-link ${isActive ? 'active' : ''}" href="#${g.id}" title="${esc(g.label)}" ${isActive ? 'aria-current="page"' : ''}>${g.icon}<span class="lbl">${esc(g.label)}</span></a></div>`;
        return `<div class="side-group ${open.has(g.id) ? 'expanded' : ''}" data-group="${g.id}">
          <button class="side-link ${isActive ? 'parent-active' : ''}" data-toggle="${g.id}" aria-expanded="${open.has(g.id)}" title="${esc(g.label)}">${g.icon}<span class="lbl">${esc(g.label)}</span>${ICON.chev.replace('<svg', '<svg class="chev"')}</button>
          <div class="side-sub"><div>${g.kids.map(([k, l]) => `<a href="#${k}" class="${kid === k ? 'active' : ''}" ${kid === k ? 'aria-current="page"' : ''}>${esc(l)}${k.startsWith('member-') && b && k === 'member-' + b.id ? ' <span class="heart">♥</span>' : ''}</a>`).join('')}</div></div></div>`;
      }).join('')}
      <div class="side-sep"></div>
      <button class="side-link" data-act="search" title="Search">${ICON.search}<span class="lbl">Search</span></button>
      <button class="side-link" data-act="bias" title="Choose your bias">${ICON.support}<span class="lbl">${b ? `My bias: ${esc(b.stage_name)} <span class="heart">♥</span>` : 'Choose your bias'}</span></button>
      <button class="side-link install-side ${canOfferInstall() ? '' : 'hide'}" data-act="install" title="Install app" ${canOfferInstall() ? '' : 'hidden'}>${ICON.install}<span class="lbl">Install app</span></button>
    </nav>
    <div class="side-foot"><p class="tiny mute hide-mini">Unofficial fan-made site</p></div>`;
}
document.getElementById('side').addEventListener('click', e => {
  const t = e.target.closest('[data-toggle]');
  if (t) {
    const app = document.getElementById('app');
    if (app.classList.contains('mini') && matchMedia('(min-width:1024px)').matches) { location.hash = MENU().find(g => g.id === t.dataset.toggle).kids[0][0]; return; }
    const open = new Set(store.get('side.open', ['support'])); const g = t.closest('.side-group');
    g.classList.toggle('expanded'); g.classList.contains('expanded') ? open.add(t.dataset.toggle) : open.delete(t.dataset.toggle);
    t.setAttribute('aria-expanded', g.classList.contains('expanded')); store.set('side.open', [...open]); return;
  }
  if (e.target.closest('#collapseBtn')) { const app = document.getElementById('app'); app.classList.toggle('mini'); store.set('side.mini', app.classList.contains('mini')); return; }
  if (e.target.closest('#closeSide')) return closeDrawer();
  const a = e.target.closest('[data-act]');
  if (a) { closeDrawer(); ({ search: openSearch, bias: openBiasChooser, install: openInstall })[a.dataset.act](); }
});
function openDrawer() { document.getElementById('side').classList.add('open'); document.getElementById('sideScrim').hidden = false; }
function closeDrawer() { document.getElementById('side').classList.remove('open'); document.getElementById('sideScrim').hidden = true; }
document.getElementById('sideScrim').onclick = closeDrawer;

// ---------------------------------------------------------------- header
function drawTop() {
  const upd = lastUpdatedText();
  document.getElementById('topbar').innerHTML = `
    <button class="icon-btn burger" id="burger" aria-label="Open menu">${ICON.more}</button>
    <a class="brand" href="#home" aria-label="LITE Tracker home"><span class="brand-mark"></span><span>LITE</span><em>Tracker</em></a>
    <div class="top-actions">
      <div class="top-status">${upd ? `Last updated: <b>${esc(upd)}</b>` : ''}${visitors ? `<br>Today’s visitors: <b>${visitors.today.toLocaleString('en-US')}</b>` : ''}</div>
      <button class="search-btn" id="searchBtn" aria-label="Search">${ICON.search}<span>Search</span><kbd>/</kbd></button>
      <button class="icon-btn top-ic" data-open="notices" aria-label="Notices" title="Notices">${ICON.notices}<span class="badge" data-badge="notices" hidden></span></button>
      <button class="icon-btn top-ic" data-open="alerts" aria-label="Alerts" title="Alerts">${ICON.bell}<span class="badge" data-badge="alerts" hidden></span></button>
      <button class="icon-btn install-btn ${canOfferInstall() ? 'show' : ''}" id="installBtn" aria-label="Install app" title="Install app">${ICON.install}</button>
      ${biasButton()}
    </div>`;
  updateBadges();
}
document.getElementById('topbar').addEventListener('click', e => {
  if (e.target.closest('#burger')) return openDrawer();
  if (e.target.closest('#searchBtn')) return openSearch();
  if (e.target.closest('#installBtn')) return openInstall();
  if (e.target.closest('#biasBtn')) return openBiasChooser();
  const o = e.target.closest('[data-open]'); if (o) openPanel(o.dataset.open);
});

function drawTabbar() {
  const { group } = activeIds();
  document.getElementById('tabbar').innerHTML = TABBAR.map(([k, l, ic]) => `<a href="#${k}" ${group === k ? 'aria-current="page"' : ''}>${ic}${l}</a>`).join('')
    + `<button type="button" id="menuBtn" aria-label="Open menu">${ICON.more}Menu</button>`;
  document.getElementById('menuBtn').onclick = openDrawer;
}

function footer() {
  const socials = (D.site.socials || []).filter(s => safeUrl(s.url));
  const upd = lastUpdatedText();
  document.getElementById('footer').innerHTML = `
    <p><b style="color:var(--mute)">LITE Tracker</b> — unofficial fan-made site, not affiliated with ${esc(D.site.group?.agency || 'the agency')}.</p>
    <p>${upd ? `Last updated: ${esc(upd)}` : ''}${visitors ? ` · Today’s visitors: ${visitors.today.toLocaleString('en-US')} (unique, resets at midnight KST)` : ''}</p>
    <p>Videos are embedded from YouTube and posts link to their original source. Statistics always show their source and date. Photos are removed promptly at the rights holder's request.</p>
    ${socials.length ? `<p>Official accounts: ${socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>` : ''}`;
}

async function init() {
  await loadAll();
  if (store.get('side.mini', false)) document.getElementById('app').classList.add('mini');
  initInstall(() => { drawTop(); drawSide(); });
  drawTop(); footer();
  window.addEventListener('hashchange', () => render());
  document.addEventListener('bias-change', () => { drawTop(); render(false, true); });
  document.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeSearch(); closePanel(); closeDrawer(); }
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); openSearch(); }
  });
  setInterval(() => { tickCountdowns(document); }, 1000);
  setInterval(updateBadges, 60000);
  render(true);
  loadVisitors().then(v => { if (v) { visitors = v; drawTop(); footer(); } });
}
init();
