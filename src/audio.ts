// Sons sintetizados na hora (WebAudio), sem arquivo nenhum.
let ctx: AudioContext | null = null;
let ligado = true;

function ac(): AudioContext | null {
  if (!ligado) return null;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tom(freq: number, dur: number, tipo: OscillatorType = 'sine', vol = 0.12, quando = 0, ate?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + quando;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function ruido(dur: number, vol: number, corte: number) {
  const c = ac();
  if (!c) return;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = corte;
  const g = c.createGain();
  g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination);
  s.start();
}

export const som = {
  ligar(v: boolean) {
    ligado = v;
  },
  destravar() {
    ac();
  },
  arar() {
    ruido(0.18, 0.5, 700);
    tom(140, 0.12, 'triangle', 0.08, 0, 90);
  },
  plantar() {
    tom(520, 0.08, 'sine', 0.1, 0, 760);
    tom(880, 0.06, 'sine', 0.05, 0.05);
  },
  colher() {
    tom(660, 0.12, 'triangle', 0.1);
    tom(990, 0.18, 'triangle', 0.09, 0.07);
    tom(1320, 0.14, 'sine', 0.05, 0.13);
  },
  comprar() {
    tom(784, 0.1, 'square', 0.04);
    tom(1046, 0.2, 'square', 0.04, 0.08);
  },
  nivel() {
    [523, 659, 784, 1046].forEach((f, k) => tom(f, 0.22, 'triangle', 0.1, k * 0.1));
  },
  erro() {
    tom(200, 0.16, 'sawtooth', 0.05, 0, 150);
  },
  clique() {
    tom(1200, 0.04, 'sine', 0.05);
  },
};
