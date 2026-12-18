import './style.css';
import { Fazenda, posCanteiro } from './scene';
import { iconesDasSementes } from './scene';
import { bake, outlineMat, TINTA } from './toon';
import { planta } from './models';
import { som } from './audio';
import * as R from './rules';
import { emailNoFeedback, iniciarAnalytics, track } from './analytics';
import { Conta } from './conta';
import { cartaHtml, Cartas, ICONE } from './cartas';
import { avisos } from './avisos';
import { BANDEIRA, estrelasHtml, Painel } from './painel';
import { ITEM_SVG, Tarefas, telaPequena } from './tarefas';
import { Objetivos } from './objetivos';
import { ENTRIES, NEXT } from './changelog';
import { VERSION } from './version';

const CHAVE = 'arado:v1';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Sítio novo: já com alfaces prontas, para o primeiro toque ser uma colheita. */
const sitioNovo = () => R.comecoPronto(R.novoSitio(Date.now()), Date.now());
function carregar(): R.Save {
  try {
    const s = R.validar(JSON.parse(localStorage.getItem(CHAVE) ?? 'null'));
    if (s) return s;
  } catch {}
  return sitioNovo();
}
let save = carregar();
// quanto tempo ficou fora (antes de qualquer salvar, que mexe no visto): pode ter chegado um presente
const foraAoAbrir = Date.now() - save.visto;
R.presenteDaVolta(save, foraAoAbrir);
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
let nivelNaTela = R.nivelDe(save.xp).nivel;
/** nível novo esperando a festa (a janela abre quando a pessoa solta a roça; ver festaDoNivel) */
let subiuPara = 0;
/** quando foi a última ação num canteiro */
let ultimaAcao = 0;
function hud() {
  const n = R.nivelDe(save.xp);
  // o xp vem de todo lado (colheita, pedido, prato, ovos, tarefa): o nível novo é notado aqui
  if (n.nivel > nivelNaTela) {
    subiuPara = n.nivel;
    track('nivel_subiu', { nivel: n.nivel });
    setTimeout(() => som.nivel(), 250);
  }
  nivelNaTela = n.nivel;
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
  objetivos?.desenhar();
}

/** A janela do nível novo: o que liberou e o que vem no próximo. Espera a pessoa soltar a roça e fechar as janelas. */
function festaDoNivel() {
  // nem no meio de uma leva de toques nos canteiros: a janela engoliria os próximos
  const pendentes = R.niveisParaReceber(save);
  if ((!subiuPara && !pendentes.length) || arrasto || fio.elos.length || Date.now() - ultimaAcao < 1400 || document.querySelector('.overlay:not([hidden])')) return;
  const nivel = subiuPara || R.nivelDe(save.xp).nivel;
  subiuPara = 0;
  // quem pulou vários níveis de uma vez (ou chegou de um save antigo) vê tudo o que liberou desde o último prêmio
  const niveis = pendentes.length > 1 ? pendentes : [nivel];
  const novas = niveis.flatMap((n) => R.novidadesDoNivel(n)).filter((x) => !x.startsWith('Prêmio:'));
  const prox = R.proximaNovidade(nivel);
  $('subiu-selo').textContent = String(nivel);
  $('subiu-titulo').textContent = `Nível ${nivel}!`;
  $('subiu-lista').innerHTML = novas.map((x) => `<li>${x}</li>`).join('');
  $('subiu-lista').hidden = !novas.length;
  // o prêmio de nível (do 11 em diante): só entra no toque
  // a conta certa (carta que não cabe na mão vira moeda): recebe numa cópia
  const previa = pendentes.length ? R.receberNivel(structuredClone(save)) : null;
  const moedas = previa?.ok ? previa.moedas : 0;
  const nCartas = previa?.ok ? previa.cartas.length : 0;
  $('subiu-premio').hidden = $('subiu-receber').hidden = !pendentes.length;
  $('subiu-fechar').hidden = pendentes.length > 0;
  $('subiu-premio').innerHTML = pendentes.length
    ? `<b>${pendentes.length > 1 ? `Prêmios dos níveis ${pendentes[0]} a ${pendentes[pendentes.length - 1]}` : 'Prêmio do nível'}</b><span>${MOEDA_SVG}${moedas.toLocaleString('pt-BR')}${nCartas ? ` e ${nCartas > 1 ? `${nCartas} cartas` : 'uma carta'}` : ''}</span>${nCartas < pendentes.length ? '<small>As cartas que não cabem na mão viram moedas.</small>' : ''}`
    : '';
  // só o começo da lista: é para dar vontade, não para ler tudo
  const vem = prox ? prox.lista.slice(0, 2).map((x) => x.replace(/^./, (c) => c.toLowerCase())).join(' e ') + (prox.lista.length > 2 ? ' e mais' : '') : '';
  $('subiu-prox').textContent = prox ? `No nível ${prox.nivel}: ${vem}.` : 'Você já liberou tudo o que o sítio tem. Por enquanto.';
  $('subiu').hidden = false;
}

$('subiu-receber').onclick = () => {
  const r = R.receberNivel(save);
  if (!r.ok) return;
  som.comprar();
  track('nivel_premio', { moedas: r.moedas, cartas: r.cartas.length });
  const txt = r.cartas.length ? ` e ${r.cartas.length > 1 ? `${r.cartas.length} cartas` : `a carta ${R.CARTA[r.cartas[0]].nome}`}` : '';
  aviso(`+${r.moedas.toLocaleString('pt-BR')} moedas${txt}.`, true);
  $('subiu').hidden = true;
  salvar();
  hud();
  cartas.desenhar();
};

// ---------- a braçada: a colheita emendada num traço ----------

// Cada planta colhida colada na anterior (vale a diagonal) entra no traço. A faixa mostra o que a braçada já vale; ela
// fecha quando o dedo sai da roça e passa um instante sem colher, ou quando a próxima colheita não está colada.
const fio = { elos: [] as R.Elo[], timer: 0, some: 0 };
const FIO_ESPERA = 1600;
const fioEl = $('fio');
const ELOS_NA_FAIXA = 9;

