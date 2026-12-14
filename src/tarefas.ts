// As tarefas fora da horta, na tela: as bolinhas de recolher em cima do ninho, das laranjeiras e do celeiro (seguem a
// câmera a cada quadro) e a janela do celeiro (o estoque, vender, ampliar, e a cozinha com os fogões). Regras em src/rules.ts.
import { track } from './analytics';
import { som } from './audio';
import { MOEDA } from './painel';
import * as R from './rules';
import { CELEIRO, type Fazenda, LARANJEIRAS, NINHO } from './scene';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const T = 'stroke="#3a2a20" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export const ITEM_SVG: Record<R.ItemId, string> = {
  ovo: `<svg viewBox="0 0 24 24"><path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z" fill="#fdf8ea" ${T}/><path d="M9 9.5c.6-1.6 1.6-2.7 2.6-3" fill="none" stroke="#e9c9a0" stroke-width="2" stroke-linecap="round"/></svg>`,
  laranja: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5" fill="#f2902a" ${T}/><path d="M12 6c0-1.6.8-2.8 2-3.2" fill="none" ${T}/><path d="M12.5 5.8c1.6-1.8 4-2 5.2-1.2-1 1.6-3.4 2-5.2 1.2z" fill="#6cbb4f" ${T} stroke-width="1.6"/><circle cx="9.5" cy="11" r=".7" fill="#3a2a20"/><circle cx="14.5" cy="15.5" r=".7" fill="#3a2a20"/></svg>`,
};
export const GALINHEIRO_SVG = `<svg viewBox="0 0 24 24"><path d="M6 19v3M18 19v3" ${T}/><path d="M4 11.5 12 5l8 6.5" fill="none" ${T}/><path d="M5 11h14v8H5z" fill="#dcb078" ${T}/><path d="M3 12 12 4.5 21 12" fill="none" stroke="#cb4a31" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19v-4h4v4" fill="#4a3a30" ${T}/><path d="M14 19l5 3" ${T}/></svg>`;
export const PANELA_SVG = `<svg viewBox="0 0 24 24"><path d="M8 5.5c0-1 .8-1.5 1.5-2.5M12 5c0-1 .8-1.5 1.5-2.5M16 5.5c0-1 .8-1.5 1.5-2.5" fill="none" stroke="#857058" stroke-width="1.6" stroke-linecap="round"/><path d="M4 10h16v6.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#cb4a31" ${T}/><path d="M3 10h18M1.5 12h2.5M20 12h2.5" ${T}/><path d="M10 8h4" ${T} stroke-width="2.4"/></svg>`;

export interface Jogo {
  save(): R.Save;
  fazenda: Fazenda;
  /** salvar, redesenhar a roça e o topo */
  mudou(): void;
  aviso(txt: string, bom?: boolean): void;
  icones: Record<string, string>;
}

type Bolha = { el: HTMLButtonElement; pos: [number, number, number]; ativa: boolean; html: string };

export class Tarefas {
  private ninho: Bolha;
  private arvores: Bolha[];
  private celeiro: Bolha;
  /** fogão escolhendo receita (-1: nenhum) */
  private escolhendo = -1;

