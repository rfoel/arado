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

export type Plot = { k: 'mato' } | { k: 'grama' } | { k: 'arado' } | { k: 'plantado'; crop: CropId; t: number };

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
}

/** canteiros liberados no começo: as duas fileiras da frente, no meio */
export const INICIAIS = [1, 2, 3, 6, 7, 8];
export const MOEDAS_INICIAIS = 80;

export function novoSitio(now: number): Save {
  const plots: Plot[] = Array.from({ length: COLS * ROWS }, (_, i) => (INICIAIS.includes(i) ? { k: 'grama' } : { k: 'mato' }));
  return { v: 1, moedas: MOEDAS_INICIAIS, xp: 0, plots, semente: 'alface', colheitas: 0, som: true, visto: now };
}

/** Confere um save vindo do localStorage; volta null se não der para usar. */
export function validar(x: unknown): Save | null {
  const s = x as Save;
  if (!s || s.v !== 1 || !Array.isArray(s.plots) || s.plots.length !== COLS * ROWS) return null;
  if (typeof s.moedas !== 'number' || typeof s.xp !== 'number') return null;
  for (const p of s.plots) {
    if (!p || !['mato', 'grama', 'arado', 'plantado'].includes(p.k)) return null;
    if (p.k === 'plantado' && (!CROP[p.crop] || typeof p.t !== 'number')) return null;
  }
  if (!CROP[s.semente]) s.semente = 'alface';
  s.colheitas ??= 0;
  s.som ??= true;
  s.visto ??= Date.now();
  return s;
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

/** 0 broto, 1 pequena, 2 crescendo, 3 pronta */
export function estagio(p: Plot, now: number): 0 | 1 | 2 | 3 {
  if (p.k !== 'plantado') return 0;
  const f = (now - p.t) / 1000 / CROP[p.crop].tempo;
  return f >= 1 ? 3 : f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
}

export function pronta(p: Plot, now: number): boolean {
  return p.k === 'plantado' && estagio(p, now) === 3;
}

/** segundos que faltam para ficar pronta */
export function falta(p: Plot, now: number): number {
  if (p.k !== 'plantado') return 0;
  return Math.max(0, Math.ceil(CROP[p.crop].tempo - (now - p.t) / 1000));
}

export function progresso(p: Plot, now: number): number {
  if (p.k !== 'plantado') return 0;
  return Math.min(1, (now - p.t) / 1000 / CROP[p.crop].tempo);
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
      return pronta(p, now) ? 'colher' : 'esperar';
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

export function plantar(s: Save, i: number, id: CropId, now: number): Resultado {
  const c = CROP[id];
  if (s.plots[i]?.k !== 'arado') return nao('Are o canteiro antes de plantar.');
  if (nivelDe(s.xp).nivel < c.nivel) return nao(`${c.nome} libera no nível ${c.nivel}.`);
  if (s.moedas < c.custo) return nao(`Faltam ${c.custo - s.moedas} moedas para ${c.nome.toLowerCase()}.`);
  s.moedas -= c.custo;
  s.plots[i] = { k: 'plantado', crop: id, t: now };
  return ok(-c.custo, 0);
}

export function colher(s: Save, i: number, now: number): Resultado {
  const p = s.plots[i];
  if (!p || p.k !== 'plantado' || !pronta(p, now)) return nao('Ainda não está pronta.');
  const c = CROP[p.crop];
  s.plots[i] = { k: 'grama' };
  s.moedas += c.venda;
  s.xp += c.xp;
  s.colheitas++;
  return ok(c.venda, c.xp);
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
