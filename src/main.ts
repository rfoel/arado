import './style.css';
import { Fazenda, posCanteiro } from './scene';
import { iconesDasSementes } from './scene';
import { bake, outlineMat, TINTA } from './toon';
import { planta } from './models';
import { som } from './audio';
import * as R from './rules';
import { iniciarAnalytics, track } from './analytics';
import { Conta } from './conta';
import { Cartas } from './cartas';
import { ENTRIES, NEXT } from './changelog';
import { VERSION } from './version';

const CHAVE = 'arado:v1';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function carregar(): R.Save {
  try {
    const s = R.validar(JSON.parse(localStorage.getItem(CHAVE) ?? 'null'));
    if (s) return s;
  } catch {}
  return R.novoSitio(Date.now());
}
let save = carregar();
/** A conta (src/conta.ts); criada lá embaixo, depois da interface. */
let conta: Conta | null = null;
const salvar = () => {
  save.visto = Date.now();
  localStorage.setItem(CHAVE, JSON.stringify(save));
  conta?.mudou();
};
som.ligar(save.som);

const fazenda = new Fazenda($('stage'));
fazenda.sync(save, Date.now());

// ---------- topo ----------

const MOEDA_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f2b632" stroke="#3a2a20" stroke-width="2.5"/><circle cx="12" cy="12" r="6" fill="none" stroke="#c98a12" stroke-width="2.5"/></svg>';

let moedasNaTela = save.moedas;
function hud() {
  const n = R.nivelDe(save.xp);
  $('nivel').textContent = String(n.nivel);
  $('xpbar').style.width = `${(n.atual / n.precisa) * 100}%`;
  $('xptxt').textContent = `${n.atual} / ${n.precisa} xp`;
  if (save.moedas !== moedasNaTela) {
    const el = $('moedas').parentElement!;
    el.classList.remove('pula');
    void el.offsetWidth;
    el.classList.add('pula');
    moedasNaTela = save.moedas;
  }
  $('moedas').textContent = save.moedas.toLocaleString('pt-BR');
  bandeja();
}

// ---------- sementes ----------

const icones = iconesDasSementes(
  R.CROPS.map((c) => c.id),
  (id) => bake(planta(id, 3), outlineMat(TINTA, 0.02)),
);

const pacotes = new Map<R.CropId, HTMLButtonElement>();
for (const c of R.CROPS) {
  const b = document.createElement('button');
  b.className = 'pacote';
  b.innerHTML = `<img src="${icones[c.id]}" alt=""><span class="nome">${c.nome}</span><span class="info"></span>`;
  b.onclick = () => {
    if (R.nivelDe(save.xp).nivel < c.nivel) {
      aviso(`${c.nome} libera no nível ${c.nivel}.`);
      return;
    }
    save.semente = c.id;
    som.clique();
    salvar();
    bandeja();
  };
  $('sementes').appendChild(b);
  pacotes.set(c.id, b);
}

function bandeja() {
  const nivel = R.nivelDe(save.xp).nivel;
  for (const c of R.CROPS) {
    const b = pacotes.get(c.id)!;
    const trancado = nivel < c.nivel;
    b.classList.toggle('trancado', trancado);
    b.classList.toggle('sel', save.semente === c.id);
    const custo = R.custoPlantio(save, c.id);
    b.classList.toggle('sem-moeda', !trancado && save.moedas < custo);
    b.title = trancado ? '' : `${c.nome}: custa ${custo}, vende por ${c.venda}, fica pronta em ${R.fmtTempo(c.tempo)}`;
    b.querySelector('.info')!.innerHTML = trancado ? `Nível ${c.nivel}` : `${custo ? `${MOEDA_SVG}${custo}` : 'grátis'} · ${R.fmtTempo(c.tempo)}`;
  }
}

// ---------- avisos e efeitos ----------

let avisoTimer = 0;
function aviso(txt: string, bom = false) {
  const el = $('aviso');
  el.textContent = txt;
  el.classList.toggle('bom', bom);
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(avisoTimer);
  avisoTimer = window.setTimeout(() => (el.hidden = true), bom ? 3200 : 2200);
}

