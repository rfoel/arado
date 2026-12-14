// Regras do sítio: puras (sem three.js nem DOM), com o tempo passado de fora. O crescimento é pelo relógio de
// verdade: a planta guarda quando foi plantada e cresce mesmo com o jogo fechado.

export const COLS = 5;
export const ROWS = 5;

export type CropId = 'alface' | 'cenoura' | 'milho' | 'tomate' | 'morango' | 'abobora' | 'girassol' | 'melancia';

export interface Crop {
  id: CropId;
  nome: string;
  /** nível em que a semente libera */
  nivel: number;
  custo: number;
  venda: number;
  xp: number;
  /** segundos até ficar pronta */
  tempo: number;
}

export const CROPS: Crop[] = [
  { id: 'alface', nome: 'Alface', nivel: 1, custo: 10, venda: 16, xp: 1, tempo: 30 },
  { id: 'cenoura', nome: 'Cenoura', nivel: 1, custo: 15, venda: 30, xp: 2, tempo: 2 * 60 },
  { id: 'milho', nome: 'Milho', nivel: 2, custo: 25, venda: 55, xp: 3, tempo: 5 * 60 },
  { id: 'tomate', nome: 'Tomate', nivel: 3, custo: 40, venda: 95, xp: 5, tempo: 15 * 60 },
  { id: 'morango', nome: 'Morango', nivel: 4, custo: 60, venda: 150, xp: 7, tempo: 30 * 60 },
  { id: 'abobora', nome: 'Abóbora', nivel: 5, custo: 80, venda: 220, xp: 10, tempo: 60 * 60 },
  { id: 'girassol', nome: 'Girassol', nivel: 6, custo: 100, venda: 320, xp: 14, tempo: 4 * 3600 },
  { id: 'melancia', nome: 'Melancia', nivel: 8, custo: 150, venda: 520, xp: 20, tempo: 8 * 3600 },
];
export const CROP = Object.fromEntries(CROPS.map((c) => [c.id, c])) as Record<CropId, Crop>;

/** plantado: t = quando foi plantada; b = ms de crescimento ganhos de uma vez (adubo). */
export type Plot = { k: 'mato' } | { k: 'grama' } | { k: 'arado' } | { k: 'plantado'; crop: CropId; t: number; b?: number };

/** Uma chuva: entre ini e fim (ms), tudo cresce `mult` vezes mais rápido. */
export interface Chuva {
  ini: number;
  fim: number;
  mult: number;
}

/** Efeitos de cartas que valem pelas próximas ações (contadores). */
export interface Efeitos {
  /** colheitas que ainda vendem mais caro */
  venda: number;
  /** plantios que ainda saem de graça */
  gratis: number;
  /** colheitas que ainda dão xp em dobro */
  xp: number;
}

/** A feira do dia: 3 cartas sorteadas, as já compradas e quantas vezes trocou. */
export interface Feira {
  dia: string;
  cartas: CartaId[];
  vendidas: boolean[];
  trocas: number;
}

export interface Save {
  v: 1;
  moedas: number;
  xp: number;
  plots: Plot[];
  semente: CropId;
  colheitas: number;
  som: boolean;
  /** última vez que o jogo esteve aberto (para o resumo de quando volta) */
  visto: number;
  /** semente do sorteio da feira (cada sítio tem a sua) */
  sorte: number;
  feira: Feira | null;
  /** cartas compradas e ainda não usadas */
  mao: CartaId[];
  efeitos: Efeitos;
  chuvas: Chuva[];
}

/** canteiros liberados no começo: as duas fileiras da frente, no meio */
export const INICIAIS = [1, 2, 3, 6, 7, 8];
export const MOEDAS_INICIAIS = 80;

export function novoSitio(now: number): Save {
  const plots: Plot[] = Array.from({ length: COLS * ROWS }, (_, i) => (INICIAIS.includes(i) ? { k: 'grama' } : { k: 'mato' }));
  return {
    v: 1,
    moedas: MOEDAS_INICIAIS,
    xp: 0,
    plots,
    semente: 'alface',
    colheitas: 0,
    som: true,
    visto: now,
    sorte: novaSorte(),
    feira: null,
    mao: [],
    efeitos: { venda: 0, gratis: 0, xp: 0 },
    chuvas: [],
  };
}

