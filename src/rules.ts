// Regras do sítio: puras (sem three.js nem DOM), com o tempo passado de fora. O crescimento é pelo relógio de
// verdade: a planta guarda quando foi plantada e cresce mesmo com o jogo fechado.

export const COLS = 5;
export const ROWS = 5;

export type CropId =
  | 'alface'
  | 'cenoura'
  | 'rabanete'
  | 'milho'
  | 'feijao'
  | 'tomate'
  | 'morango'
  | 'trigo'
  | 'abobora'
  | 'girassol'
  | 'pimenta'
  | 'melancia'
  | 'abacaxi'
  | 'uva'
  | 'cana'
  | 'mandioca'
  | 'cafe'
  | 'algodao';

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
  /** o jeito dela com as vizinhas (vizinhança, ver bonusDe e plantar) */
  dom: string;
  /** em minúsculas, para contar: "1 alface", "3 alfaces" */
  um: string;
  varios: string;
  /** gênero, para "no milho" / "na alface" */
  g: 'o' | 'a';
}

// Na ordem em que liberam (é a ordem da bandeja de sementes). Quanto mais demorada, menos rende por segundo e mais
// rende por toque. Rabanete, feijão, trigo, pimenta, abacaxi e uva chegaram em 2026-12-14 (pedido do Rafael: "mais
// sementes diferentes"); cada uma tem um jeito próprio (`dom`), feito em bonusDe, chanceDourada e chanceSemente.
export const CROPS: Crop[] = [
  { id: 'alface', nome: 'Alface', nivel: 1, custo: 10, venda: 16, xp: 1, tempo: 15, dom: 'Cada alface vizinha dá +1 xp na colheita.', um: 'alface', varios: 'alfaces', g: 'a' },
  { id: 'cenoura', nome: 'Cenoura', nivel: 1, custo: 15, venda: 30, xp: 2, tempo: 45, dom: 'Solta a terra: quem é plantado do lado cresce 10% mais rápido.', um: 'cenoura', varios: 'cenouras', g: 'a' },
  { id: 'rabanete', nome: 'Rabanete', nivel: 2, custo: 12, venda: 24, xp: 1, tempo: 30, dom: 'Gosta de companhia: vende 10% a mais para cada vizinha diferente dele.', um: 'rabanete', varios: 'rabanetes', g: 'o' },
  { id: 'milho', nome: 'Milho', nivel: 2, custo: 25, venda: 55, xp: 3, tempo: 2 * 60, dom: 'Alto e cheiroso: as vizinhas não pegam praga.', um: 'espiga de milho', varios: 'espigas de milho', g: 'o' },
  { id: 'feijao', nome: 'Feijão', nivel: 3, custo: 20, venda: 42, xp: 2, tempo: 75, dom: 'Dá semente fácil: uma em cada quatro colheitas se planta de novo sozinha.', um: 'pé de feijão', varios: 'pés de feijão', g: 'o' },
  // 2026-12-15, as de voltar depois (plantar antes de sair; ver CULTURA_LONGA): rendem menos por segundo e bem mais por toque
  { id: 'mandioca', nome: 'Mandioca', nivel: 3, custo: 50, venda: 260, xp: 10, tempo: 8 * 3600, dom: 'Raiz valente: a praga não pega e a geada não para o crescimento. Boa para plantar antes de dormir.', um: 'pé de mandioca', varios: 'pés de mandioca', g: 'a' },
  { id: 'tomate', nome: 'Tomate', nivel: 3, custo: 40, venda: 95, xp: 5, tempo: 4 * 60, dom: 'Vende 30% a mais com milho do lado.', um: 'tomate', varios: 'tomates', g: 'o' },
  { id: 'morango', nome: 'Morango', nivel: 4, custo: 60, venda: 150, xp: 7, tempo: 8 * 60, dom: 'Atrai sorte: as vizinhas têm o dobro de chance de sair gigante.', um: 'morango', varios: 'morangos', g: 'o' },
  { id: 'trigo', nome: 'Trigo', nivel: 5, custo: 50, venda: 125, xp: 6, tempo: 6 * 60, dom: 'Ouro da roça: três vezes mais chance de colheita dourada.', um: 'feixe de trigo', varios: 'feixes de trigo', g: 'o' },
  { id: 'abobora', nome: 'Abóbora', nivel: 5, custo: 80, venda: 220, xp: 10, tempo: 15 * 60, dom: 'Gosta de espaço: vende o dobro se não tiver nada plantado colado.', um: 'abóbora', varios: 'abóboras', g: 'a' },
  { id: 'girassol', nome: 'Girassol', nivel: 6, custo: 100, venda: 320, xp: 14, tempo: 45 * 60, dom: 'Chama as abelhas: as vizinhas vendem 25% a mais.', um: 'girassol', varios: 'girassóis', g: 'o' },
  { id: 'cafe', nome: 'Café', nivel: 6, custo: 120, venda: 520, xp: 20, tempo: 12 * 3600, dom: 'Café da manhã: colhido entre 5h e 11h, no seu relógio, vende o dobro.', um: 'saca de café', varios: 'sacas de café', g: 'o' },
  { id: 'pimenta', nome: 'Pimenta', nivel: 7, custo: 90, venda: 270, xp: 12, tempo: 25 * 60, dom: 'Quanto mais fica no pé depois de pronta, mais arde: +10% a cada 5 minutos, até +50%.', um: 'pimenta', varios: 'pimentas', g: 'a' },
  { id: 'melancia', nome: 'Melancia', nivel: 8, custo: 150, venda: 520, xp: 20, tempo: 2 * 3600, dom: 'Vende 30% a mais se pegou chuva enquanto crescia.', um: 'melancia', varios: 'melancias', g: 'a' },
  { id: 'abacaxi', nome: 'Abacaxi', nivel: 9, custo: 130, venda: 420, xp: 17, tempo: 75 * 60, dom: 'Gosta de sol: vende 30% a mais se não pegou chuva enquanto crescia.', um: 'abacaxi', varios: 'abacaxis', g: 'o' },
  { id: 'algodao', nome: 'Algodão', nivel: 9, custo: 220, venda: 1100, xp: 40, tempo: 24 * 3600, dom: 'Capulho aberto: colhido até 2 horas depois de pronto, vende o dobro. Plante e volte na mesma hora amanhã.', um: 'capulho de algodão', varios: 'capulhos de algodão', g: 'o' },
  { id: 'uva', nome: 'Uva', nivel: 10, custo: 200, venda: 760, xp: 28, tempo: 4 * 3600, dom: 'Sobe na cerca: vende 25% a mais nos canteiros da beirada da horta.', um: 'cacho de uva', varios: 'cachos de uva', g: 'a' },
  // 2026-12-15, com o engenho (o Rafael chegou ao nível 20 sem nada para liberar): a única que não se replanta
  { id: 'cana', nome: 'Cana', nivel: 12, custo: 300, venda: 300, xp: 14, tempo: 60 * 60, dom: 'Rebrota do toco: depois de cortada, cresce de novo sozinha no mesmo canteiro.', um: 'feixe de cana', varios: 'feixes de cana', g: 'a' },
];
/** "1 alface", "3 alfaces", "2 espigas de milho" */
export const quantas = (id: CropId, n: number) => `${n} ${n === 1 ? CROP[id].um : CROP[id].varios}`;

export const CROP = Object.fromEntries(CROPS.map((c) => [c.id, c])) as Record<CropId, Crop>;
/** A partir daqui (s) a cultura é de plantar e sair: fica fora dos pedidos de uma hora e das tarefas do dia. */
export const CULTURA_LONGA = 6 * 3600;
const curta = (c: Crop) => c.tempo < CULTURA_LONGA;
/** O café vende o dobro se colhido nessas horas (relógio de quem joga). */
export const CAFE_MANHA: [number, number] = [5, 11];
/** O algodão vende o dobro se colhido até esse tempo (ms) depois de pronto. */
export const ALGODAO_JANELA = 2 * 3600_000;

/**
 * plantado: t = quando foi plantada; b = ms de crescimento ganhos (adubo, vizinhas) ou perdidos (praga) de uma vez;
 * praga = desde quando está com praga (não cresce); pe = a praga dela já passou para uma vizinha (ou veio de uma);
 * morta = a praga matou (fica no canteiro, seca, até ser arrancada).
 */
export type Plot =
  | { k: 'mato' }
  | { k: 'grama' }
  | { k: 'arado' }
  | { k: 'plantado'; crop: CropId; t: number; b?: number; praga?: number; pe?: 1; morta?: 1; /** velocidade (regador), 1 se não tem */ v?: number };
type Plantado = Extract<Plot, { k: 'plantado' }>;

/** Uma chuva: entre ini e fim (ms), tudo cresce `mult` vezes mais rápido. A geada é uma "chuva" de mult 0 (nada cresce). */
export interface Chuva {
  ini: number;
  fim: number;
  mult: number;
  geada?: 1;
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
  /** o quadro de pedidos (troca a cada RODADA) */
  pedidos: Quadro | null;
  /** última janela de eventos já sorteada (praga, geada, visita) */
  ev: number;
  /** viajante parado na porteira, com uma carta para vender */
  visita: Visita | null;
  /** a estação desta semana, com a meta */
  est: Estacao | null;
  /** relíquias para escolher (meta da estação cumprida), ou null */
  escolha: RelId[] | null;
  /** relíquias (ferramentas permanentes) */
  rel: RelId[];
  /** dias seguidos jogando; f = o dia que a folga da semana cobriu (um dia perdido por semana não quebra) */
  seq: { dia: string; n: number; f?: string } | null;
  /** almanaque: por cultura, [colhidas, gigantes, douradas] */
  col: Partial<Record<CropId, [number, number, number]>>;
  /** coisas que já aconteceram uma vez (para o almanaque): 'praga', 'geada', 'visita', 'gigante', 'dourada', 'corvo' */
  vistos: string[];
  /** o que está guardado no celeiro: colheitas, ovos e laranjas */
  estoque: Estoque;
  /** quantas ampliações do celeiro já comprou */
  celeiro: number;
  /** desde quando as galinhas estão botando no ninho (ms) */
  ninho: number;
  /** ovos que já estavam no ninho em `ninho` (com fração: o que está vindo) */
  ovosP: number;
  /** quantas galinhas */
  galinhas: number;
  /** já construiu o galinheiro (0 ou 1) */
  galinheiro: number;
  /** quando cada laranjeira começou a dar fruta de novo (ms) */
  arvores: number[];
  /** os fogões da cozinha */
  fogao: (Panela | null)[];
  /** nível de cada melhoria comprada */
  melhorias: Partial<Record<MelhoriaId, number>>;
  /** curral e apiário: quantos bichos, desde quando produzem (ms) e o que já estava pronto em `t` (com fração) */
  criacao: Partial<Record<CriacaoId, { n: number; t: number; p: number }>>;
  /** o guia do começo: em qual objetivo de OBJETIVOS está (k) e quanto já fez dele (p) */
  guia: { k: number; p: number };
  /** as tarefas de hoje (só depois do guia) */
  dia: TarefasDoDia | null;
  /** plantas cobertas com palha: a geada de `ini` a `fim` não pega (fica até a geada acabar, para a tela mostrar) */
  coberta?: { ini: number; fim: number } | null;
  /** diário da roça: o que aconteceu com as plantas (os últimos DIARIO_MAX), do mais antigo ao mais novo */
  diario?: Registro[];
  /** até que nível o prêmio de nível já foi recebido (só do NIVEL_PREMIO em diante tem prêmio) */
  niv: number;
  /** moinho e engenho: um lugar por vaga (null: parada); sem a chave, não foi construído */
  fabrica: Partial<Record<FabricaId, (Lote | null)[]>>;
  /** a encomenda grande do vizinho */
  enc: Encomenda | null;
  /** enfeites comprados */
  enf: EnfeiteId[];
  /** a exposição desta semana: o melhor peso levado */
  expo: Expo | null;
  /** presente que chegou enquanto a pessoa estava fora, esperando o toque (presenteDaVolta) */
  pres?: Presente | null;
  /** a braçada: livro de jogadas, recordes e a prenda do dia */
  jog: Jogadas;
}

/**
 * Uma linha do diário da roça (2026-12-15, o Rafael: "minhas plantações estão sumindo sem razão aparente"): tudo o
 * que tira ou ameaça planta fica anotado com a hora, para a tela poder dizer o que foi.
 */
