// Som 100% sintetizado: chuva, vento, zumbido da casa, rangidos, passos, caixinha de música,
// sussurros, coração, telefone e sustos. Sons com posição usam HRTF para vir do lugar certo.
let ac = null, master, beds = {}, noiseBuf, muted = false;
const loops = new Map();

export function initAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = 0.9;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp).connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 2; }
}
export const audioReady = () => !!ac;
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.05); }
export const isMuted = () => muted;

function noise() { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

/** Saída de um som: com posição (x,y,z) usa um panner 3D; sem posição vai direto. */
function out(pos, gain = 1) {
  const g = ac.createGain(); g.gain.value = gain;
  if (pos) {
    const p = ac.createPanner();
    p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = 1.5; p.rolloffFactor = 1.1; p.maxDistance = 40;
    p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2];
    g.connect(p).connect(master);
  } else g.connect(master);
  return g;
}

export function setListener(x, y, z, fx, fy, fz) {
  if (!ac) return;
  const l = ac.listener, t = ac.currentTime;
  if (l.positionX) {
    l.positionX.setTargetAtTime(x, t, 0.02); l.positionY.setTargetAtTime(y, t, 0.02); l.positionZ.setTargetAtTime(z, t, 0.02);
    l.forwardX.setTargetAtTime(fx, t, 0.02); l.forwardY.setTargetAtTime(fy, t, 0.02); l.forwardZ.setTargetAtTime(fz, t, 0.02);
    l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
  } else { l.setPosition(x, y, z); l.setOrientation(fx, fy, fz, 0, 1, 0); }
}

// ------------------------------------------------------------ ambiente contínuo
/** Liga/desliga camadas de fundo: chuva, vento, zumbido grave, relógio. level 0..1. */
export function bed(name, level) {
  if (!ac) return;
  if (!beds[name]) beds[name] = makeBed(name);
  beds[name].gain.gain.setTargetAtTime(level, ac.currentTime, 0.8);
}

function makeBed(name) {
  const gain = ac.createGain(); gain.gain.value = 0; gain.connect(master);
  if (name === "chuva") {
    const n = noise(), hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200;
    const g = ac.createGain(); g.gain.value = 0.22;
    n.connect(hp).connect(lp).connect(g).connect(gain); n.start();
  } else if (name === "vento") {
    const n = noise(), bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 380; bp.Q.value = 2.5;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 220;
    lfo.connect(lg).connect(bp.frequency); lfo.start();
    const g = ac.createGain(); g.gain.value = 0.35;
    n.connect(bp).connect(g).connect(gain); n.start();
  } else if (name === "zumbido") {
    for (const [f, a] of [[41, 0.14], [55.3, 0.1], [82.7, 0.05], [110.9, 0.025]]) {
      const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = ac.createGain(); g.gain.value = a;
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.05 + Math.random() * 0.1; lg.gain.value = a * 0.6;
      lfo.connect(lg).connect(g.gain); lfo.start();
      o.connect(g).connect(gain); o.start();
    }
  } else if (name === "relogio") {
    const tick = () => {
      if (!ac) return;
      if (gain.gain.value > 0.01) click(gain, 2400, 0.012, 0.25);
      setTimeout(tick, 1000);
    };
    tick();
  } else if (name === "manha") {
    // acordes suaves para o amanhecer
    for (const f of [220, 277.2, 329.6, 440]) {
      const o = ac.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      const g = ac.createGain(); g.gain.value = 0.03; o.connect(g).connect(gain); o.start();
    }
  }
  return { gain };
}

function click(dest, freq, dur, amp) {
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = "square"; o.frequency.value = freq;
  g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
}

// ------------------------------------------------------------ sons pontuais
function burst(dest, { freq = 600, q = 1, dur = 0.2, amp = 0.5, type = "bandpass", attack = 0.005, sweep = null }) {
  const t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(dest); n.start(t, Math.random() * 2); n.stop(t + dur + 0.05);
}

function tone(dest, freq, dur, amp, type = "sine", at = 0, glide = null) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
}

/** Melodia original da caixinha de música (mi menor). */
const MELODY = [[659, 0], [784, 0.42], [988, 0.84], [880, 1.26], [784, 1.68], [740, 2.1], [659, 2.52], [587, 3.36], [659, 3.78], [784, 4.2], [740, 4.62], [494, 5.04], [659, 5.88]];
const MELODY_LEN = 7.2;

