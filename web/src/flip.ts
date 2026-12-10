// FLIP animation of the board cards: positions are read before a new state is drawn, then each card that moved
// (to another zone too: React mounts it again there) glides from where it was.
const first = new Map<string, DOMRect>();
export const origin = new Map<string, DOMRect>(); // iid -> rect to animate from (drop position)
let armed = false;
const boardCards = () => document.querySelectorAll<HTMLElement>('#board .card[data-iid], #stack .card[data-iid]');
export function snapshot() {
  first.clear();
  boardCards().forEach(el => first.set(el.dataset.iid!, el.getBoundingClientRect()));
  armed = true;
}
// returns how many cards travelled far (a card sound is played then)
export function play(): number {
  if (!armed && !origin.size) return 0;
  armed = false;
  let moved = 0;
  boardCards().forEach(el => {
    const iid = el.dataset.iid!, a = origin.get(iid) || first.get(iid);
    if (!a || (el.parentElement && el.parentElement.closest('.card'))) return;
    const b = el.getBoundingClientRect();
    if (!b.width) return;
    const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .02) return;
    el.getAnimations().forEach(x => x.cancel());
    el.style.zIndex = '30';
    const far = Math.hypot(dx, dy) > 60;
    if (far) moved++;
    // long moves get a small arc + scale-up for a "thrown card" feel
    const mid = far ? [{ offset: 0.5, transform: `translate(${dx / 2}px,${dy / 2 - 24}px) scale(${(sx + 1) / 2 * 1.08},${(sy + 1) / 2 * 1.08})` }] : [];
    const an = el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, ...mid, { transform: 'none' }], { duration: far ? 560 : 380, easing: 'cubic-bezier(.22,1,.36,1)' });
    an.onfinish = an.oncancel = () => { el.style.zIndex = ''; };
  });
  origin.clear(); first.clear();
  return moved;
}
export function animateFrom(el: Element | null | undefined, r: DOMRect) {
  if (!el) return;
  const b = el.getBoundingClientRect();
  el.animate([{ transform: `translate(${r.left - b.left}px,${r.top - b.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.85,.25,1)' });
}