function emendar(i: number, crop: R.CropId, sorte: 'gigante' | 'dourada' | null) {
  const ult = fio.elos[fio.elos.length - 1];
  if (ult && !R.colados(ult.i, i)) fecharFio();
  som.colher(fio.elos.length);
  fio.elos.push({ i, crop, sorte });
  clearTimeout(fio.timer);
  fio.timer = window.setTimeout(esperarFio, FIO_ESPERA);
  fazenda.fio(fio.elos.map((e) => e.i));
  desenharFio();
}
/** Com o dedo ainda na roça, a braçada espera. */
function esperarFio() {
  if (arrasto) fio.timer = window.setTimeout(esperarFio, 250);
  else fecharFio();
}
function bater(el: HTMLElement) {
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
}
function desenharFio() {
  const n = fio.elos.length;
  if (n < 2) return;
  clearTimeout(fio.some);
  const a = R.avaliarBracada(fio.elos, R.jogadaDoDia(save.sorte, R.chaveDoDia(Date.now())));
  const mostra = fio.elos.slice(-ELOS_NA_FAIXA);
  fioEl.classList.remove('fim');
  fioEl.querySelector('.elos')!.innerHTML =
    (n > mostra.length ? `<em>${n - mostra.length}+</em>` : '') + mostra.map((e) => `<img src="${icones[e.crop]}" alt=""${e.sorte ? ` class="${e.sorte}"` : ''}>`).join('');
  fioEl.querySelector('.conta b')!.textContent = `+${a.pct}%`;
  fioEl.querySelector('.conta span')!.innerHTML = a.jogadas.map((j) => `<i${j.dobro ? ' class="dobro"' : ''}>${j.nome}${j.dobro ? ' em dobro' : ''}</i>`).join('');
  fioEl.querySelector<HTMLElement>('.capricho')!.hidden = true;
  fioEl.querySelector<HTMLElement>('.livro')!.hidden = true;
  fioEl.hidden = false;
  bater(fioEl);
}
function fecharFio() {
  const elos = fio.elos;
  fio.elos = [];
  clearTimeout(fio.timer);
  fazenda.fio([]);
  if (elos.length < 2) return;
  const r = R.fecharBracada(save, elos, Date.now());
  if (!r.ok) {
    fioEl.hidden = true;
    return;
  }
  // o nome que vai em cima: a jogada que mais rendeu
  const melhor = [...r.jogadas].sort((x, y) => y.pct - x.pct)[0];
  fioEl.classList.add('fim');
  fioEl.querySelector('.conta b')!.textContent = `${melhor.nome}!`;
  fioEl.querySelector('.conta span')!.innerHTML =
    `<i class="ganho">${MOEDA_SVG}+${r.moedas.toLocaleString('pt-BR')}</i>${r.xp ? `<i class="xp">+${r.xp} xp</i>` : ''}${r.recorde ? '<i class="dobro">recorde!</i>' : ''}` +
    r.jogadas.filter((j) => j !== melhor).map((j) => `<i${j.dobro ? ' class="dobro"' : ''}>${j.nome}</i>`).join('');
  // o capricho que a braçada juntou para a prenda de hoje
  const meta = R.metaDaPrenda(save.jog);
  const cap = fioEl.querySelector<HTMLElement>('.capricho')!;
  cap.hidden = meta === null && !r.prenda;
  cap.querySelector<HTMLElement>('u')!.style.width = `${r.prenda ? 100 : meta ? Math.min(100, (save.jog.pts / meta) * 100) : 0}%`;
  cap.querySelector('small')!.textContent = r.prenda ? 'Prenda!' : meta ? `capricho ${save.jog.pts} de ${meta}` : '';
  fioEl.hidden = false;
  bater(fioEl);
  if (r.marcos.length || r.prenda) setTimeout(() => som.nivel(), 200);
  else som.fecha(r.pct);
  // jogada feita pela primeira vez: entra no livro, com o prêmio
  const livro = fioEl.querySelector<HTMLElement>('.livro')!;
  livro.hidden = !r.marcos.length;
  if (r.marcos.length) {
    const nomes = r.marcos.map((m) => m.nome);
    const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0];
    const premio = [r.premio.moedas ? `+${r.premio.moedas.toLocaleString('pt-BR')} moedas` : '', r.premio.carta ? `a carta ${R.CARTA[r.premio.carta].nome.toLowerCase()}` : ''].filter(Boolean).join(' e ');
    livro.innerHTML = `<b>${nomes.length > 1 ? 'Jogadas novas' : 'Jogada nova'} no livro:</b> ${lista}. ${premio}.`;
    for (const m of r.marcos) track('jogada_nova', { jogada: m.id });
  }
  if (r.prenda) prendaAdiada = false;
  track('bracada', { n: r.n, pct: r.pct, jogadas: r.jogadas.map((j) => j.tipo).join('+') });
  ultimaAcao = Date.now();
  salvar();
  hud();
  cartas.desenhar();
  fio.some = window.setTimeout(() => (fioEl.hidden = true), r.marcos.length ? 5200 : r.prenda ? 3200 : 2600);
}

// A prenda: o capricho das braçadas enche a medida (três por dia) e dá a escolha de uma carta entre três.
let prendaAdiada = false;
function abrirPrenda() {
  const esc = save.jog.esc;
  if (!esc) return;
  const box = $('prenda-cartas');
  box.innerHTML = '';
  const meta = R.metaDaPrenda(save.jog);
  $('prenda-sub').textContent = `Suas braçadas juntaram capricho. Escolha uma carta. ${meta === null ? 'Foi a última prenda de hoje.' : `A próxima de hoje sai com ${meta} de capricho.`}`;
  esc.forEach((id, k) => {
    const b = document.createElement('button');
    b.className = `carta r-${R.CARTA[id].raridade}`;
    b.innerHTML = cartaHtml(id);
    b.onclick = () => {
      const cheia = save.mao.length >= R.maoMax(save);
      const r = R.escolherPrenda(save, k);
      if (!r.ok) return;
      som.carta();
      track('prenda', { carta: id });
      $('prenda').hidden = true;
      aviso(cheia ? `Mão cheia: ${R.CARTA[id].nome.toLowerCase()} virou ${r.moedas} moedas.` : `${R.CARTA[id].nome} na mão.`, true);
      salvar();
      hud();
      cartas.desenhar();
      painel.desenhar();
    };
    box.appendChild(b);
  });
  som.nivel();
  $('prenda').hidden = false;
}
/** Abre a prenda quando a pessoa solta a roça (como a festa do nível). */
function prendaNaVez() {
  if (!save.jog.esc || prendaAdiada || arrasto || fio.elos.length || !fioEl.hidden || Date.now() - ultimaAcao < 1800 || document.querySelector('.overlay:not([hidden])')) return;
  // fechou sem escolher: não insiste (a plaquinha fica na roça)
  prendaAdiada = true;
  abrirPrenda();
}

// ---------- sementes ----------

const icones = iconesDasSementes(
  R.CROPS.map((c) => c.id),
  (id) => bake(planta(id, 3), outlineMat(TINTA, 0.02)),
);

// A bandeja: um pacotinho por semente liberada, as duas próximas como chamariz e o resto num "+N" que abre o caderno.
// Tocar escolhe e abre a ficha (preço, quanto vende, tempo, o jeito da planta e por que ela está sendo procurada).
const bandejaEl = $('sementes');
const pacotes = new Map<R.CropId, HTMLButtonElement>();

// A enxada fica na ponta da bandeja, como uma semente: com ela na mão, o toque arranca a planta que ainda está
// crescendo (pedido do Rafael em 2026-12-15: plantou tudo de uma coisa só e chegou um pedido urgente de outra).
// Não fica na mão para sempre: larga sozinha depois de um tempo sem uso, para ninguém arrancar sem querer na volta.
const ENXADA_SVG =
  '<svg class="ferr" viewBox="0 0 48 48" aria-hidden="true"><path d="M11 42 33 11" stroke="#3a2a20" stroke-width="8.500" stroke-linecap="round"/><path d="M11 42 33 11" stroke="#cd9a5e" stroke-width="4.500" stroke-linecap="round"/><path d="M27 7.500c4-2.500 9-2 13 1l2.500 12c-4 1-8.500-.500-11-3.500z" fill="#bdb6a6" stroke="#3a2a20" stroke-width="2.600" stroke-linejoin="round"/><path d="M33.500 10.500c2-.500 4 0 5.500 1" fill="none" stroke="#3a2a20" stroke-width="1.600" stroke-linecap="round" opacity=".55"/></svg>';
