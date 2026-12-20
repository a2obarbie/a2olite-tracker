// Shared pieces of the Support hub.
import { D, esc, ICON } from '../core.js';

export const SUPPORT_TABS = [
  ['support', 'Overview', ICON.overview], ['todo', 'To-Do', ICON.todo], ['voting', 'Voting', ICON.vote], ['status', 'Status', ICON.chart],
  ['streaming', 'Streaming', ICON.music], ['goals', 'Goals', ICON.goal], ['album', 'Album', ICON.album], ['tips', 'Tips', ICON.tips],
  ['cheer', 'Cheer guide', ICON.cheer], ['fanevents', 'Fan events', ICON.party], ['guides-support', 'Guides', ICON.guides],
];
export const subnav = active => `<nav class="subnav" aria-label="Support sections">${SUPPORT_TABS.map(([k, l, ic]) =>
  `<a href="#${k}" ${k === active ? 'aria-current="page"' : ''}>${ic}${l}</a>`).join('')}</nav>`;
export const head = (kicker, title, text, right = '') => `<div class="page-head"><div><p class="kicker">${kicker}</p><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>${right}</div>`;

export const tipsFor = tag => (D.tips.tips || []).filter(t => !tag || (t.tags || []).includes(tag));
export const tipCard = t => `<div class="card tip"><span class="em" aria-hidden="true">${esc(t.icon || '💡')}</span><div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div></div>`;
export function tipStrip(tag, n = 3, title = 'Streaming tips') {
  const l = tipsFor(tag).slice(0, n); if (!l.length) return '';
  return `<section class="section"><div class="section-head"><h2>${title}</h2><a href="#tips">All tips →</a></div><div class="grid g3">${l.map(tipCard).join('')}</div></section>`;
}
export const emptyBox = (t, s) => `<div class="empty"><b>${t}</b>${s}</div>`;
export const sectionHead = (t, link, label, sub = '') => `<div class="section-head"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${link ? `<a href="#${link}">${label} →</a>` : ''}</div>`;
