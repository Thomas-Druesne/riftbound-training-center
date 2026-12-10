import { createRoot } from 'react-dom/client';
import './style.css';
import './i18n';
import { S } from './lib';
import './input';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);

/* particles (title/menu ambience), dimmed during a game */
{
  const cv = document.getElementById('fx') as HTMLCanvasElement, cx = cv.getContext('2d')!;
  let W = 0, H = 0;
  const P: { x: number; y: number; r: number; s: number; g: boolean }[] = [];
  const rs = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
  rs(); addEventListener('resize', rs);
  for (let i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .5, s: Math.random() * .0006 + .0002, g: Math.random() < .5 });
  (function loop() {
    cx.clearRect(0, 0, W, H);
    const dim = S.screen === 'game' ? .25 : 1;
    for (const p of P) {
      p.y -= p.s; p.x += Math.sin(p.y * 20) * .0003; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      cx.beginPath(); cx.arc(p.x * W, p.y * H, p.r * devicePixelRatio, 0, 7);
      cx.fillStyle = p.g ? `rgba(245,200,75,${.5 * dim})` : `rgba(10,200,185,${.45 * dim})`;
      cx.shadowBlur = 12; cx.shadowColor = p.g ? '#f5c84b' : '#0ac8b9'; cx.fill();
    }
    requestAnimationFrame(loop);
  })();
}
