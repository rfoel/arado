// As tarefas fora da horta, na tela: as bolinhas em cima do ninho, das laranjeiras, do celeiro e da casa (seguem a
// câmera a cada quadro), a janela do celeiro (#celeiro: mercado da hora, estoque, vender, ampliar) e a da
// cozinha da casa (#cozinha: os fogões e as receitas) e a das obras (#obras: galinheiro, curral, apiário e as
// melhorias com níveis). Regras em src/rules.ts.
import { track } from './analytics';
import { som } from './audio';
import { BANDEIRA, DESENHO, MOEDA } from './painel';
import * as R from './rules';
import { APIARIO, CASA, CELEIRO, CURRAL, type Fazenda, LARANJEIRAS, NINHO } from './scene';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const T = 'stroke="#3a2a20" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export const ITEM_SVG: Record<R.ItemId, string> = {
  leite: `<svg viewBox="0 0 24 24"><path d="M9 2.5h6v3l2 3.5v12a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 21V9l2-3.5z" fill="#fdf8ea" ${T}/><path d="M7 12h10v5H7z" fill="#7fb4d8" ${T} stroke-width="1.6"/><path d="M9 5.5h6" ${T}/></svg>`,
  mel: `<svg viewBox="0 0 24 24"><path d="M7 6.5h10l1 3v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-9z" fill="#f2b632" ${T}/><path d="M6.5 3.5h11v3h-11z" fill="#cb4a31" ${T}/><path d="M9.5 12.5c1 1.2 2 1.2 3 0s2-1.2 3 0" fill="none" stroke="#a8740f" stroke-width="1.6" stroke-linecap="round"/><path d="M9 10v3" stroke="#fff6d6" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  ovo: `<svg viewBox="0 0 24 24"><path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z" fill="#fdf8ea" ${T}/><path d="M9 9.5c.6-1.6 1.6-2.7 2.6-3" fill="none" stroke="#e9c9a0" stroke-width="2" stroke-linecap="round"/></svg>`,
  laranja: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5" fill="#f2902a" ${T}/><path d="M12 6c0-1.6.8-2.8 2-3.2" fill="none" ${T}/><path d="M12.5 5.8c1.6-1.8 4-2 5.2-1.2-1 1.6-3.4 2-5.2 1.2z" fill="#6cbb4f" ${T} stroke-width="1.6"/><circle cx="9.5" cy="11" r=".7" fill="#3a2a20"/><circle cx="14.5" cy="15.5" r=".7" fill="#3a2a20"/></svg>`,
};
export const GALINHEIRO_SVG = `<svg viewBox="0 0 24 24"><path d="M6 19v3M18 19v3" ${T}/><path d="M4 11.5 12 5l8 6.5" fill="none" ${T}/><path d="M5 11h14v8H5z" fill="#dcb078" ${T}/><path d="M3 12 12 4.5 21 12" fill="none" stroke="#cb4a31" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19v-4h4v4" fill="#4a3a30" ${T}/><path d="M14 19l5 3" ${T}/></svg>`;
export const CELEIRO_SVG = `<svg viewBox="0 0 24 24"><path d="M3.5 10.5 12 3.5l8.5 7v10h-17z" fill="#cb4a31" ${T}/><path d="M8.5 20.5v-7h7v7z" fill="#fbf1d8" ${T}/><path d="m8.5 13.5 7 7M15.5 13.5l-7 7" ${T} stroke-width="1.5"/></svg>`;
const S = (d: string) => `<svg viewBox="0 0 24 24">${d}</svg>`;
export const OBRA_SVG: Record<R.CriacaoId | R.MelhoriaId, string> = {
  joaninha: DESENHO.joaninha,
  latas: DESENHO.latas,
  vaca: S(`<path d="M4 7 2 4.5M20 7l2-2.5" ${T}/><path d="M5 8c0-2.5 3-4 7-4s7 1.5 7 4v6c0 3.5-3 6.5-7 6.5S5 17.5 5 14z" fill="#fdf8ea" ${T}/><path d="M13.5 5c2 .5 4 1.5 4.5 4.5-2 0-4-1.5-4.5-4.5z" fill="#3a2a20"/><path d="M7.5 15h9v2.5a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3z" fill="#f2b8c2" ${T}/><circle cx="10.5" cy="17.3" r=".8" fill="#3a2a20"/><circle cx="13.5" cy="17.3" r=".8" fill="#3a2a20"/><circle cx="9" cy="11" r="1" fill="#3a2a20"/><circle cx="15" cy="11" r="1" fill="#3a2a20"/>`),
  abelha: S(`<path d="M12 3.5c4 0 7 2 7 4.5H5c0-2.5 3-4.5 7-4.5z" fill="#f2b632" ${T}/><path d="M4.5 8h15l-1 4.5h-13zM5.5 12.5h13l-1 4.5h-11zM6.5 17h11l-1 3.5h-9z" fill="#f2b632" ${T}/><path d="M10.5 20.5v-2.5h3v2.5" fill="#3a2a20" ${T} stroke-width="1.4"/><ellipse cx="19" cy="4" rx="1.6" ry="1.2" fill="#f2b632" ${T} stroke-width="1.4"/><path d="M19 2.8c.6-1 1.6-1 2-.4" fill="none" ${T} stroke-width="1.2"/>`),
  regador: S(`<path d="M5 9.5h10v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#7fb4d8" ${T}/><path d="M15 12l5-5 1.5 1.5" fill="none" ${T}/><path d="M7 9.5c0-3 1.5-4.5 3-4.5s3 1.5 3 4.5" fill="none" ${T}/><path d="M21 4.5l.5 1M22 7.5h1M19.5 3l.2 1" ${T} stroke-width="1.5"/>`),
  adubo: S(`<path d="M6 7.5c1.5-1 10.5-1 12 0l1 12.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20z" fill="#dcb078" ${T}/><path d="M7 7.5 6 4h12l-1 3.5" fill="#cd9a5e" ${T}/><path d="M12 11c-2.5 1-3 3.5-1.5 5.5 2-.5 3.5-2.5 1.5-5.5zM12 16.5v2" fill="#4b9a46" ${T} stroke-width="1.5"/>`),
  trato: S(`<path d="M4.5 9h15l-1.5 11a1.5 1.5 0 0 1-1.5 1.3h-9A1.5 1.5 0 0 1 6 20z" fill="#cd9a5e" ${T}/><path d="M4.5 9c1-3 14-3 15 0" fill="#e6bf5c" ${T}/><path d="M8 12.5h8M8.5 16h7" stroke="#a26f42" stroke-width="1.6" stroke-linecap="round"/><path d="M6 9c0-4 3-6.5 6-6.5S18 5 18 9" fill="none" ${T} stroke-width="1.5"/>`),
  panela: S(`<path d="M4 10h16v6.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#59554f" ${T}/><path d="M3 10h18M1.5 12h2.5M20 12h2.5" ${T}/><path d="M10 8h4" ${T} stroke-width="2.4"/><path d="M7 14c1 1.2 2 1.5 3 1.5" fill="none" stroke="#979082" stroke-width="1.5" stroke-linecap="round"/>`),
  banca: S(`<path d="M4.5 11v9.5h15V11" fill="#fbf1d8" ${T}/><path d="M2.5 11 4 4.5h16l1.5 6.5z" fill="#cb4a31" ${T}/><path d="M8 4.5 7 11M12 4.5V11M16 4.5l1 6.5" ${T} stroke-width="1.6"/><path d="M7 15.5h10v5H7z" fill="#dcb078" ${T} stroke-width="1.6"/><circle cx="10" cy="14.3" r="1.3" fill="#f2902a" ${T} stroke-width="1.3"/><circle cx="13.5" cy="14.3" r="1.3" fill="#4b9a46" ${T} stroke-width="1.3"/>`),
};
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
  private casa: Bolha;
  private criacoes: Record<R.CriacaoId, Bolha>;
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
    this.celeiro = bolha([CELEIRO[0] - 0.4, 2.3, CELEIRO[1] + 1.8], 'b-celeiro', () => this.abrirCeleiro());
    this.casa = bolha([CASA[0], 2.9, CASA[1] + 1.2], 'b-casa', () => this.tocarCasa());
    const posCriacao: Record<R.CriacaoId, [number, number, number]> = { vaca: [CURRAL[0], 2.2, CURRAL[1]], abelha: [APIARIO[0], 1.9, APIARIO[1]] };
    this.criacoes = Object.fromEntries(
      R.CRIACOES.map((c) => {
        const b = bolha(posCriacao[c.id], `b-${c.id}`, () => this.recolherCriacao(c.id));
        b.el.setAttribute('aria-label', `Recolher ${R.ITEM[c.item].varios}`);
        return [c.id, b];
      }),
    ) as Record<R.CriacaoId, Bolha>;
    $('btn-obras').onclick = () => this.abrirObras();
    $('btn-celeiro').onclick = () => this.abrirCeleiro();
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

  private recolherCriacao(id: R.CriacaoId) {
    const s = this.jogo.save();
    const n = R.prontosNaCriacao(s, id, Date.now());
    if (this.falhou(R.recolherCriacao(s, id, Date.now()))) return;
    som.colher();
    this.flutua(this.criacoes[id], `+${n}`, 'xp');
    track('criacao_recolhida', { criacao: id, n });
    this.jogo.mudou();
  }

  /** A bolinha da casa: serve o que estiver pronto; senão abre a cozinha. */
  private tocarCasa() {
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
    this.flutua(this.casa, `+${total}`, 'ouro');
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
    for (const c of R.CRIACOES) {
      const b = this.criacoes[c.id];
      const n = R.prontosNaCriacao(s, c.id, now);
      b.ativa = n > 0;
      if (n) this.html(b, `${ITEM_SVG[c.item]}<b>${n}</b>`);
      b.el.classList.toggle('cheio', n > 0 && n >= R.cabeNaCriacao(s, c.id));
    }

    // casa: pronto para servir, ou o relógio do que está no fogo
    const panelas = s.fogao.filter((p): p is R.Panela => !!p);
    const prontas = panelas.filter((p) => R.estadoPanela(p, now) === 'pronta').length;
    const fogo = panelas.filter((p) => R.estadoPanela(p, now) === 'cozinhando').map((p) => p.ini + R.duracaoPanela(p) - now);
    let html = '';
    if (prontas) html = `${PANELA_SVG}<b>${prontas > 1 ? `${prontas} prontos` : 'pronto!'}</b>`;
    else if (fogo.length) {
      const seg = Math.ceil(Math.min(...fogo) / 1000);
      html = `${PANELA_SVG}<b>${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</b>`;
    }
    this.casa.ativa = !!html;
    this.casa.el.classList.toggle('pronto', prontas > 0);
    if (html) this.html(this.casa, html);

    // celeiro: o que paga o dobro nesta hora e está guardado, ou cheio
    const m = R.mercado(s, R.horaDoMercado(now));
    const cheio = R.ocupado(s) >= R.capacidade(s);
    const alta = R.temNo(s, m.alta) > 0;
    let cel = '';
    if (alta) cel = `${this.icone(m.alta)}<b>${R.ALTA}x</b>`;
    else if (cheio) cel = `${CELEIRO_SVG}<b>cheio</b>`;
    this.celeiro.ativa = !!cel;
    this.celeiro.el.classList.toggle('pronto', alta);
    this.celeiro.el.setAttribute('aria-label', alta ? `${R.nomeDe(m.alta, 2).replace(/^\d+ /, '')} pagando o dobro: abrir o celeiro` : 'Celeiro cheio: abrir o celeiro');
    if (cel) this.html(this.celeiro, cel);

    const livre = s.fogao.some((p) => !p);
    const daPraCozinhar = R.cozinhaAberta(s) && livre && R.RECEITAS.some((r) => r.nivel <= R.nivelDe(s.xp).nivel && !R.faltaPara(s, r).length);
    $('btn-cozinha').hidden = !R.cozinhaAberta(s);
    $('btn-cozinha').classList.toggle('novidade', prontas > 0 || daPraCozinhar);
    $('btn-celeiro').classList.toggle('novidade', cheio || alta);
    if (!$('celeiro').hidden) this.desenharCeleiro();
    if (!$('cozinha').hidden) this.desenharCozinha();
    if (!$('obras').hidden) this.desenharObras();
    // obras: pontinho quando dá para comprar algo que não dava da última vez que abriu
    $('btn-obras').hidden = R.nivelDe(s.xp).nivel < 2;
    $('btn-obras').classList.toggle('novidade', this.compraveis(s).some((id) => !this.vistosObras.has(id)));
    this.apresentar();
  }

  private icone(id: R.Guardado) {
    return R.ehItem(id) ? ITEM_SVG[id] : `<img src="${this.jogo.icones[id]}" alt="">`;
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
      vez('celeiro', R.ocupado(s) > 0, 'A colheita foi para o celeiro. O preço muda a cada hora: venda quando estiver em alta.') ||
      vez('cozinha', R.cozinhaAberta(s), 'A cozinha da casa abriu: ovos, laranjas e colheitas viram pratos que valem mais.') ||
      vez('obras', R.nivelDe(s.xp).nivel >= 2, 'Abriram as obras (botão do martelo): melhorias para o sítio e, mais para a frente, galinheiro, curral e apiário.') ||
      vez('galinheiro', R.galinheiroAberto(s) && R.ninhoAberto(s) && !s.galinheiro, 'Já dá para construir um galinheiro (nas obras): mais galinhas, mais ovos.') ||
      vez('curral', R.criacaoAberta(s, 'vaca') && !R.bichos(s, 'vaca'), 'O curral liberou nas obras: vacas dão leite para vender e cozinhar.') ||
      vez('apiario', R.criacaoAberta(s, 'abelha') && !R.bichos(s, 'abelha'), 'O apiário liberou nas obras: colmeias dão mel, que vale bem.');
  }

  /** As bolinhas seguem a câmera a cada quadro. */
  private posicionar() {
    for (const b of [this.ninho, ...this.arvores, this.celeiro, this.casa, ...Object.values(this.criacoes)]) {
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
      const total = R.duracaoPanela(p);
      const barra = document.querySelector<HTMLElement>(`#cozinha [data-barra="${k}"]`);
      const txt = document.querySelector<HTMLElement>(`#cozinha [data-relogio="${k}"]`);
      if (barra) barra.style.width = `${Math.min(1, (now - p.ini) / total) * 100}%`;
      if (txt) txt.textContent = R.fmtTempo(Math.max(0, Math.ceil((p.ini + total - now) / 1000)));
    });
  }

  abrirCeleiro() {
    som.clique();
    this.desenharCeleiro(true);
    $('celeiro').hidden = false;
    track('celeiro_aberto');
  }

  abrirCozinha() {
    som.clique();
    this.escolhendo = -1;
    this.desenharCozinha(true);
    $('cozinha').hidden = false;
    track('cozinha_aberta');
  }

  /** O relógio do mercado, no lugar. */
  private relogioMercado() {
    const el = document.querySelector<HTMLElement>('#celeiro [data-mercado-falta]');
    if (el) el.textContent = R.fmtTempo(Math.max(0, Math.ceil((R.fimDoMercado(Date.now()) - Date.now()) / 1000)));
  }

  private ultimoCeleiro = '';
  private desenharCeleiro(forcar = false) {
    const s = this.jogo.save();
    const now = Date.now();
    const h = R.horaDoMercado(now);
    const pedidos = R.paraPedidos(s, now);
    const chave = JSON.stringify([s.estoque, pedidos, s.celeiro, h, R.nivelDe(s.xp).nivel, s.melhorias.banca, s.moedas >= (R.precoCeleiro(s) ?? Infinity)]);
    if (!forcar && chave === this.ultimoCeleiro) return this.relogioMercado();
    this.ultimoCeleiro = chave;
    const icone = (id: R.Guardado) => this.icone(id);
    const nome = (id: R.Guardado) => R.nomeDe(id, 2).replace(/^\d+ /, '');
    const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    // mercado desta hora e o da próxima
    const m = R.mercado(s, h);
    const prox = R.mercado(s, h + 1);
    const fim = R.fimDoMercado(now);
    $('mercado').innerHTML = `<div class="topo"><h3>Mercado</h3><span>muda às ${hora(fim)} · falta <b data-mercado-falta></b></span></div>
      <div class="linhas">
        <p class="sobe">${icone(m.alta)}<span><b>${nome(m.alta)}</b> pagam o dobro: ${MOEDA}${R.precoAgora(s, m.alta, now)} cada</span></p>
        ${m.baixa !== m.alta ? `<p class="desce">${icone(m.baixa)}<span><b>${nome(m.baixa)}</b> pela metade: segure para depois</span></p>` : ''}
        <p class="depois">${icone(prox.alta)}<span>Às ${hora(fim)}: <b>${nome(prox.alta)}</b> pagam o dobro</span></p>
      </div>`;

    // lugares, o que está guardado, vender e ampliar
    const cap = R.capacidade(s);
    const ocup = R.ocupado(s);
    $('lugares').className = `lugares${ocup >= cap ? ' cheio' : ''}`;
    $('lugares').innerHTML = `<div class="barra"><i style="width:${Math.min(1, ocup / cap) * 100}%"></i></div><span><b>${ocup}</b> de ${cap} lugares</span>`;
    const ordem: R.Guardado[] = ['ovo', 'laranja', 'leite', 'mel', ...R.CROPS.map((c) => c.id)];
    const guardados = ordem.filter((id) => R.temNo(s, id) > 0);
    $('estoque').innerHTML = guardados.length
      ? guardados
          .map((id) => {
            const n = R.temNo(s, id);
            // a seta compara com o preço de tabela (o que se vê no pacotinho)
            const f = m.fator[id] ?? 1;
            const agora = R.precoAgora(s, id, now);
            const tab = R.precoDe(id);
            const tom = f >= R.ALTA ? 'alta' : agora > tab ? 'sobe' : f <= R.BAIXA ? 'baixa' : agora < tab ? 'desce' : '';
            const seta = agora > tab ? '<i class="seta"></i>' : agora < tab ? '<i class="seta baixo"></i>' : '';
            // o que os pedidos abertos pedem fica marcado, e o vender só leva a sobra
            const sobra = R.sobraDe(s, id, now, pedidos);
            const guarda = n - sobra;
            const vender = sobra
              ? `<button class="link" data-vender="${id}" data-n="${sobra}">${guarda ? `<span>vender ${sobra}</span><small>por ${sobra * agora}</small>` : `vender ${sobra * agora}`}</button>`
              : `<button class="link fraco" data-vender="${id}" data-n="${n}"><span>vender</span><small>mesmo assim</small></button>`;
            return `<div class="item ${tom}${guarda ? ' reservado' : ''}">${guarda ? `<i class="marca-pedido" title="Os pedidos pedem ${guarda}">${BANDEIRA}</i>` : ''}${icone(id)}<b>${n}</b><span>${R.nomeDe(id, n).replace(/^\d+ /, '')}</span>
              <small class="preco">${seta}${agora} cada</small>
              ${guarda ? `<small class="guarda">${guarda === n ? 'tudo' : guarda} para pedido</small>` : ''}
              ${vender}</div>`;
          })
          .join('')
      : '<p class="vazio">Vazio. O que você colhe vem para cá.</p>';
    const total = guardados.reduce((a, id) => a + R.temNo(s, id) * R.precoAgora(s, id, now), 0);
    const sobra = guardados.reduce((a, id) => a + R.sobraDe(s, id, now, pedidos) * R.precoAgora(s, id, now), 0);
    const pc = R.precoCeleiro(s);
    $('celeiro-acoes').innerHTML =
      (sobra && sobra < total ? `<button class="botao pequeno" data-vender-tudo="sobra">Vender a sobra · ${MOEDA}${sobra}</button>` : '') +
      (total && sobra === total ? `<button class="botao pequeno" data-vender-tudo>Vender tudo · ${MOEDA}${total}</button>` : '') +
      (pc === null ? '' : `<button class="botao pequeno claro" data-ampliar ${s.moedas < pc ? 'disabled' : ''}>Ampliar +${R.CELEIRO_MAIS} · ${MOEDA}${pc}</button>`);
    $('celeiro-guarda').hidden = sobra === total;
    $('celeiro-guarda').innerHTML = `<span>A bandeirinha ${BANDEIRA} marca o que os pedidos pedem: vender a sobra deixa isso guardado.</span>`;


    this.relogioMercado();

    for (const b of document.querySelectorAll<HTMLButtonElement>('#celeiro [data-vender]'))
      b.onclick = () => {
        const id = b.dataset.vender as R.Guardado;
        const r = R.venderItem(s, id, Date.now(), Number(b.dataset.n));
        if (this.falhou(r)) return;
        som.comprar();
        track('item_vendido', { item: id, alta: id === m.alta ? 1 : 0 });
        this.jogo.mudou();
        this.desenharCeleiro(true);
      };
    const tudo = document.querySelector<HTMLButtonElement>('#celeiro [data-vender-tudo]');
    if (tudo)
      tudo.onclick = () => {
        const guardar = tudo.dataset.venderTudo === 'sobra';
        const r = R.venderTudo(s, Date.now(), guardar);
        if (this.falhou(r)) return;
        som.comprar();
        track('celeiro_vendido', { moedas: r.moedas, guardou: guardar ? 1 : 0 });
        this.jogo.aviso(`${guardar ? 'Vendeu a sobra, guardou o dos pedidos' : 'Vendeu tudo'}: +${r.moedas} moedas.`, true);
        this.jogo.mudou();
        this.desenharCeleiro(true);
      };
    const ampliar = document.querySelector<HTMLButtonElement>('#celeiro [data-ampliar]');
    if (ampliar)
      ampliar.onclick = () => {
        if (this.falhou(R.ampliarCeleiro(s))) return;
        som.comprar();
        track('celeiro_ampliado', { lugares: R.capacidade(s) });
        this.jogo.aviso(`Celeiro maior: ${R.capacidade(s)} lugares.`, true);
        this.jogo.mudou();
        this.desenharCeleiro(true);
      };
  }

  // ---------- obras ----------

  /** o que dava para comprar quando a janela das obras foi aberta (para o pontinho do botão) */
  private vistosObras = new Set<string>();
  private compraveis(s: R.Save): string[] {
    const nivel = R.nivelDe(s.xp).nivel;
    const out: string[] = [];
    for (const m of R.MELHORIAS) {
      const p = R.precoMelhoria(s, m.id);
      if (nivel >= m.nivel && p !== null && s.moedas >= p) out.push(`${m.id}${R.nivelMelhoria(s, m.id)}`);
    }
    for (const c of R.CRIACOES) {
      const p = R.bichos(s, c.id) ? R.precoBicho(s, c.id) : c.preco;
      if (R.criacaoAberta(s, c.id) && p !== null && s.moedas >= p) out.push(`${c.id}${R.bichos(s, c.id)}`);
    }
    if (R.galinheiroAberto(s) && !s.galinheiro && s.moedas >= R.PRECO_GALINHEIRO) out.push('galinheiro');
    return out;
  }

  abrirObras() {
    som.clique();
    this.desenharObras(true);
    $('obras').hidden = false;
    track('obras_abertas');
  }

  private ultimoObras = '';
  private desenharObras(forcar = false) {
    const s = this.jogo.save();
    const now = Date.now();
    const nivel = R.nivelDe(s.xp).nivel;
    const pode = this.compraveis(s);
    for (const id of pode) this.vistosObras.add(id);
    const chave = JSON.stringify([s.melhorias, s.criacao && R.CRIACOES.map((c) => R.bichos(s, c.id)), s.galinhas, s.galinheiro, R.dormindo(now), nivel, pode]);
    if (!forcar && chave === this.ultimoObras) return;
    this.ultimoObras = chave;

    const botao = (dado: string, preco: number, txt: string) =>
      `<button class="botao pequeno" ${dado} ${s.moedas < preco ? 'disabled' : ''}>${s.moedas < preco ? `Faltam ${preco - s.moedas}` : `${txt} <span class="nw">${MOEDA}${preco}</span>`}</button>`;
    const tranca = (n: number) => `<button class="botao pequeno" disabled>Nível ${n}</button>`;
    const pips = (n: number, max: number) => `<span class="pips" aria-label="${n} de ${max}">${Array.from({ length: max }, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
    const card = (icone: string, titulo: string, txt: string, acao: string, cls = '') =>
      `<article class="obra ${cls}">${icone}<div><h4>${titulo}</h4><p>${txt}</p></div>${acao}</article>`;

    // criações: galinheiro, curral, apiário
    const dorme = R.dormindo(now) ? ' Agora estão dormindo.' : '';
    let gal: string;
    if (!R.galinheiroAberto(s)) gal = card(GALINHEIRO_SVG, 'Galinheiro', `Mais galinhas, até ${R.GALINHAS_MAX}, e mais ovos.`, tranca(R.NIVEL_GALINHEIRO), 'trancada');
    else if (!s.galinheiro) gal = card(GALINHEIRO_SVG, 'Galinheiro', `Mais galinhas, até ${R.GALINHAS_MAX}, e mais ovos. À noite elas dormem lá dentro.`, botao('data-galinheiro', R.PRECO_GALINHEIRO, 'Construir'));
    else {
      const cheio = s.galinhas >= R.GALINHAS_MAX;
      gal = card(
        GALINHEIRO_SVG,
        `Galinheiro ${pips(s.galinhas - R.GALINHAS_INICIAIS + 1, R.GALINHAS_MAX - R.GALINHAS_INICIAIS + 1)}`,
        `${s.galinhas} galinhas. O ninho cabe ${R.ninhoMax(s)} ovos.${dorme}`,
        cheio ? '<span class="carimbo">Cheio</span>' : botao('data-galinha', R.precoGalinha(s), 'Mais uma galinha'),
      );
    }
    const criacoes = R.CRIACOES.map((c) => {
      const n = R.bichos(s, c.id);
      const it = R.ITEM[c.item];
      const porHora = (n: number) => Math.round((3_600_000 / c.tempo) * n * R.fatorTrato(s));
      const usa = R.RECEITAS.filter((r) => R.ingredientes(r).some(([id]) => id === c.item)).map((r) => r.nome.toLowerCase());
      if (!R.criacaoAberta(s, c.id)) return card(OBRA_SVG[c.id], c.obra, `${c.varios[0].toUpperCase()}${c.varios.slice(1)} dão ${it.varios}.`, tranca(c.nivel), 'trancada');
      if (!n)
        return card(OBRA_SVG[c.id], c.obra, `Vem com uma ${c.um}: ${porHora(1)} ${it.varios} por hora, vendidos a ${it.venda} cada, e vão em ${usa.join(', ')}.`, botao(`data-construir="${c.id}"`, c.preco, 'Construir'));
      const preco = R.precoBicho(s, c.id);
      return card(
        OBRA_SVG[c.id],
        `${c.obra} ${pips(n, c.max)}`,
        `${n} ${n > 1 ? c.varios : c.um}: ${porHora(n)} ${it.varios} por hora. Cabem ${R.cabeNaCriacao(s, c.id)} esperando.`,
        preco === null ? '<span class="carimbo">Cheio</span>' : botao(`data-bicho="${c.id}"`, preco, `Mais uma ${c.um}`),
      );
    }).join('');
    $('criacoes').innerHTML = gal + criacoes;

    $('melhorias').innerHTML = R.MELHORIAS.map((m) => {
      const lv = R.nivelMelhoria(s, m.id);
      const max = m.precos.length;
      const preco = R.precoMelhoria(s, m.id);
      const titulo = `${m.nome} ${pips(lv, max)}`;
      if (nivel < m.nivel) return card(OBRA_SVG[m.id], titulo, `${m.efeito(1)}.`, tranca(m.nivel), 'trancada');
      if (preco === null) return card(OBRA_SVG[m.id], titulo, `${m.efeito(lv)}.`, '<span class="carimbo">No máximo</span>', 'maxima');
      const txt = lv ? `${m.efeito(lv)}. <span class="prox">Próximo: ${m.efeito(lv + 1).replace(/^./, (c) => c.toLowerCase())}.</span>` : `${m.efeito(1)}.`;
      return card(OBRA_SVG[m.id], titulo, txt, botao(`data-melhorar="${m.id}"`, preco, lv ? 'Melhorar' : 'Comprar'));
    }).join('');

    const depois = (msg: string) => {
      som.comprar();
      this.jogo.aviso(msg, true);
      this.jogo.mudou();
      this.desenharObras(true);
    };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#obras [data-melhorar]'))
      b.onclick = () => {
        const id = b.dataset.melhorar as R.MelhoriaId;
        if (this.falhou(R.melhorar(s, id, Date.now()))) return;
        track('melhoria_comprada', { melhoria: id, nivel: R.nivelMelhoria(s, id) });
        depois(`${R.MELHORIA[id].nome} no nível ${R.nivelMelhoria(s, id)}: ${R.MELHORIA[id].efeito(R.nivelMelhoria(s, id)).replace(/^./, (c) => c.toLowerCase())}.`);
      };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#obras [data-construir]'))
      b.onclick = () => {
        const id = b.dataset.construir as R.CriacaoId;
        if (this.falhou(R.construirCriacao(s, id, Date.now()))) return;
        track('criacao_construida', { criacao: id });
        depois(`${R.CRIACAO[id].obra} de pé, com a primeira ${R.CRIACAO[id].um}!`);
      };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#obras [data-bicho]'))
      b.onclick = () => {
        const id = b.dataset.bicho as R.CriacaoId;
        if (this.falhou(R.comprarBicho(s, id, Date.now()))) return;
        track('bicho_comprado', { criacao: id, n: R.bichos(s, id) });
        depois(`Mais uma ${R.CRIACAO[id].um}: agora são ${R.bichos(s, id)}.`);
      };
    const construir = document.querySelector<HTMLButtonElement>('#obras [data-galinheiro]');
    if (construir)
      construir.onclick = () => {
        if (this.falhou(R.construirGalinheiro(s))) return;
        track('galinheiro_construido');
        depois('Galinheiro de pé! Agora dá para comprar mais galinhas.');
      };
    const galinha = document.querySelector<HTMLButtonElement>('#obras [data-galinha]');
    if (galinha)
      galinha.onclick = () => {
        if (this.falhou(R.comprarGalinha(s, Date.now()))) return;
        track('galinha_comprada', { galinhas: s.galinhas });
        depois(`Galinha nova no terreiro: agora são ${s.galinhas}.`);
      };
  }

  private ultimo = '';
  private desenharCozinha(forcar = false) {
    const s = this.jogo.save();
    const now = Date.now();
    const nivel = R.nivelDe(s.xp).nivel;
    // só redesenha quando algo muda (o relógio das panelas muda a cada segundo)
    const chave = JSON.stringify([s.estoque, s.fogao, this.escolhendo, nivel, s.melhorias.panela, s.fogao.map((p) => p && R.estadoPanela(p, now)), s.moedas >= (R.precoFogao(s) ?? Infinity)]);
    if (!forcar && chave === this.ultimo) return this.relogios();
    this.ultimo = chave;
    const icone = (id: R.Guardado) => this.icone(id);

    const aberta = R.cozinhaAberta(s);
    $('cozinha-sub').textContent = aberta
      ? 'Na casa, ovos, laranjas e colheitas do celeiro viram pratos que valem bem mais.'
      : `A cozinha abre no nível ${R.NIVEL_COZINHA}.`;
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
        } else corpo = `<button class="botao pequeno" data-servir="${k}">Servir · ${MOEDA}${R.valorPanela(p)}</button>`;
        return `<article class="fogao ${est}"><h3>${r.nome}</h3><div class="ings">${ingredientes(r)}</div>${corpo}</article>`;
      })
      .join('');
    const preco = R.precoFogao(s);
    const loja =
      preco === null
        ? ''
        : `<article class="fogao livre comprar"><h3>Mais um fogão</h3><p class="sub">${s.fogao.length === 1 ? 'Dois pratos' : 'Três pratos'} ao mesmo tempo, cada um no seu fogo.</p>
          <button class="botao pequeno" data-comprar-fogao ${s.moedas < preco ? 'disabled' : ''}>${s.moedas < preco ? `Faltam ${preco - s.moedas}` : `Comprar <span class="nw">${MOEDA}${preco}</span>`}</button></article>`;
    $('fogoes').innerHTML = fogoes + loja;

    const lista = $('receitas');
    lista.hidden = !aberta || this.escolhendo < 0;
    if (this.escolhendo >= 0) {
      lista.innerHTML = R.RECEITAS.map((r) => {
        const tranca = nivel < r.nivel;
        const falta = R.faltaPara(s, r).length > 0;
        return `<button class="receita${tranca ? ' trancada' : ''}${falta ? ' falta' : ''}" data-receita="${r.id}">
          <b>${r.nome}</b><span class="ings">${tranca ? `Nível ${r.nivel}` : ingredientes(r, true)}</span>
          <span class="paga">${R.fmtTempo(Math.round(R.tempoReceita(s, r) / 1000))} · ${MOEDA}${R.vendaReceita(s, r)}</span></button>`;
      }).join('');
    }

    this.relogios();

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