const novaSorte = () => Math.floor(Math.random() * 2 ** 31);

/** Confere um save vindo do localStorage; volta null se não der para usar. */
export function validar(x: unknown): Save | null {
  const s = x as Save;
  if (!s || s.v !== 1 || !Array.isArray(s.plots) || s.plots.length !== COLS * ROWS) return null;
  if (typeof s.moedas !== 'number' || typeof s.xp !== 'number') return null;
  for (const p of s.plots) {
    if (!p || !['mato', 'grama', 'arado', 'plantado'].includes(p.k)) return null;
    if (p.k === 'plantado' && (!CROP[p.crop] || typeof p.t !== 'number' || (p.b !== undefined && typeof p.b !== 'number'))) return null;
  }
  if (!CROP[s.semente]) s.semente = 'alface';
  s.colheitas ??= 0;
  s.som ??= true;
  s.visto ??= Date.now();
  // campos que chegaram com a feira (saves antigos não têm)
  if (typeof s.sorte !== 'number') s.sorte = novaSorte();
  const f = s.feira;
  if (f && (typeof f.dia !== 'string' || !Array.isArray(f.cartas) || !f.cartas.every((c) => CARTA[c]) || !Array.isArray(f.vendidas))) s.feira = null;
  s.feira ??= null;
  s.mao = Array.isArray(s.mao) ? s.mao.filter((c) => CARTA[c]).slice(0, MAO_MAX) : [];
  const e = (s.efeitos ?? {}) as Partial<Efeitos>;
  const n = (x: unknown) => (typeof x === 'number' && x > 0 ? Math.floor(x) : 0);
  s.efeitos = { venda: n(e.venda), gratis: n(e.gratis), xp: n(e.xp) };
  s.chuvas = Array.isArray(s.chuvas) ? s.chuvas.filter((c) => c && typeof c.ini === 'number' && typeof c.fim === 'number' && typeof c.mult === 'number' && c.mult >= 1 && c.mult <= 4).slice(-20) : [];
  return s;
}

// ---------- conta (o sítio guardado na nuvem) ----------

/** Sítio em que ninguém mexeu ainda. */
export function intocado(s: Save): boolean {
  return s.xp === 0 && s.colheitas === 0 && s.moedas === MOEDAS_INICIAIS;
}

/**
 * Ao entrar na conta: fica o sítio deste aparelho ou o da nuvem? O intocado perde; senão o mais adiantado (xp só
 * cresce) e, no empate, o mexido por último.
 */
export function escolherAoEntrar(local: Save, nuvem: Save | null): 'local' | 'nuvem' {
  if (!nuvem) return 'local';
  if (intocado(local)) return 'nuvem';
  if (intocado(nuvem)) return 'local';
  if (nuvem.xp !== local.xp) return nuvem.xp > local.xp ? 'nuvem' : 'local';
  return nuvem.visto > local.visto ? 'nuvem' : 'local';
}

// ---------- nível ----------

/** xp para ir do nível n para o n+1 */
export function xpDoNivel(n: number): number {
  return Math.round(8 * Math.pow(n, 1.6));
}

export function nivelDe(xp: number): { nivel: number; atual: number; precisa: number } {
  let nivel = 1;
  let resto = xp;
  while (resto >= xpDoNivel(nivel)) {
    resto -= xpDoNivel(nivel);
    nivel++;
  }
  return { nivel, atual: resto, precisa: xpDoNivel(nivel) };
}

// ---------- crescimento ----------

// A chuva acelera: o tempo que conta para a planta é o tempo de relógio mais o pedaço que passou na chuva vezes
// (mult - 1). As funções recebem as chuvas do save (sem elas, é só o relógio).

/** ms de crescimento da planta até `now`, com as chuvas. */
export function crescido(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  let ms = now - p.t + (p.b ?? 0);
  for (const c of chuvas) {
    const dentro = Math.min(c.fim, now) - Math.max(c.ini, p.t);
    if (dentro > 0) ms += dentro * (c.mult - 1);
  }
  return ms;
}

/** 0 broto, 1 pequena, 2 crescendo, 3 pronta */
export function estagio(p: Plot, now: number, chuvas: Chuva[] = []): 0 | 1 | 2 | 3 {
  if (p.k !== 'plantado') return 0;
  const f = crescido(p, now, chuvas) / 1000 / CROP[p.crop].tempo;
  return f >= 1 ? 3 : f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
}