export interface Registro {
  t: number;
  k: 'corvo' | 'praga' | 'espalhou' | 'morreu' | 'joaninha' | 'geada' | 'cobriu';
  crop?: CropId;
}
export const DIARIO_MAX = 14;
const REGISTROS: Registro['k'][] = ['corvo', 'praga', 'espalhou', 'morreu', 'joaninha', 'geada', 'cobriu'];
/** registros em que se perdeu uma planta */
export const perdeu = (r: Registro) => r.k === 'corvo' || r.k === 'morreu';
function anotar(s: Save, r: Registro) {
  s.diario = [...(s.diario ?? []), r].sort((a, b) => a.t - b.t).slice(-DIARIO_MAX);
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
    pedidos: null,
    ev: Math.floor(now / JANELA_EV),
    visita: null,
    est: null,
    escolha: null,
    rel: [],
    seq: null,
    col: {},
    vistos: [],
    estoque: {},
    celeiro: 0,
    ninho: now,
    ovosP: 0,
    galinhas: GALINHAS_INICIAIS,
    galinheiro: 0,
    arvores: ARVORES.map(() => now - FRUTA_TEMPO),
    fogao: [null],
    melhorias: {},
    criacao: {},
    guia: { k: 0, p: 0 },
    dia: null,
    coberta: null,
    diario: [],
    niv: 1,
    fabrica: {},
    enc: null,
    enf: [],
    expo: null,
    jog: jogadasNovas(),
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
    if (p.k === 'plantado' && p.praga !== undefined && typeof p.praga !== 'number') delete p.praga;
    if (p.k === 'plantado' && p.morta !== undefined && (p.morta !== 1 || p.praga === undefined)) delete p.morta;
    if (p.k === 'plantado' && p.v !== undefined && !(typeof p.v === 'number' && p.v > 1 && p.v <= 2)) delete p.v;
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
  // campos que chegaram com vizinhança, pedidos, eventos e estações (saves antigos não têm)
  s.rel = Array.isArray(s.rel) ? [...new Set(s.rel.filter((r) => REL[r]))] : [];
  s.mao = Array.isArray(s.mao) ? s.mao.filter((c) => CARTA[c]).slice(0, maoMax(s)) : [];
  const e = (s.efeitos ?? {}) as Partial<Efeitos>;
  const n = (x: unknown) => (typeof x === 'number' && x > 0 ? Math.floor(x) : 0);
  s.efeitos = { venda: n(e.venda), gratis: n(e.gratis), xp: n(e.xp) };
  s.chuvas = Array.isArray(s.chuvas)
    ? s.chuvas.filter((c) => c && typeof c.ini === 'number' && typeof c.fim === 'number' && typeof c.mult === 'number' && (c.geada ? c.mult === 0 : c.mult >= 1 && c.mult <= 4)).slice(-20)
    : [];
  // estoque: antes só ovos e laranjas; agora guarda colheitas também
  const est0 = (s.estoque ?? {}) as Record<string, unknown>;
  s.estoque = {};
  for (const [k, x] of Object.entries(est0)) if ((CROP[k as CropId] || ITEM[k as ItemId]) && n(x)) s.estoque[k as Guardado] = n(x);
  s.celeiro = Math.min(PRECO_CELEIRO.length, n(s.celeiro));
  const q = s.pedidos;
  if (!q || typeof q.rodada !== 'number' || !Array.isArray(q.lista) || !q.lista.every(pedidoOk)) {
    // pedidos de antes do estoque: o que já tinha sido entregue volta para o celeiro
    for (const p of (q?.lista ?? []) as (Pedido & { feito?: unknown })[]) {
      if (!p || p.fim || !Array.isArray(p.feito) || !Array.isArray(p.itens)) continue;
      p.itens.forEach((it, j) => {
        if (Array.isArray(it) && CROP[it[0]]) guardarSemLimite(s, it[0], n((p.feito as unknown[])[j]));
      });
    }
    s.pedidos = null;
  }
  s.ev = typeof s.ev === 'number' ? s.ev : Math.floor(Date.now() / JANELA_EV);
  const v = s.visita;
  if (!v || !CARTA[v.carta] || typeof v.preco !== 'number' || typeof v.fim !== 'number') s.visita = null;
  const est = s.est;
  if (!est || typeof est.id !== 'number' || !est.meta || !TIPOS_META.includes(est.meta.tipo) || typeof est.meta.alvo !== 'number' || typeof est.prog !== 'number') s.est = null;
  s.escolha = Array.isArray(s.escolha) && s.escolha.length && s.escolha.every((r) => REL[r]) ? s.escolha : null;
  s.seq = s.seq && typeof s.seq.dia === 'string' && typeof s.seq.n === 'number' ? { dia: s.seq.dia, n: s.seq.n, ...(typeof s.seq.f === 'string' ? { f: s.seq.f } : {}) } : null;
  const col: Save['col'] = {};
  if (s.col && typeof s.col === 'object') for (const [k, x] of Object.entries(s.col)) if (CROP[k as CropId] && Array.isArray(x) && x.length === 3 && x.every((y) => typeof y === 'number')) col[k as CropId] = x;
  s.col = col;
  s.vistos = Array.isArray(s.vistos) ? s.vistos.filter((x) => typeof x === 'string').slice(0, 30) : [];
  // campos que chegaram com o ninho, as laranjeiras e a cozinha
  if (typeof s.ninho !== 'number') s.ninho = Date.now();
  // galinheiro: saves de antes têm as 4 galinhas e nada no ninho além do relógio
  s.galinheiro = s.galinheiro === 1 ? 1 : 0;
  s.galinhas = Math.min(s.galinheiro ? GALINHAS_MAX : GALINHAS_INICIAIS, Math.max(GALINHAS_INICIAIS, n(s.galinhas)));
  s.ovosP = typeof s.ovosP === 'number' && s.ovosP >= 0 ? s.ovosP : 0;
  s.arvores = ARVORES.map((_, k) => (Array.isArray(s.arvores) && typeof s.arvores[k] === 'number' ? s.arvores[k] : Date.now() - FRUTA_TEMPO));
  // quantos fogões tem (saves de antes da compra de fogão vieram com 2 e ficam com 2)
  const fogoes = Array.isArray(s.fogao) ? Math.min(FOGOES_MAX, Math.max(1, s.fogao.length)) : 1;
  s.fogao = Array.from({ length: fogoes }, (_, k) => {
    const p = (Array.isArray(s.fogao) ? s.fogao[k] : null) as (Panela & { feito?: unknown }) | null;
    if (!p || !RECEITA[p.r] || typeof p.ini !== 'number') return null;
    if (!p.ini) {
      // panela de antes do estoque, ainda juntando: tudo o que estava nela volta para o celeiro
      const r = RECEITA[p.r];
      guardarSemLimite(s, 'ovo', r.ovo);
      guardarSemLimite(s, 'laranja', r.laranja);
      if (Array.isArray(p.feito)) r.crops.forEach(([id], j) => guardarSemLimite(s, id, n((p.feito as unknown[])[j])));
      return null;
    }
    const out: Panela = { r: p.r, ini: p.ini };
    if (typeof p.d === 'number' && p.d > 0) out.d = p.d;
    if (typeof p.v === 'number' && p.v > 0) out.v = p.v;
    return out;
  });
  // melhorias e criações (2026-12-14): saves de antes não têm nenhuma
  const m0 = (s.melhorias ?? {}) as Record<string, unknown>;
  s.melhorias = {};
  for (const m of MELHORIAS) {
    const lv = Math.min(m.precos.length, n(m0[m.id]));
    if (lv) s.melhorias[m.id] = lv;
  }
  const c0 = (s.criacao ?? {}) as Record<string, { n?: unknown; t?: unknown; p?: unknown } | undefined>;
  s.criacao = {};
  for (const c of CRIACOES) {
    const x = c0[c.id];
    const qtd = Math.min(c.max, n(x?.n));
    if (!x || !qtd) continue;
    s.criacao[c.id] = { n: qtd, t: typeof x.t === 'number' ? x.t : Date.now(), p: typeof x.p === 'number' && x.p >= 0 ? x.p : 0 };
  }
  // guia e tarefas do dia (2026-12-14): quem já estava adiantado (nível 4) não precisa do guia e vai direto às tarefas
  const g0 = s.guia as Partial<Save['guia']> | undefined;
  if (g0 && typeof g0.k === 'number' && g0.k >= 0) s.guia = { k: Math.min(OBJETIVOS.length, Math.floor(g0.k)), p: n(g0.p) };
  else s.guia = { k: nivelDe(s.xp).nivel >= 4 ? OBJETIVOS.length : 0, p: 0 };
  const cb = s.coberta;
  s.coberta = cb && typeof cb.ini === 'number' && typeof cb.fim === 'number' ? { ini: cb.ini, fim: cb.fim } : null;
  s.diario = Array.isArray(s.diario)
    ? s.diario.filter((r) => r && typeof r.t === 'number' && REGISTROS.includes(r.k) && (r.crop === undefined || !!CROP[r.crop])).map((r) => (r.crop ? { t: r.t, k: r.k, crop: r.crop } : { t: r.t, k: r.k })).slice(-DIARIO_MAX)
    : [];
  const d0 = s.dia;
  s.dia = d0 && typeof d0.dia === 'string' && Array.isArray(d0.lista) && d0.lista.length > 0 && d0.lista.every(tarefaOk) ? { dia: d0.dia, lista: d0.lista, bau: d0.bau ? 1 : 0 } : null;
  // prêmio de nível, moinho e engenho, encomenda, enfeites e exposição (2026-12-15): saves de antes recebem os
  // prêmios dos níveis que já passaram do NIVEL_PREMIO
  s.niv = typeof s.niv === 'number' && s.niv >= 1 ? Math.floor(s.niv) : NIVEL_PREMIO - 1;
  const f0 = (s.fabrica ?? {}) as Record<string, unknown>;
  s.fabrica = {};
  for (const f of FABRICAS) {
    const x = f0[f.id];
    if (!Array.isArray(x) || !x.length) continue;
    s.fabrica[f.id] = x.slice(0, f.vagas).map((l) => (l && PRODUTO[(l as Lote).p] && PRODUTO[(l as Lote).p].fab === f.id && typeof (l as Lote).ini === 'number' ? { p: (l as Lote).p, ini: (l as Lote).ini } : null));
  }
  s.enc = encomendaOk(s.enc) ? s.enc : null;
  s.enf = Array.isArray(s.enf) ? [...new Set(s.enf.filter((e) => ENFEITE[e]))] : [];
  const ex = s.expo;
  s.expo = ex && typeof ex.sem === 'number' && CROP[ex.crop] && typeof ex.kg === 'number' ? { sem: ex.sem, crop: ex.crop, kg: ex.kg } : null;
  if (!presenteOk(s.pres)) delete s.pres;
  // a braçada (2026-12-18): saves de antes começam com o livro em branco
  const j0 = (s.jog ?? {}) as Partial<Jogadas>;
  const esc = Array.isArray(j0.esc) && j0.esc.length > 0 && j0.esc.every((c) => CARTA[c]) ? j0.esc.slice(0, 3) : null;
  s.jog = {
    m: Array.isArray(j0.m) ? [...new Set(j0.m.filter((id) => MARCOS.some((m) => m.id === id)))] : [],
    rec: Array.isArray(j0.rec) && j0.rec.length === 3 && j0.rec.every((x) => typeof x === 'number' && x >= 0) ? [j0.rec[0], j0.rec[1], j0.rec[2]] : [0, 0, 0],
    tot: n(j0.tot),
    dia: typeof j0.dia === 'string' ? j0.dia : '',
    pts: n(j0.pts),
    pr: Math.min(PRENDAS.length, n(j0.pr)),
    esc,
  };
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
// (mult - 1). A geada é uma chuva de mult 0 (para tudo). Com praga, a planta para de crescer desde `praga`.
// As funções recebem as chuvas do save (sem elas, é só o relógio).

/** ms a mais (ou a menos, na geada) que as chuvas deram entre ini e fim. */
function extraChuva(ini: number, fim: number, chuvas: Chuva[]): number {
  let ms = 0;
  for (const c of chuvas) {
    const dentro = Math.min(c.fim, fim) - Math.max(c.ini, ini);
    if (dentro > 0) ms += dentro * (c.mult - 1);
  }
  return ms;
}

/** ms de crescimento que a praga comeu até `now`. */
function perdidoNaPraga(p: Plantado, now: number, chuvas: Chuva[]): number {
  if (p.praga === undefined || p.praga >= now) return 0;
  return Math.max(0, now - p.praga + extraChuva(p.praga, now, chuvas));
}

/** As chuvas que valem para a planta: a geada não para a mandioca. */
const chuvasDa = (p: Plantado, chuvas: Chuva[]) => (p.crop === 'mandioca' ? chuvas.filter((c) => !c.geada) : chuvas);

/** ms de crescimento da planta até `now`, com as chuvas, a geada e a praga. */
export function crescido(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  chuvas = chuvasDa(p, chuvas);
  const ms = (now - p.t + extraChuva(p.t, now, chuvas) - perdidoNaPraga(p, now, chuvas)) * (p.v ?? 1) + (p.b ?? 0);
  return Math.max(0, ms);
}

/** 0 broto, 1 pequena, 2 crescendo, 3 pronta */
export function estagio(p: Plot, now: number, chuvas: Chuva[] = []): 0 | 1 | 2 | 3 {
  if (p.k !== 'plantado') return 0;
  const f = crescido(p, now, chuvas) / 1000 / CROP[p.crop].tempo;
  return f >= 1 ? 3 : f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
}

export function pronta(p: Plot, now: number, chuvas: Chuva[] = []): boolean {
  return p.k === 'plantado' && p.praga === undefined && estagio(p, now, chuvas) === 3;
}

/**
 * Segundos de relógio que faltam para ficar pronta, contando a chuva e a geada que ainda vão vir. Com praga, Infinity
 * (está parada).
 */
export function falta(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  if (p.praga !== undefined) return Infinity;
  chuvas = chuvasDa(p, chuvas);
  let resta = CROP[p.crop].tempo * 1000 - crescido(p, now, chuvas);
  if (resta <= 0) return 0;
  // vai em pedaços entre os começos e fins das chuvas que faltam; em cada pedaço a velocidade é constante
  const futuras = chuvas.filter((c) => c.fim > now);
  const pontos = [...new Set(futuras.flatMap((c) => [c.ini, c.fim]).filter((x) => x > now))].sort((a, b) => a - b);
  let t = now;
  for (const fim of [...pontos, Infinity]) {
    const vel = (p.v ?? 1) * Math.max(0, 1 + futuras.reduce((a, c) => a + (c.ini <= t && t < c.fim ? c.mult - 1 : 0), 0));
    if (vel > 0 && (fim - t) * vel >= resta) return Math.ceil((t - now + resta / vel) / 1000);
    resta -= (fim - t) * vel;
    t = fim;
  }
  return Infinity;
}

export function progresso(p: Plot, now: number, chuvas: Chuva[] = []): number {
  if (p.k !== 'plantado') return 0;
  return Math.min(1, crescido(p, now, chuvas) / 1000 / CROP[p.crop].tempo);
}

/** A chuva de agora (se estiver chovendo). */
export function chovendo(s: Save, now: number): Chuva | null {
  return s.chuvas.find((c) => !c.geada && c.ini <= now && now < c.fim) ?? null;
}

/** As plantas estão cobertas com palha (até a geada passar)? */
export const cobertas = (s: Save, now: number) => (s.coberta && s.coberta.fim > now ? s.coberta : null);
/** Está geando agora (mesmo com as plantas cobertas)? Volta até quando. */
export function geando(s: Save, now: number): number | null {
  const g = s.chuvas.find((c) => c.geada && c.ini <= now && now < c.fim);
  if (g) return g.fim;
  const c = cobertas(s, now);
  return c && c.ini <= now ? c.fim : null;
}

/** A geada de agora, ou a próxima que já foi anunciada. */
export function geada(s: Save, now: number): Chuva | null {
  return s.chuvas.filter((c) => c.geada && c.fim > now).sort((a, b) => a.ini - b.ini)[0] ?? null;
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

export type Acao = 'arar' | 'plantar' | 'colher' | 'tratar' | 'arrancar' | 'limpar' | 'esperar';

/** O que o toque faz no canteiro. `enxada`: com a enxada na mão, a planta que ainda cresce é arrancada. */
export function acaoPara(s: Save, i: number, now: number, enxada = false): Acao {
  const p = s.plots[i];
  switch (p.k) {
    case 'mato':
      return 'limpar';
    case 'grama':
      return 'arar';
    case 'arado':
      return 'plantar';
    case 'plantado':
      if (p.morta) return 'arrancar';
      if (pronta(p, now, s.chuvas)) return 'colher';
      if (enxada) return 'arrancar';
      return p.praga !== undefined ? 'tratar' : 'esperar';
  }
}

/** O que mais aconteceu numa colheita (para a tela). */
export interface InfoColheita {
  sorte: 'gigante' | 'dourada' | null;
  /** caiu semente e o canteiro já ficou plantado de novo */
  replantou: boolean;
  /** quantas foram para o celeiro */
  guardou: number;
  /** quantas foram vendidas na hora porque o celeiro estava cheio */
  vendeu: number;
  bonus: Bonus[];
  /** a cultura ganhou a estrela n de maestria (0: nenhuma) */
  estrela: number;
  /** era a cultura da exposição: o peso (kg) e se é o recorde da semana */
  expo: { kg: number; recorde: boolean } | null;
}

export type Resultado = { ok: true; moedas: number; xp: number; info?: InfoColheita } | { ok: false; motivo: string };

const ok = (moedas = 0, xp = 0): Resultado => ({ ok: true, moedas, xp });
const nao = (motivo: string): { ok: false; motivo: string } => ({ ok: false, motivo });
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function arar(s: Save, i: number): Resultado {
  if (s.plots[i]?.k !== 'grama') return nao('Esse canteiro não dá para arar agora.');
  s.plots[i] = { k: 'arado' };
  s.xp += 1;
  return ok(0, 1);
}

/** quanto custa plantar agora (o saco de sementes deixa de graça) */
export const custoPlantio = (s: Save, id: CropId) => (s.efeitos.gratis > 0 ? 0 : CROP[id].custo);

/** Quanto mais rápido (fração do tempo, ganha de uma vez) a planta cresce se for plantada em i agora. */
export function adiantoPlantio(s: Save, i: number, now: number, crop?: CropId): Bonus[] {
  const out: Bonus[] = [];
  const cen = vizinhos(i).filter((j) => plantaEm(s, j) === 'cenoura').length;
  if (cen) out.push({ txt: cen > 1 ? `${cen} cenouras do lado` : 'cenoura do lado', pct: 10 * cen });
  if (estacaoDe(now).id === 'primavera') out.push({ txt: 'primavera', pct: 10 });
  if (s.rel.includes('esterco')) out.push({ txt: 'esterco', pct: 10 });
  if (crop && estrelas(s, crop) >= 2) out.push({ txt: 'maestria', pct: MAESTRIA_CRESCE });
  return out;
}

function plantarEm(s: Save, i: number, id: CropId, now: number) {
  const pct = adiantoPlantio(s, i, now, id).reduce((a, b) => a + b.pct, 0);
  const p: Plantado = { k: 'plantado', crop: id, t: now };
  if (pct) p.b = Math.round((CROP[id].tempo * 1000 * pct) / 100);
  const v = velocidadeRegador(s);
  if (v > 1) p.v = v;
  s.plots[i] = p;
}

export function plantar(s: Save, i: number, id: CropId, now: number): Resultado {
  const c = CROP[id];
  if (s.plots[i]?.k !== 'arado') return nao('Are o canteiro antes de plantar.');
  if (nivelDe(s.xp).nivel < c.nivel) return nao(`${c.nome} libera no nível ${c.nivel}.`);
  const custo = custoPlantio(s, id);
  if (s.moedas < custo) return nao(`Faltam ${custo - s.moedas} moedas para ${c.nome.toLowerCase()}.`);
  if (custo === 0) s.efeitos.gratis--;
  s.moedas -= custo;
  plantarEm(s, i, id, now);
  return ok(-custo, 0);
}

/** Tira a praga: a planta volta a crescer de onde parou. */
export function tratar(s: Save, i: number, now: number): Resultado {
  const p = s.plots[i];
  if (!p || p.k !== 'plantado' || p.praga === undefined) return nao('Não tem praga aqui.');
  if (p.morta) return nao('Essa a praga já matou: toque para arrancar.');
  p.b = (p.b ?? 0) - perdidoNaPraga(p, now, s.chuvas);
  delete p.praga;
  delete p.pe;
  s.xp += XP_PRAGA;
  return ok(0, XP_PRAGA);
}
export const XP_PRAGA = 2;

/**
 * Enxada: arranca o que está plantado (a planta se perde, a semente não volta) e deixa o canteiro arado, pronto para
 * outra semente. É o que se faz com a planta que a praga matou e com a roça plantada errado quando chega um pedido.
 */
export function arrancar(s: Save, i: number, now: number): Resultado {
  const p = s.plots[i];
  if (!p || p.k !== 'plantado') return nao('Não tem nada plantado aqui.');
  if (pronta(p, now, s.chuvas)) return nao('Essa já está pronta: é só colher.');
  s.plots[i] = { k: 'arado' };
  limparChuvas(s, now);
  return ok();
}

// ---------- vizinhança ----------

/** Os canteiros colados (em cima, embaixo, dos lados). */
export function vizinhos(i: number): number[] {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const out: number[] = [];
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  return out;
}

/** A planta viva do canteiro j (a que a praga matou não é vizinha de ninguém). */
const plantaEm = (s: Save, j: number): CropId | null => {
  const p = s.plots[j];
  return p?.k === 'plantado' && !p.morta ? p.crop : null;
};

/** Um bônus com o motivo, para mostrar ("girassol do lado +25%"). */
export interface Bonus {
  txt: string;
  pct: number;
}

/** Bônus de venda de `crop` no canteiro i (o que já está lá, ou o que seria plantado), agora. */
export function bonusDe(s: Save, i: number, crop: CropId, now: number): Bonus[] {
  const out: Bonus[] = [];
  const viz = vizinhos(i).map((j) => plantaEm(s, j));
  const iguais = viz.filter((v) => v === crop).length;
  if (iguais) out.push({ txt: `${iguais > 1 ? quantas(crop, iguais) : CROP[crop].um} do lado`, pct: 10 * iguais });
  if (crop !== 'girassol') {
    const gir = viz.filter((v) => v === 'girassol').length;
    if (gir) out.push({ txt: gir > 1 ? `${gir} girassóis do lado` : 'girassol do lado', pct: gir * (s.rel.includes('colmeia') ? 50 : 25) });
  }
  if (crop === 'tomate' && viz.includes('milho')) out.push({ txt: 'milho do lado', pct: 30 });
  if (crop === 'abobora' && viz.every((v) => !v)) out.push({ txt: 'sozinha', pct: 100 });
  if (crop === 'rabanete') {
    const outras = new Set(viz.filter((v) => v && v !== 'rabanete')).size;
    if (outras) out.push({ txt: outras > 1 ? `${outras} vizinhas diferentes` : 'vizinha diferente', pct: 10 * outras });
  }
  if (crop === 'uva' && naBeirada(i)) out.push({ txt: 'na cerca', pct: 25 });
  if (crop === 'cafe' && deManha(now)) out.push({ txt: 'de manhã', pct: 100 });
  const p = s.plots[i];
  if (p.k === 'plantado' && p.crop === crop) {
    const choveu = extraChuva(p.t, now, s.chuvas.filter((c) => !c.geada)) > 0;
    if (crop === 'melancia' && choveu) out.push({ txt: 'pegou chuva', pct: 30 });
    if (crop === 'abacaxi' && !choveu) out.push({ txt: 'só sol', pct: 30 });
    const passou = crescido(p, now, s.chuvas) - CROP[crop].tempo * 1000;
    if (crop === 'pimenta') {
      // a pimenta é o contrário das outras: vale mais se ficar no pé
      const pct = Math.min(PIMENTA_MAX, 10 * Math.floor(passou / PIMENTA_PASSO));
      if (pct > 0) out.push({ txt: 'ardida', pct });
    }
    // o algodão pede hora marcada: o capulho aberto vale o dobro
    else if (crop === 'algodao') {
      if (passou >= 0 && passou < ALGODAO_JANELA) out.push({ txt: 'capulho aberto', pct: 100 });
    }
    // fresquinha: colhida logo que ficou pronta
    else if (passou >= 0 && passou < janelaFresca(crop)) out.push({ txt: 'fresquinha', pct: 10 });
  }
  const est = estacaoDe(now);
  if (est.vende.includes(crop)) out.push({ txt: est.nome.toLowerCase(), pct: 20 });
  const e = estrelas(s, crop);
  if (e) out.push({ txt: e > 1 ? `${e} estrelas` : '1 estrela', pct: MAESTRIA_VENDA * e });
  return out;
}

/** Hora do café (CAFE_MANHA), no relógio de quem joga. */
export const deManha = (now: number) => {
  const h = new Date(now).getHours();
  return h >= CAFE_MANHA[0] && h < CAFE_MANHA[1];
};

/** A pimenta ganha 10% a cada PIMENTA_PASSO (ms) no pé depois de pronta, até PIMENTA_MAX. */
export const PIMENTA_PASSO = 5 * 60_000;
export const PIMENTA_MAX = 50;

/** Canteiro encostado na cerca (a volta de fora da horta). */
export function naBeirada(i: number): boolean {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1;
}

/** Quanto tempo depois de pronta a colheita ainda é "fresquinha" (ms). */
export const janelaFresca = (crop: CropId) => Math.max(5 * 60_000, CROP[crop].tempo * 250);

/** Chance de a colheita sair gigante (0 a 1). */
export function chanceGigante(s: Save, i: number, now: number): number {
  let ch = GIGANTE;
  if (vizinhos(i).some((j) => plantaEm(s, j) === 'morango')) ch *= 2;
  if (s.rel.includes('cesto')) ch += 0.05;
  if (estacaoDe(now).id === 'outono') ch += 0.03;
  return ch;
}
export const GIGANTE = 0.05;
export const DOURADA = 0.015;
export const SEMENTE_EXTRA = 0.08;
/** Chance de a colheita sair dourada: o trigo tem o triplo, e a cultura de três estrelas o dobro. */
export const chanceDourada = (crop: CropId, s?: Save) => DOURADA * (crop === 'trigo' ? 3 : 1) * (s && estrelas(s, crop) >= 3 ? 2 : 1);

// ---------- maestria ----------
// Quem colhe muito de uma cultura fica mestre nela (2026-12-15: o Rafael chegou ao nível 20 e "não tem mais nada pra
// desbloquear"). Três estrelas por cultura, contadas pelo almanaque (`col`): cada uma faz ela vender 10% a mais; com
// duas, cresce 10% mais rápido; com três, sai dourada o dobro das vezes. As rápidas pedem mais colheitas.

/** Quantas colheitas de cada estrela (a 1ª, a 2ª e a 3ª). */
export function metaEstrelas(id: CropId): [number, number, number] {
  const t = CROP[id].tempo;
  const a = t <= 60 ? 60 : t <= 5 * 60 ? 40 : t <= 30 * 60 ? 20 : t <= 2 * 3600 ? 10 : 6;
  return [a, a * 4, a * 12];
}
export const colhidas = (s: Save, id: CropId) => s.col[id]?.[0] ?? 0;
/** Estrelas da cultura (0 a 3). */
export const estrelas = (s: Save, id: CropId) => metaEstrelas(id).filter((n) => colhidas(s, id) >= n).length;
export const MAESTRIA_VENDA = 10;
export const MAESTRIA_CRESCE = 10;
/** O que cada estrela dá, por extenso (para a ficha e o almanaque). */
export const TEXTO_ESTRELA = ['Vende 10% a mais', 'Vende 20% a mais e cresce 10% mais rápido', 'Vende 30% a mais, cresce 10% mais rápido e sai dourada o dobro das vezes'];
/** Chance de cair semente e o canteiro se plantar de novo: o feijão dá uma em quatro. */
export const chanceSemente = (crop: CropId) => (crop === 'cana' ? 1 : crop === 'feijao' ? 0.25 : SEMENTE_EXTRA);
/** Chance de a planta em i sair gigante ou dourada se colhida agora (para a dica da tarefa de sorte). */
export const chanceSorte = (s: Save, i: number, now: number) => {
  const c = plantaEm(s, i);
  return c ? chanceDourada(c, s) + chanceGigante(s, i, now) : 0;
};

/** Quanto a planta pronta em i rende se colhida agora (sem a sorte). */
export function previaColheita(s: Save, i: number, now: number): { venda: number; xp: number; bonus: Bonus[] } {
  const p = s.plots[i] as Plantado;
  const c = CROP[p.crop];
  const bonus = bonusDe(s, i, p.crop, now);
  let venda = Math.round(c.venda * (1 + bonus.reduce((a, b) => a + b.pct, 0) / 100));
  if (s.efeitos.venda > 0) venda = Math.round(venda * VENDA_EXTRA);
  let xp = c.xp + vizinhos(i).filter((j) => plantaEm(s, j) === 'alface').length;
  if (estacaoDe(now).id === 'inverno') xp += 1;
  if (s.efeitos.xp > 0) xp *= 2;
  return { venda, xp, bonus };
}

/** Colhe. `rnd` sorteia a sorte (gigante, dourada, semente extra); nos testes vem fixo. */
export function colher(s: Save, i: number, now: number, rnd: () => number = Math.random): Resultado {
  const p = s.plots[i];
  if (!p || p.k !== 'plantado' || !pronta(p, now, s.chuvas)) return nao('Ainda não está pronta.');
  const c = CROP[p.crop];
  estacaoDeAgora(s, now);
  const pv = previaColheita(s, i, now);
  if (s.efeitos.venda > 0) s.efeitos.venda--;
  if (s.efeitos.xp > 0) s.efeitos.xp--;
  const x = rnd();
  const dourada = chanceDourada(p.crop, s);
  const sorte = x < dourada ? 'dourada' : x < dourada + chanceGigante(s, i, now) ? 'gigante' : null;
  const mult = sorte === 'dourada' ? 5 : sorte === 'gigante' ? 3 : 1;
  const xp = pv.xp * (sorte === 'dourada' ? 3 : sorte === 'gigante' ? 2 : 1);
  const replantou = rnd() < chanceSemente(p.crop);
  if (replantou) plantarEm(s, i, p.crop, now);
  else s.plots[i] = { k: 'grama' };

  // almanaque (e a maestria, que conta por ele)
  const estrelasAntes = estrelas(s, p.crop);
  const col = (s.col[p.crop] ??= [0, 0, 0]);
  col[0]++;
  const estrela = estrelas(s, p.crop) > estrelasAntes ? estrelas(s, p.crop) : 0;
  if (sorte === 'gigante') col[1]++;
  if (sorte === 'dourada') col[2]++;
  if (sorte) visto(s, sorte);

  // a colheita vai para o celeiro (gigante vale 3, dourada 5); o bônus (vizinhança, fresquinha, estação, carta) vira
  // moeda na hora, e o que não cabe no celeiro é vendido
  // adubo: chance de uma a mais
  const extra = s.melhorias.adubo && rnd() < CHANCE_ADUBO * s.melhorias.adubo ? 1 : 0;
  const g = guardar(s, p.crop, mult + extra, now);
  let venda = (pv.venda - c.venda) * mult + g.moedas;
  s.moedas += venda;
  s.xp += xp;
  s.colheitas++;
  avancarMeta(s, 'vender', venda);
  avancarMeta(s, 'colher', 1, p.crop);
  if (sorte) avancarMeta(s, 'gigantes', 1);
  feito(s, 'colher', 1, p.crop);
  if (sorte) feito(s, 'sorte');
  limparChuvas(s, now);
  const expo = pesarNaExposicao(s, p.crop, sorte, pv.bonus, now, rnd);
  return { ok: true, moedas: venda, xp, info: { sorte, replantou, guardou: g.guardou, vendeu: mult + extra - g.guardou, bonus: pv.bonus, estrela, expo } };
}

export function limpar(s: Save, i: number): Resultado {
  if (s.plots[i]?.k !== 'mato') return nao('Esse terreno já está limpo.');
  const preco = precoTerreno(s);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas.`);
  s.moedas -= preco;
  s.plots[i] = { k: 'grama' };
  feito(s, 'limpar');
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

/** O tempo num pacotinho de semente: "15s", "1m15", "4min", "2h", "1h15". */
export function fmtCurto(seg: number): string {
  if (seg < 60) return `${seg}s`;
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  if (h) return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  return s ? `${m}m${String(s).padStart(2, '0')}` : `${m}min`;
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
export const ADUBO_MIN = 15;
export const VENDA_EXTRA = 1.5;
export const MAO_MAX = 6;
/** Cartas que cabem na mão (a bolsa aumenta). */
export const maoMax = (s: Save) => (s.rel?.includes('bolsa') ? MAO_MAX + 2 : MAO_MAX);

export const CARTAS: Carta[] = [
  { id: 'chuva', nome: 'Chuva', texto: `${CHUVA_MIN} minutos de chuva: tudo cresce 2x mais rápido.`, preco: 40, raridade: 'comum', nivel: 1 },
  { id: 'sementes', nome: 'Saco de sementes', texto: 'Os próximos 5 plantios saem de graça.', preco: 45, raridade: 'comum', nivel: 1 },
  { id: 'adubo', nome: 'Adubo', texto: `Um canteiro cresce ${ADUBO_MIN} minutos na hora.`, preco: 35, raridade: 'comum', nivel: 1, alvo: true },
  { id: 'feira-boa', nome: 'Dia de feira', texto: 'As próximas 5 colheitas rendem 50% a mais.', preco: 70, raridade: 'boa', nivel: 2 },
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
  if (s.mao.length >= maoMax(s)) return nao(`Sua mão já tem ${maoMax(s)} cartas. Use alguma antes.`);
  if (s.moedas < c.preco) return nao(`Faltam ${c.preco - s.moedas} moedas para ${c.nome.toLowerCase()}.`);
  s.moedas -= c.preco;
  f.vendidas[k] = true;
  s.mao.push(id);
  feito(s, 'comprar-carta');
  return ok(-c.preco, 0);
}

/** Usa a carta da posição k da mão. `alvo`: o canteiro, para as cartas que pedem um. */
export function usarCarta(s: Save, k: number, now: number, alvo = -1): Resultado {
  const id = s.mao[k];
  if (!id) return nao('Essa carta não está na sua mão.');
  switch (id) {
    case 'chuva':
    case 'temporal': {
      const min = (id === 'chuva' ? CHUVA_MIN : TEMPORAL_MIN) * (s.rel.includes('regador') ? 1.5 : 1);
      const mult = id === 'chuva' ? 2 : 3;
      if (chovendo(s, now)) return nao('Já está chovendo. Espere a chuva passar.');
      s.chuvas.push({ ini: now, fim: now + min * 60_000, mult });
      break;
    }
    case 'adubo': {
      const p = s.plots[alvo];
      if (!p || p.k !== 'plantado') return nao('Escolha um canteiro plantado.');
      if (p.praga !== undefined) return nao('Tire a praga antes de adubar.');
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
  feito(s, 'usar-carta');
  return ok(0, 0);
}

// ---------- pedidos (o quadro na porteira) ----------

// Três pedidos de gente da vizinhança. Cada um vale por um prazo desde que aparece; quem tem tudo no celeiro entrega
// de uma vez e ganha bem mais do que venderia. Os entregues e os vencidos dão lugar a novos a cada RODADA (1 h).

export const RODADA = 3600_000;
export const QUEM = ['Dona Cida', 'Seu Juca', 'a padaria', 'a escola', 'o restaurante', 'Tia Lurdes', 'o mercadinho', 'a quitanda', 'o Bentinho', 'a festa junina'];

export interface Pedido {
  /** posição em QUEM */
  quem: number;
  /** [cultura, quantidade] */
  itens: [CropId, number][];
  moedas: number;
  xp: number;
  carta: CartaId | null;
  /** quando apareceu no quadro (ms) */
  criado: number;
  /** ms que dá para entregar desde que apareceu */
  prazo: number;
  /** 0 aberto, 1 entregue */
  fim: 0 | 1;
}

export interface Quadro {
  rodada: number;
  lista: Pedido[];
}

function pedidoOk(p: Pedido): boolean {
  return (
    !!p &&
    Array.isArray(p.itens) &&
    p.itens.every((x) => Array.isArray(x) && CROP[x[0]] && typeof x[1] === 'number') &&
    typeof p.moedas === 'number' &&
    typeof p.prazo === 'number' &&
    typeof p.criado === 'number' &&
    (p.carta === null || !!CARTA[p.carta])
  );
}

export const rodadaDe = (now: number) => Math.floor(now / RODADA);

/** Um pedido novo, sorteado pelo sítio, a rodada e a posição no quadro. */
export function gerarPedido(sorte: number, rodada: number, slot: number, nivel: number, liberados = 6, now = rodada * RODADA): Pedido {
  const rnd = sorteador(sorte ^ hashTexto(`ped#${rodada}#${slot}`));
  const pode = CROPS.filter((c) => c.nivel <= nivel && curta(c));
  const tipos = Math.min(pode.length, 1 + Math.floor(rnd() * (nivel >= 4 ? 3 : nivel >= 2 ? 2 : 1)));
  const itens: [CropId, number][] = [];
  while (itens.length < tipos) {
    const livres = pode.filter((c) => !itens.some(([id]) => id === c.id));
    // as mais novas aparecem mais
    const pesos = livres.map((c) => 1 + c.nivel);
    let x = rnd() * pesos.reduce((a, b) => a + b, 0);
    const c = livres.find((_, k) => (x -= pesos[k]) < 0) ?? livres[livres.length - 1];
    const max = c.tempo <= 5 * 60 ? 8 : c.tempo <= 3600 ? 5 : 3;
    itens.push([c.id, 2 + Math.floor(rnd() * (max - 1))]);
  }
  const valor = itens.reduce((a, [id, n]) => a + CROP[id].venda * n, 0);
  const xp = itens.reduce((a, [id, n]) => a + CROP[id].xp * n, 0);
  // prazo: quantas levas cabem no sítio, mais uma folga
  const leva = Math.max(2, Math.floor(liberados / 2));
  const tempo = itens.reduce((a, [id, n]) => a + CROP[id].tempo * 1000 * Math.ceil(n / leva), 0);
  const cartas = CARTAS.filter((c) => c.nivel <= nivel && c.raridade !== 'comum');
  const carta = rnd() < 0.35 && cartas.length ? cartas[Math.floor(rnd() * cartas.length)].id : null;
  return {
    quem: Math.floor(rnd() * QUEM.length),
    itens,
    moedas: Math.round((valor * 0.6) / 5) * 5,
    xp: Math.ceil(xp * 0.5),
    carta,
    criado: now,
    prazo: Math.min(24 * 3600_000, Math.max(3600_000, Math.round((tempo * 1.5 + 30 * 60_000) / 60_000) * 60_000)),
    fim: 0,
  };
}

/** Quanto o pedido paga ao todo (o valor das colheitas mais o prêmio). */
export function recompensa(s: Save, p: Pedido): number {
  const valor = p.itens.reduce((a, [id, n]) => a + CROP[id].venda * n, 0);
  return Math.round((valor + p.moedas) * (s.rel.includes('balanca') ? 1.25 : 1));
}

/** Quanto tempo falta para o pedido vencer (ms). */
export const prazoRestante = (p: Pedido, now: number) => p.criado + p.prazo - now;
export const pedidoAberto = (p: Pedido, now: number) => !p.fim && prazoRestante(p, now) > 0;
/** O celeiro tem tudo o que o pedido pede. */
export const podeEntregar = (s: Save, p: Pedido) => p.itens.every(([id, n]) => (s.estoque[id] ?? 0) >= n);

/** O quadro de agora: na rodada nova, os entregues e os vencidos dão lugar a novos. */
export function quadroDeAgora(s: Save, now: number): Quadro {
  const rodada = rodadaDe(now);
  if (!s.pedidos || s.pedidos.rodada !== rodada) {
    const nivel = nivelDe(s.xp).nivel;
    const velha = s.pedidos?.lista ?? [];
    const novos = new Set<number>();
    const lista = [0, 1, 2].map((k) => {
      const p = velha[k];
      if (p && pedidoAberto(p, now)) return p;
      novos.add(k);
      return gerarPedido(s.sorte, rodada, k, nivel, liberados(s), now);
    });
    // cada pedido do quadro é de uma pessoa diferente
    lista.forEach((p, k) => {
      if (!novos.has(k)) return;
      while (lista.some((o, j) => j !== k && o.quem === p.quem)) p.quem = (p.quem + 1) % QUEM.length;
    });
    s.pedidos = { rodada, lista };
  }
  return s.pedidos;
}

/** Entrega o pedido com o que está no celeiro: paga na hora (e às vezes vem carta). */
export function entregarPedido(s: Save, k: number, now: number): Resultado & { carta?: CartaId | null } {
  const p = quadroDeAgora(s, now).lista[k];
  if (!p || p.fim) return nao('Esse pedido já foi entregue.');
  if (!pedidoAberto(p, now)) return nao('O prazo desse pedido venceu.');
  const falta = p.itens.filter(([id, n]) => (s.estoque[id] ?? 0) < n).map(([id, n]) => quantas(id, n - (s.estoque[id] ?? 0)));
  if (falta.length) return nao(`Faltam ${falta.join(' e ')} no celeiro.`);
  for (const [id, n] of p.itens) tirar(s, id, n);
  p.fim = 1;
  let moedas = recompensa(s, p);
  let carta: CartaId | null = null;
  if (p.carta) {
    if (s.mao.length < maoMax(s)) {
      s.mao.push(p.carta);
      carta = p.carta;
    } else moedas += CARTA[p.carta].preco;
  }
  s.moedas += moedas;
  s.xp += p.xp;
  avancarMeta(s, 'pedidos', 1);
  avancarMeta(s, 'vender', moedas);
  feito(s, 'pedido');
  return { ok: true, moedas, xp: p.xp, carta };
}

// ---------- eventos (praga, geada, visita) ----------

// 2026-12-15, o Rafael: "ainda não vi praga ou coisas que dificultam o jogo". A praga quase nunca acertava (só pegava
// planta crescendo no instante sorteado) e, quando acertava, só parava o relógio. Agora ela pega também a planta
// pronta esquecida no pé, vem mais vezes, em roça grande vem em duas, e mata em PRAGA_MATA se ninguém tirar. Passa
// para uma vizinha só (a que recebeu não passa adiante): quem some por horas perde umas plantas, não a roça.

// A cada JANELA_EV (1 h) de relógio pode acontecer uma coisa, sorteada pelo sítio (como a feira): o jogo confere quando
// está aberto (atualizar). Fechado por muito tempo, só valem as duas últimas janelas: ninguém volta para um desastre.

export const JANELA_EV = 3600_000;
export const NIVEL_EVENTOS = 3;
/** a praga passa para uma vizinha depois disso sem ninguém tirar */
export const PRAGA_ESPALHA = 30 * 60_000;
/** e mata a planta depois disso */
export const PRAGA_MATA = 60 * 60_000;
/** com tantas plantas ou mais na roça, a praga chega em duas de uma vez */
export const PRAGA_DUPLA = 12;
/** chance de praga em cada janela */
export const CHANCE_PRAGA = 0.35;
export const VISITA_DURA = 30 * 60_000;
export const GEADA_DURA = 30 * 60_000;

export interface Visita {
  carta: CartaId;
  preco: number;
  fim: number;
}

export type TipoEvento = 'praga' | 'geada' | 'visita';

/** O evento da janela (ou null): o que é e quando acontece. A geada é anunciada no começo da janela. */
export function eventoDaJanela(sorte: number, janela: number): { tipo: TipoEvento; quando: number } | null {
  const rnd = sorteador(sorte ^ hashTexto(`ev#${janela}`));
  const ini = janela * JANELA_EV;
  const inverno = estacaoDe(ini).id === 'inverno';
  const x = rnd();
  const quando = ini + 10 * 60_000 + Math.floor(rnd() * (JANELA_EV - 20 * 60_000));
  const geada = inverno ? 0.25 : 0.1;
  if (x < CHANCE_PRAGA) return { tipo: 'praga', quando };
  if (x < CHANCE_PRAGA + geada) return { tipo: 'geada', quando };
  if (x < CHANCE_PRAGA + 0.2 + geada) return { tipo: 'visita', quando };
  return null;
}

/** O que mudou sozinho (para a tela avisar). */
export type Novidade =
  | { tipo: 'praga'; i: number }
  | { tipo: 'espalhou'; i: number }
  | { tipo: 'morreu'; i: number; crop: CropId }
  | { tipo: 'joaninha' }
  | { tipo: 'geada'; ini: number }
  | { tipo: 'visita'; carta: CartaId }
  | { tipo: 'estacao'; nome: string }
  | { tipo: 'pedidos-novos' };

/** Milho do lado: a praga não pega neste canteiro. */
export const protegida = (s: Save, i: number) => vizinhos(i).some((j) => plantaEm(s, j) === 'milho');

function podePraga(s: Save, i: number, quando: number): boolean {
  const p = s.plots[i];
  return p.k === 'plantado' && p.praga === undefined && p.t < quando && !protegida(s, i) && p.crop !== 'mandioca';
}

function visto(s: Save, x: string) {
  if (!s.vistos.includes(x)) s.vistos.push(x);
}

/**
 * Põe o sítio em dia com o relógio: estação, quadro de pedidos, pedidos vencidos, eventos sorteados, praga que se
 * espalha, viajante que foi embora. Volta o que a tela precisa contar e se algo mudou.
 */
export function atualizar(s: Save, now: number): { novidades: Novidade[]; mudou: boolean } {
  const novidades: Novidade[] = [];
  const antes = JSON.stringify([s.est?.id, s.pedidos?.rodada, s.ev, s.visita, s.plots, s.chuvas.length, s.moedas, s.dia?.dia, s.coberta, s.enc?.id, s.expo?.sem]);
  tarefasDeHoje(s, now);
  encomendaDeAgora(s, now);
  expoDeAgora(s, now);
  const est = s.est?.id;
  estacaoDeAgora(s, now);
  if (est !== undefined && est !== s.est!.id) novidades.push({ tipo: 'estacao', nome: estacaoDe(now).nome });
  const rodada = s.pedidos?.rodada;
  quadroDeAgora(s, now);
  if (rodada !== undefined && rodada !== s.pedidos!.rodada) novidades.push({ tipo: 'pedidos-novos' });
  if (s.visita && s.visita.fim <= now) s.visita = null;

  const atual = Math.floor(now / JANELA_EV);
  if (nivelDe(s.xp).nivel < NIVEL_EVENTOS) s.ev = atual;
  if (s.ev < atual - 2) s.ev = atual - 2;
  while (s.ev < atual) {
    const w = s.ev + 1;
    const ev = eventoDaJanela(s.sorte, w);
    if (ev?.tipo === 'geada') {
      // anunciada no começo da janela
      if (!s.rel.includes('estufa')) {
        s.chuvas.push({ ini: ev.quando, fim: ev.quando + GEADA_DURA, mult: 0, geada: 1 });
        visto(s, 'geada');
        anotar(s, { t: ev.quando, k: 'geada' });
        novidades.push({ tipo: 'geada', ini: ev.quando });
      }
    } else if (ev) {
      if (ev.quando > now) break; // ainda não chegou a hora
      if (ev.tipo === 'praga') {
        const rnd = sorteador(s.sorte ^ hashTexto(`praga#${w}`));
        const quantas = s.plots.filter((p) => p.k === 'plantado' && !p.morta).length >= PRAGA_DUPLA ? 2 : 1;
        // as joaninhas comem a praga antes de ela chegar (se tinha em que chegar)
        const evitada = sorteador(s.sorte ^ hashTexto(`joaninha#${w}`))() < JOANINHA_EVITA * nivelMelhoria(s, 'joaninha');
        if (evitada && s.plots.some((_, i) => podePraga(s, i, ev.quando))) {
          anotar(s, { t: ev.quando, k: 'joaninha' });
          novidades.push({ tipo: 'joaninha' });
        }
        for (let k = 0; k < (evitada ? 0 : quantas); k++) {
          const cand = s.plots.map((_, i) => i).filter((i) => podePraga(s, i, ev.quando));
          if (!cand.length) break;
          const i = cand[Math.floor(rnd() * cand.length)];
          const p = s.plots[i] as Plantado;
          p.praga = ev.quando;
          visto(s, 'praga');
          anotar(s, { t: ev.quando, k: 'praga', crop: p.crop });
          novidades.push({ tipo: 'praga', i });
        }
      } else if (ev.quando + VISITA_DURA > now) {
        const rnd = sorteador(s.sorte ^ hashTexto(`visita#${w}`));
        const pool = CARTAS.filter((c) => c.nivel <= nivelDe(s.xp).nivel && c.raridade !== 'comum');
        const c = pool[Math.floor(rnd() * pool.length)];
        s.visita = { carta: c.id, preco: Math.round((c.preco * 0.6) / 5) * 5, fim: ev.quando + VISITA_DURA };
        visto(s, 'visita');
        novidades.push({ tipo: 'visita', carta: c.id });
      }
    }
    s.ev = w;
  }

  // a praga esquecida passa para uma vizinha (uma vez por planta; a que recebeu não passa adiante)
  if (!s.rel.includes('espantalho')) {
    let passou = true;
    while (passou) {
      passou = false;
      s.plots.forEach((p, i) => {
        if (p.k !== 'plantado' || p.praga === undefined || p.pe || now - p.praga < PRAGA_ESPALHA) return;
        p.pe = 1;
        const quando = p.praga + PRAGA_ESPALHA;
        const cand = vizinhos(i).filter((j) => podePraga(s, j, quando));
        if (!cand.length) return;
        const j = cand[Math.floor(sorteador(s.sorte ^ hashTexto(`pe#${i}#${p.praga}`))() * cand.length)];
        const q = s.plots[j] as Plantado;
        q.praga = quando;
        q.pe = 1;
        anotar(s, { t: quando, k: 'espalhou', crop: q.crop });
        novidades.push({ tipo: 'espalhou', i: j });
        passou = true;
      });
    }
  }
  // e mata a planta que ficou tempo demais com ela
  s.plots.forEach((p, i) => {
    if (p.k !== 'plantado' || p.praga === undefined || p.morta || now - p.praga < pragaMata(s)) return;
    p.morta = 1;
    anotar(s, { t: p.praga + pragaMata(s), k: 'morreu', crop: p.crop });
    novidades.push({ tipo: 'morreu', i, crop: p.crop });
  });
  if (s.coberta && s.coberta.fim <= now) s.coberta = null;
  const depois = JSON.stringify([s.est?.id, s.pedidos?.rodada, s.ev, s.visita, s.plots, s.chuvas.length, s.moedas, s.dia?.dia, s.coberta, s.enc?.id, s.expo?.sem]);
  return { novidades, mudou: novidades.length > 0 || antes !== depois };
}

// ---------- corvos ----------

// Só com o jogo aberto (quem cuida do relógio é a tela, em main.ts): de tempos em tempos um corvo pousa numa planta
// já grande ou pronta e, se ninguém espantar em CORVO_COME, come. É o aperto de quem está jogando; a praga é o de
// quem some. Nada disso fica no save: fechou o jogo, o corvo foi embora.

export const NIVEL_CORVO = 4;
/** quanto o corvo demora para comer a planta em que pousou (ms) */
export const CORVO_COME = 20_000;
export const XP_CORVO = 2;
export const corvosAbertos = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_CORVO;

/** Quanto falta para o próximo corvo (ms): de 1 a 3 minutos; com o espantalho, o dobro. */
export const esperaDoCorvo = (s: Save, rnd: () => number = Math.random) =>
  Math.round((60_000 + rnd() * 120_000) * (s.rel.includes('espantalho') ? 2 : 1) * (1 + LATAS_ESPERA * nivelMelhoria(s, 'latas')));
/** Quanto o corvo demora para comer depois de pousar (ms): as latas no espantalho dão mais tempo. */
export const tempoDoCorvo = (s: Save) => CORVO_COME + LATAS_TEMPO * nivelMelhoria(s, 'latas');
/** Quanto a praga demora para matar a planta (ms): as joaninhas seguram. */
export const pragaMata = (s: Save) => PRAGA_MATA + JOANINHA_TEMPO * nivelMelhoria(s, 'joaninha');

/** Dá para o corvo pousar aqui: planta viva, sem praga, já grande ou pronta. */
export function corvoQuer(s: Save, i: number, now: number): boolean {
  const p = s.plots[i];
  return !!p && p.k === 'plantado' && !p.morta && p.praga === undefined && estagio(p, now, s.chuvas) >= 2;
}

/** Um corvo pousa: volta o canteiro escolhido, ou -1 se não tem nada que ele queira. */
export function pousarCorvo(s: Save, now: number, rnd: () => number = Math.random): number {
  if (!corvosAbertos(s)) return -1;
  const cand = s.plots.map((_, i) => i).filter((i) => corvoQuer(s, i, now));
  if (!cand.length) return -1;
  visto(s, 'corvo');
  return cand[Math.floor(rnd() * cand.length)];
}

/** Espantou a tempo. */
export function espantar(s: Save): Resultado {
  s.xp += XP_CORVO;
  return ok(0, XP_CORVO);
}

/** Ninguém espantou: o corvo come a planta e o canteiro fica arado, vazio. */
export function corvoComeu(s: Save, i: number, now: number): Resultado {
  if (!corvoQuer(s, i, now)) return nao('O corvo não achou nada para comer.');
  anotar(s, { t: now, k: 'corvo', crop: (s.plots[i] as Plantado).crop });
  s.plots[i] = { k: 'arado' };
  limparChuvas(s, now);
  return ok();
}

/** Quanto custa cobrir as plantas para a geada. */
export const precoCobrir = (s: Save) => Math.max(20, 6 * s.plots.filter((p) => p.k === 'plantado').length);

/** Cobre as plantas: a geada (a que vem ou a de agora, do agora em diante) não pega. */
export function cobrir(s: Save, now: number): Resultado {
  const g = geada(s, now);
  if (!g) return nao('Não tem geada vindo.');
  const preco = precoCobrir(s);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para cobrir as plantas.`);
  s.moedas -= preco;
  s.coberta = { ini: g.ini, fim: g.fim };
  anotar(s, { t: now, k: 'cobriu' });
  for (const c of s.chuvas) if (c.geada && c.fim > now) c.fim = Math.max(c.ini, now);
  s.chuvas = s.chuvas.filter((c) => !c.geada || c.fim > c.ini);
  return ok(-preco);
}

export function comprarVisita(s: Save, now: number): Resultado {
  const v = s.visita;
  if (!v || v.fim <= now) return nao('O viajante já foi embora.');
  if (s.mao.length >= maoMax(s)) return nao(`Sua mão já tem ${maoMax(s)} cartas. Use alguma antes.`);
  if (s.moedas < v.preco) return nao(`Faltam ${v.preco - s.moedas} moedas.`);
  s.moedas -= v.preco;
  s.mao.push(v.carta);
  s.visita = null;
  feito(s, 'comprar-carta');
  return ok(-v.preco);
}

// ---------- estações e relíquias ----------

// Cada semana (de segunda a domingo, no fuso de quem joga) é uma estação, com uma regra diferente e uma meta.
// Cumprida a meta, escolhe-se 1 de 3 relíquias: ferramentas que ficam para sempre.

export type IdEstacao = 'verao' | 'outono' | 'inverno' | 'primavera';
export interface InfoEstacao {
  id: IdEstacao;
  nome: string;
  texto: string;
  /** culturas que vendem 20% a mais */
  vende: CropId[];
}
export const ESTACOES: InfoEstacao[] = [
  { id: 'verao', nome: 'Verão', texto: 'Tomate, morango, pimenta, melancia, abacaxi e algodão vendem 20% a mais.', vende: ['tomate', 'morango', 'pimenta', 'melancia', 'abacaxi', 'algodao'] },
  { id: 'outono', nome: 'Outono', texto: 'Milho, trigo, abóbora, girassol, uva e cana vendem 20% a mais, e sai mais colheita gigante.', vende: ['milho', 'trigo', 'abobora', 'girassol', 'uva', 'cana'] },
  { id: 'inverno', nome: 'Inverno', texto: 'Geada mais vezes, mas toda colheita dá +1 xp, e mandioca e café vendem 20% a mais.', vende: ['mandioca', 'cafe'] },
  { id: 'primavera', nome: 'Primavera', texto: 'Tudo o que se planta cresce 10% mais rápido.', vende: ['alface', 'cenoura', 'rabanete', 'feijao'] },
];

/** Número da semana (começa na segunda, no fuso local). */
export function semanaDe(now: number): number {
  const d = new Date(now);
  const dias = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return Math.floor((dias + 3) / 7);
}

/** Quando a semana acaba (meia-noite local da segunda seguinte). */
export function fimDaSemana(semana: number): number {
  const u = new Date(((semana + 1) * 7 - 3) * 86_400_000);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()).getTime();
}

export const estacaoDe = (now: number): InfoEstacao => ESTACOES[((semanaDe(now) % 4) + 4) % 4];

export type TipoMeta = 'vender' | 'colher' | 'pedidos' | 'gigantes';
const TIPOS_META: TipoMeta[] = ['vender', 'colher', 'pedidos', 'gigantes'];
export interface Meta {
  tipo: TipoMeta;
  alvo: number;
  crop?: CropId;
}
export interface Estacao {
  id: number;
  meta: Meta;
  prog: number;
  feita: boolean;
}

export function metaNova(sorte: number, semana: number, nivel: number): Meta {
  const rnd = sorteador(sorte ^ hashTexto(`meta#${semana}`));
  const x = rnd();
  if (x < 0.35) return { tipo: 'vender', alvo: Math.round((600 * Math.pow(nivel, 1.3)) / 50) * 50 };
  if (x < 0.7) {
    const pode = CROPS.filter((c) => c.nivel <= nivel);
    const c = pode[Math.floor(rnd() * pode.length)];
    return { tipo: 'colher', crop: c.id, alvo: c.tempo <= 5 * 60 ? 40 : c.tempo <= 3600 ? 16 : 6 };
  }
  if (x < 0.88) return { tipo: 'pedidos', alvo: 3 + Math.floor(nivel / 4) };
  return { tipo: 'gigantes', alvo: 3 };
}

export function textoMeta(m: Meta): string {
  switch (m.tipo) {
    case 'vender':
      return `Ganhe ${m.alvo.toLocaleString('pt-BR')} moedas com colheitas e pedidos`;
    case 'colher':
      return `Colha ${quantas(m.crop!, m.alvo)}`;
    case 'pedidos':
      return `Entregue ${m.alvo} pedidos`;
    case 'gigantes':
      return `Tire ${m.alvo} colheitas gigantes ou douradas`;
  }
}

/** A estação desta semana (uma meta nova quando a semana vira). */
export function estacaoDeAgora(s: Save, now: number): Estacao {
  const id = semanaDe(now);
  if (!s.est || s.est.id !== id) s.est = { id, meta: metaNova(s.sorte, id, nivelDe(s.xp).nivel), prog: 0, feita: false };
  return s.est;
}

function avancarMeta(s: Save, tipo: TipoMeta, n: number, crop?: CropId) {
  // o que conta para "ganhe moedas" da estação conta para a tarefa do dia também
  if (tipo === 'vender') feito(s, 'moedas', n);
  const e = s.est;
  if (!e || e.feita || e.meta.tipo !== tipo || (e.meta.crop && e.meta.crop !== crop)) return;
  e.prog = Math.min(e.meta.alvo, e.prog + n);
  if (e.prog < e.meta.alvo) return;
  e.feita = true;
  const livres = RELIQUIAS.filter((r) => !s.rel.includes(r.id));
  const rnd = sorteador(s.sorte ^ hashTexto(`rel#${e.id}`));
  const opcoes: RelId[] = [];
  while (opcoes.length < 3 && opcoes.length < livres.length) {
    const r = livres.filter((r) => !opcoes.includes(r.id));
    opcoes.push(r[Math.floor(rnd() * r.length)].id);
  }
  if (opcoes.length) s.escolha = opcoes;
  else s.moedas += PREMIO_SEM_RELIQUIA;
}
export const PREMIO_SEM_RELIQUIA = 500;

export type RelId = 'regador' | 'espantalho' | 'cesto' | 'balanca' | 'bolsa' | 'esterco' | 'estufa' | 'colmeia';
export interface Reliquia {
  id: RelId;
  nome: string;
  texto: string;
}
export const RELIQUIAS: Reliquia[] = [
  { id: 'regador', nome: 'Regador de lata', texto: 'Toda chuva dura 50% mais.' },
  { id: 'espantalho', nome: 'Espantalho velho', texto: 'A praga nunca passa para a planta vizinha, e os corvos vêm metade das vezes.' },
  { id: 'cesto', nome: 'Cesto de vime', texto: '+5% de chance de colheita gigante.' },
  { id: 'balanca', nome: 'Balança da feira', texto: 'Os pedidos pagam 25% a mais.' },
  { id: 'bolsa', nome: 'Bolsa de couro', texto: 'Cabem 8 cartas na mão.' },
  { id: 'esterco', nome: 'Monte de esterco', texto: 'Tudo o que se planta cresce 10% mais rápido.' },
  { id: 'estufa', nome: 'Estufinha', texto: 'A geada não pega no seu sítio.' },
  { id: 'colmeia', nome: 'Colmeia', texto: 'O girassol dá o dobro de bônus às vizinhas.' },
];
export const REL = Object.fromEntries(RELIQUIAS.map((r) => [r.id, r])) as Record<RelId, Reliquia>;

export function escolherReliquia(s: Save, k: number): Resultado {
  const id = s.escolha?.[k];
  if (!id) return nao('Nada para escolher agora.');
  if (!s.rel.includes(id)) s.rel.push(id);
  s.escolha = null;
  return ok();
}

// ---------- dias seguidos ----------

export interface Premio {
  n: number;
  moedas: number;
  carta: CartaId | null;
  /** faltou ontem e a folga da semana segurou a sequência */
  folga: boolean;
}

/** O dia antes de `dia` (AAAA-MM-DD). */
export function diaAnterior(dia: string): string {
  const [y, m, d] = dia.split('-').map(Number);
  return chaveDoDia(new Date(y, m - 1, d - 1, 12).getTime());
}

/** Dias corridos entre duas chaves de dia (AAAA-MM-DD). */
function diasEntre(a: string, b: string): number {
  const n = (d: string) => {
    const [y, m, dd] = d.split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, dd) / 86_400_000);
  };
  return n(b) - n(a);
}

