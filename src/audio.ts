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

/** Chuva contínua: ruído filtrado em laço, com o volume indo devagar até a força da chuva. */
let chuva: { g: GainNode; s: AudioBufferSourceNode } | null = null;
let forcaChuva = 0;

function ajustarChuva() {
  const c = ligado ? ctx : null;
  if (!c || forcaChuva <= 0) {
    if (chuva && ctx) {
      chuva.g.gain.setTargetAtTime(0, ctx.currentTime, 0.8);
      const velha = chuva;
      setTimeout(() => velha.s.stop(), 4000);
      chuva = null;
    }
    return;
  }
  if (!chuva) {
    const n = c.sampleRate * 2;
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.4;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(c.destination);
    s.start();
    chuva = { g, s };
  }
  chuva.g.gain.setTargetAtTime(0.05 + forcaChuva * 0.07, c.currentTime, 0.8);
}

export const som = {
  ligar(v: boolean) {
    ligado = v;
    ajustarChuva();
  },
  /** Barulho de chuva (0 para). Só toca depois do primeiro toque na página (destravar). */
  chuva(forca: number) {
    if (forca === forcaChuva) return;
    forcaChuva = forca;
    ajustarChuva();
  },
  trovao() {
    ruido(1.4, 0.35, 220);
  },
  carta() {
    tom(420, 0.09, 'triangle', 0.07, 0, 620);
    tom(940, 0.12, 'sine', 0.05, 0.06);
  },
  destravar() {
    ac();
    if (forcaChuva > 0 && !chuva) ajustarChuva();
  },
  arar() {
    ruido(0.18, 0.5, 700);
    tom(140, 0.12, 'triangle', 0.08, 0, 90);
  },
  plantar() {
    tom(520, 0.08, 'sine', 0.1, 0, 760);
    tom(880, 0.06, 'sine', 0.05, 0.05);
  },
  /** `serie`: quantas colheitas seguidas já vieram antes desta (cada uma sobe meio tom, até uma oitava) */
  colher(serie = 0) {
    const f = 2 ** (Math.min(12, serie) / 12);
    tom(660 * f, 0.12, 'triangle', 0.1);
    tom(990 * f, 0.18, 'triangle', 0.09, 0.07);
    tom(1320 * f, 0.14, 'sine', 0.05, 0.13);
  },
  /** a braçada fechou: um arpejo que sobe mais quanto maior o bônus (%) */
  fecha(pct = 0) {
    const notas = [523, 659, 784, 1046, 1318].slice(0, 2 + Math.min(3, Math.floor(pct / 30)));
    notas.forEach((f, k) => tom(f, 0.16, 'triangle', 0.09, k * 0.07));
    tom(notas[notas.length - 1] * 2, 0.3, 'sine', 0.04, notas.length * 0.07);
  },
  comprar() {
    tom(784, 0.1, 'square', 0.04);
    tom(1046, 0.2, 'square', 0.04, 0.08);
  },
  nivel() {
    [523, 659, 784, 1046].forEach((f, k) => tom(f, 0.22, 'triangle', 0.1, k * 0.1));
  },
  /** grasnido: dois "cró" roucos */
  corvo() {
    tom(520, 0.16, 'sawtooth', 0.06, 0, 360);
    tom(540, 0.2, 'sawtooth', 0.06, 0.2, 340);
    ruido(0.35, 0.12, 1400);
  },
  /** bater de asas indo embora */
  espanta() {
    ruido(0.3, 0.4, 900);
    tom(700, 0.1, 'triangle', 0.07, 0, 1100);
    tom(1100, 0.12, 'triangle', 0.05, 0.08, 1500);
  },
  erro() {
    tom(200, 0.16, 'sawtooth', 0.05, 0, 150);
  },
  clique() {
    tom(1200, 0.04, 'sine', 0.05);
  },
};