export function pronta(p: Plot, now: number, chuvas: Chuva[] = []): boolean {
  return p.k === 'plantado' && estagio(p, now, chuvas) === 3;
}

/** segundos de relógio que faltam para ficar pronta (contando a chuva que ainda vai cair) */
export function falta(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  let resta = CROP[p.crop].tempo * 1000 - crescido(p, now, chuvas);
  if (resta <= 0) return 0;
  let t = now;
  let relogio = 0;
  for (const c of [...chuvas].filter((c) => c.fim > now).sort((a, b) => a.ini - b.ini)) {
    const ini = Math.max(c.ini, t);
    // até a chuva começar, cresce no normal
    if (ini - t >= resta) break;
    relogio += ini - t;
    resta -= ini - t;
    const durante = (c.fim - ini) * c.mult;
    if (durante >= resta) return Math.ceil((relogio + resta / c.mult) / 1000);
    relogio += c.fim - ini;
    resta -= durante;
    t = c.fim;
  }
  return Math.ceil((relogio + resta) / 1000);
}

export function progresso(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  return Math.min(1, crescido(p, now, chuvas) / 1000 / CROP[p.crop].tempo);
}

/** A chuva de agora (se estiver chovendo). */
export function chovendo(s: Save, now: number): Chuva | null {
  return s.chuvas.find((c) => c.ini <= now && now < c.fim) ?? null;
}

/** Joga fora as chuvas que já não mexem em nenhuma planta. */
export function limparChuvas(s: Save, now: number) {
  const plantas = s.plots.filter((p) => p.k === 'plantado').map((p) => (p as { t: number }).t);
  const maisVelha = plantas.length ? Math.min(...plantas) : now;
  s.chuvas = s.chuvas.filter((c) => c.fim > maisVelha || c.fim > now);
}

// ---------- terreno ----------

export function liberados(s: Save): number {
  return s.plots.filter((p) => p.k !== 'mato').length;
}

/** preço para limpar o próximo canteiro; sobe a cada um */
export function precoTerreno(s: Save): number {
  const n = liberados(s) - INICIAIS.length;
  return Math.round((30 * Math.pow(1.35, n)) / 5) * 5;
}

// ---------- ações ----------

export type Acao = 'arar' | 'plantar' | 'colher' | 'limpar' | 'esperar';

export function acaoPara(s: Save, i: number, now: number): Acao {
  const p = s.plots[i];
  switch (p.k) {
    case 'mato':
      return 'limpar';
    case 'grama':
      return 'arar';
    case 'arado':
      return 'plantar';
    case 'plantado':
      return pronta(p, now, s.chuvas) ? 'colher' : 'esperar';
  }
}

export type Resultado = { ok: true; moedas: number; xp: number } | { ok: false; motivo: string };

const ok = (moedas = 0, xp = 0): Resultado => ({ ok: true, moedas, xp });
const nao = (motivo: string): Resultado => ({ ok: false, motivo });

export function arar(s: Save, i: number): Resultado {
  if (s.plots[i]?.k !== 'grama') return nao('Esse canteiro não dá para arar agora.');
  s.plots[i] = { k: 'arado' };
  s.xp += 1;
  return ok(0, 1);
}

/** quanto custa plantar agora (o saco de sementes deixa de graça) */
export const custoPlantio = (s: Save, id: CropId) => (s.efeitos.gratis > 0 ? 0 : CROP[id].custo);

export function plantar(s: Save, i: number, id: CropId, now: number): Resultado {
  const c = CROP[id];
  if (s.plots[i]?.k !== 'arado') return nao('Are o canteiro antes de plantar.');
  if (nivelDe(s.xp).nivel < c.nivel) return nao(`${c.nome} libera no nível ${c.nivel}.`);
  const custo = custoPlantio(s, id);
  if (s.moedas < custo) return nao(`Faltam ${custo - s.moedas} moedas para ${c.nome.toLowerCase()}.`);
  if (custo === 0) s.efeitos.gratis--;
  s.moedas -= custo;
  s.plots[i] = { k: 'plantado', crop: id, t: now };
  return ok(-custo, 0);
}