/** Uma folga a cada FOLGA_DIAS: faltar um dia só não quebra a sequência. */
export const FOLGA_DIAS = 7;

/** O que o n-ésimo dia seguido dá: moedas e, no 3º e no 7º de cada semana, uma carta boa ou rara. */
export function premioDaSequencia(n: number): { moedas: number; carta: 'boa' | 'rara' | null } {
  const passo = ((n - 1) % 7) + 1;
  return { moedas: 10 + 5 * passo, carta: passo === 7 ? 'rara' : passo === 3 ? 'boa' : null };
}

/** O próximo dia da sequência que dá carta (para "faltam 2 dias para a carta rara"). */
export function proximaCartaDaSequencia(n: number): { dias: number; carta: 'boa' | 'rara' } {
  for (let k = 1; k <= 7; k++) {
    const c = premioDaSequencia(n + k).carta;
    if (c) return { dias: k, carta: c };
  }
  return { dias: 7, carta: 'rara' };
}

/** A folga da semana está livre (ninguém faltou nos últimos FOLGA_DIAS)? */
export const folgaLivre = (s: Save, dia: string) => !s.seq?.f || diasEntre(s.seq.f, dia) >= FOLGA_DIAS;

/**
 * Primeira visita do dia: conta a sequência e dá o prêmio. Faltou só ontem e a folga da semana está livre: a
 * sequência segue (e a folga fica gasta por FOLGA_DIAS); senão, perder dias só volta um degrau. No 3º dia da semana
 * de visitas vem uma carta boa; no 7º, uma rara. null se já visitou hoje.
 */