function flutua(i: number, txt: string, cls: string, atraso = 0, dy = 0) {
  const p = fazenda.naTela(i, 1);
  const el = document.createElement('div');
  el.className = `flutua ${cls}`;
  el.textContent = txt;
  el.style.left = `${p.x}px`;
  el.style.top = `${p.y + dy}px`;
  el.style.animationDelay = `${atraso}ms`;
  el.style.opacity = '0';
  el.addEventListener('animationend', () => el.remove());
  $('fx').appendChild(el);
}

// ---------- passo a passo (some depois das primeiras colheitas) ----------

function passo() {
  const el = $('passo');
  const now = Date.now();
  let txt = '';
  if (save.colheitas < 3 && $('abertura').hidden) {
    const tem = (k: R.Plot['k']) => save.plots.some((p) => p.k === k);
    const prontas = save.plots.some((p) => R.pronta(p, now, save.chuvas));
    if (prontas) txt = 'Toque na plantação pronta para colher';
    else if (tem('arado') && save.moedas >= R.custoPlantio(save, save.semente)) txt = `Toque no canteiro arado para plantar ${R.CROP[save.semente].nome.toLowerCase()}`;
    else if (tem('grama') && !tem('plantado')) txt = 'Toque num canteiro de grama para arar';
    else if (tem('plantado')) txt = 'Agora é esperar crescer';
  }
  if (el.textContent !== txt) el.textContent = txt;
  // a faixa da mira (cartas.ts) fica no mesmo lugar
  el.hidden = !txt || !$('mira').hidden;
}

// ---------- ações nos canteiros ----------

const COR_TERRA = [0x9a6a40, 0x845632, 0xb07a48];

function agir(i: number, acao: R.Acao): boolean {
  const now = Date.now();
  const antes = R.nivelDe(save.xp).nivel;
  let r: R.Resultado;
  switch (acao) {
    case 'arar':
      r = R.arar(save, i);
      if (r.ok) {
        som.arar();
        fazenda.poeira(i, COR_TERRA, 12, 0.8);
      }
      break;
    case 'plantar':
      r = R.plantar(save, i, save.semente, now);
      if (r.ok) {
        som.plantar();
        fazenda.poeira(i, [0x6f4426, 0x7fd14f], 6, 0.6);
      }
      break;
    case 'colher': {
      const p = save.plots[i];
      r = R.colher(save, i, now);
      if (r.ok && p.k === 'plantado') {
        som.colher();
        fazenda.poeira(i, [0xf2b632, 0xffe27a, 0x8fd457], 16, 1.2);
      }
      break;
    }
    case 'limpar':
      r = R.limpar(save, i);
      if (r.ok) {
        som.comprar();
        fazenda.poeira(i, [0x6aa53f, 0x5e9a38, 0xa9a39a], 18, 1);
      }
      break;
    case 'esperar':
      return false;
  }
  if (!r.ok) {
    som.erro();
    aviso(r.motivo);
    return false;
  }
  fazenda.sync(save, now, i);
  if (r.moedas > 0) flutua(i, `+${r.moedas}`, 'ouro');
  if (r.moedas < 0 && acao !== 'limpar') flutua(i, `${r.moedas}`, '');
  if (r.xp > 0) flutua(i, `+${r.xp} xp`, 'xp', r.moedas > 0 ? 180 : 0, r.moedas ? 30 : 0);
  esconderDica();
  const depois = R.nivelDe(save.xp).nivel;
  if (depois > antes) {
    const novas = R.liberaNoNivel(depois).map((c) => c.nome.toLowerCase());
    setTimeout(() => som.nivel(), 250);
    track('nivel_subiu', { nivel: depois });
    aviso(novas.length ? `Nível ${depois}! Agora dá para plantar ${novas.join(' e ')}.` : `Nível ${depois}!`, true);
    for (let k = 0; k < 4; k++) setTimeout(() => fazenda.poeira(i, [0xf2b632, 0xf28ab0, 0x7cc3e8, 0x8fd457], 14, 1.6), k * 120);
  }
  salvar();
  hud();
  passo();
  return true;
}

