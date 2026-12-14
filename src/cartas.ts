// Feira e cartas na tela: a janela da feira (3 cartas do dia), a mão (cartas compradas, na lateral), a janela de usar
// uma carta, a mira das cartas que pedem um canteiro e as plaquinhas dos efeitos ligados. As regras ficam em
// src/rules.ts; aqui só se desenha e se chama.
import { track } from './analytics';
import { som } from './audio';
import * as R from './rules';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const T = 'stroke="#3a2a20" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const NUVEM = (fill: string) => `<path d="M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.4 1.2A3.4 3.4 0 0 1 17 15z" fill="${fill}" ${T}/>`;
const GOTA = (x: number, y: number) => `<path d="M${x} ${y}c-1 1.6-1.6 2.5-1.6 3.2a1.6 1.6 0 0 0 3.2 0c0-.7-.6-1.6-1.6-3.2z" fill="#7cc3e8" ${T} stroke-width="1.5"/>`;

/** Ícones desenhados das cartas (sem emoji). */
export const ICONE: Record<R.CartaId, string> = {
  chuva: `<svg viewBox="0 0 24 24">${NUVEM('#f4f7fb')}${GOTA(8.5, 16.5)}${GOTA(13, 17.5)}${GOTA(17, 16)}</svg>`,
  temporal: `<svg viewBox="0 0 24 24">${NUVEM('#9aa7b8')}${GOTA(6.5, 16)}${GOTA(10, 18)}${GOTA(13.5, 16)}${GOTA(17, 18)}</svg>`,
  adubo: `<svg viewBox="0 0 24 24"><path d="M6 8h12l1 12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20z" fill="#8a5a35" ${T}/><path d="M7 8l1.5-3h7L17 8" fill="#a8774a" ${T}/><path d="M12 18v-4m0 0c-.5-2-2.5-3-4-2.6.2 1.8 2 2.8 4 2.6zm0 0c.5-2 2.5-3 4-2.6-.2 1.8-2 2.8-4 2.6z" fill="#8fd457" ${T} stroke-width="1.5"/></svg>`,
  sementes: `<svg viewBox="0 0 24 24"><path d="M6 4h12v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z" fill="#f1e3c3" ${T}/><path d="M6 7h12" ${T} stroke-dasharray="2 2"/><circle cx="12" cy="14" r="3.2" fill="#6cbb4f" ${T}/><path d="M12 10.8V9" ${T}/></svg>`,
  'feira-boa': `<svg viewBox="0 0 24 24"><path d="M4 11h16l-2 9H6z" fill="#c98a4b" ${T}/><path d="M8 11l3-6m5 6-3-6" ${T}/><path d="M7 14.5h10M7.6 17.5h8.8" ${T} stroke-width="1.5"/><circle cx="17.5" cy="6.5" r="3" fill="#f2b632" ${T} stroke-width="1.6"/></svg>`,
  'arco-iris': `<svg viewBox="0 0 24 24"><path d="M3 18a9 9 0 0 1 18 0" fill="none" stroke="#d9452b" stroke-width="3"/><path d="M6 18a6 6 0 0 1 12 0" fill="none" stroke="#3f8f3a" stroke-width="3"/><path d="M9 18a3 3 0 0 1 6 0" fill="none" stroke="#5aa9d6" stroke-width="3"/><path d="M1.5 19.5h21" ${T}/></svg>`,
};

const RARIDADE: Record<R.Raridade, string> = { comum: 'Comum', boa: 'Boa', rara: 'Rara' };

export function cartaHtml(id: R.CartaId): string {
  const c = R.CARTA[id];
  return `<span class="faixa">${RARIDADE[c.raridade]}</span><span class="arte">${ICONE[id]}</span><b>${c.nome}</b><small>${c.texto}</small>`;
}

const MOEDA = '<svg class="moeda" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f2b632" stroke="#3a2a20" stroke-width="2.5"/><circle cx="12" cy="12" r="6" fill="none" stroke="#c98a12" stroke-width="2.5"/></svg>';

export interface Jogo {
  save(): R.Save;
  /** salvar, redesenhar a roça e o topo */
  mudou(): void;
  aviso(txt: string, bom?: boolean): void;
  /** o efeito de chuva começou (para a cena e o som) */
  choveu(forte: boolean): void;
  adubou(i: number): void;
}