export function visitar(s: Save, now: number): Premio | null {
  const dia = chaveDoDia(now);
  if (s.seq?.dia === dia) return null;
  const ontem = diaAnterior(dia);
  let folga = false;
  let n = 1;
  if (s.seq) {
    if (s.seq.dia === ontem) n = s.seq.n + 1;
    else if (s.seq.dia === diaAnterior(ontem) && folgaLivre(s, dia)) {
      n = s.seq.n + 1;
      folga = true;
    } else n = Math.max(1, s.seq.n - 1);
  }
  const f = folga ? ontem : s.seq?.f;
  s.seq = f ? { dia, n, f } : { dia, n };
  const pr = premioDaSequencia(n);
  let carta: CartaId | null = null;
  if (pr.carta) {
    const rnd = sorteador(s.sorte ^ hashTexto(`seq#${dia}`));
    const pool = CARTAS.filter((c) => c.nivel <= nivelDe(s.xp).nivel && c.raridade === pr.carta);
    const alt = CARTAS.filter((c) => c.nivel <= nivelDe(s.xp).nivel);
    const lista = pool.length ? pool : alt;
    carta = lista[Math.floor(rnd() * lista.length)].id;
  }
  s.moedas += pr.moedas;
  if (carta) {
    if (s.mao.length < maoMax(s)) s.mao.push(carta);
    else s.moedas += CARTA[carta].preco;
  }
  return { n, moedas: pr.moedas, carta, folga };
}

// ---------- presente da volta ----------
// Quem volta depois de umas horas às vezes encontra uma surpresa (2026-12-15: recompensa variável na volta). Não é
// todo dia nem sempre igual, senão vira obrigação. Sorteado ao abrir o jogo; o prêmio só entra no toque.

export type Presente =
  | { k: 'cesto'; quem: number; crop: CropId; n: number }
  | { k: 'moedas'; quem: number; n: number }
  | { k: 'carta'; carta: CartaId };
/** Fora há menos que isso (ms): sem presente. */
export const PRESENTE_FORA = 2 * 3600_000;
const presenteOk = (p: Presente | null | undefined): p is Presente =>
  !!p &&
  ((p.k === 'cesto' && !!CROP[p.crop] && typeof p.n === 'number' && typeof p.quem === 'number') ||
    (p.k === 'moedas' && typeof p.n === 'number' && typeof p.quem === 'number') ||
    (p.k === 'carta' && !!CARTA[p.carta]));

/** Chance de presente para quem ficou `fora` ms longe: de 24% (2 h) a 60% (um dia ou mais). */
export const chancePresente = (fora: number) => (fora < PRESENTE_FORA ? 0 : Math.min(0.6, 0.2 + (fora / 3600_000) * 0.02));

/** Sorteia o presente da volta (guarda em s.pres até o toque). null: não veio nada desta vez. */
export function presenteDaVolta(s: Save, fora: number, rnd: () => number = Math.random): Presente | null {
  if (s.pres || s.colheitas < 3 || rnd() >= chancePresente(fora)) return null;
  const nivel = nivelDe(s.xp).nivel;
  const x = rnd();
  const quem = Math.floor(rnd() * VIZINHOS.length);
  let p: Presente;
  if (x < 0.45) {
    const pode = CROPS.filter((c) => c.nivel <= nivel);
    const c = pode[Math.floor(rnd() * pode.length)];
    p = { k: 'cesto', quem, crop: c.id, n: c.tempo <= 5 * 60 ? 8 : c.tempo <= 3600 ? 4 : c.tempo < CULTURA_LONGA ? 2 : 1 };
  } else if (x < 0.75) p = { k: 'moedas', quem, n: Math.round((60 + 40 * nivel) / 10) * 10 };
  else {
    const pool = CARTAS.filter((c) => c.nivel <= nivel && c.raridade !== 'comum');
    const lista = pool.length ? pool : CARTAS.filter((c) => c.nivel <= nivel);
    p = { k: 'carta', carta: lista[Math.floor(rnd() * lista.length)].id };
  }
  s.pres = p;
  return p;
}

/** O presente por extenso: quem mandou e o quê. */
export function textoPresente(p: Presente): { titulo: string; txt: string } {
  if (p.k === 'cesto') return { titulo: `${maiuscula(VIZINHOS[p.quem])} deixou um cesto na porteira`, txt: `${maiuscula(quantas(p.crop, p.n))}, direto para o celeiro.` };
  if (p.k === 'moedas') return { titulo: `${maiuscula(VIZINHOS[p.quem])} pagou uma conta antiga`, txt: `${p.n.toLocaleString('pt-BR')} moedas que você nem lembrava.` };
  return { titulo: 'Chegou uma carta pelo correio', txt: `A carta ${CARTA[p.carta].nome}, para a sua mão.` };
}
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Pega o presente: o cesto vai para o celeiro (o que não cabe é vendido), as moedas e a carta entram na hora. */
export function receberPresente(s: Save, now: number): Resultado {
  const p = s.pres;
  if (!p) return nao('Não tem presente esperando.');
  s.pres = null;
  if (p.k === 'cesto') {
    const g = guardar(s, p.crop, p.n, now);
    s.moedas += g.moedas;
    return ok(g.moedas, 0);
  }
  if (p.k === 'moedas') {
    s.moedas += p.n;
    return ok(p.n, 0);
  }
  const r = premiar(s, { carta: p.carta });
  return ok(r.moedas ?? 0, 0);
}

// ---------- ninho, laranjeiras e cozinha ----------

// Tarefas fora da horta, cada uma com o seu relógio, para sempre ter o que fazer: as galinhas botam no ninho (cabe
// ninhoMax; mais galinhas com o galinheiro; de noite elas dormem e não botam), as laranjeiras dão fruta a cada FRUTA_TEMPO e a cozinha (1 fogão; os outros se compram) transforma colheitas, ovos e laranjas em pratos
// que valem mais do que os ingredientes. A panela junta as colheitas sozinha, como um pedido.

export type ItemId = 'ovo' | 'laranja' | 'leite' | 'mel' | 'farinha' | 'fuba' | 'rapadura' | 'melado';
export const ITEM: Record<ItemId, { um: string; varios: string; venda: number }> = {
  ovo: { um: 'ovo', varios: 'ovos', venda: 8 },
  laranja: { um: 'laranja', varios: 'laranjas', venda: 10 },
  leite: { um: 'litro de leite', varios: 'litros de leite', venda: 30 },
  mel: { um: 'pote de mel', varios: 'potes de mel', venda: 60 },
  // do moinho e do engenho (FABRICAS): valem mais do que o que entrou neles
  farinha: { um: 'saco de farinha', varios: 'sacos de farinha', venda: 330 },
  fuba: { um: 'saco de fubá', varios: 'sacos de fubá', venda: 220 },
  rapadura: { um: 'rapadura', varios: 'rapaduras', venda: 1150 },
  melado: { um: 'garrafa de melado', varios: 'garrafas de melado', venda: 760 },
};
export const ITENS = Object.keys(ITEM) as ItemId[];
export const quantosItens = (id: ItemId, n: number) => plural(n, ITEM[id].um, ITEM[id].varios);

/** o que cabe no celeiro: colheitas, ovos e laranjas */
export type Guardado = CropId | ItemId;
export type Estoque = Partial<Record<Guardado, number>>;
export const ehItem = (id: Guardado): id is ItemId => id in ITEM;
export const nomeDe = (id: Guardado, n: number) => (ehItem(id) ? quantosItens(id, n) : quantas(id, n));
/** preço de tabela (o mercado mexe nele: precoAgora) */
export const precoDe = (id: Guardado) => (ehItem(id) ? ITEM[id].venda : CROP[id].venda);

// Mercado: o preço de venda muda a cada hora cheia do relógio. Em cada hora uma coisa paga o dobro (ALTA), outra
// paga a metade (BAIXA) e o resto varia um pouco; a hora seguinte já se sabe, para dar vontade de voltar na hora
// certa. Sorteado pela `sorte` do sítio, então cada um tem o seu mercado. Pedidos e pratos não mudam com ele.
export const HORA_MERCADO = 3_600_000;
export const ALTA = 2;
export const BAIXA = 0.5;
export const horaDoMercado = (now: number) => Math.floor(now / HORA_MERCADO);
/** quando o preço desta hora acaba */
export const fimDoMercado = (now: number) => (horaDoMercado(now) + 1) * HORA_MERCADO;
export interface Mercado {
  alta: Guardado;
  baixa: Guardado;
  fator: Partial<Record<Guardado, number>>;
}
/** O que entra no sorteio da alta e da baixa: o que já dá para ter. */
function noMercado(s: Save): Guardado[] {
  const nivel = nivelDe(s.xp).nivel;
  const out: Guardado[] = CROPS.filter((c) => c.nivel <= nivel).map((c) => c.id);
  if (ninhoAberto(s)) out.push('ovo');
  if (arvoresAbertas(s)) out.push('laranja');
  for (const c of CRIACOES) if (bichos(s, c.id)) out.push(c.item);
  for (const f of FABRICAS) if (s.fabrica?.[f.id]) for (const pr of PRODUTOS) if (pr.fab === f.id) out.push(pr.id);
  return out;
}
/** O mercado da hora `h` (use horaDoMercado(now); h + 1 é a próxima). */
export function mercado(s: Save, h: number): Mercado {
  const rnd = sorteador(s.sorte ^ hashTexto(`mercado#${h}`));
  const ids: Guardado[] = [...CROPS.map((c) => c.id), ...ITENS];
  const fator: Partial<Record<Guardado, number>> = {};
  // o resto: de 80% a 125%, de 5 em 5
  for (const id of ids) fator[id] = 0.8 + Math.floor(rnd() * 10) * 0.05;
  const pool = noMercado(s);
  const alta = pool[Math.floor(rnd() * pool.length)];
  const outros = pool.filter((id) => id !== alta);
  const baixa = outros.length ? outros[Math.floor(rnd() * outros.length)] : alta;
  if (baixa !== alta) fator[baixa] = BAIXA;
  fator[alta] = ALTA;
  return { alta, baixa, fator };
}
/** Quanto paga cada um agora, no mercado desta hora. */
export const precoAgora = (s: Save, id: Guardado, now: number) =>
  Math.max(1, Math.round(precoDe(id) * (mercado(s, horaDoMercado(now)).fator[id] ?? 1) * (1 + BANCA * nivelMelhoria(s, 'banca'))));

/** Celeiro: começa com CELEIRO_BASE lugares e cada ampliação (preços em PRECO_CELEIRO) dá mais CELEIRO_MAIS. */
export const CELEIRO_BASE = 40;
export const CELEIRO_MAIS = 20;
export const PRECO_CELEIRO = [300, 700, 1500, 3000, 6000, 12000, 25000];
export const capacidade = (s: Save) => CELEIRO_BASE + CELEIRO_MAIS * s.celeiro;
export const ocupado = (s: Save) => Object.values(s.estoque).reduce((a, x) => a + (x ?? 0), 0);
export const temNo = (s: Save, id: Guardado) => s.estoque[id] ?? 0;
/** Preço da próxima ampliação, ou null se já está no máximo. */
export const precoCeleiro = (s: Save): number | null => PRECO_CELEIRO[s.celeiro] ?? null;

function guardarSemLimite(s: Save, id: Guardado, n: number) {
  if (n > 0) s.estoque[id] = temNo(s, id) + n;
}

/** Guarda no celeiro o que couber; o resto é vendido na hora. */
export function guardar(s: Save, id: Guardado, n: number, now: number): { guardou: number; moedas: number } {
  const guardou = Math.max(0, Math.min(n, capacidade(s) - ocupado(s)));
  guardarSemLimite(s, id, guardou);
  const moedas = (n - guardou) * precoAgora(s, id, now);
  s.moedas += moedas;
  avancarMeta(s, 'vender', moedas);
  return { guardou, moedas };
}

function tirar(s: Save, id: Guardado, n: number) {
  const x = temNo(s, id) - n;
  if (x > 0) s.estoque[id] = x;
  else delete s.estoque[id];
}

export function venderItem(s: Save, id: Guardado, now: number, n = temNo(s, id)): Resultado {
  if (n <= 0 || temNo(s, id) < n) return nao('Não tem isso no celeiro para vender.');
  const v = n * precoAgora(s, id, now);
  tirar(s, id, n);
  s.moedas += v;
  avancarMeta(s, 'vender', v);
  feito(s, 'vender');
  return ok(v, 0);
}

/** Quanto de cada cultura os pedidos abertos pedem, somados (o que vale guardar no celeiro em vez de vender). */
/** Quantos pés vivos dessa cultura estão na horta (crescendo ou prontos para colher). */
export const naHorta = (s: Save, id: CropId) => s.plots.reduce((n, p) => n + (p.k === 'plantado' && p.crop === id && !p.morta ? 1 : 0), 0);

export function paraPedidos(s: Save, now: number): Partial<Record<CropId, number>> {
  const out: Partial<Record<CropId, number>> = {};
  for (const p of s.pedidos?.lista ?? []) {
    if (!pedidoAberto(p, now)) continue;
    for (const [id, n] of p.itens) out[id] = (out[id] ?? 0) + n;
  }
  return out;
}

/** Quanto dá para vender disso sem mexer no que os pedidos abertos pedem. */
export const sobraDe = (s: Save, id: Guardado, now: number, pedidos = paraPedidos(s, now)) =>
  Math.max(0, temNo(s, id) - (pedidos[id as CropId] ?? 0));

/** Vende tudo o que está no celeiro; com `guardar`, deixa o que os pedidos abertos pedem. */
export function venderTudo(s: Save, now: number, guardar = false): Resultado {
  const pedidos = guardar ? paraPedidos(s, now) : {};
  const vende = (Object.keys(s.estoque) as Guardado[]).map((id) => [id, sobraDe(s, id, now, pedidos)] as const).filter(([, n]) => n > 0);
  const v = vende.reduce((a, [id, n]) => a + n * precoAgora(s, id, now), 0);
  if (!v) return nao(guardar && ocupado(s) ? 'Tudo o que tem no celeiro é para os pedidos.' : 'O celeiro está vazio.');
  for (const [id, n] of vende) tirar(s, id, n);
  s.moedas += v;
  avancarMeta(s, 'vender', v);
  feito(s, 'vender');
  return ok(v, 0);
}