export function colher(s: Save, i: number, now: number): Resultado {
  const p = s.plots[i];
  if (!p || p.k !== 'plantado' || !pronta(p, now, s.chuvas)) return nao('Ainda não está pronta.');
  const c = CROP[p.crop];
  let venda = c.venda;
  let xp = c.xp;
  if (s.efeitos.venda > 0) {
    s.efeitos.venda--;
    venda = Math.round(venda * VENDA_EXTRA);
  }
  if (s.efeitos.xp > 0) {
    s.efeitos.xp--;
    xp *= 2;
  }
  s.plots[i] = { k: 'grama' };
  s.moedas += venda;
  s.xp += xp;
  s.colheitas++;
  limparChuvas(s, now);
  return ok(venda, xp);
}

export function limpar(s: Save, i: number): Resultado {
  if (s.plots[i]?.k !== 'mato') return nao('Esse terreno já está limpo.');
  const preco = precoTerreno(s);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas.`);
  s.moedas -= preco;
  s.plots[i] = { k: 'grama' };
  return ok(-preco, 0);
}

/** sementes que liberam exatamente neste nível */
export function liberaNoNivel(n: number): Crop[] {
  return CROPS.filter((c) => c.nivel === n);
}

export function fmtTempo(seg: number): string {
  if (seg < 60) return `${seg} s`;
  if (seg < 3600) {
    const m = Math.floor(seg / 60);
    const s = seg % 60;
    return s && m < 10 ? `${m} min ${s} s` : `${Math.ceil(seg / 60)} min`;
  }
  const h = Math.floor(seg / 3600);
  const m = Math.ceil((seg % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

// ---------- dia do jogo (o sol) ----------

/** Um dia do jogo (sol nasce, se põe, noite) dura isso de relógio. Só enfeite: não mexe no crescimento. */
export const DIA_DO_JOGO = 12 * 60_000;

/** Hora do dia do jogo, de 0 a 1: 0 meia-noite, 0,25 nascer do sol, 0,5 meio-dia, 0,75 pôr do sol. */
export function horaDoJogo(now: number): number {
  return (((now / DIA_DO_JOGO + 0.3) % 1) + 1) % 1;
}

// ---------- cartas e a feira ----------

export type CartaId = 'chuva' | 'temporal' | 'adubo' | 'sementes' | 'feira-boa' | 'arco-iris';
export type Raridade = 'comum' | 'boa' | 'rara';

export interface Carta {
  id: CartaId;
  nome: string;
  texto: string;
  preco: number;
  raridade: Raridade;
  /** nível em que a carta começa a aparecer na feira */
  nivel: number;
  /** precisa escolher um canteiro para usar */
  alvo?: boolean;
}

export const CHUVA_MIN = 3;
export const TEMPORAL_MIN = 10;
export const ADUBO_MIN = 30;
export const VENDA_EXTRA = 1.5;
export const MAO_MAX = 6;

export const CARTAS: Carta[] = [
  { id: 'chuva', nome: 'Chuva', texto: `${CHUVA_MIN} minutos de chuva: tudo cresce 2x mais rápido.`, preco: 40, raridade: 'comum', nivel: 1 },
  { id: 'sementes', nome: 'Saco de sementes', texto: 'Os próximos 5 plantios saem de graça.', preco: 45, raridade: 'comum', nivel: 1 },
  { id: 'adubo', nome: 'Adubo', texto: `Um canteiro cresce ${ADUBO_MIN} minutos na hora.`, preco: 35, raridade: 'comum', nivel: 1, alvo: true },
  { id: 'feira-boa', nome: 'Dia de feira', texto: 'As próximas 5 colheitas vendem 50% mais caro.', preco: 70, raridade: 'boa', nivel: 2 },
  { id: 'temporal', nome: 'Temporal', texto: `${TEMPORAL_MIN} minutos de chuva forte: tudo cresce 3x mais rápido.`, preco: 140, raridade: 'boa', nivel: 4 },
  { id: 'arco-iris', nome: 'Arco-íris', texto: 'As próximas 5 colheitas dão xp em dobro.', preco: 90, raridade: 'rara', nivel: 3 },
];
export const CARTA = Object.fromEntries(CARTAS.map((c) => [c.id, c])) as Record<CartaId, Carta>;

const PESO: Record<Raridade, number> = { comum: 60, boa: 30, rara: 10 };

/** Sorteio com semente (mulberry32): a mesma feira para o mesmo sítio no mesmo dia. */
function sorteador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hashTexto = (txt: string) => [...txt].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);

/** Chave do dia no fuso de quem joga (a feira troca à meia-noite). */
export function chaveDoDia(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** As 3 cartas da feira: sorteadas pela raridade, entre as do nível, sem repetir. */
export function sortearFeira(sorte: number, dia: string, trocas: number, nivel: number): CartaId[] {
  const rnd = sorteador(sorte ^ hashTexto(`${dia}#${trocas}`));
  const pool = CARTAS.filter((c) => c.nivel <= nivel);
  const out: CartaId[] = [];
  while (out.length < 3 && out.length < pool.length) {
    const livres = pool.filter((c) => !out.includes(c.id));
    const total = livres.reduce((a, c) => a + PESO[c.raridade], 0);
    let x = rnd() * total;
    const c = livres.find((c) => (x -= PESO[c.raridade]) < 0) ?? livres[livres.length - 1];
    out.push(c.id);
  }
  return out;
}