export const sfx = {
  passo(surface = "wood", run = false) {
    if (!ac) return;
    const o = out(null, run ? 0.5 : 0.36);
    burst(o, { freq: surface === "tile" ? 1800 : surface === "carpet" ? 300 : 520, q: 1.2, dur: surface === "carpet" ? 0.07 : 0.11, amp: 0.6 });
    tone(o, surface === "carpet" ? 70 : 90, 0.09, 0.25, "sine");
    if (surface === "wood" && Math.random() < 0.18) burst(o, { freq: 900, q: 14, dur: 0.5, amp: 0.12, sweep: 650 }); // tábua rangendo
  },
  rangido(pos, amp = 0.5) { if (!ac) return; const o = out(pos, amp); burst(o, { freq: 700 + Math.random() * 300, q: 22, dur: 1.1, amp: 0.5, attack: 0.15, sweep: 420 }); burst(o, { freq: 1300, q: 30, dur: 0.8, amp: 0.2, attack: 0.2, sweep: 980 }); },
  porta(pos) { if (!ac) return; const o = out(pos, 0.7); burst(o, { freq: 500, q: 18, dur: 1.2, amp: 0.45, attack: 0.08, sweep: 820 }); },
  batida(pos) { if (!ac) return; const o = out(pos, 1); tone(o, 60, 0.5, 0.9, "sine", 0, 38); burst(o, { freq: 220, q: 0.8, dur: 0.35, amp: 0.8, type: "lowpass" }); },
  toque(pos) { if (!ac) return; const o = out(pos, 0.8); for (let i = 0; i < 3; i++) { tone(o, 140, 0.12, 0.6, "sine", i * 0.32, 90); setTimeout(() => burst(o, { freq: 400, q: 1, dur: 0.08, amp: 0.7, type: "lowpass" }), i * 320); } },
  passosLonge(pos, n = 6) { if (!ac) return; const o = out(pos, 0.6); for (let i = 0; i < n; i++) setTimeout(() => { burst(o, { freq: 400, q: 1, dur: 0.12, amp: 0.7, type: "lowpass" }); tone(o, 80, 0.1, 0.3); }, i * 520); },
  trovao() {
    if (!ac) return;
    const o = out(null, 1);
    const t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 3.5);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.1, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    n.connect(f).connect(g).connect(o); n.start(t); n.stop(t + 4.2);
  },
  sussurro(pos, dur = 2.2) {
    if (!ac) return;
    const o = out(pos, 0.9);
    for (let i = 0; i < 5; i++) setTimeout(() => burst(o, { freq: 1800 + Math.random() * 1600, q: 6, dur: 0.25 + Math.random() * 0.3, amp: 0.25, attack: 0.06 }), i * (dur * 1000 / 5) + Math.random() * 120);
  },
  coracao(times = 6, rate = 0.85) {
    if (!ac) return;
    const o = out(null, 1);
    for (let i = 0; i < times; i++) { tone(o, 55, 0.18, 0.8, "sine", i * rate, 40); tone(o, 52, 0.16, 0.55, "sine", i * rate + 0.24, 38); }
  },
  susto() {
    if (!ac) return;
    const o = out(null, 0.8);
    for (const f of [233, 247, 349, 370, 523]) tone(o, f, 2.2, 0.12, "sawtooth", 0, f * 0.97);
    burst(o, { freq: 3000, q: 0.7, dur: 1.4, amp: 0.4, type: "highpass" });
  },
  pegar() { if (!ac) return; const o = out(null, 0.4); tone(o, 880, 0.25, 0.25, "triangle"); tone(o, 1320, 0.35, 0.15, "triangle", 0.08); },
  papel() { if (!ac) return; const o = out(null, 0.5); for (let i = 0; i < 4; i++) setTimeout(() => burst(o, { freq: 3500, q: 1, dur: 0.06, amp: 0.4, type: "highpass" }), i * 50); },
  lanterna() { if (!ac) return; click(out(null, 0.5), 1800, 0.03, 0.4); },
  trancada() { if (!ac) return; const o = out(null, 0.6); burst(o, { freq: 1200, q: 6, dur: 0.08, amp: 0.6 }); setTimeout(() => burst(o, { freq: 900, q: 6, dur: 0.08, amp: 0.5 }), 110); },
  escada() { if (!ac) return; for (let i = 0; i < 5; i++) setTimeout(() => sfx.passo("wood"), i * 230); },
  piano(pos) {
    if (!ac) return;
    const o = out(pos, 0.5);
    const notes = [[220, 0], [261.6, 0.02], [311.1, 0.03], [415.3, 0.05]];
    const pick = Math.random() < 0.5 ? notes : [[246.9, 0], [293.7, 0.02], [349.2, 0.03]];
    pick.forEach(([f, at]) => { tone(o, f, 2.6, 0.28, "triangle", at); tone(o, f * 2.003, 1.4, 0.07, "sine", at); });
  },
  pingo(pos) { if (!ac) return; const o = out(pos, 0.5); for (let i = 0; i < 4; i++) tone(o, 1400 + Math.random() * 300, 0.12, 0.3, "sine", i * 0.9, 700); },
  passoLeve(pos) { if (!ac) return; const o = out(pos, 0.45); burst(o, { freq: 700, q: 1.4, dur: 0.06, amp: 0.5 }); },
  estatica(dur = 2) { if (!ac) return; const o = out(null, 0.35); burst(o, { freq: 2500, q: 0.4, dur, amp: 0.5, attack: 0.05 }); }
};

/** Telefone tocando (repete até ser parado). */
export function startPhone(pos) {
  stopLoop("telefone");
  if (!ac) return;
  const o = out(pos, 0.7);
  const ring = () => { tone(o, 425, 1.0, 0.25, "square"); tone(o, 850, 1.0, 0.06, "sine"); };
  ring();
  loops.set("telefone", setInterval(ring, 4000));
}

/** Caixinha de música tocando num lugar; volta uma referência para parar. */
export function startMusicBox(pos, gain = 0.6, detune = 1) {
  stopLoop("caixinha");
  if (!ac) return;
  const o = out(pos, gain);
  const play = () => MELODY.forEach(([f, at]) => { tone(o, f * detune, 1.4, 0.3, "sine", at); tone(o, f * 2 * detune, 0.6, 0.06, "triangle", at); });
  play();
  let k = 0;
  loops.set("caixinha", setInterval(() => { k++; detune *= 0.992; play(); }, MELODY_LEN * 1000));
}

export function stopLoop(name) { const id = loops.get(name); if (id) { clearInterval(id); loops.delete(name); } }
export function stopAllLoops() { for (const k of [...loops.keys()]) stopLoop(k); }
