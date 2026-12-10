// @ts-nocheck
// Synthesized sounds (no audio files), ported as is from public/app.js.
import { local as store } from './lib';

/* ================= sound (synthesized, no audio files) ================= */
export const sfx = (() => {
  let ctx, master, muted = store.get('mute', false), lastHover = 0, k = 1;
  // volumes (Options): animations (cards, turns, points, clicks) and hover, 0..1
  const vol = { anim: store.get('volAnim', 1), hover: store.get('volHover', 1) };
  const init = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.55;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6200;
      master.connect(lp); lp.connect(ctx.destination);
      // short airy echo so the chimes feel "magical" rather than beepy
      const dl = ctx.createDelay(), fb = ctx.createGain(), wet = ctx.createGain();
      dl.delayTime.value = 0.17; fb.gain.value = 0.24; wet.gain.value = 0.22;
      master.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(lp);
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  const tone = (f, t, dur, vol, type = 'sine', f2) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    vol *= k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (t, dur, vol, freq) => {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.setValueAtTime(vol * k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  };
  function baronSound(t) {
    const bus = ctx.createGain(); bus.gain.value = 0.55;
    // compressor then a hard limiter: loud but never clipping (the impact stacks a kick, rubble and the drone)
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.25;
    const out = ctx.createGain(); out.gain.value = 0.9 * k;
    const lim = ctx.createWaveShaper(), lc = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1024 - 1; lc[i] = Math.tanh(1.3 * x) / Math.tanh(1.3); } lim.curve = lc;
    // cavern reverb: an impulse of decaying noise (3.5 s), mixed with the dry sound
    const rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.5), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.45;
    bus.connect(comp); bus.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(out); out.connect(lim); lim.connect(ctx.destination);
    const env = (g, a, peak, hold, rel) => { g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(peak, a + hold[0]); g.gain.setValueAtTime(peak, a + hold[0] + hold[1]); g.gain.exponentialRampToValueAtTime(0.0001, a + hold[0] + hold[1] + rel); };
    const osc = (type, f, a, end) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, a); o.start(a); o.stop(end); return o; };
    const noiseSrc = (a, dur, brown) => {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; d[i] = brown ? (last = (last + 0.02 * w) / 1.02) * 3.5 : w; }
      const s = ctx.createBufferSource(); s.buffer = b; s.start(a); return s;
    };
    // 1. earthquake: sub sine sinking + brown noise swelling under a lowpass (0 -> 1.1 s), long tail
    { const o = osc('sine', 42, t, t + 4.5); o.frequency.exponentialRampToValueAtTime(27, t + 4.4); const g = ctx.createGain(); env(g, t, 0.5, [0.9, 0.3], 3.2); o.connect(g); g.connect(bus); }
    { const n = noiseSrc(t, 4.6, true), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(260, t + 1.05); f.frequency.exponentialRampToValueAtTime(70, t + 4.4); env(g, t, 0.55, [1, 0.25], 3.2); n.connect(f); f.connect(g); g.connect(bus); }
    // 2. dark drone: detuned saws on A and its tritone, the filter opening as the beast comes up
    { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(140, t); f.frequency.exponentialRampToValueAtTime(900, t + 1.05); f.frequency.exponentialRampToValueAtTime(180, t + 4.6); env(g, t, 0.09, [0.8, 0.6], 3.2);
      for (const fr of [55, 55.6, 77.8, 110.3]) osc('sawtooth', fr, t, t + 4.8).connect(f); f.connect(g); g.connect(bus); }
    // 3. impact at 1.05 s: a deep kick, a burst of rubble and a crack
    const T = t + 1.05;
    { const o = osc('sine', 130, T, T + 1.2); o.frequency.exponentialRampToValueAtTime(32, T + 0.7); const g = ctx.createGain(); env(g, T, 1.0, [0.006, 0.05], 1.0); o.connect(g); g.connect(bus); }
    { const n = noiseSrc(T, 1.4), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, T); f.frequency.exponentialRampToValueAtTime(160, T + 1.2); env(g, T, 0.5, [0.004, 0.04], 1.2); n.connect(f); f.connect(g); g.connect(bus); }
    { const n = noiseSrc(T, 0.3), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 3000; env(g, T, 0.22, [0.002, 0.01], 0.22); n.connect(f); f.connect(g); g.connect(bus); }
    // 4. roar (1.15 -> 3.1 s): a growling saw with a fast rasp, through two vocal formants sliding down, plus breath
    const R0 = t + 1.15;
    { const src = osc('sawtooth', 118, R0, R0 + 2.1); src.frequency.setValueAtTime(118, R0); src.frequency.linearRampToValueAtTime(150, R0 + 0.35); src.frequency.exponentialRampToValueAtTime(62, R0 + 2);
      const sub = osc('square', 59, R0, R0 + 2.1); sub.frequency.exponentialRampToValueAtTime(31, R0 + 2);
      const rasp = osc('sine', 31, R0, R0 + 2.1), rd = ctx.createGain(); rd.gain.value = 0.55; rasp.connect(rd);
      const am = ctx.createGain(); am.gain.value = 0.6; rd.connect(am.gain);
      const vib = osc('sine', 5.5, R0, R0 + 2.1), vd = ctx.createGain(); vd.gain.value = 6; vib.connect(vd); vd.connect(src.frequency);
      const sh = ctx.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(3 * x); } sh.curve = curve;
      src.connect(am); const sg = ctx.createGain(); sg.gain.value = 0.5; sub.connect(sg); sg.connect(am); am.connect(sh);
      const out = ctx.createGain(); env(out, R0, 0.34, [0.12, 1.1], 0.85);
      for (const [f0, f1, q, lv] of [[700, 380, 5, 1], [1250, 720, 7, 0.6], [2600, 1700, 9, 0.25]]) { const bp = ctx.createBiquadFilter(), bg = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, R0); bp.frequency.exponentialRampToValueAtTime(f1, R0 + 2); bg.gain.value = lv; sh.connect(bp); bp.connect(bg); bg.connect(out); }
      out.connect(bus);
      const n = noiseSrc(R0, 2.1), bf = ctx.createBiquadFilter(), ng = ctx.createGain(); bf.type = 'bandpass'; bf.Q.value = 1.5; bf.frequency.setValueAtTime(900, R0); bf.frequency.exponentialRampToValueAtTime(300, R0 + 2); env(ng, R0, 0.14, [0.1, 1], 0.9); n.connect(bf); bf.connect(ng); ng.connect(bus); }
    // 5. low choir (1.35 s ->): D minor in the bass, slow attack, two detuned voices each
    { const C = t + 1.35, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; env(g, C, 0.07, [1.1, 1.2], 2.4);
      for (const fr of [73.42, 110, 146.83, 174.61, 220]) for (const dt of [-0.35, 0.35]) { const o = osc('triangle', fr + dt, C, C + 5); o.connect(f); } f.connect(g); g.connect(bus); }
    // 6. purple sparkles: soft high bells scattered over the tail
    for (let i = 0; i < 9; i++) { const a = t + 1.4 + i * 0.27 + Math.random() * 0.1, fr = [1174.7, 1396.9, 1760, 2093][i % 4], o = osc('sine', fr, a, a + 1.3), g = ctx.createGain(); env(g, a, 0.018, [0.01, 0.02], 1.1); o.connect(g); g.connect(bus); }
  }
  const play = (fn, kind = 'anim') => { if (muted || !(vol[kind] > 0.001)) return; try { init(); k = vol[kind]; fn(ctx.currentTime); } catch {} };
  return {
    hover: () => { const n = performance.now(); if (n - lastHover < 60) return; lastHover = n; play(t => tone(2349.3, t, 0.05, 0.01, 'triangle'), 'hover'); },
    click: () => play(t => { tone(1174.7, t, 0.24, 0.04); tone(1760, t + 0.03, 0.3, 0.02); noise(t, 0.035, 0.013, 3000); }),
    card: () => play(t => { noise(t, 0.12, 0.03, 720); tone(210, t, 0.13, 0.034, 'sine', 100); }),
    turn: () => play(t => [587.33, 739.99, 880, 1318.5].forEach((f, i) => tone(f, t + i * 0.065, 0.85, 0.025, 'triangle'))),
    score: () => play(t => [880, 1174.66, 1479.98].forEach((f, i) => tone(f, t + i * 0.075, 0.55, 0.034))),
    // Baron Nashor (about 5 s, in step with the cinematic: impact at 1.05 s): the ground trembles under a dark drone,
    // a heavy impact, a growling roar, then a low choir fading in a cavern reverb with purple sparkles
    baron: () => play(t => baronSound(t)),
    start: () => play(t => { tone(220, t, 1.4, 0.045, 'triangle', 440); tone(329.6, t + 0.06, 1.4, 0.03, 'sine', 659.3); noise(t, 0.7, 0.015, 1600); }),
    toggle() { muted = !muted; store.set('mute', muted); return muted; },
    setVol(kind, v) { vol[kind] = v; store.set(kind === 'hover' ? 'volHover' : 'volAnim', v); },
    vol,
    get muted() { return muted; },
  };
})();