export class Cartas {
  /** posição na mão da carta esperando um canteiro (adubo), ou -1 */
  private mirando = -1;
  private aberta = -1;

  constructor(private jogo: Jogo) {
    $('btn-feira').onclick = () => this.abrirFeira();
    $('btn-trocar').onclick = () => this.trocar();
    $('btn-usar').onclick = () => this.usar();
    $('mira-cancelar').onclick = () => this.pararMira();
  }

  private get hoje() {
    return R.chaveDoDia(Date.now());
  }

  // ---------- feira ----------

  abrirFeira() {
    som.clique();
    R.feiraDeHoje(this.jogo.save(), this.hoje);
    this.jogo.mudou();
    this.desenharFeira();
    $('feira').hidden = false;
    track('feira_aberta', { nivel: R.nivelDe(this.jogo.save().xp).nivel });
  }

  private desenharFeira() {
    const s = this.jogo.save();
    const f = R.feiraDeHoje(s, this.hoje);
    const box = $('feira-cartas');
    box.innerHTML = '';
    f.cartas.forEach((id, k) => {
      const c = R.CARTA[id];
      const b = document.createElement('button');
      b.className = `carta r-${c.raridade}`;
      b.classList.toggle('vendida', f.vendidas[k]);
      b.classList.toggle('cara', !f.vendidas[k] && s.moedas < c.preco);
      b.innerHTML = `${cartaHtml(id)}<span class="preco-carta">${f.vendidas[k] ? 'Comprada' : `${MOEDA}${c.preco}`}</span>`;
      b.disabled = f.vendidas[k];
      b.onclick = () => this.comprar(k);
      box.appendChild(b);
    });
    const preco = R.precoTroca(f);
    $('btn-trocar').innerHTML = `Trocar as cartas · ${MOEDA}${preco}`;
    $('feira-mao').textContent = s.mao.length ? `Na sua mão: ${s.mao.length} de ${R.maoMax(s)}` : 'Sua mão está vazia.';
  }

  private comprar(k: number) {
    const s = this.jogo.save();
    const id = s.feira!.cartas[k];
    const r = R.comprarCarta(s, this.hoje, k);
    if (!r.ok) {
      som.erro();
      this.jogo.aviso(r.motivo);
      return;
    }
    som.comprar();
    track('carta_comprada', { carta: id });
    this.jogo.mudou();
    this.desenharFeira();
    this.desenhar();
  }

  private trocar() {
    const r = R.trocarFeira(this.jogo.save(), this.hoje);
    if (!r.ok) {
      som.erro();
      this.jogo.aviso(r.motivo);
      return;
    }
    som.carta();
    track('feira_trocada', { trocas: this.jogo.save().feira!.trocas });
    this.jogo.mudou();
    this.desenharFeira();
  }

  // ---------- mão ----------