// ---------- ponteiro: tocar age; arrastar repete a mesma ação nos canteiros do caminho ----------

let arrasto: { acao: R.Acao; feitos: Set<number>; id: number } | null = null;
const stage = $('stage');

stage.addEventListener(
  'pointerdown',
  (e) => {
    som.destravar();
    if (e.button !== 0) return;
    const i = fazenda.pick(e.clientX, e.clientY);
    if (i < 0) return;
    // com uma carta na mira (adubo), o toque escolhe o canteiro
    if (cartas.mirandoAgora) {
      cartas.alvo(i);
      fazenda.controls.enabled = false;
      return;
    }
    const acao = R.acaoPara(save, i, Date.now());
    if (acao === 'limpar') {
      abrirLimpar(i);
      fazenda.controls.enabled = false;
      setTimeout(() => (fazenda.controls.enabled = true));
      return;
    }
    // em cima de um canteiro o dedo mexe na roça, não gira a câmera
    fazenda.controls.enabled = false;
    if (acao === 'esperar') {
      dica(i, e.pointerType !== 'mouse');
      arrasto = { acao, feitos: new Set([i]), id: e.pointerId };
      return;
    }
    agir(i, acao);
    arrasto = { acao, feitos: new Set([i]), id: e.pointerId };
  },
  { capture: true },
);

addEventListener('pointermove', (e) => {
  const i = fazenda.pick(e.clientX, e.clientY);
  if (arrasto && e.pointerId === arrasto.id) {
    if (i >= 0 && !arrasto.feitos.has(i)) {
      arrasto.feitos.add(i);
      if (arrasto.acao !== 'esperar' && R.acaoPara(save, i, Date.now()) === arrasto.acao) agir(i, arrasto.acao);
    }
  }
  if (e.pointerType === 'mouse' && e.target === fazenda.renderer.domElement) {
    fazenda.marcar(i);
    if (i >= 0) dica(i);
    else esconderDica();
  } else if (e.pointerType === 'mouse') {
    fazenda.marcar(-1);
    esconderDica();
  }
});

const soltar = (e: PointerEvent) => {
  if (arrasto && e.pointerId === arrasto.id) arrasto = null;
  fazenda.controls.enabled = true;
};
addEventListener('pointerup', soltar);
addEventListener('pointercancel', soltar);

// ---------- dica sobre o canteiro ----------

