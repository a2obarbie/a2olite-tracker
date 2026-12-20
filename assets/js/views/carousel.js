// Member carousel: swipe on touch, drag with the mouse, arrows, dots and keyboard.
import { D, esc, photo, ICON, getBias } from '../core.js';

export function memberCarousel(id = 'mcar') {
  const b = getBias();
  const items = D.memberList.map(m => `
    <a class="car-item" href="#member-${esc(m.id)}" style="--c:${esc(m.color)}" draggable="false" aria-label="${esc(m.stage_name)} profile">
      <div class="mcard">${m.id === b ? '<span class="heart-badge" title="Your bias">♥</span>' : ''}${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color })}
        <div class="mcard-cap"><b>${esc(m.stage_name)}</b><span>${esc(m.nationality || '')}</span></div></div>
    </a>`).join('');
  return `<div class="carousel" id="${id}">
    <div class="car-track" tabindex="0" aria-label="A2O LITE members">${items}</div>
    <div class="car-fade r"></div>
    <div class="spread"><div class="car-dots" role="tablist"></div>
      <div class="car-controls"><button class="icon-btn" data-dir="-1" aria-label="Previous members">${ICON.left}</button>
      <button class="icon-btn" data-dir="1" aria-label="Next members">${ICON.right}</button></div></div>
  </div>`;
}

export function mountCarousel(root) {
  const track = root.querySelector('.car-track'); if (!track) return () => {};
  const items = [...track.children];
  const dots = root.querySelector('.car-dots');
  dots.innerHTML = items.map((_, i) => `<button role="tab" aria-label="Go to member ${i + 1}" data-i="${i}"></button>`).join('');
  const step = () => (items[1]?.offsetLeft ?? 0) - (items[0]?.offsetLeft ?? 0) || track.clientWidth;
  const go = i => track.scrollTo({ left: Math.max(0, Math.min(i, items.length - 1)) * step(), behavior: 'smooth' });
  const current = () => Math.round(track.scrollLeft / step());
  const update = () => {
    const c = current();
    dots.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-current', String(i === c)));
    const fade = root.querySelector('.car-fade.r');
    if (fade) fade.style.opacity = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4 ? 0 : 1;
  };
  root.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => go(current() + +b.dataset.dir * Math.max(1, Math.floor(track.clientWidth / step()) - 1)));
  dots.onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); } });
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });

  // mouse drag (touch uses native swipe)
  let down = false, startX = 0, startLeft = 0, moved = false;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft; });
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  function onMove(e) { if (!down) return; const dx = e.clientX - startX; if (Math.abs(dx) > 5) { moved = true; track.classList.add('dragging'); } track.scrollLeft = startLeft - dx; }
  function onUp() { if (!down) return; down = false; if (moved) { track.classList.remove('dragging'); go(current()); } }
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  update();
  return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
}