export function ampliarCeleiro(s: Save): Resultado {
  const preco = precoCeleiro(s);
  if (preco === null) return nao('O celeiro já está do maior tamanho.');
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para ampliar o celeiro.`);
  s.moedas -= preco;
  s.celeiro++;
  feito(s, 'obra');
  return ok(-preco);
}

/** cada galinha bota um ovo a cada tanto de tempo acordada (as 4 do começo: um ovo a cada 50 s de dia) */
export const OVO_GALINHA = 200_000;
export const GALINHAS_INICIAIS = 4;
/** sem galinheiro ficam só as do começo; com ele, até GALINHAS_MAX */
export const GALINHAS_MAX = 10;
export const NIVEL_GALINHEIRO = 3;
export const PRECO_GALINHEIRO = 600;
/** preço de cada galinha nova: sobe um pouco a cada uma */
export const precoGalinha = (s: Save) => 120 + 40 * (s.galinhas - GALINHAS_INICIAIS);
/** o ninho cabe um ovo e meio por galinha (6 com as 4 do começo) */
export const ninhoMax = (s: Save) => Math.ceil(s.galinhas * 1.5);
/** As galinhas dormem de DORME a ACORDA (hora do dia do jogo, 0 a 1: escurece às 0,75 e clareia às 0,25). */
export const DORME = 0.8;
export const ACORDA = 0.22;
export const dormindo = (now: number) => {
  const h = horaDoJogo(now);
  return h >= DORME || h < ACORDA;
};
/** Quanto tempo (ms) as galinhas ficam acordadas entre a e b. */
export function acordadas(a: number, b: number): number {
  if (b <= a) return 0;
  // dias inteiros contados à parte e frações pequenas, arredondado ao ms: em timestamps grandes a conta
  // direta deixa sobra de ponto flutuante (dava 0,0001 ms numa noite inteira)
  const ua = a / DIA_DO_JOGO + 0.3;
  const ub = b / DIA_DO_JOGO + 0.3;
  const da = Math.floor(ua);
  const db = Math.floor(ub);
  const g = (f: number) => Math.min(DORME - ACORDA, Math.max(0, f - ACORDA));
  return Math.max(0, Math.round(((db - da) * (DORME - ACORDA) + g(ub - db) - g(ua - da)) * DIA_DO_JOGO));
}

/** o ninho abre depois das primeiras colheitas (o começo fica só na horta) */
export const NINHO_COLHEITAS = 3;
export const ARVORES = [0, 1, 2];
export const FRUTA_TEMPO = 6 * 60_000;
export const FRUTAS_POR_ARVORE = 3;
export const NIVEL_ARVORES = 2;
export const NIVEL_COZINHA = 2;
/** fogões: começa com 1; os outros se compram (preço do 2º, do 3º) */
export const FOGOES_MAX = 3;
export const PRECO_FOGAO = [400, 1500];

export const ninhoAberto = (s: Save) => s.colheitas >= NINHO_COLHEITAS;

/** Ovos no ninho com fração (o que está vindo), sem passar do que cabe. */
function ovosAgora(s: Save, now: number): number {
  return Math.min(ninhoMax(s), s.ovosP + (acordadas(s.ninho, now) * s.galinhas * fatorTrato(s)) / OVO_GALINHA);
}

export function ovosNoNinho(s: Save, now: number): number {
  if (!ninhoAberto(s)) return 0;
  // a folguinha é do arredondamento das contas com o relógio (ms desde 1970)
  return Math.floor(ovosAgora(s, now) + 1e-6);
}

/** Põe o ninho em dia (antes de mudar quantas galinhas tem). */
function contarOvos(s: Save, now: number) {
  s.ovosP = ovosAgora(s, now);
  s.ninho = now;
}

export function recolherOvos(s: Save, now: number): Resultado {
  const n = ovosNoNinho(s, now);
  if (!n) return nao('Ainda não tem ovo no ninho.');
  // o ovo que está vindo continua vindo (ninho cheio parou de contar)
  contarOvos(s, now);
  s.ovosP = s.ovosP >= ninhoMax(s) ? 0 : s.ovosP - n;
  const g = guardar(s, 'ovo', n, now);
  feito(s, 'ovo', n);
  s.xp += 1;
  return ok(g.moedas, 1);
}

export const galinheiroAberto = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_GALINHEIRO;

export function construirGalinheiro(s: Save): Resultado {
  if (s.galinheiro) return nao('O galinheiro já está de pé.');
  if (!galinheiroAberto(s)) return nao(`O galinheiro libera no nível ${NIVEL_GALINHEIRO}.`);
  if (s.moedas < PRECO_GALINHEIRO) return nao(`Faltam ${PRECO_GALINHEIRO - s.moedas} moedas para o galinheiro.`);
  s.moedas -= PRECO_GALINHEIRO;
  s.galinheiro = 1;
  feito(s, 'obra');
  return ok(-PRECO_GALINHEIRO);
}

export function comprarGalinha(s: Save, now: number): Resultado {
  if (!s.galinheiro) return nao('Para ter mais galinhas, precisa de um galinheiro.');
  if (s.galinhas >= GALINHAS_MAX) return nao('O galinheiro está cheio.');
  const preco = precoGalinha(s);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para a galinha.`);
  contarOvos(s, now);
  s.moedas -= preco;
  s.galinhas++;
  return ok(-preco);
}

export const arvoresAbertas = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_ARVORES;
export const arvorePronta = (s: Save, k: number, now: number) => arvoresAbertas(s) && now - s.arvores[k] >= FRUTA_TEMPO;
export const faltaArvore = (s: Save, k: number, now: number) => Math.max(0, s.arvores[k] + FRUTA_TEMPO - now);

export function colherArvore(s: Save, k: number, now: number): Resultado {
  if (!arvoresAbertas(s)) return nao(`As laranjeiras dão fruta a partir do nível ${NIVEL_ARVORES}.`);
  if (!arvorePronta(s, k, now)) return nao('As laranjas ainda estão verdes.');
  s.arvores[k] = now;
  const g = guardar(s, 'laranja', FRUTAS_POR_ARVORE, now);
  feito(s, 'laranja', FRUTAS_POR_ARVORE);
  s.xp += 1;
  return ok(g.moedas, 1);
}

export type ReceitaId = 'mexidos' | 'suco' | 'bolo' | 'pamonha' | 'molho' | 'geleia' | 'doce' | 'salada' | 'cha' | 'pudim' | 'mingau' | 'queijo' | 'bolo-mel' | 'tropeiro' | 'pao' | 'molho-pimenta' | 'doce-abacaxi' | 'suco-uva' | 'bolo-fuba' | 'torta' | 'broa' | 'doce-leite' | 'pao-mel' | 'bolo-mandioca' | 'cafe-leite';
export interface Receita {
  id: ReceitaId;
  nome: string;
  nivel: number;
  ovo: number;
  laranja: number;
  leite?: number;
  mel?: number;
  /** o que vem do moinho e do engenho */
  itens?: [ItemId, number][];
  crops: [CropId, number][];
  /** segundos no fogo, depois de juntar tudo */
  tempo: number;
  venda: number;
  xp: number;
}
export const RECEITAS: Receita[] = [
  { id: 'mexidos', nome: 'Ovos mexidos', nivel: 2, ovo: 3, laranja: 0, crops: [], tempo: 60, venda: 45, xp: 3 },
  { id: 'suco', nome: 'Suco de laranja', nivel: 2, ovo: 0, laranja: 3, crops: [], tempo: 60, venda: 55, xp: 3 },
  { id: 'bolo', nome: 'Bolo de cenoura', nivel: 2, ovo: 2, laranja: 0, crops: [['cenoura', 3]], tempo: 3 * 60, venda: 170, xp: 8 },
  { id: 'pamonha', nome: 'Pamonha', nivel: 3, ovo: 0, laranja: 0, crops: [['milho', 4]], tempo: 4 * 60, venda: 320, xp: 12 },
  { id: 'molho', nome: 'Molho de tomate', nivel: 4, ovo: 0, laranja: 1, crops: [['tomate', 3]], tempo: 5 * 60, venda: 420, xp: 15 },
  { id: 'geleia', nome: 'Geleia de morango', nivel: 5, ovo: 0, laranja: 2, crops: [['morango', 3]], tempo: 6 * 60, venda: 650, xp: 22 },
  { id: 'doce', nome: 'Doce de abóbora', nivel: 6, ovo: 2, laranja: 0, crops: [['abobora', 2]], tempo: 8 * 60, venda: 680, xp: 26 },
  { id: 'salada', nome: 'Salada de frutas', nivel: 8, ovo: 0, laranja: 3, crops: [['melancia', 1], ['morango', 2]], tempo: 10 * 60, venda: 1150, xp: 40 },
  // com o curral e o apiário
  { id: 'pudim', nome: 'Pudim de leite', nivel: 4, ovo: 3, laranja: 0, leite: 2, crops: [], tempo: 4 * 60, venda: 300, xp: 12 },
  { id: 'mingau', nome: 'Mingau de milho', nivel: 4, ovo: 0, laranja: 0, leite: 2, crops: [['milho', 3]], tempo: 5 * 60, venda: 420, xp: 15 },
  { id: 'queijo', nome: 'Queijo da roça', nivel: 5, ovo: 0, laranja: 0, leite: 6, crops: [], tempo: 8 * 60, venda: 560, xp: 20 },
  { id: 'cha', nome: 'Chá de laranja com mel', nivel: 6, ovo: 0, laranja: 2, mel: 1, crops: [], tempo: 2 * 60, venda: 220, xp: 8 },
  { id: 'bolo-mel', nome: 'Bolo de mel', nivel: 6, ovo: 3, laranja: 0, leite: 1, mel: 2, crops: [], tempo: 6 * 60, venda: 520, xp: 20 },
  // com as sementes de 2026-12-14
  { id: 'tropeiro', nome: 'Feijão tropeiro', nivel: 3, ovo: 2, laranja: 0, crops: [['feijao', 4]], tempo: 3 * 60, venda: 260, xp: 10 },
  { id: 'pao', nome: 'Pão caseiro', nivel: 5, ovo: 1, laranja: 0, crops: [['trigo', 3]], tempo: 6 * 60, venda: 540, xp: 20 },
  { id: 'molho-pimenta', nome: 'Molho de pimenta', nivel: 7, ovo: 0, laranja: 0, crops: [['pimenta', 2], ['tomate', 2]], tempo: 8 * 60, venda: 1000, xp: 34 },
  { id: 'doce-abacaxi', nome: 'Doce de abacaxi', nivel: 9, ovo: 0, laranja: 1, crops: [['abacaxi', 2]], tempo: 8 * 60, venda: 1200, xp: 42 },
  { id: 'suco-uva', nome: 'Suco de uva', nivel: 10, ovo: 0, laranja: 2, crops: [['uva', 2]], tempo: 10 * 60, venda: 2100, xp: 60 },
  // com o moinho e o engenho (2026-12-15)
  { id: 'bolo-fuba', nome: 'Bolo de fubá', nivel: 11, ovo: 2, laranja: 0, leite: 1, itens: [['fuba', 1]], crops: [], tempo: 6 * 60, venda: 420, xp: 18 },
  { id: 'torta', nome: 'Torta de morango', nivel: 11, ovo: 2, laranja: 0, itens: [['farinha', 1]], crops: [['morango', 3]], tempo: 10 * 60, venda: 1250, xp: 44 },
  { id: 'broa', nome: 'Broa de milho', nivel: 11, ovo: 1, laranja: 0, mel: 1, itens: [['fuba', 2]], crops: [], tempo: 8 * 60, venda: 720, xp: 28 },
  { id: 'doce-leite', nome: 'Doce de leite', nivel: 12, ovo: 0, laranja: 0, leite: 4, itens: [['rapadura', 1]], crops: [], tempo: 12 * 60, venda: 1900, xp: 60 },
  // com as culturas de voltar depois (2026-12-15)
  { id: 'bolo-mandioca', nome: 'Bolo de mandioca', nivel: 4, ovo: 2, laranja: 0, crops: [['mandioca', 2]], tempo: 6 * 60, venda: 760, xp: 26 },
  { id: 'cafe-leite', nome: 'Café com leite', nivel: 6, ovo: 0, laranja: 0, leite: 2, crops: [['cafe', 1]], tempo: 3 * 60, venda: 780, xp: 26 },
  { id: 'pao-mel', nome: 'Pão de mel', nivel: 13, ovo: 1, laranja: 0, mel: 2, itens: [['farinha', 1], ['melado', 1]], crops: [], tempo: 14 * 60, venda: 1900, xp: 66 },
];
export const RECEITA = Object.fromEntries(RECEITAS.map((r) => [r.id, r])) as Record<ReceitaId, Receita>;

/** Uma panela no fogo: cozinha desde ini e fica pronta em `d` ms; paga `v` (com as panelas de ferro). */
export interface Panela {
  r: ReceitaId;
  ini: number;
  d?: number;
  v?: number;
}
/** quanto tempo (ms) o prato leva no fogo, com as panelas de ferro */
export const tempoReceita = (s: Save, r: Receita) => Math.round(r.tempo * 1000 * (1 - PANELA_TEMPO * nivelMelhoria(s, 'panela')));
/** quanto o prato vale, com as panelas de ferro */
export const vendaReceita = (s: Save, r: Receita) => Math.round(r.venda * (1 + PANELA_VALOR * nivelMelhoria(s, 'panela')));
export const duracaoPanela = (p: Panela) => p.d ?? RECEITA[p.r].tempo * 1000;
export const valorPanela = (p: Panela) => p.v ?? RECEITA[p.r].venda;

export const cozinhaAberta = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_COZINHA;

export function estadoPanela(p: Panela, now: number): 'cozinhando' | 'pronta' {
  return now - p.ini >= duracaoPanela(p) ? 'pronta' : 'cozinhando';
}

/** Os ingredientes da receita: [o que, quanto]. */
export function ingredientes(r: Receita): [Guardado, number][] {
  const out: [Guardado, number][] = [];
  if (r.ovo) out.push(['ovo', r.ovo]);
  if (r.laranja) out.push(['laranja', r.laranja]);
  if (r.leite) out.push(['leite', r.leite]);
  if (r.mel) out.push(['mel', r.mel]);
  return out.concat(r.itens ?? [], r.crops);
}

/** O que falta no celeiro para a receita, por extenso ("2 cenouras"). */
export function faltaPara(s: Save, r: Receita): string[] {
  return ingredientes(r)
    .filter(([id, n]) => temNo(s, id) < n)
    .map(([id, n]) => nomeDe(id, n - temNo(s, id)));
}

export function cozinhar(s: Save, k: number, id: ReceitaId, now: number): Resultado {
  const r = RECEITA[id];
  if (!cozinhaAberta(s)) return nao(`A cozinha abre no nível ${NIVEL_COZINHA}.`);
  if (k < 0 || k >= s.fogao.length || s.fogao[k]) return nao('Esse fogão está ocupado.');
  if (nivelDe(s.xp).nivel < r.nivel) return nao(`${r.nome} libera no nível ${r.nivel}.`);
  const falta = faltaPara(s, r);
  if (falta.length) return nao(`Faltam ${falta.join(' e ')} no celeiro.`);
  for (const [g, n] of ingredientes(r)) tirar(s, g, n);
  const p: Panela = { r: id, ini: now };
  if (nivelMelhoria(s, 'panela')) {
    p.d = tempoReceita(s, r);
    p.v = vendaReceita(s, r);
  }
  s.fogao[k] = p;
  return ok();
}

/** Preço do próximo fogão, ou null se já tem todos. */
export const precoFogao = (s: Save): number | null => (s.fogao.length < FOGOES_MAX ? PRECO_FOGAO[s.fogao.length - 1] : null);

export function comprarFogao(s: Save): Resultado {
  if (!cozinhaAberta(s)) return nao(`A cozinha abre no nível ${NIVEL_COZINHA}.`);
  const preco = precoFogao(s);
  if (preco === null) return nao('A cozinha já está cheia de fogões.');
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para o fogão.`);
  s.moedas -= preco;
  s.fogao.push(null);
  feito(s, 'obra');
  return ok(-preco);
}

/** Tira o prato pronto do fogo: vende na hora. */
export function servir(s: Save, k: number, now: number): Resultado {
  const p = s.fogao[k];
  if (!p || estadoPanela(p, now) !== 'pronta') return nao('Ainda não está pronto.');
  const r = RECEITA[p.r];
  const v = valorPanela(p);
  s.fogao[k] = null;
  s.moedas += v;
  s.xp += r.xp;
  avancarMeta(s, 'vender', v);
  feito(s, 'prato');
  return ok(v, r.xp);
}

// ---------- melhorias e criações ----------
// O que fazer com as moedas depois de limpar o terreno (pedido do Rafael em 2026-12-14: "juntei 25 mil e não sei mais o
// que fazer"): melhorias com níveis, cada vez mais caras, que deixam o sítio mais forte, e criações novas que mudam o
// mapa (curral com vacas que dão leite, apiário com colmeias que dão mel), cada uma com o seu relógio.

export type MelhoriaId = 'regador' | 'adubo' | 'trato' | 'panela' | 'banca' | 'latas' | 'joaninha';
export interface Melhoria {
  id: MelhoriaId;
  nome: string;
  /** o que faz no nível n (n >= 1) */
  efeito: (n: number) => string;
  nivel: number;
  /** preço de cada nível (o tamanho é o nível máximo) */
  precos: number[];
}
/** regador: +10% de velocidade por nível (nas plantas plantadas depois) */
export const REGADOR = 0.1;
/** adubo: chance de colher uma a mais, por nível */
export const CHANCE_ADUBO = 0.2;
/** trato: galinhas, vacas e abelhas produzem 15% mais rápido por nível */
export const TRATO = 0.15;
/** panelas de ferro: pratos 10% mais rápidos e 10% mais caros por nível */
export const PANELA_TEMPO = 0.1;
export const PANELA_VALOR = 0.1;
/** banca na feira: +5% em tudo o que se vende do celeiro, por nível */
export const BANCA = 0.05;
/** latas no espantalho: os corvos demoram 40% mais para voltar e 4 s a mais para comer, por nível */
export const LATAS_ESPERA = 0.4;
export const LATAS_TEMPO = 4000;
/** joaninhas: por nível, a praga demora 10 min a mais para matar e 12% das vezes nem chega */
export const JOANINHA_TEMPO = 10 * 60_000;
export const JOANINHA_EVITA = 0.12;
export const MELHORIAS: Melhoria[] = [
  { id: 'regador', nome: 'Regador', nivel: 2, efeito: (n) => `As plantas crescem ${Math.round(REGADOR * n * 100)}% mais rápido`, precos: [800, 2500, 6000, 14000, 30000] },
  { id: 'adubo', nome: 'Adubo', nivel: 3, efeito: (n) => `${Math.round(CHANCE_ADUBO * n * 100)}% de chance de colher uma a mais`, precos: [1200, 3500, 8000, 18000, 40000] },
  { id: 'trato', nome: 'Trato dos bichos', nivel: 3, efeito: (n) => `Galinhas, vacas e abelhas produzem ${Math.round(TRATO * n * 100)}% mais rápido`, precos: [1000, 3000, 7000, 15000, 32000] },
  { id: 'panela', nome: 'Panelas de ferro', nivel: 2, efeito: (n) => `Pratos ficam prontos ${Math.round(PANELA_TEMPO * n * 100)}% mais rápido e valem ${Math.round(PANELA_VALOR * n * 100)}% a mais`, precos: [1500, 4000, 9000, 20000, 45000] },
  { id: 'banca', nome: 'Banca na feira', nivel: 4, efeito: (n) => `Tudo o que você vende do celeiro paga ${Math.round(BANCA * n * 100)}% a mais`, precos: [2500, 6000, 13000, 28000, 60000] },
  // proteção (2026-12-15, o Rafael: "deveria ter alguma forma de prevenir"): baratas no começo, para dar para comprar logo
  { id: 'joaninha', nome: 'Joaninhas', nivel: 3, efeito: (n) => `A praga nem chega ${Math.round(JOANINHA_EVITA * n * 100)}% das vezes e demora ${Math.round((PRAGA_MATA + JOANINHA_TEMPO * n) / 60_000)} min para matar`, precos: [500, 1500, 4000, 9000, 20000] },
  { id: 'latas', nome: 'Latas no espantalho', nivel: 4, efeito: (n) => `Os corvos vêm ${Math.round(100 - 100 / (1 + LATAS_ESPERA * n))}% menos e demoram ${(CORVO_COME + LATAS_TEMPO * n) / 1000} s para comer`, precos: [500, 1500, 4000, 9000, 20000] },
];
export const MELHORIA = Object.fromEntries(MELHORIAS.map((m) => [m.id, m])) as Record<MelhoriaId, Melhoria>;
export const nivelMelhoria = (s: Save, id: MelhoriaId) => s.melhorias[id] ?? 0;
/** Preço do próximo nível, ou null se já está no máximo. */
export const precoMelhoria = (s: Save, id: MelhoriaId): number | null => MELHORIA[id].precos[nivelMelhoria(s, id)] ?? null;
export const velocidadeRegador = (s: Save) => 1 + REGADOR * nivelMelhoria(s, 'regador');
export const fatorTrato = (s: Save) => 1 + TRATO * nivelMelhoria(s, 'trato');

export function melhorar(s: Save, id: MelhoriaId, now: number): Resultado {
  const m = MELHORIA[id];
  if (nivelDe(s.xp).nivel < m.nivel) return nao(`${m.nome} libera no nível ${m.nivel}.`);
  const preco = precoMelhoria(s, id);
  if (preco === null) return nao(`${m.nome} já está no máximo.`);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para ${m.nome.toLowerCase()}.`);
  // o que já foi produzido fica no ritmo antigo
  if (id === 'trato') {
    contarOvos(s, now);
    for (const c of CRIACOES) contarCriacao(s, c.id, now);
  }
  s.moedas -= preco;
  s.melhorias[id] = nivelMelhoria(s, id) + 1;
  feito(s, 'obra');
  return ok(-preco);
}

export type CriacaoId = 'vaca' | 'abelha';
export interface Criacao {
  id: CriacaoId;
  /** o lugar que se constrói */
  obra: string;
  /** o bicho (ou a colmeia), no singular e no plural */
  um: string;
  varios: string;
  item: ItemId;
  /** ms para cada bicho dar um item */
  tempo: number;
  /** quanto cabe esperando para ser recolhido, por bicho */
  cabe: number;
  nivel: number;
  /** preço da obra (já vem com um bicho) */
  preco: number;
  max: number;
  /** preço do próximo bicho, tendo n */
  mais: (n: number) => number;
}
export const CRIACOES: Criacao[] = [
  { id: 'vaca', obra: 'Curral', um: 'vaca', varios: 'vacas', item: 'leite', tempo: 3 * 60_000, cabe: 8, nivel: 4, preco: 4000, max: 5, mais: (n) => 1500 * n },
  { id: 'abelha', obra: 'Apiário', um: 'colmeia', varios: 'colmeias', item: 'mel', tempo: 5 * 60_000, cabe: 6, nivel: 6, preco: 10000, max: 5, mais: (n) => 3000 * n },
];
export const CRIACAO = Object.fromEntries(CRIACOES.map((c) => [c.id, c])) as Record<CriacaoId, Criacao>;
/** quantos bichos (0: ainda não construiu) */
export const bichos = (s: Save, id: CriacaoId) => s.criacao[id]?.n ?? 0;
export const criacaoAberta = (s: Save, id: CriacaoId) => nivelDe(s.xp).nivel >= CRIACAO[id].nivel;
export const cabeNaCriacao = (s: Save, id: CriacaoId) => CRIACAO[id].cabe * bichos(s, id);
/** Preço do próximo bicho, ou null se está cheio (ou nem construiu). */
export const precoBicho = (s: Save, id: CriacaoId): number | null => {
  const n = bichos(s, id);
  return n && n < CRIACAO[id].max ? CRIACAO[id].mais(n) : null;
};

function prontosAgora(s: Save, id: CriacaoId, now: number): number {
  const c = s.criacao[id];
  if (!c) return 0;
  return Math.min(cabeNaCriacao(s, id), c.p + (Math.max(0, now - c.t) * c.n * fatorTrato(s)) / CRIACAO[id].tempo);
}
/** Quantos itens prontos para recolher. */
export const prontosNaCriacao = (s: Save, id: CriacaoId, now: number) => Math.floor(prontosAgora(s, id, now) + 1e-6);
/** Quanto falta (ms) para o próximo item, ou 0 se está cheio. */
export function proximoDaCriacao(s: Save, id: CriacaoId, now: number): number {
  const c = s.criacao[id];
  if (!c) return 0;
  const x = prontosAgora(s, id, now);
  if (x >= cabeNaCriacao(s, id)) return 0;
  return Math.ceil(((Math.floor(x + 1e-6) + 1 - x) * CRIACAO[id].tempo) / (c.n * fatorTrato(s)));
}
function contarCriacao(s: Save, id: CriacaoId, now: number) {
  const c = s.criacao[id];
  if (!c) return;
  c.p = prontosAgora(s, id, now);
  c.t = now;
}

