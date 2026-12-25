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
import * as extras from './views/extras.js';
import { initI18n, langButton, openLangPicker } from './i18n.js';
import { openSearch, closeSearch, openPanel, closePanel, updateBadges, biasButton, openBiasChooser, initInstall, openInstall, canOfferInstall, loadVisitors, lastUpdatedText } from './overlays.js';

// Routes use plain #names (e.g. #member-young, #videos-fancam) so links work everywhere.
const ROUTES = {
  home: home.page, notices: support.noticesPage, updates: support.updatesPage, members: members.listPage, member: members.memberPage,
  support: support.overviewPage, todo: todo.page, voting: voting.page, status: status.page, streaming: streaming.page, goals: streaming.goalsPage,
  album: album.page, tips: support.tipsPage, cheer: support.cheerPage, fanevents: support.fanEventsPage,
  calendar: calendar.page, videos: videos.page, social: social.page, guides: guides.hubPage, guide: guides.guidePage,
  photocards: extras.photocardsPage, magazines: extras.magazinesPage, achievements: extras.achievementsPage, feedback: extras.feedbackPage,
};

// Side menu (same structure as the reference, without Community / Play)
const MENU = () => [
  { id: 'home', label: 'Home', icon: ICON.home },
  { id: 'notices', label: 'Notices', icon: ICON.notices },
  { id: 'support', label: 'Support', icon: ICON.support },
  { id: 'members', label: 'Members', icon: ICON.members },
  { id: 'photocards', label: 'Photocards', icon: ICON.card },
  { id: 'magazines', label: 'Magazines', icon: ICON.magazine },
  { id: 'achievements', label: 'Achievements & Milestones', icon: ICON.trophy },
  { id: 'videos', label: 'Videos', icon: ICON.videos },
  { id: 'updates', label: 'Updates', icon: ICON.bell },
];
const SMALL_LINKS = [['social', 'Official posts', '🌐'], ['feedback', 'Suggestions & bugs', '💬']];
const SUPPORT_ROUTES = ['support', 'todo', 'voting', 'status', 'streaming', 'goals', 'album', 'tips', 'cheer', 'fanevents', 'calendar'];
const TABBAR = [['home', 'Home', ICON.home], ['support', 'Support', ICON.support], ['videos', 'Videos', ICON.videos], ['members', 'Members', ICON.members]];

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
  const n = current.name, id = routeId(current);
  const group = SUPPORT_ROUTES.includes(n) ? 'support' : n === 'member' ? 'members' : n === 'guide' || n === 'guides' ? (id === 'guides-streaming' ? 'guides-streaming' : 'guides') : n === 'social' ? 'social' : n;
  return { group, kid: id };
}
function drawSide() {
  const { group } = activeIds();
  document.getElementById('side').innerHTML = `
    <div class="side-head"><a class="brand" href="#home" aria-label="LITE Tracker home"><span class="brand-mark"></span><span>LITE</span><em>Tracker</em></a>
      <button class="icon-btn collapse-btn" id="collapseBtn" aria-label="Collapse menu" title="Collapse menu">${ICON.collapse}</button>
      <button class="icon-btn close-btn" id="closeSide" aria-label="Close menu">${ICON.close}</button></div>
    <nav class="side-nav" aria-label="Sections">
      ${MENU().map(g => `<div class="side-group"><a class="side-link ${group === g.id ? 'active' : ''}" href="#${g.id}" title="${esc(g.label)}" ${group === g.id ? 'aria-current="page"' : ''}>${g.icon}<span class="lbl">${esc(g.label)}</span></a></div>`).join('')}
      <div class="side-sep"></div>
      ${SMALL_LINKS.map(([k, l, e]) => `<a class="side-small ${group === k ? 'active' : ''}" href="#${k}" title="${esc(l)}"><span aria-hidden="true">${e}</span><span class="lbl">${esc(l)}</span></a>`).join('')}
      <button class="side-link install-side" data-act="install" title="Install app" ${canOfferInstall() ? '' : 'hidden'} style="margin-top:10px">${ICON.install}<span class="lbl">Install app</span></button>
    </nav>
    <div class="side-foot"><p class="tiny mute hide-mini">Unofficial fan-made site</p></div>`;
}
document.getElementById('side').addEventListener('click', e => {
  const t = e.target.closest('[data-toggle]');
  if (t) return;
  if (e.target.closest('#collapseBtn')) { const app = document.getElementById('app'); app.classList.toggle('mini'); store.set('side.mini', app.classList.contains('mini')); return; }
  if (e.target.closest('#closeSide')) return closeDrawer();
  const a = e.target.closest('[data-act]');
  if (a) { closeDrawer(); ({ search: openSearch, install: openInstall })[a.dataset.act](); }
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
    ${D.site.group?.era ? `<span class="era-tag">${esc(D.site.group.era)} ERA</span>` : ''}
    <div class="top-actions">
      <div class="top-status">${upd ? `Last updated: <b>${esc(upd)}</b>` : ''}${visitors ? `<br>Today’s visitors: <b>${visitors.today.toLocaleString('en-US')}</b>` : ''}</div>
      ${biasButton()}
      ${langButton()}
      <button class="search-btn" id="searchBtn" aria-label="Search">${ICON.search}<span>Search</span><kbd>/</kbd></button>
      <button class="icon-btn top-ic" data-open="notices" aria-label="Notices" title="Notices">${ICON.notices}<span class="badge" data-badge="notices" hidden></span></button>
      <button class="icon-btn top-ic" data-open="alerts" aria-label="Alerts" title="Alerts">${ICON.bell}<span class="badge" data-badge="alerts" hidden></span></button>
      <button class="icon-btn install-btn ${canOfferInstall() ? 'show' : ''}" id="installBtn" aria-label="Install app" title="Install app">${ICON.install}</button>
    </div>`;
  updateBadges();
}
document.getElementById('topbar').addEventListener('click', e => {
  if (e.target.closest('#burger')) return openDrawer();
  if (e.target.closest('#searchBtn')) return openSearch();
  if (e.target.closest('#installBtn')) return openInstall();
  if (e.target.closest('#langBtn')) return openLangPicker();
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
    ${socials.length ? `<p>Official accounts: ${socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>` : ''}
    <p>Design inspired by the member profile templates of <a href="https://x.com/kkuras_cat" target="_blank" rel="noopener">X: kkuras_cat</a>.</p>`;
}

async function init() {
  await loadAll();
  initI18n();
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
