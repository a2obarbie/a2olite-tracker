// Site languages. English is the original; other languages translate the site's interface
// (menu, titles, buttons, labels) from the word lists in data/i18n.json, editable in the admin space
// (Languages). Content you write in the admin (vote titles, instructions, bios…) stays as written.
import { D, esc, store, openModal, closeModal, ICON } from './core.js';

let dict = null, pats = [], lang = 'en';
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'IFRAME', 'NOSCRIPT']);
const done = new WeakSet();

export const languages = () => [{ code: 'en', name: 'English' }, ...(D.i18n.languages || []).filter(l => l && l.code && l.published !== false)];
export const currentLang = () => lang;

function build(l) {
  dict = new Map(); pats = [];
  for (const s of l.strings || []) {
    if (!s || !s.en || !s.tr) continue;
    if (s.en.includes('{n}')) {
      const rx = new RegExp('^' + s.en.split('{n}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\d.,]+)') + '$');
      pats.push([rx, s.tr]);
    } else dict.set(s.en.trim(), s.tr);
  }
}
function tr(text) {
  const t = text.trim(); if (!t) return null;
  let out = dict.get(t);
  if (out == null) for (const [rx, rep] of pats) { const m = t.match(rx); if (m) { let i = 0; out = rep.replace(/\{n\}/g, () => m[++i] ?? ''); break; } }
  return out == null ? null : text.replace(t, out);
}
function walk(root) {
  if (!dict) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => n.nodeType === 1 ? (SKIP.has(n.tagName) || n.hasAttribute('data-noi18n') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT,
  });
  let n; while ((n = tw.nextNode())) { if (done.has(n)) continue; const o = tr(n.nodeValue); if (o != null) n.nodeValue = o; done.add(n); }
  const els = root.nodeType === 1 ? [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')] : [];
  for (const el of els) for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute?.(a); if (v) { const o = tr(v); if (o != null) el.setAttribute(a, o); } }
}

export function initI18n() {
  const want = store.get('lang', '') || (navigator.language || 'en').slice(0, 2).toLowerCase();
  const l = languages().find(x => x.code === want && x.code !== 'en');
  lang = l ? l.code : 'en';
  document.documentElement.lang = lang;
  if (!l) return;
  build(l);
  walk(document.body);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) (n.nodeType === 3 ? (n.parentNode && walk(n.parentNode)) : n.nodeType === 1 && walk(n)); })
    .observe(document.body, { childList: true, subtree: true });
}

export const langButton = () => languages().length > 1
  ? `<button class="icon-btn top-ic lang-btn" id="langBtn" aria-label="Language" title="Language" data-noi18n>${ICON.globe}<span>${esc(lang.toUpperCase())}</span></button>` : '';

export function openLangPicker() {
  openModal(`<h2 style="margin-bottom:12px">Language</h2><div class="lang-list" data-noi18n>${languages().map(l =>
    `<button class="${l.code === lang ? 'on' : ''}" data-lang="${esc(l.code)}"><b>${esc(l.name)}</b><span>${esc(l.code.toUpperCase())}</span></button>`).join('')}</div>
    <p class="tiny mute" style="margin-top:12px">Menus, titles and buttons are translated. Posts, video titles and instructions stay in their original language.</p>`);
  document.querySelector('.lang-list').onclick = e => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    store.set('lang', b.dataset.lang); closeModal(); location.reload();
  };
}