export function construirCriacao(s: Save, id: CriacaoId, now: number): Resultado {
  const c = CRIACAO[id];
  if (bichos(s, id)) return nao(`O ${c.obra.toLowerCase()} já está de pé.`);
  if (!criacaoAberta(s, id)) return nao(`${c.obra} libera no nível ${c.nivel}.`);
  if (s.moedas < c.preco) return nao(`Faltam ${c.preco - s.moedas} moedas para o ${c.obra.toLowerCase()}.`);
  s.moedas -= c.preco;
  s.criacao[id] = { n: 1, t: now, p: 0 };
  feito(s, 'obra');
  return ok(-c.preco);
}

export function comprarBicho(s: Save, id: CriacaoId, now: number): Resultado {
  const c = CRIACAO[id];
  if (!bichos(s, id)) return nao(`Construa o ${c.obra.toLowerCase()} primeiro.`);
  const preco = precoBicho(s, id);
  if (preco === null) return nao(`O ${c.obra.toLowerCase()} está cheio.`);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas para mais uma ${c.um}.`);
  contarCriacao(s, id, now);
  s.moedas -= preco;
  s.criacao[id]!.n++;
  return ok(-preco);
}

export function recolherCriacao(s: Save, id: CriacaoId, now: number): Resultado {
  const c = CRIACAO[id];
  const n = prontosNaCriacao(s, id, now);
  if (!n) return nao(`Ainda não tem ${ITEM[c.item].um} para recolher.`);
  contarCriacao(s, id, now);
  const st = s.criacao[id]!;
  st.p = st.p >= cabeNaCriacao(s, id) ? 0 : st.p - n;
  const g = guardar(s, c.item, n, now);
  const xp = 1 + Math.floor(n / 3);
  s.xp += xp;
  return ok(g.moedas, xp);
}

// ---------- objetivos (o guia do começo) e tarefas do dia ----------
// Sempre um próximo passo na tela (2026-12-14, pedido do Rafael: "mais viciante e legal"). Primeiro o guia: uma fila
// de objetivos, um de cada vez, que apresenta o sítio (ninho, celeiro, cartas, cozinha, pedidos, obras) e paga um
// prêmio em cada um. Acabou o guia, entram as tarefas do dia: três por dia, sorteadas pela `sorte` e o dia local, e um
// baú para quem fecha as três. O prêmio só entra quando a pessoa toca para receber.

/** O que o jogo conta para os objetivos e as tarefas. `vender` é uma venda no celeiro; `moedas` é o que se ganhou. */
export type Feito = 'colher' | 'vender' | 'moedas' | 'pedido' | 'ovo' | 'laranja' | 'prato' | 'comprar-carta' | 'usar-carta' | 'limpar' | 'sorte' | 'obra' | 'abrir' | 'fio';
const FEITOS: Feito[] = ['colher', 'vender', 'moedas', 'pedido', 'ovo', 'laranja', 'prato', 'comprar-carta', 'usar-carta', 'limpar', 'sorte', 'obra', 'abrir', 'fio'];

export interface Recompensa {
  moedas?: number;
  xp?: number;
  carta?: CartaId;
}

export interface Objetivo {
  id: string;
  txt: string;
  /** como se faz (aparece ao tocar no objetivo ainda por fazer) */
  dica: string;
  /** um Feito (conta enquanto o objetivo está na vez), o nível ou quantos canteiros limpos */
  tipo: Feito | 'nivel' | 'canteiros';
  alvo: number;
  premio: Recompensa;
}

/** A fila do guia. O save guarda a posição: objetivo novo entra só no fim. */
export const OBJETIVOS: Objetivo[] = [
  { id: 'colher', txt: 'Colha 3 plantações', dica: 'Toque num canteiro para arar, de novo para plantar e, quando crescer, para colher.', tipo: 'colher', alvo: 3, premio: { moedas: 30 } },
  { id: 'ovos', txt: 'Recolha os ovos do ninho', dica: 'As galinhas botam no ninho do terreiro. Quando tem ovo, aparece uma bolinha em cima: toque nela.', tipo: 'ovo', alvo: 1, premio: { moedas: 30 } },
  { id: 'vender', txt: 'Venda algo no celeiro', dica: 'O que você colhe fica no celeiro. Abra no botão vermelho do lado e venda.', tipo: 'vender', alvo: 1, premio: { moedas: 40 } },
  { id: 'nivel2', txt: 'Chegue ao nível 2', dica: 'Arar e colher dão xp. Cenoura dá o dobro da alface.', tipo: 'nivel', alvo: 2, premio: { carta: 'chuva' } },
  { id: 'carta', txt: 'Use uma carta', dica: 'Suas cartas ficam embaixo, do lado das sementes. Toque numa para usar.', tipo: 'usar-carta', alvo: 1, premio: { moedas: 50 } },
  { id: 'laranjas', txt: 'Colha as laranjas de uma laranjeira', dica: 'As laranjeiras ficam no fundo do sítio. Toque na bolinha da laranja quando aparecer.', tipo: 'laranja', alvo: 3, premio: { moedas: 40 } },
  { id: 'prato', txt: 'Sirva um prato da cozinha', dica: 'Abra a cozinha no botão da casa: 3 ovos viram ovos mexidos, 3 laranjas viram suco. Pronto, toque para servir.', tipo: 'prato', alvo: 1, premio: { moedas: 60, xp: 5 } },
  { id: 'terreno', txt: 'Limpe um terreno', dica: 'Toque num canteiro com mato para limpar e ganhar mais um lugar para plantar.', tipo: 'limpar', alvo: 1, premio: { carta: 'sementes' } },
  { id: 'pedido', txt: 'Entregue um pedido', dica: 'Veja os pedidos no botão da prancheta. Junte no celeiro o que pedem e toque em Entregar.', tipo: 'pedido', alvo: 1, premio: { moedas: 80 } },
  { id: 'feira', txt: 'Compre uma carta na feira', dica: 'A feira é o primeiro botão do lado: três cartas novas todo dia.', tipo: 'comprar-carta', alvo: 1, premio: { moedas: 50 } },
  { id: 'nivel3', txt: 'Chegue ao nível 3', dica: 'Pedidos e pratos dão bastante xp.', tipo: 'nivel', alvo: 3, premio: { carta: 'feira-boa' } },
  { id: 'obra', txt: 'Faça uma obra ou melhoria', dica: 'No botão do martelo: galinheiro, regador e outras. Ampliar o celeiro e comprar um fogão também valem.', tipo: 'obra', alvo: 1, premio: { moedas: 150 } },
  { id: 'canteiros', txt: 'Tenha 10 canteiros limpos', dica: 'Cada terreno limpo custa um pouco mais que o anterior.', tipo: 'canteiros', alvo: 10, premio: { moedas: 100, carta: 'arco-iris' } },
  // 2026-12-18, com a braçada: entra no fim da fila, e quem já tinha acabado o guia aprende a jogada nova por aqui
  { id: 'fio', txt: 'Emende 5 colheitas num traço só', dica: 'Arraste o dedo por plantas prontas coladas, sem soltar: cada uma emendada rende mais. Plante lado a lado para amadurecer junto.', tipo: 'fio', alvo: 5, premio: { moedas: 120, carta: 'feira-boa' } },
];

/** O objetivo da vez, ou null se o guia acabou. */
export const objetivoAtual = (s: Save): Objetivo | null => OBJETIVOS[s.guia.k] ?? null;
export const guiaAcabou = (s: Save) => s.guia.k >= OBJETIVOS.length;

/** Quanto do objetivo da vez já está feito (até o alvo). */
export function progressoObjetivo(s: Save): number {
  const o = objetivoAtual(s);
  if (!o) return 0;
  const p = o.tipo === 'nivel' ? nivelDe(s.xp).nivel : o.tipo === 'canteiros' ? liberados(s) : s.guia.p;
  return Math.min(o.alvo, p);
}
export const objetivoFeito = (s: Save) => {
  const o = objetivoAtual(s);
  return !!o && progressoObjetivo(s) >= o.alvo;
};

/** Põe o prêmio no sítio. Sem lugar na mão, a carta vira o preço dela em moedas (e volta `carta: undefined`). */
function premiar(s: Save, r: Recompensa): Recompensa {
  const out: Recompensa = {};
  let moedas = r.moedas ?? 0;
  if (r.carta) {
    if (s.mao.length < maoMax(s)) {
      s.mao.push(r.carta);
      out.carta = r.carta;
    } else moedas += CARTA[r.carta].preco;
  }
  if (moedas) out.moedas = moedas;
  if (r.xp) out.xp = r.xp;
  s.moedas += moedas;
  s.xp += r.xp ?? 0;
  return out;
}

export type Recebido = { ok: true; moedas: number; xp: number; premio: Recompensa } | { ok: false; motivo: string };
const recebido = (premio: Recompensa): Recebido => ({ ok: true, moedas: premio.moedas ?? 0, xp: premio.xp ?? 0, premio });

/** Recebe o prêmio do objetivo feito e passa para o próximo (acabou o guia: sorteia as tarefas de hoje). */
export function receberObjetivo(s: Save, now: number): Recebido {
  const o = objetivoAtual(s);
  if (!o) return nao('O guia já acabou.');
  if (!objetivoFeito(s)) return nao(o.dica);
  s.guia = { k: s.guia.k + 1, p: 0 };
  const premio = premiar(s, o.premio);
  tarefasDeHoje(s, now);
  return recebido(premio);
}

export interface Tarefa {
  tipo: Feito;
  alvo: number;
  crop?: CropId;
  /** quanto já fez */
  p: number;
  /** o prêmio (fechado quando a tarefa é sorteada) */
  moedas: number;
  xp: number;
  /** já recebeu o prêmio */
  pago: 0 | 1;
}
export interface TarefasDoDia {
  dia: string;
  lista: Tarefa[];
  /** já abriu o baú das três */
  bau: 0 | 1;
}
const tarefaOk = (t: Tarefa) =>
  !!t && FEITOS.includes(t.tipo) && typeof t.alvo === 'number' && t.alvo > 0 && typeof t.p === 'number' && typeof t.moedas === 'number' && typeof t.xp === 'number' && (t.crop === undefined || !!CROP[t.crop]);

/** As três tarefas do dia para o sítio (a mesma `sorte` no mesmo dia dá as mesmas). */
export function sortearTarefas(sorte: number, dia: string, nivel: number): Tarefa[] {
  const rnd = sorteador(sorte ^ hashTexto(`dia#${dia}`));
  const pode = CROPS.filter((c) => c.nivel <= nivel && curta(c));
  const c = pode[Math.floor(rnd() * pode.length)];
  const opcoes: Pick<Tarefa, 'tipo' | 'alvo' | 'crop'>[] = [
    { tipo: 'colher', alvo: Math.min(60, 10 + 5 * nivel) },
    { tipo: 'colher', crop: c.id, alvo: c.tempo <= 5 * 60 ? 12 : c.tempo <= 3600 ? 6 : 2 },
    { tipo: 'moedas', alvo: Math.max(200, Math.round((150 * Math.pow(nivel, 1.3)) / 50) * 50) },
    { tipo: 'pedido', alvo: nivel >= 6 ? 2 : 1 },
    { tipo: 'ovo', alvo: 6 },
    { tipo: 'usar-carta', alvo: 1 },
  ];
  if (nivel >= NIVEL_ARVORES) opcoes.push({ tipo: 'laranja', alvo: 9 });
  if (nivel >= NIVEL_COZINHA) opcoes.push({ tipo: 'prato', alvo: 2 });
  if (nivel >= 3) opcoes.push({ tipo: 'sorte', alvo: 1 });
  if (nivel >= 2) opcoes.push({ tipo: 'fio', alvo: Math.max(5, Math.min(10, 4 + Math.floor(nivel / 3))) });
  const lista: Tarefa[] = [];
  while (lista.length < 3) {
    // sem duas do mesmo tipo (as duas de colher não saem juntas)
    const livres = opcoes.filter((o) => !lista.some((t) => t.tipo === o.tipo));
    const o = livres[Math.floor(rnd() * livres.length)];
    lista.push({ ...o, p: 0, moedas: Math.round((30 + 20 * nivel) / 5) * 5, xp: 3 + nivel, pago: 0 });
  }
  // a primeira já vem feita (2026-12-15, efeito do progresso dado: cartão que já vem carimbado é completado mais vezes)
  lista.unshift({ tipo: 'abrir', alvo: 1, p: 1, moedas: Math.round((10 + 5 * nivel) / 5) * 5, xp: 1, pago: 0 });
  return lista;
}

export function textoTarefa(t: Pick<Tarefa, 'tipo' | 'alvo' | 'crop'>): string {
  const n = t.alvo;
  switch (t.tipo) {
    case 'colher':
      return t.crop ? `Colha ${quantas(t.crop, n)}` : `Colha ${plural(n, 'plantação', 'plantações')}`;
    case 'moedas':
      return `Ganhe ${n.toLocaleString('pt-BR')} moedas vendendo`;
    case 'pedido':
      return `Entregue ${plural(n, 'pedido', 'pedidos')}`;
    case 'ovo':
      return `Recolha ${plural(n, 'ovo', 'ovos')}`;
    case 'laranja':
      return `Colha ${plural(n, 'laranja', 'laranjas')}`;
    case 'prato':
      return `Sirva ${plural(n, 'prato', 'pratos')} da cozinha`;
    case 'usar-carta':
      return `Use ${plural(n, 'carta', 'cartas')}`;
    case 'comprar-carta':
      return `Compre ${plural(n, 'carta', 'cartas')}`;
    case 'sorte':
      return n === 1 ? 'Tire uma colheita gigante ou dourada' : `Tire ${n} colheitas gigantes ou douradas`;
    case 'vender':
      return `Venda ${n} ${n === 1 ? 'vez' : 'vezes'} no celeiro`;
    case 'limpar':
      return `Limpe ${plural(n, 'terreno', 'terrenos')}`;
    case 'obra':
      return `Faça ${plural(n, 'obra', 'obras')}`;
    case 'abrir':
      return 'Abra a roça hoje';
    case 'fio':
      return `Emende ${n} colheitas num traço só`;
  }
}

/** Um lembrete curto para a etiqueta, quando o texto sozinho engana (a de sorte não é de uma planta certa). */
export const notaTarefa = (t: Pick<Tarefa, 'tipo'>): string => (t.tipo === 'sorte' ? 'É sorte: vale qualquer planta' : '');

/**
 * O que está sendo procurado agora, por cultura: pedido aberto que o celeiro ainda não cobre, tarefa do dia e meta da
 * estação daquela cultura. Para marcar o pacotinho de semente e dizer o motivo.
 */
export function procuradas(s: Save, now: number): Partial<Record<CropId, string[]>> {
  const out: Partial<Record<CropId, string[]>> = {};
  const por = (id: CropId, txt: string) => (out[id] ??= []).push(txt);
  const pedidos = paraPedidos(s, now);
  for (const c of CROPS) {
    // o que já está crescendo conta: a bandeirinha some quando a horta cobre o pedido
    const falta = (pedidos[c.id] ?? 0) - temNo(s, c.id) - naHorta(s, c.id);
    if (falta > 0) por(c.id, `Pedido: plante mais ${quantas(c.id, falta)}`);
  }
  if (s.dia?.dia === chaveDoDia(now)) for (const t of s.dia.lista) if (t.tipo === 'colher' && t.crop && !tarefaFeita(t)) por(t.crop, `Tarefa do dia: colher mais ${t.alvo - t.p}`);
  const e = s.est;
  if (e && e.id === semanaDe(now) && !e.feita && e.meta.tipo === 'colher' && e.meta.crop) por(e.meta.crop, `Meta da estação: colher mais ${e.meta.alvo - e.prog}`);
  return out;
}

/** Como se faz a tarefa, numa frase (aparece embaixo dela, para ninguém ficar sem saber o que é). */
export function dicaTarefa(t: Pick<Tarefa, 'tipo' | 'alvo' | 'crop'>, nivel = 99): string {
  switch (t.tipo) {
    case 'colher':
      return t.crop ? `Plante ${CROP[t.crop].nome.toLowerCase()} na horta: fica pront${CROP[t.crop].g} em ${fmtTempo(CROP[t.crop].tempo)}.` : 'Qualquer planta da horta vale.';
    case 'moedas':
      return 'Vale o que você vende no celeiro, os pedidos e os pratos.';
    case 'pedido':
      return 'No botão da prancheta: junte no celeiro o que pedem e entregue.';
    case 'ovo':
      return 'No ninho do terreiro, na bolinha que aparece em cima.';
    case 'laranja':
      return 'Nas laranjeiras do fundo do sítio.';
    case 'prato':
      return 'Na cozinha da casa: escolha a receita e sirva quando ficar pronta.';
    case 'usar-carta':
      return 'As cartas ficam embaixo, do lado das sementes. Não tem? Compre na feira.';
    case 'comprar-carta':
      return 'Na feira, o primeiro botão do lado.';
    case 'sorte':
      return (
        'É sorte, não uma planta certa: qualquer colheita pode sair gigante (vale 3) ou dourada (vale 5). Quanto mais você colhe, mais chance.' +
        (nivel >= CROP.morango.nivel ? ' Morango do lado dobra a chance de gigante.' : '') +
        (nivel >= CROP.trigo.nivel ? ' O trigo sai dourado três vezes mais.' : '')
      );
    case 'vender':
      return 'No celeiro, o botão vermelho do lado.';
    case 'limpar':
      return 'Toque num canteiro com mato.';
    case 'obra':
      return 'No botão do martelo.';
    case 'abrir':
      return 'Essa você já fez: é só receber.';
    case 'fio':
      return 'Plante lado a lado para amadurecer junto e arraste o dedo pelas prontas sem soltar. Vale a diagonal.';
  }
}

/**
 * As tarefas de hoje (null enquanto o guia não acabou). Virou o dia: as de ontem já feitas e não recebidas pagam
 * sozinhas, e vêm três novas.
 */
export function tarefasDeHoje(s: Save, now: number): TarefasDoDia | null {
  if (!guiaAcabou(s)) return null;
  const dia = chaveDoDia(now);
  if (!s.dia || s.dia.dia !== dia) {
    for (const t of s.dia?.lista ?? []) if (!t.pago && t.p >= t.alvo) premiar(s, { moedas: t.moedas, xp: t.xp });
    s.dia = { dia, lista: sortearTarefas(s.sorte, dia, nivelDe(s.xp).nivel), bau: 0 };
  }
  return s.dia;
}

export const tarefaFeita = (t: Tarefa) => t.p >= t.alvo;
/** Quantas tarefas (e o baú) estão feitas esperando o toque para receber. */
export function tarefasParaReceber(s: Save): number {
  const d = s.dia;
  if (!d) return 0;
  return d.lista.filter((t) => !t.pago && tarefaFeita(t)).length + (!d.bau && d.lista.every((t) => t.pago) ? 1 : 0);
}

export function receberTarefa(s: Save, k: number, now: number): Recebido {
  const t = tarefasDeHoje(s, now)?.lista[k];
  if (!t) return nao('Essa tarefa não é de hoje.');
  if (t.pago) return nao('Essa você já recebeu.');
  if (!tarefaFeita(t)) return nao(`Ainda falta: ${t.p.toLocaleString('pt-BR')} de ${t.alvo.toLocaleString('pt-BR')}.`);
  t.pago = 1;
  return recebido(premiar(s, { moedas: t.moedas, xp: t.xp }));
}

/** O baú de quem fechou as três: moedas e uma carta boa ou rara (sorteada pelo sítio e o dia). */
export function premioDoBau(s: Save, dia: string): Recompensa {
  const nivel = nivelDe(s.xp).nivel;
  const rnd = sorteador(s.sorte ^ hashTexto(`bau#${dia}`));
  const boas = CARTAS.filter((c) => c.nivel <= nivel && c.raridade !== 'comum');
  const pool = boas.length ? boas : CARTAS.filter((c) => c.nivel <= nivel);
  return { moedas: 50 + 30 * nivel, carta: pool[Math.floor(rnd() * pool.length)].id };
}

export function abrirBau(s: Save, now: number): Recebido {
  const d = tarefasDeHoje(s, now);
  if (!d) return nao('O baú é das tarefas do dia.');
  if (d.bau) return nao('O baú de hoje já foi aberto.');
  if (!d.lista.every((t) => t.pago)) return nao('O baú abre quando todas as tarefas do dia estiverem recebidas.');
  d.bau = 1;
  return recebido(premiar(s, premioDoBau(s, d.dia)));
}

/** Conta uma coisa feita para o objetivo da vez e para as tarefas de hoje. */
function feito(s: Save, tipo: Feito, n = 1, crop?: CropId) {
  if (n <= 0) return;
  const o = objetivoAtual(s);
  if (o && o.tipo === tipo) s.guia.p = Math.min(o.alvo, s.guia.p + n);
  for (const t of s.dia?.lista ?? []) if (t.tipo === tipo && !t.pago && (!t.crop || t.crop === crop)) t.p = Math.min(t.alvo, t.p + n);
}

/** Como `feito`, para o que se mede pelo melhor de uma vez só (o traço mais comprido): fica o maior. */
function feitoAte(s: Save, tipo: Feito, n: number) {
  const o = objetivoAtual(s);
  if (o && o.tipo === tipo) s.guia.p = Math.min(o.alvo, Math.max(s.guia.p, n));
  for (const t of s.dia?.lista ?? []) if (t.tipo === tipo && !t.pago) t.p = Math.min(t.alvo, Math.max(t.p, n));
}

// ---------- a braçada (a colheita emendada) ----------
// 2026-12-18, o Rafael: "está muito comum, muito simples, não tem nada de legal ao jogar, nada de recompensador". O
// toque no canteiro não pedia decisão nenhuma. Agora a colheita é uma jogada: as plantas colhidas uma atrás da outra,
// cada uma colada na anterior (vale a diagonal), formam uma braçada. Quanto mais comprida, mais rende (o fio); iguais
// em fila são uma carreira; culturas diferentes no mesmo traço, uma sortida; a roça toda de uma vez, a roça inteira.
// O bônus sai em moedas na hora, em cima do lucro das plantas (venda menos semente), e cada jogada nova entra no
// livro de jogadas com prêmio. Plantar virou desenhar o traço de depois: o que fica colado em quê, o que amadurece
// junto, e se vale colher já ou esperar a planta que emenda as duas pontas.

/** Uma planta colhida na braçada, na ordem do traço. */
export interface Elo {
  i: number;
  crop: CropId;
  sorte?: 'gigante' | 'dourada' | null;
}
export type TipoJogada = 'fio' | 'carreira' | 'sortida' | 'roca';
export interface Jogada {
  tipo: TipoJogada;
  n: number;
  pct: number;
  nome: string;
  /** é a jogada do dia: valeu o dobro */
  dobro?: boolean;
}