  /** Redesenha a mão e as plaquinhas (a cada mudança e a cada meio segundo, pelo relógio da chuva). */
  desenhar() {
    const s = this.jogo.save();
    const now = Date.now();
    // a mão agrupa as iguais
    const grupos = new Map<R.CartaId, number[]>();
    s.mao.forEach((id, k) => grupos.set(id, [...(grupos.get(id) ?? []), k]));
    const chave = [...grupos].map(([id, ks]) => `${id}:${ks.length}`).join(',') + `|${this.mirando}`;
    const mao = $('mao');
    if (mao.dataset.chave !== chave) {
      mao.dataset.chave = chave;
      mao.innerHTML = '';
      for (const [id, ks] of grupos) {
        const c = R.CARTA[id];
        const b = document.createElement('button');
        b.className = `mini r-${c.raridade}`;
        b.classList.toggle('mirando', ks.includes(this.mirando));
        b.title = `${c.nome}: ${c.texto}`;
        b.setAttribute('aria-label', c.nome);
        b.innerHTML = `${ICONE[id]}${ks.length > 1 ? `<span class="qtd">${ks.length}</span>` : ''}`;
        b.onclick = () => this.abrirCarta(ks[0]);
        mao.appendChild(b);
      }
    }
    mao.hidden = !s.mao.length;

    // plaquinhas dos efeitos ligados: [chave, ícone, texto]. Só recria quando entra ou sai uma (a animação de entrada
    // roda uma vez); o texto (o relógio da chuva) muda no lugar.
    const chips: [string, R.CartaId, string][] = [];
    const ch = R.chovendo(s, now);
    if (ch) {
      const seg = Math.ceil((ch.fim - now) / 1000);
      chips.push([`chuva${ch.mult}`, ch.mult >= 3 ? 'temporal' : 'chuva', `${ch.mult}x · ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`]);
    }
    if (s.efeitos.gratis) chips.push(['gratis', 'sementes', `grátis · ${s.efeitos.gratis}`]);
    if (s.efeitos.venda) chips.push(['venda', 'feira-boa', `+50% · ${s.efeitos.venda}`]);
    if (s.efeitos.xp) chips.push(['xp', 'arco-iris', `xp 2x · ${s.efeitos.xp}`]);
    const ef = $('efeitos');
    const chaves = chips.map((c) => c[0]).join(',');
    if (ef.dataset.chaves !== chaves) {
      ef.dataset.chaves = chaves;
      ef.innerHTML = chips.map(([, icone]) => `<div class="chip">${ICONE[icone]}<span></span></div>`).join('');
    }
    chips.forEach(([, , texto], k) => {
      const span = ef.children[k].querySelector('span')!;
      if (span.textContent !== texto) span.textContent = texto;
    });

    // bolinha na feira quando tem feira nova (o dia virou e ainda não abriu)
    $('btn-feira').classList.toggle('novidade', s.feira?.dia !== this.hoje);
  }

  private abrirCarta(k: number) {
    som.clique();
    this.aberta = k;
    const id = this.jogo.save().mao[k];
    const el = $('carta-grande');
    el.className = `carta grande r-${R.CARTA[id].raridade}`;
    el.innerHTML = cartaHtml(id);
    $('btn-usar').textContent = R.CARTA[id].alvo ? 'Escolher o canteiro' : 'Usar agora';
    $('usar').hidden = false;
  }

  private usar() {
    const k = this.aberta;
    const s = this.jogo.save();
    const id = s.mao[k];
    $('usar').hidden = true;
    if (!id) return;
    if (R.CARTA[id].alvo) {
      if (!s.plots.some((p) => p.k === 'plantado' && !R.pronta(p, Date.now(), s.chuvas))) {
        som.erro();
        this.jogo.aviso('Nenhum canteiro crescendo agora. Plante antes de adubar.');
        return;
      }
      this.mirando = k;
      $('mira').hidden = false;
      this.desenhar();
      return;
    }
    this.aplicar(k, -1);
  }

  private aplicar(k: number, alvo: number): boolean {
    const s = this.jogo.save();
    const id = s.mao[k];
    const r = R.usarCarta(s, k, Date.now(), alvo);
    if (!r.ok) {
      som.erro();
      this.jogo.aviso(r.motivo);
      return false;
    }
    som.carta();
    track('carta_usada', { carta: id });
    if (id === 'chuva' || id === 'temporal') this.jogo.choveu(id === 'temporal');
    if (id === 'adubo') this.jogo.adubou(alvo);
    const msg: Partial<Record<R.CartaId, string>> = {
      chuva: 'Começou a chover: tudo cresce 2x mais rápido.',
      temporal: 'Temporal! Tudo cresce 3x mais rápido.',
      sementes: 'Os próximos 5 plantios saem de graça.',
      'feira-boa': 'As próximas 5 colheitas vendem 50% mais caro.',
      'arco-iris': 'As próximas 5 colheitas dão xp em dobro.',
    };
    if (msg[id]) this.jogo.aviso(msg[id]!, true);
    this.jogo.mudou();
    this.desenhar();
    return true;
  }

  // ---------- mira (cartas que pedem um canteiro) ----------

  get mirandoAgora() {
    return this.mirando >= 0;
  }

  /** Toque num canteiro com a mira ligada. */
  alvo(i: number) {
    const k = this.mirando;
    if (k < 0) return;
    if (this.aplicar(k, i)) this.pararMira();
  }

  pararMira() {
    this.mirando = -1;
    $('mira').hidden = true;
    this.desenhar();
  }
}