  constructor(private jogo: Jogo) {
    const box = $('bolhas');
    const bolha = (pos: [number, number, number], cls: string, onclick: () => void): Bolha => {
      const el = document.createElement('button');
      el.className = `bolha ${cls}`;
      el.hidden = true;
      el.onclick = onclick;
      box.appendChild(el);
      return { el, pos, ativa: false, html: '' };
    };
    this.ninho = bolha([NINHO[0], 1.1, NINHO[1]], 'b-ninho', () => this.recolherOvos());
    this.ninho.el.setAttribute('aria-label', 'Recolher os ovos');
    this.arvores = LARANJEIRAS.map(([x, z], k) => {
      const b = bolha([x, 2.5, z], 'b-arvore', () => this.colherArvore(k));
      b.el.innerHTML = ITEM_SVG.laranja;
      b.el.setAttribute('aria-label', 'Colher as laranjas');
      return b;
    });
    this.celeiro = bolha([CELEIRO[0] - 0.4, 2.3, CELEIRO[1] + 1.8], 'b-celeiro', () => this.tocarCeleiro());
    $('btn-cozinha').onclick = () => this.abrirCozinha();
    const quadro = () => {
      this.posicionar();
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }

  private falhou(r: R.Resultado): r is { ok: false; motivo: string } {
    if (r.ok) return false;
    som.erro();
    this.jogo.aviso(r.motivo);
    return true;
  }

  /** "+3 ovos" subindo de cima da bolinha. */
  private flutua(b: Bolha, txt: string, cls = '') {
    const r = b.el.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `flutua ${cls}`;
    el.textContent = txt;
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top}px`;
    el.addEventListener('animationend', () => el.remove());
    $('fx').appendChild(el);
  }

  private recolherOvos() {
    const s = this.jogo.save();
    const n = R.ovosNoNinho(s, Date.now());
    if (this.falhou(R.recolherOvos(s, Date.now()))) return;
    som.colher();
    this.flutua(this.ninho, `+${R.quantosItens('ovo', n)}`, 'xp');
    track('ovos_recolhidos', { n });
    this.jogo.mudou();
  }

  private colherArvore(k: number) {
    const s = this.jogo.save();
    if (this.falhou(R.colherArvore(s, k, Date.now()))) return;
    som.colher();
    this.flutua(this.arvores[k], `+${R.quantosItens('laranja', R.FRUTAS_POR_ARVORE)}`, 'ouro');
    track('laranjas_colhidas');
    this.jogo.mudou();
  }

  /** A bolinha do celeiro: serve o que estiver pronto; senão abre a cozinha. */
  private tocarCeleiro() {
    const s = this.jogo.save();
    const now = Date.now();
    let total = 0;
    s.fogao.forEach((p, k) => {
      if (!p || R.estadoPanela(p, now) !== 'pronta') return;
      const r = R.servir(s, k, now);
      if (r.ok) {
        total += r.moedas;
        track('prato_servido', { receita: p.r });
      }
    });
    if (!total) return this.abrirCozinha();
    som.comprar();
    this.flutua(this.celeiro, `+${total}`, 'ouro');
    this.jogo.mudou();
  }

  /** Mostra e esconde as bolinhas (a cada meio segundo, com o relógio). */
  desenhar() {
    const s = this.jogo.save();
    const now = Date.now();
    const ovos = R.ovosNoNinho(s, now);
    this.ninho.ativa = ovos > 0;
    const txtOvo = `${ITEM_SVG.ovo}<b>${ovos}</b>`;
    if (this.ninho.ativa) this.html(this.ninho, txtOvo);
    this.ninho.el.classList.toggle('cheio', ovos >= R.ninhoMax(s));
    this.arvores.forEach((b, k) => (b.ativa = R.arvorePronta(s, k, now)));

    // celeiro: pronto para servir, ou o relógio do que está no fogo
    const panelas = s.fogao.filter((p): p is R.Panela => !!p);
    const prontas = panelas.filter((p) => R.estadoPanela(p, now) === 'pronta').length;
    const fogo = panelas.filter((p) => R.estadoPanela(p, now) === 'cozinhando').map((p) => p.ini + R.RECEITA[p.r].tempo * 1000 - now);
    let html = '';
    if (prontas) html = `${PANELA_SVG}<b>${prontas > 1 ? `${prontas} prontos` : 'pronto!'}</b>`;
    else if (fogo.length) {
      const seg = Math.ceil(Math.min(...fogo) / 1000);
      html = `${PANELA_SVG}<b>${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</b>`;
    }
    this.celeiro.ativa = !!html;
    this.celeiro.el.classList.toggle('pronto', prontas > 0);
    if (html) this.html(this.celeiro, html);

    const livre = s.fogao.some((p) => !p);
    const daPraCozinhar = R.cozinhaAberta(s) && livre && R.RECEITAS.some((r) => r.nivel <= R.nivelDe(s.xp).nivel && !R.faltaPara(s, r).length);
    const cheio = R.ocupado(s) >= R.capacidade(s);
    $('btn-cozinha').classList.toggle('novidade', prontas > 0 || daPraCozinhar || cheio);
    if (!$('cozinha').hidden) this.desenharCozinha();
    this.apresentar();
  }

  /** Troca o conteúdo da bolinha só quando muda (o innerHTML lido volta normalizado; recriar no meio do toque perde o clique). */
  private html(b: Bolha, html: string) {
    if (b.html === html) return;
    b.html = html;
    b.el.innerHTML = html;
  }

  /** Na primeira vez que cada tarefa abre, um aviso de como funciona. */
  private apresentar() {
    const s = this.jogo.save();
    const now = Date.now();
    if (!$('abertura').hidden) return;
    const vez = (id: string, quando: boolean, txt: string) => {
      if (!quando || s.vistos.includes(id)) return false;
      s.vistos.push(id);
      this.jogo.aviso(txt, true);
      this.jogo.mudou();
      return true;
    };
    vez('ninho', R.ovosNoNinho(s, now) > 0, 'As galinhas botaram! Toque no ovo em cima do ninho para recolher.') ||
      vez('arvores', R.arvoresAbertas(s), 'As laranjeiras do fundo deram fruta. Toque na laranja para colher.') ||
      vez('celeiro', R.ocupado(s) > 0, 'A colheita foi para o celeiro. Toque no celeiro aqui do lado para vender ou entregar nos pedidos.') ||
      vez('cozinha', R.cozinhaAberta(s), 'A cozinha do celeiro abriu: ovos, laranjas e colheitas viram pratos que valem mais.') ||
      vez('galinheiro', R.galinheiroAberto(s) && R.ninhoAberto(s) && !s.galinheiro, 'Já dá para construir um galinheiro (no celeiro): mais galinhas, mais ovos.');
  }

  /** As bolinhas seguem a câmera a cada quadro. */
  private posicionar() {
    for (const b of [this.ninho, ...this.arvores, this.celeiro]) {
      if (!b.ativa) {
        if (!b.el.hidden) b.el.hidden = true;
        continue;
      }
      const p = this.jogo.fazenda.naTelaPonto(...b.pos);
      // fora da tela (no celular o terreiro fica de lado), a bolinha fica presa na borda e continua tocável
      b.el.hidden = p.atras;
      b.el.classList.toggle('borda', p.x > innerWidth - 72 || p.x < 8);
      // fica na área livre: abaixo do topo, acima dos pacotinhos, fora da coluna de botões da direita
      const meia = (b.el.offsetWidth || 50) / 2;
      const x = Math.min(Math.max(p.x, meia + 8), innerWidth - 72 - meia);
      const y = Math.min(Math.max(p.y, 120), innerHeight - 170);
      // left/top, não transform: o scale do :active encolheria o deslocamento junto e a bolinha fugiria do dedo
      b.el.style.left = `${x}px`;
      b.el.style.top = `${y}px`;
    }
  }

  // ---------- cozinha ----------

  /** O relógio e a barra das panelas no fogo, no lugar (sem recriar os botões). */
  private relogios() {
    const s = this.jogo.save();
    const now = Date.now();
    s.fogao.forEach((p, k) => {
      if (!p) return;
      const total = R.RECEITA[p.r].tempo * 1000;
      const barra = document.querySelector<HTMLElement>(`#cozinha [data-barra="${k}"]`);
      const txt = document.querySelector<HTMLElement>(`#cozinha [data-relogio="${k}"]`);
      if (barra) barra.style.width = `${Math.min(1, (now - p.ini) / total) * 100}%`;
      if (txt) txt.textContent = R.fmtTempo(Math.max(0, Math.ceil((p.ini + total - now) / 1000)));
    });
  }

  abrirCozinha() {
    som.clique();
    this.escolhendo = -1;
    this.desenharCozinha(true);
    $('cozinha').hidden = false;
    track('cozinha_aberta');
  }

  private ultimo = '';
  private desenharCozinha(forcar = false) {
    const s = this.jogo.save();
    const now = Date.now();
    const nivel = R.nivelDe(s.xp).nivel;
    // só redesenha quando algo muda (o relógio das panelas muda a cada segundo)
    const chave = JSON.stringify([s.estoque, s.fogao, s.celeiro, s.galinhas, s.galinheiro, R.dormindo(now), s.moedas >= R.PRECO_GALINHEIRO, s.moedas >= R.precoGalinha(s), this.escolhendo, nivel, s.fogao.map((p) => p && R.estadoPanela(p, now)), s.moedas >= (R.precoFogao(s) ?? Infinity), s.moedas >= (R.precoCeleiro(s) ?? Infinity)]);
    if (!forcar && chave === this.ultimo) return this.relogios();
    this.ultimo = chave;

    // celeiro: lugares, o que está guardado, vender e ampliar
    const cap = R.capacidade(s);
    const ocup = R.ocupado(s);
    $('lugares').className = `lugares${ocup >= cap ? ' cheio' : ''}`;
    $('lugares').innerHTML = `<div class="barra"><i style="width:${Math.min(1, ocup / cap) * 100}%"></i></div><span><b>${ocup}</b> de ${cap} lugares</span>`;
    const icone = (id: R.Guardado) => (R.ehItem(id) ? ITEM_SVG[id] : `<img src="${this.jogo.icones[id]}" alt="">`);
    const ordem: R.Guardado[] = ['ovo', 'laranja', ...R.CROPS.map((c) => c.id)];
    const guardados = ordem.filter((id) => R.temNo(s, id) > 0);
    $('estoque').innerHTML = guardados.length
      ? guardados
          .map((id) => {
            const n = R.temNo(s, id);
            const nome = R.nomeDe(id, n).replace(/^\d+ /, '');
            return `<div class="item">${icone(id)}<b>${n}</b><span>${nome}</span><button class="link" data-vender="${id}">vender ${n * R.precoDe(id)}</button></div>`;
          })
          .join('')
      : '<p class="vazio">Vazio. O que você colhe vem para cá.</p>';
    const total = guardados.reduce((a, id) => a + R.temNo(s, id) * R.precoDe(id), 0);
    const pc = R.precoCeleiro(s);
    $('celeiro-acoes').innerHTML =
      (total ? `<button class="botao pequeno" data-vender-tudo>Vender tudo · ${MOEDA}${total}</button>` : '') +
      (pc === null ? '' : `<button class="botao pequeno" data-ampliar ${s.moedas < pc ? 'disabled' : ''}>Ampliar +${R.CELEIRO_MAIS} · ${MOEDA}${pc}</button>`);

    // galinheiro
    const dorme = R.dormindo(now) ? ' Agora estão dormindo: de noite não botam.' : ' De noite elas dormem e não botam.';
    let gal = '';
    if (!R.ninhoAberto(s)) gal = '';
    else if (!R.galinheiroAberto(s))
      gal = `${GALINHEIRO_SVG}<div><h3>Galinheiro</h3><p>${s.galinhas} galinhas no terreiro. O galinheiro libera no nível ${R.NIVEL_GALINHEIRO}: com ele dá para ter mais galinhas.${dorme}</p></div>`;
    else if (!s.galinheiro)
      gal = `${GALINHEIRO_SVG}<div><h3>Galinheiro</h3><p>Para ter mais galinhas (até ${R.GALINHAS_MAX}) e mais ovos. À noite elas dormem lá dentro.</p></div>
        <button class="botao pequeno" data-galinheiro ${s.moedas < R.PRECO_GALINHEIRO ? 'disabled' : ''}>${s.moedas < R.PRECO_GALINHEIRO ? `Faltam ${R.PRECO_GALINHEIRO - s.moedas}` : `Construir · ${MOEDA}${R.PRECO_GALINHEIRO}`}</button>`;
    else {
      const pg = R.precoGalinha(s);
      const cheio = s.galinhas >= R.GALINHAS_MAX;
      gal = `${GALINHEIRO_SVG}<div><h3>Galinheiro · ${s.galinhas} de ${R.GALINHAS_MAX} galinhas</h3><p>O ninho cabe ${R.ninhoMax(s)} ovos.${dorme}</p></div>
        ${cheio ? '' : `<button class="botao pequeno" data-galinha ${s.moedas < pg ? 'disabled' : ''}>${s.moedas < pg ? `Faltam ${pg - s.moedas}` : `Mais uma galinha · ${MOEDA}${pg}`}</button>`}`;
    }
    $('galinheiro').innerHTML = gal;

    const aberta = R.cozinhaAberta(s);
    $('cozinha-sub').textContent = aberta ? 'Pratos valem bem mais do que os ingredientes.' : `A cozinha abre no nível ${R.NIVEL_COZINHA}.`;
    $('fogoes').hidden = !aberta;

    const ingredientes = (r: R.Receita, conferir = false) =>
      R.ingredientes(r)
        .map(([id, n]) => {
          const ok = conferir && R.temNo(s, id) >= n;
          return `<span class="ing${ok ? ' ok' : ''}">${icone(id)}${n}</span>`;
        })
        .join('');

    const fogoes = s.fogao
      .map((p, k) => {
        if (!p) {
          return `<article class="fogao livre"><h3>Fogão ${k + 1}</h3><p class="sub">Livre</p>
            <button class="botao pequeno" data-escolher="${k}">${this.escolhendo === k ? 'Escolha abaixo' : 'Cozinhar'}</button></article>`;
        }
        const r = R.RECEITA[p.r];
        const est = R.estadoPanela(p, now);
        let corpo = '';
        if (est === 'cozinhando') {
          corpo = `<div class="barra larga"><i data-barra="${k}"></i></div><p class="sub">No fogo · falta <span data-relogio="${k}"></span></p>`;
        } else corpo = `<button class="botao pequeno" data-servir="${k}">Servir · ${MOEDA}${r.venda}</button>`;
        return `<article class="fogao ${est}"><h3>${r.nome}</h3><div class="ings">${ingredientes(r)}</div>${corpo}</article>`;
      })
      .join('');
    const preco = R.precoFogao(s);
    const loja =
      preco === null
        ? ''
        : `<article class="fogao livre comprar"><h3>Mais um fogão</h3><p class="sub">${s.fogao.length === 1 ? 'Dois pratos' : 'Três pratos'} ao mesmo tempo, cada um no seu fogo.</p>
          <button class="botao pequeno" data-comprar-fogao ${s.moedas < preco ? 'disabled' : ''}>${s.moedas < preco ? `Faltam ${preco - s.moedas}` : `Comprar · ${MOEDA}${preco}`}</button></article>`;
    $('fogoes').innerHTML = fogoes + loja;

    const lista = $('receitas');
    lista.hidden = !aberta || this.escolhendo < 0;
    if (this.escolhendo >= 0) {
      lista.innerHTML = R.RECEITAS.map((r) => {
        const tranca = nivel < r.nivel;
        const falta = R.faltaPara(s, r).length > 0;
        return `<button class="receita${tranca ? ' trancada' : ''}${falta ? ' falta' : ''}" data-receita="${r.id}">
          <b>${r.nome}</b><span class="ings">${tranca ? `Nível ${r.nivel}` : ingredientes(r, true)}</span>
          <span class="paga">${R.fmtTempo(r.tempo)} · ${MOEDA}${r.venda}</span></button>`;
      }).join('');
    }

    this.relogios();

    for (const b of document.querySelectorAll<HTMLButtonElement>('#cozinha [data-vender]'))
      b.onclick = () => {
        const id = b.dataset.vender as R.Guardado;
        const r = R.venderItem(s, id);
        if (this.falhou(r)) return;
        som.comprar();
        track('item_vendido', { item: id });
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    const tudo = document.querySelector<HTMLButtonElement>('#cozinha [data-vender-tudo]');
    if (tudo)
      tudo.onclick = () => {
        const r = R.venderTudo(s);
        if (this.falhou(r)) return;
        som.comprar();
        track('celeiro_vendido', { moedas: r.moedas });
        this.jogo.aviso(`Vendeu tudo: +${r.moedas} moedas.`, true);
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    const ampliar = document.querySelector<HTMLButtonElement>('#cozinha [data-ampliar]');
    if (ampliar)
      ampliar.onclick = () => {
        if (this.falhou(R.ampliarCeleiro(s))) return;
        som.comprar();
        track('celeiro_ampliado', { lugares: R.capacidade(s) });
        this.jogo.aviso(`Celeiro maior: ${R.capacidade(s)} lugares.`, true);
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    const construir = document.querySelector<HTMLButtonElement>('#cozinha [data-galinheiro]');
    if (construir)
      construir.onclick = () => {
        if (this.falhou(R.construirGalinheiro(s))) return;
        som.comprar();
        track('galinheiro_construido');
        this.jogo.aviso('Galinheiro de pé! Agora dá para comprar mais galinhas.', true);
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    const galinha = document.querySelector<HTMLButtonElement>('#cozinha [data-galinha]');
    if (galinha)
      galinha.onclick = () => {
        if (this.falhou(R.comprarGalinha(s, Date.now()))) return;
        som.comprar();
        track('galinha_comprada', { galinhas: s.galinhas });
        this.jogo.aviso(`Galinha nova no terreiro: agora são ${s.galinhas}.`, true);
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    const comprar = document.querySelector<HTMLButtonElement>('#cozinha [data-comprar-fogao]');
    if (comprar)
      comprar.onclick = () => {
        if (this.falhou(R.comprarFogao(s))) return;
        som.comprar();
        track('fogao_comprado', { fogoes: s.fogao.length });
        this.jogo.aviso('Fogão novo na cozinha!', true);
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cozinha [data-escolher]'))
      b.onclick = () => {
        som.clique();
        this.escolhendo = this.escolhendo === Number(b.dataset.escolher) ? -1 : Number(b.dataset.escolher);
        this.desenharCozinha(true);
      };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cozinha [data-receita]'))
      b.onclick = () => {
        const id = b.dataset.receita as R.ReceitaId;
        if (this.falhou(R.cozinhar(s, this.escolhendo, id, Date.now()))) return;
        som.plantar();
        track('receita_comecou', { receita: id });
        const r = R.RECEITA[id];
        this.jogo.aviso(`${r.nome} no fogo!`, true);
        this.escolhendo = -1;
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cozinha [data-servir]'))
      b.onclick = () => {
        const k = Number(b.dataset.servir);
        const id = s.fogao[k]?.r;
        if (this.falhou(R.servir(s, k, Date.now()))) return;
        som.comprar();
        track('prato_servido', { receita: id ?? '' });
        this.jogo.mudou();
        this.desenharCozinha(true);
      };
  }
}