/** Canteiros colados, contando a diagonal: é o que emenda a braçada. */
export function colados(a: number, b: number): boolean {
  if (a === b) return false;
  return Math.abs((a % COLS) - (b % COLS)) <= 1 && Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) <= 1;
}

/** Cada planta emendada depois da primeira (% do lucro da braçada). */
export const FIO_PCT = 3;
/** Carreira de 3, de 4 e de 5 ou mais iguais em fila. */
export const CARREIRA_PCT = [15, 25, 40];
/** Cada cultura diferente da terceira em diante. */
export const SORTIDA_PCT = 15;
export const ROCA_PCT = 50;
/** Quanto a planta conta na braçada: o lucro dela (a cana rebrota de graça: metade da venda). */
export const valorDeJogada = (crop: CropId) => (crop === 'cana' ? CROP[crop].venda / 2 : CROP[crop].venda - CROP[crop].custo);

/** O nome do fio pelo tamanho. */
export function nomeDoFio(n: number): string {
  return n >= 20 ? 'Eito' : n >= 15 ? 'Mutirão' : n >= 10 ? 'Arrastão' : n >= 5 ? 'Braçada' : 'Fio';
}

/** A jogada que vale o dobro hoje (sorteada pelo sítio e o dia). */
export function jogadaDoDia(sorte: number, dia: string): Exclude<TipoJogada, 'roca'> {
  const rnd = sorteador(sorte ^ hashTexto(`jogada#${dia}`));
  return (['fio', 'carreira', 'sortida'] as const)[Math.floor(rnd() * 3)];
}
export const NOME_JOGADA: Record<TipoJogada, string> = { fio: 'Fio', carreira: 'Carreira', sortida: 'Sortida', roca: 'Roça inteira' };

/** A maior fila de iguais seguidas no traço. */
function maiorCarreira(elos: Elo[]): number {
  let melhor = 0;
  let k = 0;
  elos.forEach((e, j) => {
    k = j > 0 && elos[j - 1].crop === e.crop ? k + 1 : 1;
    melhor = Math.max(melhor, k);
  });
  return melhor;
}

/** O que a braçada vale: as jogadas que ela fez, o bônus somado (%) e o lucro das plantas em que ele incide. */
export function avaliarBracada(elos: Elo[], emDobro: TipoJogada | null = null): { n: number; base: number; pct: number; jogadas: Jogada[] } {
  const n = elos.length;
  const base = elos.reduce((a, e) => a + valorDeJogada(e.crop) * (e.sorte === 'dourada' ? 5 : e.sorte === 'gigante' ? 3 : 1), 0);
  const jogadas: Jogada[] = [];
  const por = (tipo: TipoJogada, k: number, pct: number, nome: string) => {
    const dobro = tipo === emDobro;
    jogadas.push({ tipo, n: k, pct: dobro ? pct * 2 : pct, nome, ...(dobro ? { dobro } : {}) });
  };
  if (n >= 2) por('fio', n, FIO_PCT * (n - 1), `${nomeDoFio(n)} de ${n}`);
  const car = maiorCarreira(elos);
  if (car >= 3) por('carreira', car, CARREIRA_PCT[Math.min(car, 5) - 3], `Carreira de ${car}`);
  const dif = new Set(elos.map((e) => e.crop)).size;
  if (dif >= 3) por('sortida', dif, SORTIDA_PCT * (dif - 2), `Sortida de ${dif}`);
  if (n >= COLS * ROWS) por('roca', n, ROCA_PCT, 'Roça inteira');
  return { n, base, pct: jogadas.reduce((a, j) => a + j.pct, 0), jogadas };
}

/** Uma linha do livro de jogadas: feita pela primeira vez, paga o prêmio. */
export interface Marco {
  id: string;
  tipo: TipoJogada;
  n: number;
  nome: string;
  como: string;
  premio: Recompensa;
}
export const MARCOS: Marco[] = [
  { id: 'fio3', tipo: 'fio', n: 3, nome: 'Fio', como: 'Colha 3 plantas coladas num traço só.', premio: { moedas: 20 } },
  { id: 'fio5', tipo: 'fio', n: 5, nome: 'Braçada', como: 'Emende 5 plantas num traço.', premio: { moedas: 60 } },
  { id: 'fio10', tipo: 'fio', n: 10, nome: 'Arrastão', como: 'Emende 10 plantas num traço.', premio: { moedas: 250, carta: 'chuva' } },
  { id: 'fio15', tipo: 'fio', n: 15, nome: 'Mutirão', como: 'Emende 15 plantas num traço.', premio: { moedas: 700, carta: 'feira-boa' } },
  { id: 'fio20', tipo: 'fio', n: 20, nome: 'Eito', como: 'Emende 20 plantas num traço.', premio: { moedas: 2000, carta: 'temporal' } },
  { id: 'roca', tipo: 'roca', n: COLS * ROWS, nome: 'Roça inteira', como: 'Os 25 canteiros prontos, colhidos num traço só.', premio: { moedas: 6000, carta: 'arco-iris' } },
  { id: 'car3', tipo: 'carreira', n: 3, nome: 'Carreira', como: 'Passe por 3 plantas iguais, uma atrás da outra.', premio: { moedas: 40 } },
  { id: 'car4', tipo: 'carreira', n: 4, nome: 'Carreira comprida', como: '4 iguais em fila no mesmo traço.', premio: { moedas: 150 } },
  { id: 'car5', tipo: 'carreira', n: 5, nome: 'Carreira cheia', como: '5 iguais em fila no mesmo traço.', premio: { moedas: 400, carta: 'adubo' } },
  { id: 'sor3', tipo: 'sortida', n: 3, nome: 'Sortida', como: '3 culturas diferentes no mesmo traço.', premio: { moedas: 50 } },
  { id: 'sor4', tipo: 'sortida', n: 4, nome: 'Balaio sortido', como: '4 culturas diferentes no mesmo traço.', premio: { moedas: 200 } },
  { id: 'sor5', tipo: 'sortida', n: 5, nome: 'Banca de feira', como: '5 culturas diferentes no mesmo traço.', premio: { moedas: 500, carta: 'sementes' } },
  { id: 'sor6', tipo: 'sortida', n: 6, nome: 'Feira cheia', como: '6 culturas diferentes no mesmo traço.', premio: { moedas: 1200, carta: 'feira-boa' } },
  { id: 'sor8', tipo: 'sortida', n: 8, nome: 'Festa da colheita', como: '8 culturas diferentes no mesmo traço.', premio: { moedas: 4000, carta: 'temporal' } },
];

/** As jogadas do sítio: o livro, os recordes e a prenda do dia. */
export interface Jogadas {
  /** marcos do livro já feitos (ids de MARCOS) */
  m: string[];
  /** recordes: o fio mais comprido, o maior bônus (%) e mais moedas de bônus num traço */
  rec: [number, number, number];
  /** braçadas fechadas */
  tot: number;
  /** o dia das prendas, os pontos juntados para a próxima e quantas já saíram hoje */
  dia: string;
  pts: number;
  pr: number;
  /** prenda esperando a escolha: três cartas */
  esc: CartaId[] | null;
}
export const jogadasNovas = (): Jogadas => ({ m: [], rec: [0, 0, 0], tot: 0, dia: '', pts: 0, pr: 0, esc: null });

/** Pontos de capricho para cada prenda do dia (a primeira, a segunda e a terceira). */
export const PRENDAS = [100, 250, 500];
/** Capricho de uma braçada: jogada boa em traço comprido junta mais. */
export const caprichoDe = (n: number, pct: number) => Math.round((pct * n) / 10);

/** As jogadas com a prenda no dia de hoje (virou o dia: zera os pontos e a conta). */
export function jogadasDeHoje(s: Save, now: number): Jogadas {
  const dia = chaveDoDia(now);
  if (s.jog.dia !== dia) s.jog = { ...s.jog, dia, pts: 0, pr: 0 };
  return s.jog;
}
/** Quantos pontos pede a próxima prenda de hoje (null: as três já saíram). */
export const metaDaPrenda = (j: Jogadas): number | null => PRENDAS[j.pr] ?? null;

/** As três cartas da prenda k do dia: a terceira não traz carta comum. */
export function sortearPrenda(sorte: number, dia: string, k: number, nivel: number): CartaId[] {
  const rnd = sorteador(sorte ^ hashTexto(`prenda#${dia}#${k}`));
  const doNivel = CARTAS.filter((c) => c.nivel <= nivel);
  const boas = doNivel.filter((c) => c.raridade !== 'comum');
  const pool = k >= 2 && boas.length >= 3 ? boas : doNivel;
  const out: CartaId[] = [];
  while (out.length < 3 && out.length < pool.length) {
    const livres = pool.filter((c) => !out.includes(c.id));
    out.push(livres[Math.floor(rnd() * livres.length)].id);
  }
  return out;
}

export type Fechada =
  | { ok: true; moedas: number; xp: number; n: number; pct: number; jogadas: Jogada[]; marcos: Marco[]; premio: Recompensa; recorde: boolean; pontos: number; prenda: boolean }
  | { ok: false; motivo: string };

/**
 * Fecha a braçada: paga o bônus das jogadas (moedas) e o xp do traço comprido, carimba no livro as jogadas feitas
 * pela primeira vez (com o prêmio), guarda o recorde e junta capricho para a prenda do dia.
 */
export function fecharBracada(s: Save, elos: Elo[], now: number): Fechada {
  if (elos.length < 2) return nao('Uma planta só não faz braçada.');
  if (elos.some((e, k) => !CROP[e.crop] || (k > 0 && !colados(elos[k - 1].i, e.i))) || new Set(elos.map((e) => e.i)).size !== elos.length) return nao('O traço quebrou.');
  const j = jogadasDeHoje(s, now);
  const a = avaliarBracada(elos, jogadaDoDia(s.sorte, j.dia));
  const moedas = Math.round((a.base * a.pct) / 100);
  const xp = xpDaSerie(a.n);
  s.moedas += moedas;
  s.xp += xp;
  avancarMeta(s, 'vender', moedas);
  feitoAte(s, 'fio', a.n);

  // o livro: cada marco alcançado pela primeira vez paga
  const marcos = MARCOS.filter((m) => !j.m.includes(m.id) && a.jogadas.some((x) => x.tipo === m.tipo && x.n >= m.n));
  const premio: Recompensa = {};
  for (const m of marcos) {
    j.m.push(m.id);
    const p = premiar(s, m.premio);
    if (p.moedas) premio.moedas = (premio.moedas ?? 0) + p.moedas;
    if (p.carta) premio.carta = p.carta;
  }

  const recorde = j.tot > 0 && (a.n > j.rec[0] || moedas > j.rec[2]);
  j.rec = [Math.max(j.rec[0], a.n), Math.max(j.rec[1], a.pct), Math.max(j.rec[2], moedas)];
  j.tot++;

  // capricho para a prenda (com uma esperando a escolha, os pontos ficam guardados)
  const pontos = caprichoDe(a.n, a.pct);
  j.pts += pontos;
  const prenda = abrirPrenda(s);
  return { ok: true, moedas, xp, n: a.n, pct: a.pct, jogadas: a.jogadas, marcos, premio, recorde, pontos, prenda };
}

/** Juntou capricho para a prenda de hoje: sorteia as três cartas (uma prenda de cada vez). */
function abrirPrenda(s: Save): boolean {
  const j = s.jog;
  const meta = metaDaPrenda(j);
  if (j.esc || meta === null || j.pts < meta) return false;
  j.esc = sortearPrenda(s.sorte, j.dia, j.pr, nivelDe(s.xp).nivel);
  j.pts -= meta;
  j.pr++;
  return true;
}

/** Fica com a carta k da prenda (sem lugar na mão, ela vira o preço dela em moedas). */
export function escolherPrenda(s: Save, k: number): Recebido {
  const id = s.jog.esc?.[k];
  if (!id) return nao('Essa prenda já foi escolhida.');
  s.jog.esc = null;
  const r = recebido(premiar(s, { carta: id }));
  // os pontos que sobraram podem já valer a próxima
  abrirPrenda(s);
  return r;
}

/**
 * Plantando `crop` em i agora, quantas vizinhas (contando a diagonal) ficam prontas mais ou menos junto: dá para
 * emendar as duas ainda fresquinhas. Conta também as que já estão prontas esperando.
 */
export function prontasJunto(s: Save, i: number, crop: CropId, now: number): number {
  const adianto = adiantoPlantio(s, i, now, crop).reduce((a, b) => a + b.pct, 0);
  const minha = (CROP[crop].tempo * (1 - adianto / 100)) / velocidadeRegador(s);
  let n = 0;
  s.plots.forEach((p, j) => {
    if (p.k !== 'plantado' || p.morta || !colados(i, j)) return;
    const dela = falta(p, now, s.chuvas);
    // a que ficar pronta antes espera a outra dentro da janela de fresquinha
    const espera = dela <= minha ? janelaFresca(p.crop) / 1000 : janelaFresca(crop) / 1000;
    if (Math.abs(dela - minha) <= espera) n++;
  });
  return n;
}

/** Quantas plantas prontas estão ligadas à do canteiro i, uma colada na outra (contando ela): o que dá para emendar. */
export function emendaveis(s: Save, i: number, now: number): number {
  const ok = (j: number) => pronta(s.plots[j], now, s.chuvas);
  if (!ok(i)) return 0;
  const vistos = new Set([i]);
  const fila = [i];
  while (fila.length) {
    const a = fila.pop()!;
    for (let j = 0; j < s.plots.length; j++)
      if (!vistos.has(j) && colados(a, j) && ok(j)) {
        vistos.add(j);
        fila.push(j);
      }
  }
  return vistos.size;
}

/** xp de um traço de n colheitas emendadas: 2 a cada 5. */
export const SERIE_MIN = 5;
export const xpDaSerie = (n: number) => (n >= SERIE_MIN ? Math.floor(n / 5) * 2 : 0);

// ---------- o que cada nível libera, e o que está pronto ----------

/** O que o nível n libera, por extenso (para a festa do nível e o "falta pouco"). */
export function novidadesDoNivel(n: number): string[] {
  const out: string[] = [];
  for (const c of liberaNoNivel(n)) out.push(`Semente de ${c.nome.toLowerCase()}`);
  if (n === NIVEL_ARVORES) out.push('As laranjeiras do fundo dão laranja');
  if (n === NIVEL_COZINHA) out.push('Cozinha da casa');
  // tudo o que se constrói ou melhora no botão do martelo, numa linha só
  const obras = [...(n === NIVEL_GALINHEIRO ? ['galinheiro'] : []), ...CRIACOES.filter((c) => c.nivel === n).map((c) => c.obra.toLowerCase()), ...MELHORIAS.filter((m) => m.nivel === n).map((m) => m.nome.toLowerCase())];
  if (obras.length) out.push(`Nas obras: ${obras.join(', ')}`);
  if (n === NIVEL_EVENTOS) out.push('Acontecimentos: praga, geada e viajante');
  if (n === NIVEL_CORVO) out.push('Corvos na roça: toque neles para espantar');
  const rec = RECEITAS.filter((r) => r.nivel === n).map((r) => r.nome.toLowerCase());
  if (rec.length) out.push(`${rec.length > 1 ? 'Receitas' : 'Receita'}: ${rec.join(', ')}`);
  const car = CARTAS.filter((c) => c.nivel === n && n > 1).map((c) => c.nome.toLowerCase());
  if (car.length) out.push(`Na feira: ${car.join(', ')}`);
  for (const f of FABRICAS.filter((f) => f.nivel === n)) out.push(`${f.nome} (nas obras): ${PRODUTOS.filter((p) => p.fab === f.id).map((p) => ITEM[p.id].varios).join(' e ')}`);
  if (n === NIVEL_ENCOMENDA) out.push('Encomenda do vizinho (nos pedidos): grande, de dois dias, com carta rara');
  if (n === NIVEL_EXPO) out.push('Exposição da semana (no caderno): a colheita mais pesada ganha fita');
  const enf = ENFEITES.filter((e) => e.nivel === n).map((e) => e.nome.toLowerCase());
  if (enf.length) out.push(`${enf.length > 1 ? 'Enfeites' : 'Enfeite'} nas obras: ${enf.join(', ')}`);
  const pr = premioDoNivel(0, n);
  if (pr) out.push(`Prêmio: ${pr.moedas!.toLocaleString('pt-BR')} moedas e uma carta ${n % 5 === 0 ? 'rara' : 'boa'}`);
  return out;
}

/** O próximo nível depois de n que libera alguma coisa (null: nada mais para liberar). */
export function proximaNovidade(n: number): { nivel: number; lista: string[] } | null {
  for (let k = n + 1; k <= n + 12; k++) {
    const lista = novidadesDoNivel(k);
    if (lista.length) return { nivel: k, lista };
  }
  return null;
}

/** O que está pronto esperando um toque, agora. */
export interface Prontos {
  canteiros: number;
  pragas: number;
  /** plantas que a praga matou (esperando a enxada) */
  mortas: number;
  ovos: number;
  /** laranjeiras com fruta */
  arvores: number;
  pratos: number;
  leite: number;
  mel: number;
  /** pedidos que já dá para entregar */
  pedidos: number;
  /** tarefas, objetivo e níveis com prêmio para receber */
  premios: number;
  /** lotes prontos no moinho e no engenho */
  fabricas: number;
}
export function prontos(s: Save, now: number): Prontos {
  return {
    canteiros: s.plots.filter((p) => p.k === 'plantado' && p.praga === undefined && pronta(p, now, s.chuvas)).length,
    pragas: s.plots.filter((p) => p.k === 'plantado' && p.praga !== undefined && !p.morta).length,
    mortas: s.plots.filter((p) => p.k === 'plantado' && p.morta).length,
    ovos: ovosNoNinho(s, now),
    arvores: ARVORES.filter((k) => arvorePronta(s, k, now)).length,
    pratos: s.fogao.filter((p) => p && estadoPanela(p, now) === 'pronta').length,
    leite: prontosNaCriacao(s, 'vaca', now),
    mel: prontosNaCriacao(s, 'abelha', now),
    pedidos: (s.pedidos?.lista ?? []).filter((p) => pedidoAberto(p, now) && podeEntregar(s, p)).length,
    premios: tarefasParaReceber(s) + (objetivoFeito(s) ? 1 : 0) + (niveisParaReceber(s).length ? 1 : 0),
    fabricas: FABRICAS.reduce((a, f) => a + prontosNaFabrica(s, f.id, now), 0),
  };
}
/** Quantas coisas esperam um toque (para o título da aba). */
export const totalProntos = (p: Prontos) => p.canteiros + p.pragas + (p.ovos ? 1 : 0) + p.arvores + p.pratos + (p.leite ? 1 : 0) + (p.mel ? 1 : 0) + p.pedidos + p.premios + p.fabricas;

/** O resumo de quem volta, em frases curtas ("4 canteiros prontos", "6 ovos no ninho"). */
export function resumoDaVolta(p: Prontos): string[] {
  const out: string[] = [];
  if (p.canteiros) out.push(plural(p.canteiros, 'canteiro pronto', 'canteiros prontos'));
  if (p.pragas) out.push(p.pragas === 1 ? 'praga num canteiro' : `praga em ${p.pragas} canteiros`);
  if (p.mortas) out.push(plural(p.mortas, 'planta morta pela praga', 'plantas mortas pela praga'));
  if (p.ovos) out.push(`${plural(p.ovos, 'ovo', 'ovos')} no ninho`);
  if (p.arvores) out.push(plural(p.arvores, 'laranjeira carregada', 'laranjeiras carregadas'));
  if (p.pratos) out.push(plural(p.pratos, 'prato pronto', 'pratos prontos'));
  if (p.leite) out.push(quantosItens('leite', p.leite));
  if (p.mel) out.push(quantosItens('mel', p.mel));
  if (p.pedidos) out.push(plural(p.pedidos, 'pedido para entregar', 'pedidos para entregar'));
  if (p.premios) out.push(plural(p.premios, 'prêmio para receber', 'prêmios para receber'));
  if (p.fabricas) out.push(plural(p.fabricas, 'lote pronto no moinho ou no engenho', 'lotes prontos no moinho e no engenho'));
  return out;
}

// ---------- hora marcada ----------
// Quem sai precisa saber quando voltar (2026-12-15, compromisso marcado). A tela mostra a hora em que a roça fica
// pronta, e o aviso no celular (push) vem nessa hora, fora da madrugada.

/** Quando os canteiros plantados ficam prontos: o primeiro, o último e quantos. Sem nada crescendo: null. */
export function agenda(s: Save, now: number): { primeiro: number; ultimo: number; n: number; crops: CropId[] } | null {
  const vezes: [number, CropId][] = [];
  for (const p of s.plots) {
    if (p.k !== 'plantado' || p.morta || p.praga !== undefined || pronta(p, now, s.chuvas)) continue;
    const f = falta(p, now, s.chuvas);
    if (Number.isFinite(f)) vezes.push([now + f * 1000, p.crop]);
  }
  if (!vezes.length) return null;
  vezes.sort((a, b) => a[0] - b[0]);
  return { primeiro: vezes[0][0], ultimo: vezes[vezes.length - 1][0], n: vezes.length, crops: [...new Set(vezes.map(([, c]) => c))] };
}

/** Avisar só depois disso (ms): o que fica pronto antes, a pessoa ainda está jogando. */
export const AVISO_MIN = 20 * 60_000;
/** Madrugada sem aviso: das 22h às 8h (no relógio de quem joga) o aviso espera as 8h. */
export const SILENCIO: [number, number] = [22, 8];

/** Empurra um horário da madrugada para as 8h. */
export function foraDoSilencio(t: number): number {
  const d = new Date(t);
  const h = d.getHours();
  if (h >= SILENCIO[1] && h < SILENCIO[0]) return t;
  const manha = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (h >= SILENCIO[0] ? 1 : 0), SILENCIO[1]);
  return manha.getTime();
}

/**
 * O aviso para mandar ao celular: na hora em que a próxima leva que demora (AVISO_MIN ou mais) fica pronta, fora da
 * madrugada, contando tudo o que já vai estar pronto. null: nada que valha um aviso.
 */
export function avisoDaRoca(s: Save, now: number): { quando: number; titulo: string; corpo: string } | null {
  const vezes = s.plots
    .filter((p) => p.k === 'plantado' && !p.morta && p.praga === undefined && !pronta(p, now, s.chuvas))
    .map((p) => now + falta(p, now, s.chuvas) * 1000)
    .filter((t) => Number.isFinite(t) && t - now >= AVISO_MIN)
    .sort((a, b) => a - b);
  if (!vezes.length) return null;
  const quando = foraDoSilencio(vezes[0]);
  const prontas = s.plots.filter((p) => p.k === 'plantado' && !p.morta && p.praga === undefined && falta(p, now, s.chuvas) * 1000 + now <= quando) as Plantado[];
  const crops = [...new Set(prontas.map((p) => p.crop))];
  const nomes = crops.slice(0, 3).map((c) => CROP[c].nome.toLowerCase());
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0];
  const algodao = crops.includes('algodao') ? ' O algodão vale o dobro nas próximas 2 horas.' : '';
  return {
    quando,
    titulo: prontas.length > 1 ? `${prontas.length} canteiros prontos` : 'Um canteiro pronto',
    corpo: `${maiuscula(lista)} esperando a colheita.${algodao}`,
  };
}

