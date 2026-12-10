// Short overlays: cards revealed from a deck, and the Baron Nashor cinematic.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { S, T, cardOf, pname } from './lib';
import { CardView } from './ui';
import { revealStore, baronStore } from './sync';

// cards revealed from the top of a deck (Ravenbloom Conservatory, Révéler…): both players see them for a moment
export function RevealPop() {
  const r = revealStore.use(), [out, setOut] = useState(false);
  useEffect(() => {
    if (!r) return;
    setOut(false);
    const a = setTimeout(() => setOut(true), 3200), b = setTimeout(() => revealStore.set(null), 3700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [r && r.n]);
  if (!r) return null;
  return <div key={r.n} className={'reveal-pop' + (out ? ' out' : '')}>
    <div className="rp-t">{`${pname(r.by)} révèle${r.why ? ' · ' + r.why : ''}`}</div>
    <div className="rp-cards">{r.cids.map((cid, i) => <CardView key={i} c={cardOf({ cid }) || ({ name: '?' } as any)} />)}</div>
  </div>;
}

// 3D entrance of Baron Nashor: the beast rises, the Baron Pit battlefield spins down onto a rune circle, a
// shockwave and sparks, then the battlefield card flies to its place in the middle of the board
export function BaronIntro() {
  const bx = baronStore.use();
  if (!bx || bx.phase === 'arrive') return null;
  return <Baron key={bx.n} i={bx.i} />;
}
function Baron({ i }: { i: number }) {
  const v = S.v, b = v.bfs[i], pitData = cardOf(b.card);
  const baron = ['p1', 'p2'].flatMap(p => b.units[p]).find((c: any) => /Baron Nashor/.test((cardOf(c) || {} as any).name || ''));
  const baronData = baron && cardOf(baron);
  const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), pit = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  useLayoutEffect(() => {
    baronStore.set(s => s && { ...s, phase: 'wait' });
    const board = document.querySelector('.board');
    if (board && !fast) board.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-12px,8px)' }, { transform: 'translate(10px,-9px)' }, { transform: 'translate(-8px,5px)' }, { transform: 'translate(6px,-4px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 900, delay: 1050, easing: 'ease-out', iterations: 1 });
    // sparks: purple embers bursting from the impact, then drifting up
    const cv = canvas.current!, ctx = cv.getContext('2d')!, W = (cv.width = innerWidth), H = (cv.height = innerHeight), parts: any[] = [];
    const burst = () => { for (let k = 0; k < 320; k++) { const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 9; parts.push({ x: W / 2, y: H * 0.52, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 2, l: 1, r: 1 + Math.random() * 3, h: 265 + Math.random() * 50 }); } };
    const t0 = performance.now(); let burstDone = false, alive = true;
    const tick = (now: number) => {
      if (!alive) return;
      const el = now - t0;
      if (!burstDone && el > 1050) { burstDone = true; burst(); }
      if (el < 1000 && Math.random() < 0.6) parts.push({ x: W / 2 + (Math.random() - 0.5) * 300, y: H * 0.75, vx: (Math.random() - 0.5) * 0.6, vy: -1.5 - Math.random() * 2, l: 1, r: 1 + Math.random() * 2, h: 280 });
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.985; p.l -= 0.011;
        if (p.l <= 0) continue;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `hsla(${p.h},100%,75%,${p.l})`); g.addColorStop(1, `hsla(${p.h},100%,50%,0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
      }
      for (let k = parts.length - 1; k >= 0; k--) if (parts[k].l <= 0) parts.splice(k, 1);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // the battlefield card flies to its slot on the board, then the overlay fades out
    const total = fast ? 900 : 3300;
    const a = setTimeout(() => {
      const slot = document.querySelector(`[data-bf="${i}"]`), to = slot && slot.getBoundingClientRect(), from = pit.current!.getBoundingClientRect();
      if (to && from.width) {
        const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2), sc = Math.min(to.width / from.width, to.height / from.height);
        pit.current!.animate([{ transform: getComputedStyle(pit.current!).transform }, { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: 0.2 }], { duration: 650, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
      }
      setOut(true);
    }, total);
    const b2 = setTimeout(() => { alive = false; baronStore.set(s => s && { ...s, phase: 'arrive' }); setTimeout(() => baronStore.set(null), 1400); }, total + 700);
    return () => { alive = false; clearTimeout(a); clearTimeout(b2); };
  }, []);
  return <div ref={fx} className={'baron-fx' + (fast ? ' fast' : '') + (out ? ' out' : '')}>
    <div className="bx-vignette" />
    <div className="bx-stage">
      <div className="bx-floor"><div className="bx-ring r1" /><div className="bx-ring r2" /><div className="bx-ring r3" /></div>
      <div className="bx-beams">{Array.from({ length: 7 }, (_, k) => <i key={k} style={{ ['--a' as any]: `${k * 51}deg`, ['--d' as any]: `${k * 0.07}s` }} />)}</div>
      {baronData ? <div className="bx-beast"><CardView c={baronData} /></div> : null}
      <div className="bx-pit" ref={pit}>{pitData ? <CardView c={pitData} /> : null}</div>
      <div className="bx-shock" /><div className="bx-shock s2" />
    </div>
    {[[22, -8, 0.55], [71, 6, 0.75], [38, 12, 0.9], [60, -10, 0.98]].map(([x, k, d], n) => <div key={n} className="bx-bolt" style={{ left: `${x}%`, ['--k' as any]: `${k}deg`, ['--d' as any]: `${d}s` }} />)}
    <div className="bx-flash" />
    <canvas className="bx-sparks" ref={canvas} />
    <div className="bx-title"><b>Baron Nashor</b><span>{T('Le Puits du Baron surgit au centre du champ de bataille')}</span></div>
  </div>;
}