let dicaDe = -1;
let dicaTimer = 0;
function dica(i: number, temporaria = false) {
  dicaDe = i;
  desenharDica();
  clearTimeout(dicaTimer);
  if (temporaria) dicaTimer = window.setTimeout(esconderDica, 2000);
}
function esconderDica() {
  dicaDe = -1;
  $('dica').hidden = true;
}
function desenharDica() {
  if (dicaDe < 0) return;
  const el = $('dica');
  const now = Date.now();
  const p = save.plots[dicaDe];
  let html = '';
  switch (R.acaoPara(save, dicaDe, now)) {
    case 'limpar':
      html = `Mato <span class="apagado">· limpar por ${R.precoTerreno(save)}</span>`;
      break;
    case 'arar':
      html = 'Arar';
      break;
    case 'plantar':
      html = `Plantar ${R.CROP[save.semente].nome.toLowerCase()} <span class="apagado">· ${R.custoPlantio(save, save.semente) || 'grátis'}</span>`;
      break;
    case 'colher':
      html = p.k === 'plantado' ? `Colher ${R.CROP[p.crop].nome.toLowerCase()} <span class="apagado">· +${save.efeitos.venda ? Math.round(R.CROP[p.crop].venda * R.VENDA_EXTRA) : R.CROP[p.crop].venda}</span>` : '';
      break;
    case 'esperar':
      if (p.k === 'plantado')
        html = `${R.CROP[p.crop].nome} <span class="apagado">· falta ${R.fmtTempo(R.falta(p, now, save.chuvas))}</span><div class="barrinha"><i style="width:${R.progresso(p, now, save.chuvas) * 100}%"></i></div>`;
      break;
  }
  if (el.innerHTML !== html) el.innerHTML = html;
  const pos = fazenda.naTela(dicaDe, 0.7);
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y - 18}px`;
  el.hidden = !html;
}

// ---------- janelas ----------

let limparDe = -1;
function abrirLimpar(i: number) {
  limparDe = i;
  const preco = R.precoTerreno(save);
  $('limpar-preco').textContent = String(preco);
  const b = $<HTMLButtonElement>('btn-limpar');
  b.disabled = save.moedas < preco;
  b.textContent = b.disabled ? `Faltam ${preco - save.moedas} moedas` : 'Limpar';
  $('limpar').hidden = false;
  esconderDica();
}
$('btn-limpar').onclick = () => {
  $('limpar').hidden = true;
  if (limparDe >= 0) agir(limparDe, 'limpar');
};

function segSom() {
  for (const b of $('seg-som').querySelectorAll('button')) b.classList.toggle('on', (b.dataset.v === '1') === save.som);
}
$('seg-som').onclick = (e) => {
  const v = (e.target as HTMLElement).closest('button')?.dataset.v;
  if (!v) return;
  save.som = v === '1';
  som.ligar(save.som);
  som.clique();
  salvar();
  segSom();
};
$('btn-ajustes').onclick = () => {
  segSom();
  $('btn-recomecar').textContent = 'Recomeçar o sítio do zero';
  $('ajustes').hidden = false;
};
// novidades: a lista de src/changelog.ts; a bolinha avisa que saiu versão nova desde a última vez que você olhou
const VISTAS = 'arado:novidades';
const novidades = ENTRIES.filter((r) => import.meta.env.DEV || r.version !== NEXT);
const ultimaNovidade = novidades[0]?.version ?? '';
function bolinhaNovidades() {
  let vista: string | null = null;
  try {
    vista = localStorage.getItem(VISTAS);
    // quem chega agora não tem nada de "novo" para ver: começa marcado como visto
    if (vista === null) localStorage.setItem(VISTAS, (vista = ultimaNovidade));
  } catch {
    // sem localStorage: sem bolinha
  }
  const novo = !!vista && vista !== ultimaNovidade;
  $('btn-novidades').classList.toggle('novo', novo);
  $('btn-ajustes').classList.toggle('novo', novo);
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = (d: string) => {
  const [y, m, dia] = d.split('-').map(Number);
  return y ? `${dia} ${MESES[m - 1]} ${y}` : '';
};
$('versao').textContent = `versão ${VERSION}`;
$('btn-novidades').onclick = () => {
  som.clique();
  $('novidades-lista').innerHTML = novidades
    .map(
      (r) => `<article><p class="meta">${r.version === NEXT ? 'Próxima versão' : `Versão ${esc(r.version)} · ${dataCurta(r.date)}`}</p>
        <h3>${esc(r.title)}</h3><ul>${r.changes.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></article>`,
    )
    .join('');
  try {
    localStorage.setItem(VISTAS, ultimaNovidade);
  } catch {}
  bolinhaNovidades();
  track('novidades_abertas');
  $('ajustes').hidden = true;
  $('novidades').hidden = false;
};
bolinhaNovidades();

let confirmaRecomecar = false;
$('btn-recomecar').onclick = () => {
  if (!confirmaRecomecar) {
    confirmaRecomecar = true;
    $('btn-recomecar').textContent = 'Toque de novo: apaga tudo';
    setTimeout(() => (confirmaRecomecar = false), 3000);
    return;
  }
  trocarSitio(R.novoSitio(Date.now()));
  track('recomecou');
  $('ajustes').hidden = true;
};

/** Troca o sítio inteiro (recomeçar, ou o da conta ao entrar ou vindo de outro aparelho). */
function trocarSitio(novo: R.Save) {
  save = novo;
  som.ligar(save.som);
  salvar();
  fazenda.sync(save, Date.now());
  moedasNaTela = save.moedas;
  hud();
  segSom();
  passo();
  cartas.desenhar();
}

// ---------- feira e cartas ----------

const cartas = new Cartas({
  save: () => save,
  mudou() {
    salvar();
    fazenda.sync(save, Date.now());
    hud();
    passo();
  },
  aviso,
  choveu(forte) {
    if (forte) som.trovao();
    clima();
  },
  adubou(i) {
    fazenda.sync(save, Date.now(), i);
    fazenda.poeira(i, [0x8a5a35, 0x8fd457, 0x6f4426], 16, 1);
  },
});

/** Chuva na cena e no som, conforme o save. */
function clima() {
  const ch = R.chovendo(save, Date.now());
  const forca = ch ? (ch.mult >= 3 ? 1 : 0.6) : 0;
  fazenda.ceu.chover(forca);
  som.chuva(forca);
}
for (const el of document.querySelectorAll<HTMLElement>('.overlay')) {
  el.addEventListener('pointerdown', (e) => {
    if (e.target === el && el.id !== 'abertura') el.hidden = true;
  });
  for (const b of el.querySelectorAll<HTMLElement>('[data-fechar]')) b.onclick = () => (el.hidden = true);
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  for (const el of document.querySelectorAll<HTMLElement>('.overlay:not(#abertura)')) el.hidden = true;
  if (cartas.mirandoAgora) cartas.pararMira();
});

// ---------- abertura ----------

{
  const now = Date.now();
  const prontas = save.plots.filter((p) => R.pronta(p, now, save.chuvas)).length;
  const novo = save.colheitas === 0 && !save.plots.some((p) => p.k !== 'grama' && p.k !== 'mato');
  if (!novo) {
    $('btn-jogar').textContent = 'Continuar';
    if (prontas && now - save.visto > 60_000) {
      $('resumo').textContent = prontas === 1 ? 'Enquanto você estava fora, 1 canteiro ficou pronto.' : `Enquanto você estava fora, ${prontas} canteiros ficaram prontos.`;
      $('resumo').hidden = false;
    }
  }
  $('btn-jogar').onclick = () => {
    som.destravar();
    som.clique();
    $('abertura').hidden = true;
    track('jogar', { novo: $('btn-jogar').textContent === 'Jogar' });
    passo();
  };
}

hud();
segSom();
cartas.desenhar();
clima();

// o tempo corre: estágios novos, dica com o tempo que falta, passo a passo
setInterval(() => {
  fazenda.sync(save, Date.now());
  desenharDica();
  passo();
  cartas.desenhar();
  clima();
}, 500);
addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  salvar();
  void conta?.enviar(true);
});

// conta (opcional): o sítio guardado na nuvem
conta = new Conta(
  () => save,
  (novo, motivo) => {
    trocarSitio(novo);
    aviso(motivo === 'entrar' ? 'Pronto: este é o sítio da sua conta.' : 'Sítio atualizado com o do outro aparelho.', true);
  },
);
void conta.init();
iniciarAnalytics();

// para depurar no console: arado.save, arado.adiantar(segundos), arado.hora(0 a 1, ou null para voltar ao relógio),
// arado.olhar([x, y, z], [x, z])
Object.assign(window, {
  arado: {
    get save() {
      return save;
    },
    posCanteiro,
    tela: (i: number) => fazenda.naTela(i, 0.15),
    hora(h: number | null) {
      fazenda.ceu.fixa = h;
    },
    /** põe a câmera em `de`, olhando para `para` (x, z no chão) */
    olhar(de: [number, number, number], para: [number, number]) {
      fazenda.camera.position.set(...de);
      fazenda.controls.target.set(para[0], 0, para[1]);
    },
    adiantar(seg: number) {
      for (const p of save.plots) if (p.k === 'plantado') p.t -= seg * 1000;
      salvar();
    },
  },
});