/**
 * O que está quase lá (2026-12-15, efeito Zeigarnik: a gente volta para o que ficou pela metade): a meta da estação,
 * a encomenda do vizinho e a próxima estrela de maestria, a que estiver mais perto (de metade em diante).
 */
export function quaseLa(s: Save, now: number): { txt: string; p: number; alvo: number } | null {
  const lista: { txt: string; p: number; alvo: number }[] = [];
  const e = s.est;
  if (e && e.id === semanaDe(now) && !e.feita) lista.push({ txt: `Meta da estação: ${textoMeta(e.meta).replace(/^./, (c) => c.toLowerCase())}`, p: e.prog, alvo: e.meta.alvo });
  const enc = s.enc;
  if (enc && !enc.fim && encomendaAberta(s))
    lista.push({ txt: `Encomenda de ${VIZINHOS[enc.quem]}`, p: enc.dado.reduce((a, x, k) => a + Math.min(x, enc.itens[k][1]), 0), alvo: enc.itens.reduce((a, [, n]) => a + n, 0) });
  for (const c of CROPS) {
    const n = colhidas(s, c.id);
    const meta = metaEstrelas(c.id).find((m) => n < m);
    if (n && meta) lista.push({ txt: `${c.nome}: ${estrelas(s, c.id) + 1}ª estrela`, p: n, alvo: meta });
  }
  const perto = lista.filter((x) => x.alvo > 0 && x.p / x.alvo >= 0.5 && x.p < x.alvo).sort((a, b) => b.p / b.alvo - a.p / a.alvo);
  return perto[0] ?? null;
}

// ---------- primeira vez ----------

/** Sítio novo já com alfaces prontas: o primeiro toque é uma colheita (2026-12-15, curva de interesse). */
export const PRIMEIRAS = [6, 7, 8];
export function comecoPronto(s: Save, now: number): Save {
  for (const i of PRIMEIRAS) s.plots[i] = { k: 'plantado', crop: 'alface', t: now - CROP.alface.tempo * 1000 };
  return s;
}

// ---------- depois do nível 10 ----------
// 2026-12-15, o Rafael no nível 20: "não tem mais nada pra desbloquear". Agora todo nível do NIVEL_PREMIO em diante
// dá prêmio (moedas e carta), e do 11 ao 20 vão liberando o moinho, a cana e o engenho, a encomenda do vizinho, a
// exposição da semana e os enfeites do sítio.

export const NIVEL_PREMIO = 11;
/** O prêmio do nível n (null antes do NIVEL_PREMIO): moedas e uma carta, rara a cada 5 níveis. */
export function premioDoNivel(sorte: number, n: number): Recompensa | null {
  if (n < NIVEL_PREMIO) return null;
  const rnd = sorteador(sorte ^ hashTexto(`nivel#${n}`));
  const pool = CARTAS.filter((c) => c.raridade === (n % 5 === 0 ? 'rara' : 'boa'));
  return { moedas: Math.round((150 * n) / 50) * 50, carta: pool[Math.floor(rnd() * pool.length)].id };
}
/** Níveis com prêmio esperando o toque. */
export function niveisParaReceber(s: Save): number[] {
  const out: number[] = [];
  for (let n = Math.max(s.niv + 1, NIVEL_PREMIO); n <= nivelDe(s.xp).nivel; n++) out.push(n);
  return out;
}
/** Recebe o prêmio de todos os níveis que estão esperando (somados). */
export function receberNivel(s: Save): { ok: true; moedas: number; cartas: CartaId[] } | { ok: false; motivo: string } {
  const lista = niveisParaReceber(s);
  if (!lista.length) return nao('Nenhum prêmio de nível esperando.');
  let moedas = 0;
  const cartas: CartaId[] = [];
  for (const n of lista) {
    const p = premiar(s, premioDoNivel(s.sorte, n)!);
    moedas += p.moedas ?? 0;
    if (p.carta) cartas.push(p.carta);
  }
  s.niv = nivelDe(s.xp).nivel;
  return { ok: true, moedas, cartas };
}

// ---------- moinho e engenho ----------
// Fábricas: o que se colhe vira outra coisa que vale mais e entra em receitas novas (trigo vira farinha, milho vira
// fubá, cana vira rapadura e melado). Cada vaga faz um lote por vez; o lote pronto vai para o celeiro no toque.

export type FabricaId = 'moinho' | 'engenho';
export type ProdutoId = Extract<ItemId, 'farinha' | 'fuba' | 'rapadura' | 'melado'>;
export interface Fabrica {
  id: FabricaId;
  nome: string;
  nivel: number;
  preco: number;
  /** quantos lotes ao mesmo tempo, no máximo */
  vagas: number;
  /** preço da 2ª vaga, da 3ª */
  precoVaga: number[];
}
export const FABRICAS: Fabrica[] = [
  { id: 'moinho', nome: 'Moinho', nivel: 11, preco: 20000, vagas: 3, precoVaga: [12000, 30000] },
  { id: 'engenho', nome: 'Engenho', nivel: 12, preco: 30000, vagas: 3, precoVaga: [18000, 45000] },
];
export const FABRICA = Object.fromEntries(FABRICAS.map((f) => [f.id, f])) as Record<FabricaId, Fabrica>;
export interface Produto {
  id: ProdutoId;
  fab: FabricaId;
  de: [CropId, number][];
  /** segundos */
  tempo: number;
}
export const PRODUTOS: Produto[] = [
  { id: 'fuba', fab: 'moinho', de: [['milho', 3]], tempo: 3 * 60 },
  { id: 'farinha', fab: 'moinho', de: [['trigo', 2]], tempo: 5 * 60 },
  { id: 'melado', fab: 'engenho', de: [['cana', 2]], tempo: 5 * 60 },
  { id: 'rapadura', fab: 'engenho', de: [['cana', 3]], tempo: 8 * 60 },
];
export const PRODUTO = Object.fromEntries(PRODUTOS.map((p) => [p.id, p])) as Record<ProdutoId, Produto>;
/** Um lote na fábrica: começou em ini. */
export interface Lote {
  p: ProdutoId;
  ini: number;
}
export const fabricaAberta = (s: Save, id: FabricaId) => nivelDe(s.xp).nivel >= FABRICA[id].nivel;
export const temFabrica = (s: Save, id: FabricaId) => !!s.fabrica[id];
export const lotePronto = (l: Lote, now: number) => now - l.ini >= PRODUTO[l.p].tempo * 1000;
/** Preço da próxima vaga (null: já tem todas ou nem construiu). */
export function precoVaga(s: Save, id: FabricaId): number | null {
  const v = s.fabrica[id];
  return v && v.length < FABRICA[id].vagas ? FABRICA[id].precoVaga[v.length - 1] : null;
}
/** Lotes prontos esperando o toque, na fábrica. */
export const prontosNaFabrica = (s: Save, id: FabricaId, now: number) => (s.fabrica[id] ?? []).filter((l) => l && lotePronto(l, now)).length;

export function construirFabrica(s: Save, id: FabricaId): Resultado {
  const f = FABRICA[id];
  if (temFabrica(s, id)) return nao(`O ${f.nome.toLowerCase()} já está de pé.`);
  if (!fabricaAberta(s, id)) return nao(`${f.nome} libera no nível ${f.nivel}.`);
  if (s.moedas < f.preco) return nao(`Faltam ${f.preco - s.moedas} moedas para o ${f.nome.toLowerCase()}.`);
  s.moedas -= f.preco;
  s.fabrica[id] = [null];
  feito(s, 'obra');
  return ok(-f.preco);
}

export function comprarVaga(s: Save, id: FabricaId): Resultado {
  const preco = precoVaga(s, id);
  if (preco === null) return nao(temFabrica(s, id) ? `O ${FABRICA[id].nome.toLowerCase()} já está no máximo.` : `Construa o ${FABRICA[id].nome.toLowerCase()} primeiro.`);
  if (s.moedas < preco) return nao(`Faltam ${preco - s.moedas} moedas.`);
  s.moedas -= preco;
  s.fabrica[id]!.push(null);
  feito(s, 'obra');
  return ok(-preco);
}

/** Põe um lote na vaga k (os ingredientes saem do celeiro). */
export function produzir(s: Save, id: FabricaId, k: number, p: ProdutoId, now: number): Resultado {
  const v = s.fabrica[id];
  const pr = PRODUTO[p];
  if (!v) return nao(`Construa o ${FABRICA[id].nome.toLowerCase()} primeiro.`);
  if (pr.fab !== id) return nao('Isso não se faz aqui.');
  if (k < 0 || k >= v.length || v[k]) return nao('Essa vaga está ocupada.');
  if (nivelDe(s.xp).nivel < CROP[pr.de[0][0]].nivel) return nao(`${CROP[pr.de[0][0]].nome} libera no nível ${CROP[pr.de[0][0]].nivel}.`);
  const falta = pr.de.filter(([c, n]) => temNo(s, c) < n).map(([c, n]) => quantas(c, n - temNo(s, c)));
  if (falta.length) return nao(`Faltam ${falta.join(' e ')} no celeiro.`);
  for (const [c, n] of pr.de) tirar(s, c, n);
  v[k] = { p, ini: now };
  return ok();
}

/** Recolhe os lotes prontos da fábrica para o celeiro. */
export function recolherFabrica(s: Save, id: FabricaId, now: number): Resultado & { itens?: [ProdutoId, number][] } {
  const v = s.fabrica[id];
  const prontos = (v ?? []).map((l, k) => [l, k] as const).filter(([l]) => l && lotePronto(l, now));
  if (!v || !prontos.length) return nao('Nada pronto ainda.');
  let moedas = 0;
  const itens: [ProdutoId, number][] = [];
  for (const [l, k] of prontos) {
    v[k] = null;
    moedas += guardar(s, l!.p, 1, now).moedas;
    const j = itens.find(([p]) => p === l!.p);
    if (j) j[1]++;
    else itens.push([l!.p, 1]);
  }
  const xp = 3 * prontos.length;
  s.xp += xp;
  return { ok: true, moedas, xp, itens };
}

// ---------- encomenda do vizinho ----------
// Um pedido grande, de dois dias, com um pouco de tudo (colheitas, bichos, fábricas). Vai levando aos poucos, do
// celeiro; fechou tudo, paga bem mais que o mercado e vem carta rara. Não fechou no prazo: o vizinho paga o que chegou
// pelo preço de tabela.

export const NIVEL_ENCOMENDA = 11;
export const ENCOMENDA_DIAS = 2;
export const VIZINHOS = ['Seu Ditinho', 'Dona Zefa', 'o armazém da vila', 'a cooperativa', 'Dona Benta da venda', 'o Seu Tonico'];
export interface Encomenda {
  /** a janela de dois dias (diasDe(now) / ENCOMENDA_DIAS) */
  id: number;
  quem: number;
  itens: [Guardado, number][];
  /** quanto de cada já foi levado */
  dado: number[];
  moedas: number;
  xp: number;
  carta: CartaId;
  fim: 0 | 1;
}
function encomendaOk(e: Encomenda | null | undefined): e is Encomenda {
  return (
    !!e &&
    typeof e.id === 'number' &&
    Array.isArray(e.itens) &&
    e.itens.length > 0 &&
    e.itens.every((x) => Array.isArray(x) && (CROP[x[0] as CropId] || ITEM[x[0] as ItemId]) && typeof x[1] === 'number') &&
    Array.isArray(e.dado) &&
    e.dado.length === e.itens.length &&
    typeof e.moedas === 'number' &&
    !!CARTA[e.carta]
  );
}
/** Dias desde 1970 no fuso local. */
const diasDe = (now: number) => {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
};
export const janelaEncomenda = (now: number) => Math.floor(diasDe(now) / ENCOMENDA_DIAS);
/** Quando a encomenda da janela acaba (meia-noite local). */
export function fimEncomenda(id: number): number {
  const u = new Date((id + 1) * ENCOMENDA_DIAS * 86_400_000);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()).getTime();
}
export const encomendaAberta = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_ENCOMENDA;

/** Uma encomenda nova: 2 a 3 culturas e 1 a 2 coisas dos bichos ou das fábricas, do que o sítio já tem. */
export function gerarEncomenda(s: Save, id: number): Encomenda {
  const rnd = sorteador(s.sorte ^ hashTexto(`enc#${id}`));
  const pode = noMercado(s);
  const crops = pode.filter((x): x is CropId => !ehItem(x));
  const itens = pode.filter((x): x is ItemId => ehItem(x));
  const escolhe = <T,>(l: T[], n: number) => {
    const out: T[] = [];
    while (out.length < n && out.length < l.length) {
      const livres = l.filter((x) => !out.includes(x));
      out.push(livres[Math.floor(rnd() * livres.length)]);
    }
    return out;
  };
  const lista: [Guardado, number][] = [];
  for (const c of escolhe(crops, 2 + Math.floor(rnd() * 2))) {
    const t = CROP[c].tempo;
    const base = t <= 5 * 60 ? 30 : t <= 30 * 60 ? 14 : t <= 2 * 3600 ? 8 : 5;
    lista.push([c, base + Math.floor(rnd() * base * 0.5)]);
  }
  for (const it of escolhe(itens, 1 + Math.floor(rnd() * 2))) {
    const base = ITEM[it].venda < 50 ? 20 : ITEM[it].venda < 500 ? 5 : 3;
    lista.push([it, base + Math.floor(rnd() * base * 0.5)]);
  }
  const valor = lista.reduce((a, [g, n]) => a + precoDe(g) * n, 0);
  const pool = CARTAS.filter((c) => c.raridade === 'rara');
  return {
    id,
    quem: Math.floor(rnd() * VIZINHOS.length),
    itens: lista,
    dado: lista.map(() => 0),
    moedas: Math.round((valor * 2) / 50) * 50,
    xp: Math.round(valor / 40),
    carta: pool[Math.floor(rnd() * pool.length)].id,
    fim: 0,
  };
}

/** A encomenda de agora (null antes do NIVEL_ENCOMENDA). Virou a janela: a velha paga o que chegou e vem outra. */
export function encomendaDeAgora(s: Save, now: number): Encomenda | null {
  if (!encomendaAberta(s)) return null;
  const id = janelaEncomenda(now);
  if (!s.enc || s.enc.id !== id) {
    const velha = s.enc;
    if (velha && !velha.fim) {
      const v = velha.itens.reduce((a, [g], k) => a + precoDe(g) * velha.dado[k], 0);
      s.moedas += v;
    }
    s.enc = gerarEncomenda(s, id);
  }
  return s.enc;
}
export const encomendaCompleta = (e: Encomenda) => e.itens.every(([, n], k) => e.dado[k] >= n);
/** Quanto a encomenda vai pagar ao todo (o valor de tabela do que pede mais o prêmio). */
export const pagaEncomenda = (e: Encomenda) => e.itens.reduce((a, [g, n]) => a + precoDe(g) * n, 0) + e.moedas;

/** Leva do celeiro o que tiver da linha k (até o que falta). Fechou tudo: paga. */
export function levarEncomenda(s: Save, k: number, now: number): Resultado & { fechou?: boolean; carta?: CartaId | null; n?: number } {
  const e = encomendaDeAgora(s, now);
  if (!e) return nao(`A encomenda do vizinho abre no nível ${NIVEL_ENCOMENDA}.`);
  if (e.fim) return nao('Essa encomenda já foi entregue.');
  const it = e.itens[k];
  if (!it) return nao('Isso não está na encomenda.');
  const [g, quer] = it;
  const n = Math.min(quer - e.dado[k], temNo(s, g));
  if (quer - e.dado[k] <= 0) return nao('Isso já foi todo.');
  if (n <= 0) return nao(`Não tem ${nomeDe(g, 2).replace(/^\d+ /, '')} no celeiro.`);
  tirar(s, g, n);
  e.dado[k] += n;
  if (!encomendaCompleta(e)) return { ok: true, moedas: 0, xp: 0, n };
  e.fim = 1;
  const moedas = pagaEncomenda(e);
  let carta: CartaId | null = null;
  const p = premiar(s, { moedas, xp: e.xp, carta: e.carta });
  carta = p.carta ?? null;
  avancarMeta(s, 'vender', moedas);
  feito(s, 'pedido');
  return { ok: true, moedas: p.moedas ?? 0, xp: e.xp, fechou: true, carta, n };
}

// ---------- enfeites ----------
// Para onde vai a moeda que sobra: coisas que só deixam o sítio mais bonito, cada uma com o seu lugar fixo na cena
// (scene.ts, ENFEITES_LUGAR). Liberam aos poucos, do nível 5 ao 20.

export type EnfeiteId = 'flores' | 'banco' | 'varal' | 'casinha' | 'carrinho' | 'caminho' | 'bandeirinhas' | 'fogueira' | 'catavento';
export interface Enfeite {
  id: EnfeiteId;
  nome: string;
  texto: string;
  nivel: number;
  preco: number;
}
export const ENFEITES: Enfeite[] = [
  { id: 'flores', nome: 'Canteiro de flores', texto: 'Flores na frente da casa.', nivel: 5, preco: 2500 },
  { id: 'banco', nome: 'Banco do lago', texto: 'Um banco de madeira na beira do lago.', nivel: 7, preco: 5000 },
  { id: 'varal', nome: 'Varal', texto: 'Roupa secando do lado da casa.', nivel: 9, preco: 9000 },
  { id: 'casinha', nome: 'Casinha de passarinho', texto: 'No alto de um mourão, perto das laranjeiras.', nivel: 11, preco: 14000 },
  { id: 'carrinho', nome: 'Carrinho de mão', texto: 'Cheio de abóboras, encostado no celeiro.', nivel: 13, preco: 20000 },
  { id: 'caminho', nome: 'Caminho de pedras', texto: 'Da porta da casa até a horta.', nivel: 15, preco: 28000 },
  { id: 'bandeirinhas', nome: 'Bandeirinhas', texto: 'Festa no terreiro: bandeirinhas coloridas.', nivel: 17, preco: 40000 },
  { id: 'fogueira', nome: 'Fogueira', texto: 'Fogueira de festa, com lenha empilhada e fogo aceso.', nivel: 19, preco: 55000 },
  { id: 'catavento', nome: 'Cata-vento', texto: 'Gira com o vento, no meio do sítio.', nivel: 20, preco: 80000 },
];
export const ENFEITE = Object.fromEntries(ENFEITES.map((e) => [e.id, e])) as Record<EnfeiteId, Enfeite>;

export function comprarEnfeite(s: Save, id: EnfeiteId): Resultado {
  const e = ENFEITE[id];
  if (!e) return nao('Esse enfeite não existe.');
  if (s.enf.includes(id)) return nao(`${e.nome} já está no sítio.`);
  if (nivelDe(s.xp).nivel < e.nivel) return nao(`${e.nome} libera no nível ${e.nivel}.`);
  if (s.moedas < e.preco) return nao(`Faltam ${e.preco - s.moedas} moedas.`);
  s.moedas -= e.preco;
  s.enf.push(id);
  feito(s, 'obra');
  return ok(-e.preco);
}

// ---------- exposição da semana ----------
// Toda semana a exposição da vila quer uma cultura. Cada colheita dela é pesada: gigante pesa muito mais, e as
// vizinhas e a estação (os bônus de venda) engordam. O melhor peso da semana ganha fita: branca, vermelha ou azul. A
// fita paga quando a semana vira (ou no toque, se a conta mandar ao ranking: ver server/app.ts, /v1/expo).

export const NIVEL_EXPO = 14;
export interface Expo {
  sem: number;
  crop: CropId;
  /** o melhor peso da semana (kg) */
  kg: number;
}
/** Peso de uma colheita comum (kg), por cultura. */
export const PESO_KG: Record<CropId, number> = {
  alface: 0.4, cenoura: 0.2, rabanete: 0.1, milho: 0.3, feijao: 0.5, tomate: 0.2, morango: 0.03, trigo: 1, abobora: 8, girassol: 0.6, pimenta: 0.05, melancia: 10, abacaxi: 1.5, uva: 0.5, cana: 3,
  mandioca: 1.2, cafe: 0.4, algodao: 0.2,
};
export type Fita = 'branca' | 'vermelha' | 'azul';
/** A partir de quantas vezes o peso comum cada fita vem. */
export const FITAS: [Fita, number][] = [
  ['azul', 3.4],
  ['vermelha', 2.2],
  ['branca', 1.1],
];
export const PREMIO_FITA: Record<Fita, Recompensa> = {
  branca: { moedas: 2000, xp: 20 },
  vermelha: { moedas: 6000, xp: 60, carta: 'temporal' },
  azul: { moedas: 15000, xp: 150, carta: 'arco-iris' },
};
export const expoAberta = (s: Save) => nivelDe(s.xp).nivel >= NIVEL_EXPO;
/** A cultura da exposição na semana (sorteada pelo sítio entre as liberadas). */
export function culturaDaExpo(s: Save, sem: number): CropId {
  const pode = CROPS.filter((c) => c.nivel <= nivelDe(s.xp).nivel);
  return pode[Math.floor(sorteador(s.sorte ^ hashTexto(`expo#${sem}`))() * pode.length)].id;
}
export const fitaDe = (crop: CropId, kg: number): Fita | null => FITAS.find(([, x]) => kg >= PESO_KG[crop] * x)?.[0] ?? null;
/** Peso na fita seguinte (null: já é a azul). */
export function proximaFita(crop: CropId, kg: number): { fita: Fita; kg: number } | null {
  const f = [...FITAS].reverse().find(([, x]) => kg < PESO_KG[crop] * x);
  return f ? { fita: f[0], kg: Math.round(PESO_KG[crop] * f[1] * 100) / 100 } : null;
}

/** A exposição desta semana (null antes do NIVEL_EXPO). Virou a semana: a fita da passada paga sozinha. */
export function expoDeAgora(s: Save, now: number): Expo | null {
  if (!expoAberta(s)) return null;
  const sem = semanaDe(now);
  if (!s.expo || s.expo.sem !== sem) {
    const velha = s.expo;
    const f = velha && fitaDe(velha.crop, velha.kg);
    if (f) premiar(s, PREMIO_FITA[f]);
    s.expo = { sem, crop: culturaDaExpo(s, sem), kg: 0 };
  }
  return s.expo;
}

/** Pesa a colheita se for a cultura da exposição. */
function pesarNaExposicao(s: Save, crop: CropId, sorte: InfoColheita['sorte'], bonus: Bonus[], now: number, rnd: () => number): InfoColheita['expo'] {
  const e = expoDeAgora(s, now);
  if (!e || e.crop !== crop) return null;
  const pct = bonus.reduce((a, b) => a + b.pct, 0);
  const kg = Math.round(PESO_KG[crop] * (0.85 + 0.3 * rnd()) * (sorte === 'gigante' ? 2.5 : sorte === 'dourada' ? 1.3 : 1) * (1 + pct / 200) * 100) / 100;
  const recorde = kg > e.kg;
  if (recorde) e.kg = kg;
  return { kg, recorde };
}