const ENXADA_LARGA = 25_000;
let enxada = false;
let enxadaTimer = 0;
const enxadaEl = document.createElement('button');
enxadaEl.className = 'pacote enxada';
enxadaEl.innerHTML = `${ENXADA_SVG}<span class="nome">Enxada</span><span class="info">arranca</span>`;
enxadaEl.setAttribute('aria-label', 'Enxada: arranca a planta do canteiro');
enxadaEl.onclick = () => {
  som.clique();
  pegarEnxada(!enxada);
};
bandejaEl.appendChild(enxadaEl);
function pegarEnxada(v: boolean) {
  clearTimeout(enxadaTimer);
  enxada = v;
  if (v) {
    enxadaTimer = window.setTimeout(() => pegarEnxada(false), ENXADA_LARGA);
    esconderFicha();
  }
  enxadaEl.classList.toggle('sel', v);
  enxadaEl.setAttribute('aria-pressed', String(v));
  bandeja();
  passo();
  desenharDica();
}
/** o que cada pacotinho mostra agora (só mexe no DOM quando muda) */
const pacoteChave = new Map<R.CropId, string>();
for (const c of R.CROPS) {
  const b = document.createElement('button');
  b.className = 'pacote';
  b.innerHTML = `<span class="marca" hidden></span><img src="${icones[c.id]}" alt=""><span class="nome">${c.nome}</span><span class="info"></span>`;
  b.onclick = () => {
    if (R.nivelDe(save.xp).nivel < c.nivel) {
      som.erro();
      mostrarFicha(c.id, 4500);
      return;
    }
    save.semente = c.id;
    som.clique();
    salvar();
    if (enxada) pegarEnxada(false);
    bandeja();
    mostrarFicha(c.id, 4500);
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  };
  // com o mouse, a ficha aparece só de passar por cima
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && mostrarFicha(c.id));
  b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && esconderFicha());
  bandejaEl.appendChild(b);
  pacotes.set(c.id, b);
}
const maisSementes = document.createElement('button');
maisSementes.className = 'pacote mais';
maisSementes.onclick = () => painel.abrirCaderno();
bandejaEl.appendChild(maisSementes);

/** quantas sementes ainda trancadas aparecem na bandeja (as outras ficam no "+N") */
const CHAMARIZES = 2;

function bandeja() {
  const now = Date.now();
  const nivel = R.nivelDe(save.xp).nivel;
  const quer = R.procuradas(save, now);
  let trancadas = 0;
  for (const c of R.CROPS) {
    const b = pacotes.get(c.id)!;
    const trancado = nivel < c.nivel;
    if (trancado) trancadas++;
    const custo = R.custoPlantio(save, c.id);
    const marca = trancado ? '' : quer[c.id] ? 'quer' : c.nivel > 1 && !save.col[c.id] ? 'nova' : '';
    const semMoeda = !trancado && save.moedas < custo;
    const some = trancado && trancadas > CHAMARIZES;
    const sel = save.semente === c.id && !enxada;
    const chave = `${trancado}|${sel}|${custo}|${marca}|${semMoeda}|${some}`;
    if (pacoteChave.get(c.id) === chave) continue;
    pacoteChave.set(c.id, chave);
    b.hidden = some;
    b.classList.toggle('trancado', trancado);
    b.classList.toggle('sel', sel);
    b.classList.toggle('sem-moeda', semMoeda);
    b.setAttribute('aria-label', trancado ? `${c.nome}: libera no nível ${c.nivel}` : `${c.nome}: custa ${custo}, vende por ${c.venda}, fica pront${c.g} em ${R.fmtTempo(c.tempo)}`);
    b.setAttribute('aria-pressed', String(sel));
    const m = b.querySelector<HTMLElement>('.marca')!;
    m.hidden = !marca;
    m.className = `marca ${marca}`;
    m.innerHTML = marca === 'quer' ? BANDEIRA : marca === 'nova' ? 'nova' : '';
    b.querySelector('.info')!.innerHTML = trancado ? `Nível ${c.nivel}` : `${custo ? `${MOEDA_SVG}${custo}` : 'grátis'}<i>${R.fmtCurto(c.tempo)}</i>`;
  }
  const resto = trancadas - CHAMARIZES;
  maisSementes.hidden = resto <= 0;
  const html = `<b>+${resto}</b><span class="info">${resto === 1 ? 'semente' : 'sementes'}<br>no caderno</span>`;
  if (resto > 0 && maisSementes.innerHTML !== html) maisSementes.innerHTML = html;
  bordasDaBandeja();
  if (fichaDe) desenharFicha();
}

/** As pontas da bandeja somem num esfumado quando tem mais pacotinho para aquele lado. */
function bordasDaBandeja() {
  const sobra = bandejaEl.scrollWidth - bandejaEl.clientWidth;
  bandejaEl.classList.toggle('mais-esq', bandejaEl.scrollLeft > 4);
  bandejaEl.classList.toggle('mais-dir', bandejaEl.scrollLeft < sobra - 4);
}
bandejaEl.addEventListener('scroll', bordasDaBandeja, { passive: true });
addEventListener('resize', bordasDaBandeja);
// a roda do mouse anda a bandeja de lado
bandejaEl.addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || bandejaEl.scrollWidth <= bandejaEl.clientWidth) return;
    e.preventDefault();
    bandejaEl.scrollLeft += e.deltaY;
  },
  { passive: false },
);

// ---------- ficha da semente ----------

let fichaDe: R.CropId | null = null;
let fichaTimer = 0;
/** Abre a ficha da semente em cima da bandeja; com `ms`, fecha sozinha. */
function mostrarFicha(id: R.CropId, ms = 0) {
  clearTimeout(fichaTimer);
  fichaDe = id;
  desenharFicha();
  if (ms) fichaTimer = window.setTimeout(esconderFicha, ms);
  passo();
}
function esconderFicha() {
  clearTimeout(fichaTimer);
  fichaDe = null;
  $('ficha').hidden = true;
  passo();
}
function desenharFicha() {
  const el = $('ficha');
  if (!fichaDe || !$('mira').hidden) {
    el.hidden = true;
    return;
  }
  const now = Date.now();
  const c = R.CROP[fichaDe];
  const trancado = R.nivelDe(save.xp).nivel < c.nivel;
  const custo = R.custoPlantio(save, c.id);
  const motivos = trancado ? [] : (R.procuradas(save, now)[c.id] ?? []);
  const bons: string[] = [];
  if (!trancado) {
    const est = R.estacaoDe(now);
    if (est.vende.includes(c.id)) bons.push(`${est.nome}: vende 20% a mais`);
    if (R.mercado(save, R.horaDoMercado(now)).alta === c.id) bons.push('Em alta no mercado: paga o dobro até a hora virar');
    if (save.moedas < custo) bons.push(`Faltam ${custo - save.moedas} moedas para plantar`);
    const e = R.estrelas(save, c.id);
    if (e) bons.push(`${R.TEXTO_ESTRELA[e - 1]} (maestria)`);
    if (e < 3) bons.push(`Próxima estrela: ${R.colhidas(save, c.id)} de ${R.metaEstrelas(c.id)[e]} colhidas`);
    if (save.expo?.crop === c.id && R.expoAberta(save)) bons.push('É a cultura da exposição desta semana');
  }
  const html = `<img src="${icones[c.id]}" alt=""><div>
    <p class="topo"><b>${c.nome}</b>${trancado ? `<span class="tranca">libera no nível ${c.nivel}</span>` : estrelasHtml(R.estrelas(save, c.id))}</p>
    <p class="nums"><span>${custo ? `${MOEDA_SVG}${custo}` : 'grátis'}<small>planta</small></span><span>${MOEDA_SVG}${c.venda}<small>vende</small></span><span>${R.fmtTempo(c.tempo)}</span><span>+${c.xp} xp</span></p>
    <p class="dom">${c.dom}</p>
    ${motivos.map((m) => `<p class="quer">${BANDEIRA}${m}</p>`).join('')}${bons.map((m) => `<p class="bom">${m}</p>`).join('')}</div>`;
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
  el.classList.toggle('trancada', trancado);
  el.hidden = false;
}

// ---------- avisos e efeitos ----------