/** A feira de hoje (monta uma nova quando o dia virou). */
export function feiraDeHoje(s: Save, dia: string): Feira {
  if (!s.feira || s.feira.dia !== dia) {
    const cartas = sortearFeira(s.sorte, dia, 0, nivelDe(s.xp).nivel);
    s.feira = { dia, cartas, vendidas: cartas.map(() => false), trocas: 0 };
  }
  return s.feira;
}

/** Preço para trocar as cartas da feira (dobra a cada troca no mesmo dia). */
export const precoTroca = (f: Feira) => 15 * 2 ** f.trocas;

export function trocarFeira(s: Save, dia: string): Resultado {
  const f = feiraDeHoje(s, dia);
  const preco = precoTroca(f);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para trocar.`);
  s.moedas -= preco;
  f.trocas++;
  f.cartas = sortearFeira(s.sorte, dia, f.trocas, nivelDe(s.xp).nivel);
  f.vendidas = f.cartas.map(() => false);
  return ok(-preco, 0);
}

export function comprarCarta(s: Save, dia: string, k: number): Resultado {
  const f = feiraDeHoje(s, dia);
  const id = f.cartas[k];
  if (!id || f.vendidas[k]) return nao('Essa carta já foi vendida.');
  const c = CARTA[id];
  if (s.mao.length >= MAO_MAX) return nao(`Sua mão já tem ${MAO_MAX} cartas. Use alguma antes.`);
  if (s.moedas < c.preco) return nao(`Faltam ${c.preco - s.moedas} moedas para ${c.nome.toLowerCase()}.`);
  s.moedas -= c.preco;
  f.vendidas[k] = true;
  s.mao.push(id);
  return ok(-c.preco, 0);
}

/** Usa a carta da posição k da mão. `alvo`: o canteiro, para as cartas que pedem um. */
export function usarCarta(s: Save, k: number, now: number, alvo = -1): Resultado {
  const id = s.mao[k];
  if (!id) return nao('Essa carta não está na sua mão.');
  switch (id) {
    case 'chuva':
    case 'temporal': {
      const min = id === 'chuva' ? CHUVA_MIN : TEMPORAL_MIN;
      const mult = id === 'chuva' ? 2 : 3;
      if (chovendo(s, now)) return nao('Já está chovendo. Espere a chuva passar.');
      s.chuvas.push({ ini: now, fim: now + min * 60_000, mult });
      break;
    }
    case 'adubo': {
      const p = s.plots[alvo];
      if (!p || p.k !== 'plantado') return nao('Escolha um canteiro plantado.');
      if (pronta(p, now, s.chuvas)) return nao('Esse já está pronto para colher.');
      p.b = (p.b ?? 0) + ADUBO_MIN * 60_000;
      break;
    }
    case 'sementes':
      s.efeitos.gratis += 5;
      break;
    case 'feira-boa':
      s.efeitos.venda += 5;
      break;
    case 'arco-iris':
      s.efeitos.xp += 5;
      break;
  }
  s.mao.splice(k, 1);
  return ok(0, 0);
}