let avisoTimer = 0;
/** `fica`: quanto tempo na tela (ms); perda de planta fica mais, para dar tempo de ler. */
function aviso(txt: string, bom = false, fica = bom ? 3200 : 2600) {
  const el = $('aviso');
  el.textContent = txt;
  el.classList.toggle('bom', bom);
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(avisoTimer);
  avisoTimer = window.setTimeout(() => (el.hidden = true), fica);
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
  // a braçada, para quem ainda não fez nenhuma: com duas prontas coladas, o convite é arrastar (vale desde o primeiro toque)
  if (!save.jog.m.length && $('abertura').hidden && (!txt || txt.startsWith('Toque na plantação pronta'))) {
    const prontas = save.plots.flatMap((p, i) => (R.pronta(p, now, save.chuvas) ? [i] : []));
    if (prontas.some((a) => prontas.some((b) => R.colados(a, b)))) txt = 'Arraste pelas prontas coladas: rende mais';
  }
  if (enxada) txt = 'Enxada na mão: toque numa planta para arrancar';
  const parado = !save.plots.some((p) => p.k === 'plantado');
  if (!txt && parado && save.moedas < R.custoPlantio(save, save.semente) && R.ocupado(save) > 0) txt = 'Faltou moeda? Venda a colheita no celeiro, no botão do lado';
  if (el.textContent !== txt) el.textContent = txt;
  // a faixa da mira (cartas.ts) fica no mesmo lugar
  el.hidden = !txt || !$('mira').hidden || !$('ficha').hidden;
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
        if (R.CROP[save.semente].tempo >= R.CULTURA_LONGA) track('plantou_longa', { cultura: save.semente });
        if (R.CROP[save.semente].tempo >= 3600) convidarAviso(save.semente, now + R.falta(save.plots[i], now, save.chuvas) * 1000);
      }
      break;
    case 'colher': {
      const p = save.plots[i];
      const escolhaAntes = save.escolha;
      r = R.colher(save, i, now);
      if (r.ok && p.k === 'plantado') {
        emendar(i, p.crop, r.info?.sorte ?? null);
        fazenda.poeira(i, [0xf2b632, 0xffe27a, 0x8fd457], 16, 1.2);
        if (r.info) colheitaEspecial(i, p.crop, r.info);
        if (!escolhaAntes && save.escolha) setTimeout(() => painel.abrirEscolha(), 900);
      }
      break;
    }
    case 'tratar':
      r = R.tratar(save, i, now);
      if (r.ok) {
        som.arar();
        fazenda.poeira(i, [0x7fae3c, 0x5e8a2c, 0x8fd457], 12, 1);
        track('praga_tratada');
      }
      break;
    case 'arrancar': {
      const p = save.plots[i];
      const morta = p.k === 'plantado' && !!p.morta;
      r = R.arrancar(save, i, now);
      if (r.ok) {
        som.arar();
        fazenda.poeira(i, morta ? [0x9c7a4a, 0x7d5f3a, 0x9a6a40] : [0x7fae3c, 0x9a6a40, 0x845632], 14, 1);
        track('arrancou', { morta, cultura: p.k === 'plantado' ? p.crop : '' });
        // a enxada continua na mão enquanto está sendo usada
        if (enxada) {
          clearTimeout(enxadaTimer);
          enxadaTimer = window.setTimeout(() => pegarEnxada(false), ENXADA_LARGA);
        }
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
  ultimaAcao = now;
  fazenda.sync(save, now, i);
  if (r.moedas > 0) flutua(i, `+${r.moedas}`, 'ouro');
  if (r.moedas < 0 && acao !== 'limpar') flutua(i, `${r.moedas}`, '');
  if (r.xp > 0) flutua(i, `+${r.xp} xp`, 'xp', r.moedas > 0 ? 180 : 0, r.moedas ? 30 : 0);
  esconderDica();
  const depois = R.nivelDe(save.xp).nivel;
  if (depois > antes) {
    // a janela do nível abre pelo hud (festaDoNivel); aqui, os confetes no canteiro
    for (let k = 0; k < 4; k++) setTimeout(() => fazenda.poeira(i, [0xf2b632, 0xf28ab0, 0x7cc3e8, 0x8fd457], 14, 1.6), k * 120);
  }
  salvar();
  hud();
  passo();
  return true;
}

/** Sorte, pedido e semente extra de uma colheita: festa na tela. */
function colheitaEspecial(i: number, crop: R.CropId, info: R.InfoColheita) {
  if (info.sorte) {
    const dourada = info.sorte === 'dourada';
    flutua(i, dourada ? 'Dourada!' : 'Gigante!', `grande ${dourada ? 'ouro' : ''}`, 0, -46);
    setTimeout(() => som.nivel(), 150);
    for (let k = 0; k < 3; k++) setTimeout(() => fazenda.poeira(i, dourada ? [0xf2b632, 0xffe27a, 0xfff6c8] : [0xf2b632, 0xf28ab0, 0x8fd457], 16, 1.5), k * 110);
    track('colheita_sorte', { sorte: info.sorte, cultura: crop });
  }
  if (info.replantou) flutua(i, crop === 'cana' ? 'rebrotou' : 'semente extra!', 'xp', 380, -80);
  if (info.estrela) {
    flutua(i, `${info.estrela}ª estrela!`, 'grande ouro', 520, -110);
    aviso(`${R.CROP[crop].nome}: ${info.estrela}ª estrela de maestria! ${R.TEXTO_ESTRELA[info.estrela - 1]}.`, true, 5000);
    track('estrela', { cultura: crop, n: info.estrela });
  }
  if (info.expo?.recorde) {
    const f = R.fitaDe(crop, save.expo?.kg ?? 0);
    flutua(i, `${info.expo.kg.toLocaleString('pt-BR')} kg`, 'xp', 600, -140);
    if (!info.estrela) aviso(`Recorde na exposição: ${R.CROP[crop].nome.toLowerCase()} de ${info.expo.kg.toLocaleString('pt-BR')} kg${f ? ` (fita ${f})` : ''}.`, true, 4000);
    track('expo_recorde', { cultura: crop, kg: info.expo.kg });
  }
  if (info.guardou) flutua(i, `+${R.quantas(crop, info.guardou)} no celeiro`, 'guarda', 260, 56);
  if (info.vendeu && !celeiroCheioAvisado) {
    celeiroCheioAvisado = true;
    aviso('Celeiro cheio: o que não coube foi vendido. Venda ou amplie o celeiro.');
  } else if (!info.vendeu) celeiroCheioAvisado = false;
  tarefas.desenhar();
}
let celeiroCheioAvisado = false;

// ---------- ponteiro: tocar age; arrastar repete a mesma ação nos canteiros do caminho ----------

let arrasto: { acao: R.Acao; feitos: Set<number>; id: number } | null = null;
const stage = $('stage');

stage.addEventListener(
  'pointerdown',
  (e) => {
    som.destravar();
    if (e.button !== 0) return;
    // o corvo primeiro: tocar nele (pousado numa planta alta, o dedo cai no canteiro de trás) ou no canteiro dele
    // espanta, e não mexe na planta
    const i = fazenda.pick(e.clientX, e.clientY);
    if (corvo.i >= 0 && !cartas.mirandoAgora && (i === corvo.i || fazenda.corvoPerto(e.clientX, e.clientY))) {
      espantarCorvo();
      fazenda.controls.enabled = false;
      return;
    }
    if (i < 0) return;
    // com uma carta na mira (adubo), o toque escolhe o canteiro
    if (cartas.mirandoAgora) {
      cartas.alvo(i);
      fazenda.controls.enabled = false;
      return;
    }
    const acao = R.acaoPara(save, i, Date.now(), enxada);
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
      if (i === corvo.i) espantarCorvo();
      else if (arrasto.acao !== 'esperar' && R.acaoPara(save, i, Date.now(), enxada) === arrasto.acao) agir(i, arrasto.acao);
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
  if (dicaDe === corvo.i) {
    // o corvo tem a etiqueta dele
    el.hidden = true;
    return;
  }
  switch (R.acaoPara(save, dicaDe, now, enxada)) {
    case 'limpar':
      html = `Mato <span class="apagado">· limpar por ${R.precoTerreno(save)}</span>`;
      break;
    case 'arar':
      html = 'Arar';
      break;
    case 'plantar': {
      const bonus = R.bonusDe(save, dicaDe, save.semente, now);
      const adianto = R.adiantoPlantio(save, dicaDe, now);
      const comeu = comidos.get(dicaDe);
      const rastro = comeu && now - comeu.t < RASTRO ? `<small class="bonus ruim">um corvo comeu ${R.CROP[comeu.crop].g} ${R.CROP[comeu.crop].nome.toLowerCase()} daqui</small>` : '';
      const junto = R.prontasJunto(save, dicaDe, save.semente, now);
      const emenda = junto ? `<small class="bonus">amadurece junto com ${junto === 1 ? 'a vizinha' : `${junto} vizinhas`}: dá para emendar</small>` : '';
      html = `Plantar ${R.CROP[save.semente].nome.toLowerCase()} <span class="apagado">· ${R.custoPlantio(save, save.semente) || 'grátis'}</span>${linhaBonus(bonus, 'na venda')}${linhaBonus(adianto, 'mais rápido')}${emenda}${rastro}`;
      break;
    }
    case 'colher':
      if (p.k === 'plantado') {
        const pv = R.previaColheita(save, dicaDe, now);
        const cheio = R.ocupado(save) >= R.capacidade(save);
        html = `Colher ${R.CROP[p.crop].nome.toLowerCase()} <span class="apagado">· ${cheio ? `celeiro cheio, vende por ${R.precoAgora(save, p.crop, now) + pv.venda - R.CROP[p.crop].venda}` : 'vai para o celeiro'}</span>${linhaBonus(pv.bonus, 'na hora')}${R.emendaveis(save, dicaDe, now) > 1 ? `<small class="bonus">${R.emendaveis(save, dicaDe, now)} prontas coladas: arraste para emendar</small>` : ''}`;
      }
      break;
    case 'tratar':
      if (p.k === 'plantado') {
        const resta = Math.max(1, Math.ceil(((p.praga ?? now) + R.pragaMata(save) - now) / 1000));
        html = `Praga n${R.CROP[p.crop].g} ${R.CROP[p.crop].nome.toLowerCase()}! <span class="apagado">· toque para tirar</span><small class="bonus ruim">mata a planta em ${R.fmtTempo(resta)}</small>`;
      }
      break;
    case 'arrancar':
      if (p.k === 'plantado') {
        const nome = R.CROP[p.crop].nome;
        html = p.morta ? `${nome} mort${R.CROP[p.crop].g} pela praga <span class="apagado">· toque para arrancar</span>` : `Arrancar ${nome.toLowerCase()} <span class="apagado">· a planta se perde</span>`;
      }
      break;
    case 'esperar':
      if (p.k === 'plantado') {
        const g = R.geada(save, now);
        const parada = g && g.ini <= now;
        const notas = [R.cobertas(save, now) ? 'coberta com palha: a geada não pega' : parada ? 'toque na plaquinha da geada para cobrir' : '', R.protegida(save, dicaDe) ? 'milho do lado: a praga não pega' : ''].filter(Boolean);
        html = `${R.CROP[p.crop].nome} <span class="apagado">· ${parada ? 'parada pela geada' : `falta ${R.fmtTempo(R.falta(p, now, save.chuvas))}`}</span><div class="barrinha"><i style="width:${R.progresso(p, now, save.chuvas) * 100}%"></i></div>${notas.map((n) => `<small class="bonus${n.startsWith('toque') ? ' ruim' : ''}">${n}</small>`).join('')}`;
      }
      break;
  }
  if (el.innerHTML !== html) el.innerHTML = html;
  const pos = fazenda.naTela(dicaDe, 0.7);
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y - 18}px`;
  el.hidden = !html;
}

function linhaBonus(b: R.Bonus[], txt: string): string {
  if (!b.length) return '';
  const total = b.reduce((a, x) => a + x.pct, 0);
  return `<small class="bonus">+${total}% ${txt}: ${b.map((x) => x.txt).join(', ')}</small>`;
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
function segAviso() {
  const e = avisos.estado();
  $('campo-aviso').hidden = e === 'sem';
  for (const b of $('seg-aviso').querySelectorAll('button')) {
    b.classList.toggle('on', (b.dataset.v === '1') === (e === 'ligado'));
    b.disabled = e === 'iphone' || e === 'negado';
  }
  $('aviso-nota').textContent =
    e === 'iphone' ? 'No iPhone: Compartilhar, Adicionar à Tela de Início e abrir o arado por lá' : e === 'negado' ? 'Bloqueado nos ajustes do navegador' : 'Quando a roça fica pronta, nunca de madrugada';
}
$('seg-aviso').onclick = async (e) => {
  const v = (e.target as HTMLElement).closest('button')?.dataset.v;
  if (!v) return;
  som.clique();
  if (v === '1' && avisos.estado() !== 'ligado') {
    if (await avisos.ligar()) {
      void avisos.marcar(save);
      aviso('Pronto: o celular avisa quando a roça ficar pronta.', true);
    } else aviso('O navegador não deixou mandar aviso.');
  } else if (v === '0' && avisos.estado() === 'ligado') await avisos.desligar();
  segAviso();
};
$('btn-ajustes').onclick = () => {
  segSom();
  segAviso();
  $('btn-recomecar').textContent = 'Recomeçar o sítio do zero';
  $('ajustes').hidden = false;
};
// menu da tela pequena: a coluna de botões e a mão de cartas num cartão só, aberto pelo botão do topo
const menu = $('menu');
function abrirMenu(abre: boolean) {
  menu.classList.toggle('aberto', abre);
  $('menu-fundo').hidden = !abre;
  $('btn-menu').setAttribute('aria-expanded', String(abre));
}
$('btn-menu').onclick = () => {
  som.clique();
  abrirMenu(!menu.classList.contains('aberto'));
};
$('menu-fundo').onclick = () => abrirMenu(false);
$('btn-menu-ajustes').onclick = () => $('btn-ajustes').click();
// escolheu algo do menu: ele sai da frente (o clique segue para o botão)
menu.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button')) abrirMenu(false);
});
telaPequena.addEventListener('change', () => abrirMenu(false));
/** O botão do menu junta os pontinhos de dentro num só e conta as cartas da mão. */
function marcarMenu() {
  $('btn-menu-ajustes').classList.toggle('novidade', $('btn-ajustes').classList.contains('novo'));
  $('btn-menu').classList.toggle('novidade', !!menu.querySelector('.icone.novidade:not([hidden])'));
  const naMao = save.mao.length;
  if (naMao) $('btn-menu').dataset.cartas = String(naMao);
  else delete $('btn-menu').dataset.cartas;
}
new MutationObserver(marcarMenu).observe(menu, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });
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
  marcarMenu();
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

// feedback: o widget do Pegada (f.js, src/analytics.ts) abre pelo botão dos Ajustes; fecha os Ajustes antes
$('btn-feedback').addEventListener('click', () => {
  // o nosso ouvinte entra antes do f.js: o email da conta já vai preenchido
  emailNoFeedback(conta?.email ?? null);
  $('ajustes').hidden = true;
  track('feedback_aberto');
});
type PegadaFeedback = { context?: () => Record<string, string | number | boolean> };
const pegadaWin = window as unknown as { pegadaFeedback?: PegadaFeedback };
pegadaWin.pegadaFeedback = Object.assign(pegadaWin.pegadaFeedback ?? {}, {
  // onde a pessoa estava (vai junto de cada envio)
  context: () => ({
    nivel: R.nivelDe(save.xp).nivel,
    conta: conta?.email ? 'com conta' : 'sem conta',
    estacao: R.estacaoDe(Date.now()).nome,
    versao: VERSION,
    tela: `${innerWidth}x${innerHeight}`,
    toque: matchMedia('(pointer: coarse)').matches,
  }),
});

let confirmaRecomecar = false;
$('btn-recomecar').onclick = () => {
  if (!confirmaRecomecar) {
    confirmaRecomecar = true;
    $('btn-recomecar').textContent = 'Toque de novo: apaga tudo';
    setTimeout(() => (confirmaRecomecar = false), 3000);
    return;
  }
  trocarSitio(sitioNovo());
  track('recomecou');
  $('ajustes').hidden = true;
};

/** Troca o sítio inteiro (recomeçar, ou o da conta ao entrar ou vindo de outro aparelho). */
function trocarSitio(novo: R.Save) {
  save = novo;
  for (const i of comidos.keys()) fazenda.penas(i, false);
  comidos.clear();
  esconderFicha();
  som.ligar(save.som);
  salvar();
  fazenda.sync(save, Date.now());
  moedasNaTela = save.moedas;
  nivelNaTela = R.nivelDe(save.xp).nivel;
  subiuPara = 0;
  if (corvo.i >= 0) corvoSai();
  if (enxada) pegarEnxada(false);
  fio.elos = [];
  clearTimeout(fio.timer);
  fazenda.fio([]);
  fioEl.hidden = true;
  hud();
  segSom();
  passo();
  cartas.desenhar();
  painel.desenhar();
  tarefas.desenhar();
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

const painel = new Painel({
  save: () => save,
  mudou() {
    salvar();
    fazenda.sync(save, Date.now());
    hud();
    passo();
    cartas.desenhar();
    painel.desenhar();
  },
  aviso,
  icones,
  itemSvg: (id) => ITEM_SVG[id],
  corvo: () => (corvo.i >= 0 ? corvo.resta : null),
  abrirObras: () => tarefas.abrirObras(),
  plantar: (id) => pacotes.get(id)?.click(),
  expoRanking: () => conta?.expoRanking() ?? null,
  lembrete: () => abrirLembrete(),
  prenda: () => abrirPrenda(),
});

const tarefas = new Tarefas({
  save: () => save,
  fazenda,
  mudou() {
    salvar();
    fazenda.sync(save, Date.now());
    hud();
    tarefas.desenhar();
  },
  aviso,
  icones,
  plantar: (id) => pacotes.get(id)?.click(),
});

let objetivos: Objetivos | null = null;
objetivos = new Objetivos({
  save: () => save,
  mudou() {
    salvar();
    hud();
    cartas.desenhar();
  },
  aviso,
  icones,
});

/** Põe o sítio em dia com o relógio (eventos, pedidos, estação) e conta o que aconteceu. */
function emDia() {
  const now = Date.now();
  const { novidades, mudou } = R.atualizar(save, now);
  if (!mudou) return;
  salvar();
  fazenda.sync(save, now);
  hud();
  // na abertura, as notícias esperam o Jogar
  if ($('abertura').hidden) contar(novidades);
  else guardadas.push(...novidades);
}
const guardadas: R.Novidade[] = [];

function contar(ns: R.Novidade[]) {
  const txt: string[] = [];
  const mortas: R.CropId[] = [];
  let bom = false;
  for (const n of ns) {
    switch (n.tipo) {
      case 'praga': {
        const c = R.CROP[(save.plots[n.i] as { crop: R.CropId }).crop];
        txt.push(`Praga n${c.g} ${c.nome.toLowerCase()}! Toque nel${c.g === 'a' ? 'a' : 'e'} para tirar.`);
        fazenda.poeira(n.i, [0x7fae3c, 0x5e8a2c], 8, 0.6);
        break;
      }
      case 'espalhou':
        txt.push('A praga passou para a planta do lado.');
        break;
      case 'joaninha':
        txt.push('As joaninhas comeram uma praga antes de ela chegar.');
        bom = true;
        break;
      case 'morreu':
        mortas.push(n.crop);
        break;
      case 'geada':
        // a que já começou é contada pelo clima()
        if (n.ini > Date.now()) txt.push(`Vem geada às ${new Date(n.ini).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Toque na plaquinha azul para cobrir as plantas.`);
        break;
      case 'visita':
        txt.push('Um viajante parou na porteira com uma carta.');
        bom = true;
        break;
      case 'estacao':
        txt.push(`Começou o ${n.nome.toLowerCase()}! Meta nova no caderno.`);
        bom = true;
        break;
      case 'pedidos-novos':
        break;
    }
  }
  if (mortas.length) {
    const c = R.CROP[mortas[0]];
    txt.unshift(`${mortas.length === 1 ? `A praga matou ${c.g} ${c.nome.toLowerCase()}` : `A praga matou ${mortas.length} plantas`}. Toque para arrancar e plantar de novo.`);
    bom = false;
    som.erro();
  }
  if (txt.length) aviso(txt.join(' '), bom, mortas.length ? 6000 : undefined);
}

// ---------- corvos ----------

// Só com o jogo aberto e a roça na tela: um corvo pousa numa planta crescida e, se ninguém tocar nele em
// R.CORVO_COME, come. O relógio dele para com janela aberta (ninguém perde planta lendo o caderno).
const corvo = { i: -1, resta: 0, total: R.CORVO_COME, proximo: Date.now() + R.esperaDoCorvo(save) };
/** onde o corvo comeu há pouco (para a dica do canteiro e as penas): só enquanto o jogo está aberto */
const comidos = new Map<number, { t: number; crop: R.CropId }>();
const RASTRO = 10 * 60_000;
/**
 * Último gesto de quem joga. Sem ninguém mexendo há CORVO_PARADO, o corvo não vem: deixar o jogo aberto e sair de
 * perto não pode custar a roça (era o que fazia planta "sumir sem razão").
 */
let ultimoGesto = Date.now();
const CORVO_PARADO = 45_000;
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const) addEventListener(ev, () => (ultimoGesto = Date.now()), { passive: true, capture: true });
const corvoEl = $('corvo');
function corvoSai() {
  corvo.i = -1;
  corvo.proximo = Date.now() + R.esperaDoCorvo(save);
  fazenda.corvoVai();
  corvoEl.hidden = true;
}
function espantarCorvo() {
  const i = corvo.i;
  if (i < 0) return;
  corvoSai();
  const r = R.espantar(save);
  som.espanta();
  ultimaAcao = Date.now();
  flutua(i, 'Xô!', 'grande', 0, -46);
  if (r.ok) flutua(i, `+${r.xp} xp`, 'xp', 180, 30);
  track('corvo_espantado');
  salvar();
  hud();
}
function corvos(dt: number) {
  const now = Date.now();
  const livre = $('abertura').hidden && !document.hidden && !document.querySelector('.overlay:not([hidden])');
  if (corvo.i >= 0) {
    // colheram ou arrancaram a planta dele: vai embora de bico vazio
    if (!R.corvoQuer(save, corvo.i, now)) return corvoSai();
    if (!livre) return;
    corvo.resta -= dt;
    if (corvo.resta > 0) return;
    const i = corvo.i;
    const p = save.plots[i];
    corvoSai();
    if (p.k !== 'plantado' || !R.corvoComeu(save, i, now).ok) return;
    const c = R.CROP[p.crop];
    aviso(`Um corvo comeu ${c.g} ${c.nome.toLowerCase()}. Da próxima, toque nele para espantar.`, false, 6000);
    som.erro();
    fazenda.poeira(i, [0x34303c, 0x7fae3c, 0x9a6a40], 14, 1.1);
    fazenda.sync(save, now, i);
    comidos.set(i, { t: now, crop: p.crop });
    fazenda.penas(i, true);
    painel.desenhar();
    track('corvo_comeu', { cultura: p.crop });
    salvar();
    hud();
    passo();
    return;
  }
  // quem estava com a aba escondida não é recebido por um corvo já pousado
  if (!livre) {
    corvo.proximo = Math.max(corvo.proximo, now + 20_000);
    return;
  }
  if (arrasto || now < corvo.proximo) return;
  // ninguém mexendo: o corvo espera a pessoa voltar
  if (now - ultimoGesto > CORVO_PARADO) {
    corvo.proximo = now + 10_000;
    return;
  }
  const i = R.pousarCorvo(save, now);
  if (i < 0) {
    corvo.proximo = now + 15_000;
    return;
  }
  const p = save.plots[i] as Extract<R.Plot, { k: 'plantado' }>;
  const c = R.CROP[p.crop];
  corvo.i = i;
  corvo.resta = corvo.total = R.tempoDoCorvo(save);
  fazenda.corvoVem(i);
  som.corvo();
  if (dicaDe === i) esconderDica();
  aviso(`Um corvo pousou n${c.g} ${c.nome.toLowerCase()}! Toque nele para espantar.`);
  track('corvo_pousou');
  salvar();
}
// a etiqueta do corvo segue a câmera
(function seguirCorvo() {
  if (corvo.i >= 0) {
    const p = fazenda.corvoNaTela();
    corvoEl.hidden = !p;
    if (p) {
      corvoEl.style.left = `${p.x}px`;
      corvoEl.style.top = `${p.y}px`;
      corvoEl.querySelector<HTMLElement>('i')!.style.width = `${Math.max(0, (corvo.resta / corvo.total) * 100)}%`;
      corvoEl.classList.toggle('acabando', corvo.resta < corvo.total * 0.35);
    }
  }
  requestAnimationFrame(seguirCorvo);
})();

/** Chuva na cena e no som, conforme o save. */
function clima() {
  const ch = R.chovendo(save, Date.now());
  const forca = ch ? (ch.mult >= 3 ? 1 : 0.6) : 0;
  fazenda.ceu.chover(forca);
  som.chuva(forca);
  geada();
}

/** A geada na cena (céu frio, flocos, beirada da tela branca) e o aviso de quando ela chega e de quando passa. */
let geava: boolean | null = null;
function geada() {
  const now = Date.now();
  const ate = R.geando(save, now);
  const geando = ate !== null;
  fazenda.ceu.gear(geando ? 1 : 0);
  document.body.classList.toggle('geando', geando);
  // as penas do corvo não ficam para sempre
  for (const [i, c] of comidos)
    if (now - c.t > RASTRO) {
      comidos.delete(i);
      fazenda.penas(i, false);
    }
  if (geava !== null && geava !== geando && $('abertura').hidden) {
    const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (!geando) aviso('A geada passou: as plantas voltaram a crescer.', true);
    else if (R.cobertas(save, now)) aviso(`A geada chegou, mas as plantas estão cobertas: tudo continua crescendo.`, true, 4500);
    else aviso(`A geada chegou: nada cresce até as ${hora(ate)}. Toque na plaquinha azul para cobrir as plantas.`, false, 6000);
  }
  geava = geando;
}
for (const el of document.querySelectorAll<HTMLElement>('.overlay')) {
  // click, não pointerdown: arrastar o dedo para rolar a janela não pode fechá-la
  el.addEventListener('click', (e) => {
    if (e.target === el && el.id !== 'abertura') el.hidden = true;
  });
  for (const b of el.querySelectorAll<HTMLElement>('[data-fechar]')) b.onclick = () => (el.hidden = true);
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  for (const el of document.querySelectorAll<HTMLElement>('.overlay:not(#abertura)')) el.hidden = true;
  abrirMenu(false);
  if (cartas.mirandoAgora) cartas.pararMira();
  if (enxada) pegarEnxada(false);
});

// ---------- abertura ----------

// Quem chega pela primeira vez cai direto na roça, com alfaces prontas (2026-12-15: 74% saíam sem apertar Jogar).
// Quem volta vê a abertura com o que está esperando.
const primeiraVez = R.intocado(save) && save.colheitas === 0;
{
  const now = Date.now();
  const frases = R.resumoDaVolta(R.prontos(save, now));
  if (save.pres) frases.push('um presente na porteira');
  if (primeiraVez) {
    $('abertura').hidden = true;
    // o som só destrava com um toque; o "jogar" conta no primeiro toque (o analytics já carregou)
    addEventListener(
      'pointerdown',
      () => {
        som.destravar();
        track('jogar', { novo: true, direto: true });
      },
      { once: true, capture: true },
    );
    setTimeout(() => {
      passo();
      boasVindas();
    }, 0);
  } else {
    $('btn-jogar').textContent = 'Continuar';
    if (frases.length && foraAoAbrir > 60_000) {
      const lista = frases.length > 1 ? `${frases.slice(0, -1).join(', ')} e ${frases[frases.length - 1]}` : frases[0];
      $('resumo').textContent = `Esperando você: ${lista}.`;
      $('resumo').hidden = false;
    }
  }
  $('btn-jogar').onclick = () => {
    som.destravar();
    som.clique();
    $('abertura').hidden = true;
    track('jogar', { novo: $('btn-jogar').textContent === 'Jogar' });
    passo();
    boasVindas();
  };
}

/** O que o prêmio do dia seguido dá amanhã, para a frase "Amanhã: ..." */
function amanhaNaSequencia(n: number): string {
  const c = R.proximaCartaDaSequencia(n);
  return c.dias === 1 ? `amanhã tem carta ${c.carta}` : `carta ${c.carta} em ${c.dias} dias`;
}

/** Primeira visita do dia: prêmio da sequência; depois, o presente e o que aconteceu enquanto estava fora. */
function boasVindas() {
  const p = R.visitar(save, Date.now());
  const presente = () => {
    if (save.pres) setTimeout(abrirPresente, 400);
  };
  if (p) {
    salvar();
    hud();
    cartas.desenhar();
    track('dia_seguido', { n: p.n, folga: p.folga });
    if (save.colheitas > 0 || p.n > 1) {
      const carta = p.carta ? ` e uma carta: ${R.CARTA[p.carta].nome.toLowerCase()}` : '';
      const txt = p.folga
        ? `Você faltou ontem, mas a folga da semana segurou: ${p.n}º dia seguido, +${p.moedas} moedas${carta}.`
        : p.n > 1
          ? `${p.n}º dia seguido no sítio: +${p.moedas} moedas${carta}. Volte amanhã: ${amanhaNaSequencia(p.n)}.`
          : `Bom dia! +${p.moedas} moedas${carta}. Volte amanhã para começar a sequência.`;
      aviso(txt, true, 4200);
      setTimeout(() => {
        contar(guardadas.splice(0));
        presente();
      }, 4400);
      return;
    }
  }
  contar(guardadas.splice(0));
  presente();
}

// ---------- presente da volta ----------

function abrirPresente() {
  const p = save.pres;
  if (!p || document.querySelector('.overlay:not([hidden])')) return;
  const t = R.textoPresente(p);
  $('presente-arte').innerHTML = p.k === 'cesto' ? `<img src="${icones[p.crop]}" alt="">` : p.k === 'carta' ? ICONE[p.carta] : MOEDA_SVG;
  $('presente-titulo').textContent = t.titulo;
  $('presente-txt').textContent = t.txt;
  $('presente').hidden = false;
  som.carta();
}
$('btn-presente').onclick = () => {
  const p = save.pres;
  const r = R.receberPresente(save, Date.now());
  $('presente').hidden = true;
  if (!r.ok || !p) return;
  som.comprar();
  track('presente', { tipo: p.k });
  aviso(p.k === 'cesto' ? `${R.quantas(p.crop, p.n)} no celeiro.` : p.k === 'moedas' ? `+${p.n.toLocaleString('pt-BR')} moedas.` : 'Carta na mão.', true);
  salvar();
  hud();
  cartas.desenhar();
  tarefas.desenhar();
};

// ---------- aviso no celular ----------

let lembreteNo: { crop: R.CropId; quando: number } | null = null;
/** Plantou algo demorado: convida a ligar o aviso (uma vez; depois de "agora não", só dias depois). */
function convidarAviso(crop: R.CropId, quando: number) {
  if (!avisos.convidar()) return;
  lembreteNo = { crop, quando };
  // espera a pessoa parar de plantar
  const tentar = () => {
    if (!lembreteNo || !avisos.convidar()) return;
    if (arrasto || Date.now() - ultimaAcao < 1500 || document.querySelector('.overlay:not([hidden])')) return void setTimeout(tentar, 1000);
    abrirLembrete();
  };
  setTimeout(tentar, 1500);
}
const horaCurta = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function abrirLembrete() {
  const e = avisos.estado();
  const ag = R.agenda(save, Date.now());
  const alvo = lembreteNo ?? (ag ? { crop: ag.crops[ag.crops.length - 1], quando: ag.ultimo } : null);
  lembreteNo = null;
  const iphone = e === 'iphone';
  const quando = alvo ? `${R.CROP[alvo.crop].nome} fica pront${R.CROP[alvo.crop].g} às ${horaCurta(alvo.quando)}${new Date(alvo.quando).toDateString() !== new Date().toDateString() ? ' de amanhã' : ''}. ` : '';
  if (e === 'ligado' || e === 'sem' || e === 'negado') {
    // já está ligado (ou não tem como): o chip só lembra a hora
    if (alvo) aviso(`${quando}${e === 'ligado' ? 'O celular avisa nessa hora.' : ''}`, true);
    return;
  }
  $('lembrete-titulo').textContent = iphone ? 'Aviso no iPhone' : 'Aviso quando ficar pronto?';
  $('lembrete-txt').textContent = iphone
    ? `${quando}No iPhone, o aviso só chega com o arado na Tela de Início: toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o arado por lá.`
    : `${quando}O celular avisa nessa hora. Nunca de madrugada: o que ficar pronto de noite avisa às 8h.`;
  $('btn-lembrete').hidden = iphone;
  $('lembrete-nao').textContent = iphone ? 'Entendi' : 'Agora não';
  $('lembrete').hidden = false;
  track('aviso_convite', { iphone });
}
$('btn-lembrete').onclick = async () => {
  $('lembrete').hidden = true;
  if (await avisos.ligar()) {
    void avisos.marcar(save);
    aviso('Pronto: o celular avisa quando ficar pronto.', true);
  } else aviso('O navegador não deixou mandar aviso. Dá para mudar nos ajustes do navegador.');
};
$('lembrete-nao').onclick = () => {
  avisos.agoraNao();
  $('lembrete').hidden = true;
};

/** Tira o splash do index.html depois que a roça desenhou e as fontes chegaram (no máximo 2,5 s esperando fonte). */
function tirarSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  const fontes = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
  // dois quadros: o primeiro desenho da cena já está na tela
  const quadro = new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  // um mínimo para o broto crescer, sem piscar
  const minimo = new Promise((r) => setTimeout(r, Math.max(0, 1100 - performance.now())));
  void Promise.all([fontes, quadro, minimo]).then(() => {
    el.classList.add('sai');
    setTimeout(() => el.remove(), 600);
  });
}

emDia();
hud();
pacotes.get(save.semente)?.scrollIntoView({ inline: 'center', block: 'nearest' });
bordasDaBandeja();
segSom();
cartas.desenhar();
painel.desenhar();
tarefas.desenhar();
clima();
tirarSplash();

// o tempo corre: estágios novos, dica com o tempo que falta, passo a passo
let diaVisto = R.chaveDoDia(Date.now());
const TITULO = document.title;
setInterval(() => {
  emDia();
  corvos(500);
  objetivos?.desenhar();
  festaDoNivel();
  prendaNaVez();
  // com a aba escondida, o título conta o que está pronto esperando
  const esperando = document.hidden ? R.totalProntos(R.prontos(save, Date.now())) : 0;
  const titulo = esperando ? `(${esperando}) arado · tem coisa pronta` : TITULO;
  if (document.title !== titulo) document.title = titulo;
  fazenda.sync(save, Date.now());
  desenharDica();
  bandeja();
  passo();
  cartas.desenhar();
  painel.desenhar();
  tarefas.desenhar();
  clima();
  // virou o dia com o jogo aberto
  const dia = R.chaveDoDia(Date.now());
  if (dia !== diaVisto && $('abertura').hidden) {
    diaVisto = dia;
    boasVindas();
  }
}, 500);
addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (enxada) pegarEnxada(false);
  fecharFio();
  salvar();
  void conta?.enviar(true);
  void avisos.marcar(save, true);
  // o que ficou crescendo quando a pessoa saiu: é a hora marcada para voltar
  if ($('abertura').hidden) {
    const now = Date.now();
    const ag = R.agenda(save, now);
    track('saiu', { crescendo: ag?.n ?? 0, pronto_min: ag ? Math.round((ag.ultimo - now) / 60_000) : 0, longa: save.plots.some((p) => p.k === 'plantado' && R.CROP[p.crop].tempo >= R.CULTURA_LONGA), aviso: avisos.estado() === 'ligado' });
  }
});
void avisos.iniciar();
// veio pelo aviso do celular
if (new URLSearchParams(location.search).get('de') === 'aviso') {
  setTimeout(() => track('veio_do_aviso'), 3000);
  history.replaceState(null, '', location.pathname);
}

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
    get galinhas() {
      return (fazenda as unknown as { galinhas: { noite: string; dorme: number; alt: number; o: { position: { x: number; z: number } } }[] }).galinhas.map((g) => `${g.noite} ${g.dorme.toFixed(2)} ${g.alt.toFixed(2)} ${g.o.position.x.toFixed(1)},${g.o.position.z.toFixed(1)}`);
    },
    /** as vacas do curral, para mexer nelas pelo console (alvo, espera, ciclo) */
    get vacas() {
      return (fazenda as unknown as { vacas: unknown[] }).vacas;
    },
    hora(h: number | null) {
      fazenda.ceu.fixa = h;
    },
    /** põe a câmera em `de`, olhando para `para` (x, z no chão) */
    olhar(de: [number, number, number], para: [number, number]) {
      fazenda.camera.position.set(...de);
      fazenda.controls.target.set(para[0], 0, para[1]);
    },
    /** chama um corvo agora (se tiver planta crescida e nível para isso) */
    corvo() {
      corvo.proximo = 0;
    },
    adiantar(seg: number) {
      for (const p of save.plots) if (p.k === 'plantado') p.t -= seg * 1000;
      salvar();
    },
  },
});
