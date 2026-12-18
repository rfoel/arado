// O que gira em volta da roça, na tela: o quadro de pedidos, o caderno do sítio (estação e meta, ferramentas,
// almanaque das culturas), a escolha de ferramenta quando a meta da estação fecha e os acontecimentos (geada,
// viajante, praga) como plaquinhas que dá para tocar. As regras ficam em src/rules.ts; aqui só se desenha e se chama.
import { track } from './analytics';
import { som } from './audio';
import { cartaHtml, ICONE } from './cartas';
import * as R from './rules';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const T = 'stroke="#3a2a20" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
export const MOEDA = '<svg class="moeda" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f2b632" stroke="#3a2a20" stroke-width="2.5"/><circle cx="12" cy="12" r="6" fill="none" stroke="#c98a12" stroke-width="2.5"/></svg>';

/** Ícones desenhados (sem emoji) dos acontecimentos, das estações e das ferramentas. */
/** a bandeirinha do que está sendo procurado (pedido, tarefa, meta) */
export const BANDEIRA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V3.500" stroke="#3a2a20" stroke-width="2.600" stroke-linecap="round"/><path d="M6 4.500c4-2 6 2 12 0v8.500c-6 2-8-2-12 0z" fill="#cb4a31" stroke="#3a2a20" stroke-width="2" stroke-linejoin="round"/></svg>';
export const DESENHO = {
  relogio: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" fill="#fbf1d8" ${T}/><path d="M12 8.5V13l3 2" fill="none" ${T}/><path d="M9.5 3.5h5M12 3.5V5" fill="none" ${T}/></svg>`,
  praga: `<svg viewBox="0 0 24 24"><path d="M4 16c1.5-3 3.5-3 5 0s3.5 3 5 0 3.5-3 5 0" fill="none" stroke="#7fae3c" stroke-width="5" stroke-linecap="round"/><path d="M4 16c1.5-3 3.5-3 5 0s3.5 3 5 0 3.5-3 5 0" fill="none" ${T} stroke-width="1.6" stroke-dasharray="0 3.2"/><circle cx="19.5" cy="15.5" r="2.6" fill="#7fae3c" ${T} stroke-width="1.6"/><path d="M20 13l1-2.5M18.6 13l-.6-2.6" ${T} stroke-width="1.4"/></svg>`,
  geada: `<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#5aa9d6" stroke-width="3.6" ${T}/><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" ${T} stroke-width="1.4"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" fill="none" ${T} stroke-width="1.4"/><circle cx="12" cy="12" r="2.2" fill="#e8f4fb" ${T} stroke-width="1.4"/></svg>`,
  corvo: `<svg viewBox="0 0 24 24"><path d="M3 15.5c1-5 5-8.500 10-8 2.500.200 4.500 1.500 5.500 3.500l3 1-3 1.200c-.500 3.800-3.800 6.300-8 6.300-2.500 0-5-.800-7.500-4z" fill="#4b4658" ${T}/><path d="M7 14.500c2.500 1.500 5.500 1.300 8-1" fill="none" ${T} stroke-width="1.400"/><circle cx="15.800" cy="10.800" r="1.100" fill="#fdf8ea"/><path d="M9.500 19.500v2.500M12.500 19.500v2.500" ${T} stroke-width="1.500"/></svg>`,
  visita: `<svg viewBox="0 0 24 24"><path d="M3 15.5c2-1.6 16-1.6 18 0-2 1.6-16 1.6-18 0z" fill="#dcb078" ${T}/><path d="M7 15c0-5 1.5-8 5-8s5 3 5 8" fill="#e6bf5c" ${T}/><path d="M7.4 12.6c3 .8 6.2.8 9.2 0" fill="none" stroke="#cb4a31" stroke-width="2.4"/><path d="M7.4 12.6c3 .8 6.2.8 9.2 0" fill="none" ${T} stroke-width="1"/></svg>`,
  gigante: `<svg viewBox="0 0 24 24"><path d="m12 2.5 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.3l-5.6 3.2 1.3-6.2L3 9l6.3-.7z" fill="#f2b632" ${T}/></svg>`,
  dourada: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5" fill="#f2b632" ${T}/><path d="M12 5.5c0-2 1.5-3 3-3" fill="none" ${T}/><path d="M8.5 11c.6-1.6 2-2.4 3.5-2.4" fill="none" stroke="#fff6c8" stroke-width="2" stroke-linecap="round"/></svg>`,
  joaninha: `<svg viewBox="0 0 24 24"><path d="M9.5 6 8 3.5M14.5 6 16 3.5" ${T} stroke-width="1.4"/><circle cx="12" cy="13.5" r="7.5" fill="#cb4a31" ${T}/><path d="M6.2 8.8a7.5 7.5 0 0 1 11.6 0z" fill="#3a2a20" ${T}/><path d="M12 8.6V21" ${T} stroke-width="1.4"/><circle cx="8.6" cy="13" r="1.4" fill="#3a2a20"/><circle cx="15.4" cy="13" r="1.4" fill="#3a2a20"/><circle cx="9.4" cy="17.4" r="1.2" fill="#3a2a20"/><circle cx="14.6" cy="17.4" r="1.2" fill="#3a2a20"/></svg>`,
  latas: `<svg viewBox="0 0 24 24"><path d="M2.5 4.5h19" ${T}/><path d="M8 4.5v4M16 4.5v6" ${T} stroke-width="1.4"/><path d="M5 8.5h6v7H5z" fill="#9aa7b8" ${T}/><path d="M13 10.5h6v8h-6z" fill="#bdb6a6" ${T}/><path d="M5 11h6M13 13.5h6" ${T} stroke-width="1.2"/></svg>`,
  palha: `<svg viewBox="0 0 24 24"><path d="M12 9V4.5m0 0c-.5-1.6-2-2.2-3.2-2 .2 1.5 1.6 2.2 3.2 2zm0 0c.5-1.6 2-2.2 3.2-2-.2 1.5-1.6 2.2-3.2 2z" fill="#8fd457" ${T} stroke-width="1.4"/><path d="M3 20c1-7 5-11 9-11s8 4 9 11z" fill="#e6bf5c" ${T}/><path d="M8 19l1.5-5M12 19v-6M16 19l-1.5-5" ${T} stroke-width="1.3"/></svg>`,
  semana: `<svg viewBox="0 0 24 24"><path d="M4 6h16v14H4z" fill="#fffaf0" ${T}/><path d="M4 6h16v4H4z" fill="#cb4a31" ${T}/><path d="M8 4v4M16 4v4" ${T}/><path d="m8.5 15 2.3 2.3 4.7-4.8" fill="none" stroke="#3f8f3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

export const ESTACAO_SVG: Record<R.IdEstacao, string> = {
  verao: `<svg viewBox="0 0 24 24"><path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4M4.8 4.8l2.4 2.4M16.8 16.8l2.4 2.4M4.8 19.2l2.4-2.4M16.8 7.2l2.4-2.4" ${T}/><circle cx="12" cy="12" r="5" fill="#f2b632" ${T}/></svg>`,
  outono: `<svg viewBox="0 0 24 24"><path d="M12 21v-5M12 16C6 16 4 10 6 4c3 2 6 1 6 1s3 1 6-1c2 6 0 12-6 12z" fill="#d9703f" ${T}/><path d="M12 16V8M12 12l-3-2M12 11l3-2" fill="none" ${T} stroke-width="1.4"/></svg>`,
  inverno: `<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#9fcde8" stroke-width="3.6" ${T}/><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" ${T} stroke-width="1.4"/></svg>`,
  primavera: `<svg viewBox="0 0 24 24"><path d="M12 13v8.5M12 18c-2-2.5-4.5-2.5-6-1.5 1.5 2 4 2.5 6 1.5z" fill="#8fd457" ${T}/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="5.8" rx="2.6" ry="3.4" fill="#f28ab0" ${T} stroke-width="1.6" transform="rotate(${a} 12 9.5)"/>`).join('')}<circle cx="12" cy="9.5" r="2.2" fill="#f2b632" ${T} stroke-width="1.6"/></svg>`,
};

export const REL_SVG: Record<R.RelId, string> = {
  regador: `<svg viewBox="0 0 24 24"><path d="M6 10h10v9H6z" fill="#9aa7b8" ${T}/><path d="M16 12.5 21 8l1 1.5-5 5.5" fill="#9aa7b8" ${T}/><path d="M6 12c-3 0-3.5 4-1 5.5" fill="none" ${T}/><path d="M8 10c0-3 6-3 6 0" fill="none" ${T}/>${[0, 1, 2].map((k) => `<circle cx="${21.5 + k * 0.3}" cy="${11.5 + k * 2.4}" r=".9" fill="#7cc3e8" stroke="#3a2a20" stroke-width="1"/>`).join('')}</svg>`,
  espantalho: `<svg viewBox="0 0 24 24"><path d="M12 9v13M4 12h16" stroke="#a26f42" stroke-width="3.4" ${T}/><path d="M12 9v13M4 12h16" ${T} stroke-width="1"/><circle cx="12" cy="7" r="3" fill="#f1e3c3" ${T}/><path d="M6.5 5.2h11l-2-3h-7z" fill="#e6bf5c" ${T}/><path d="M7.5 12h9l-1 6h-7z" fill="#5f927c" ${T}/></svg>`,
  cesto: `<svg viewBox="0 0 24 24"><path d="M6 11c0-6 12-6 12 0" fill="none" ${T} stroke-width="2.4"/><path d="M3.5 11h17l-2 9h-13z" fill="#dcb078" ${T}/><path d="M5 14.5h14M6 17.5h12M9 11l1 9M15 11l-1 9" ${T} stroke-width="1.2"/></svg>`,
  balanca: `<svg viewBox="0 0 24 24"><path d="M12 3v16M7 21h10M5 6h14" ${T}/><path d="m5 6-3 7h6zM19 6l-3 7h6z" fill="none" ${T} stroke-width="1.4"/><path d="M2 13a3 3 0 0 0 6 0zM16 13a3 3 0 0 0 6 0z" fill="#f2b632" ${T} stroke-width="1.6"/></svg>`,
  bolsa: `<svg viewBox="0 0 24 24"><path d="M4 9h16l-1.5 11.5h-13z" fill="#a26f42" ${T}/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" fill="none" ${T}/><path d="M4 9c3 3.5 13 3.5 16 0" fill="#cd9a5e" ${T}/><circle cx="12" cy="12" r="1.3" fill="#f2b632" ${T} stroke-width="1.2"/></svg>`,
  esterco: `<svg viewBox="0 0 24 24"><path d="M3 20c0-4 3-5 5-5 0-3 2.5-5 4-5s4 2 4 5c2 0 5 1 5 5z" fill="#8a5a35" ${T}/><path d="M12 10V5m0 0c-.5-2-2.5-3-4-2.6.2 1.8 2 2.8 4 2.6zm0 0c.5-2 2.5-3 4-2.6-.2 1.8-2 2.8-4 2.6z" fill="#8fd457" ${T} stroke-width="1.5"/></svg>`,
  estufa: `<svg viewBox="0 0 24 24"><path d="M3 20V11l9-7 9 7v9z" fill="#d7eef7" ${T}/><path d="M12 4v16M3 11h18M7.5 7.5V20M16.5 7.5V20" ${T} stroke-width="1.2"/><path d="M9 20v-3.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5V20" fill="#8fd457" ${T} stroke-width="1.4"/></svg>`,
  colmeia: `<svg viewBox="0 0 24 24"><path d="M6 6.5h12M4.5 10.5h15M4.5 14.5h15M6 18.5h12" ${T} stroke-width="1.2"/><path d="M6 4.5c4-2 8-2 12 0 2 3 2 13 0 16-4 1.5-8 1.5-12 0-2-3-2-13 0-16z" fill="#e6bf5c" ${T}/><path d="M6 8.5h12M5 12.5h14M6 16.5h12" ${T} stroke-width="1.3"/><circle cx="12" cy="19" r="1.4" fill="#3a2a20"/></svg>`,
};

/** As jogadas da braçada: o fio, a carreira (iguais em fila), a sortida (diferentes) e a roça inteira. */
export const JOGADA_SVG: Record<R.TipoJogada, string> = {
  fio: `<svg viewBox="0 0 24 24"><path d="M3 17c3-9 6 3 9-4s5-8 9-5" fill="none" stroke="#3a2a20" stroke-width="5" stroke-linecap="round"/><path d="M3 17c3-9 6 3 9-4s5-8 9-5" fill="none" stroke="#f2b632" stroke-width="2.4" stroke-linecap="round"/><circle cx="3.5" cy="17" r="2.6" fill="#f2b632" ${T}/><circle cx="12" cy="13" r="2.6" fill="#f2b632" ${T}/><circle cx="20.5" cy="8" r="2.6" fill="#f2b632" ${T}/></svg>`,
  carreira: `<svg viewBox="0 0 24 24"><path d="M2.5 18h19" ${T}/>${[5, 12, 19].map((x) => `<path d="M${x} 18V10" ${T}/><path d="M${x} 11c-2.600 0-3.500-2-3.500-4 2.300 0 3.500 1.500 3.500 4zm0 0c2.600 0 3.500-2 3.500-4-2.300 0-3.500 1.500-3.500 4z" fill="#8fd457" ${T} stroke-width="1.500"/>`).join('')}</svg>`,
  sortida: `<svg viewBox="0 0 24 24"><path d="M3.5 12h17l-2 8.500h-13z" fill="#dcb078" ${T}/><circle cx="8" cy="9" r="3.400" fill="#cb4a31" ${T}/><circle cx="15.500" cy="8.500" r="3.800" fill="#f2b632" ${T}/><path d="M11 11c0-4 1-6 1.500-7.500.500 1.500 1.500 3.500 1.500 7.500z" fill="#8fd457" ${T} stroke-width="1.500"/><path d="M3.500 12h17" ${T}/></svg>`,
  roca: `<svg viewBox="0 0 24 24"><path d="M3.500 3.500h17v17h-17z" fill="#8fd457" ${T}/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17" ${T} stroke-width="1.300"/></svg>`,
};

/** As estrelas de maestria (cheias e vazias). */
export const estrelasHtml = (n: number) =>
  `<span class="estrelas" aria-label="${n} de 3 estrelas">${[0, 1, 2].map((k) => `<svg viewBox="0 0 24 24" class="${k < n ? 'on' : ''}"><path d="m12 2.5 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.3l-5.6 3.2 1.3-6.2L3 9l6.3-.7z" ${T}/></svg>`).join('')}</span>`;
const COR_FITA: Record<R.Fita, string> = { branca: '#fdf8ea', vermelha: '#cb4a31', azul: '#4f6ea8' };
export const FITA_SVG = (f: R.Fita) =>
  `<svg viewBox="0 0 24 24"><path d="M8 13 5 22l3.5-1.5L11 23l1.5-8.5M16 13l3 9-3.5-1.5L13 23l-1.5-8.5" fill="${COR_FITA[f]}" ${T}/><circle cx="12" cy="9" r="6.5" fill="${COR_FITA[f]}" ${T}/><circle cx="12" cy="9" r="3.5" fill="none" ${T} stroke-width="1.4"/></svg>`;

export interface Jogo {
  save(): R.Save;
  /** salvar, redesenhar a roça e o topo */
  mudou(): void;
  aviso(txt: string, bom?: boolean): void;
  /** ícones (data url) das culturas */
  icones: Record<string, string>;
  /** desenho (svg) de ovo, leite, farinha... */
  itemSvg(id: R.ItemId): string;
  /** o corvo pousado agora: quanto falta para comer (ms), ou null */
  corvo(): number | null;
  abrirObras(): void;
  /** pega essa semente na bandeja (o atalho dos pedidos) */
  plantar(id: R.CropId): void;
  /** a linha do ranking da exposição (da conta), se tiver */
  expoRanking?(): string | null;
  /** abre o convite do aviso no celular (ou lembra a hora) */
  lembrete?(): void;
  /** abre a prenda do capricho (as três cartas para escolher) */
  prenda?(): void;
}

/** até quando o diário já foi lido (só neste aparelho) */
const DIARIO_VISTO = 'arado:diario-visto';
const diarioVisto = () => Number(localStorage.getItem(DIARIO_VISTO)) || 0;

/** A hora marcada aparece quando falta pelo menos isso (ms) para a roça ficar pronta. */
const AGENDA_MIN = 10 * 60_000;
const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const relogio = (ms: number) => {
  const seg = Math.max(0, Math.ceil(ms / 1000));
  return seg >= 3600 ? R.fmtTempo(seg) : `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
};

/** "agora", "há 5 min", "14:32" ou "ontem 14:32" */
function quando(t: number, now: number): string {
  const min = Math.round((now - t) / 60_000);
  if (t > now) return `às ${hora(t)}`;
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  return new Date(t).toDateString() === new Date(now).toDateString() ? hora(t) : `${new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora(t)}`;
}

export class Painel {
  /** o evento aberto na janela de evento */
  private evento: 'geada' | 'visita' | 'coberta' | null = null;

  constructor(private jogo: Jogo) {
    $('btn-pedidos').onclick = () => this.abrirPedidos();
    $('btn-caderno').onclick = () => this.abrirCaderno();
    $('btn-evento').onclick = () => this.confirmarEvento();
    $('btn-diario-obras').onclick = () => {
      $('diario').hidden = true;
      this.jogo.abrirObras();
    };
  }

  private falhou(r: R.Resultado): r is { ok: false; motivo: string } {
    if (r.ok) return false;
    som.erro();
    this.jogo.aviso(r.motivo);
    return true;
  }

  // ---------- pedidos ----------

  abrirPedidos() {
    som.clique();
    R.quadroDeAgora(this.jogo.save(), Date.now());
    this.jogo.mudou();
    this.desenharPedidos();
    $('pedidos').hidden = false;
    track('pedidos_abertos');
  }

  private desenharPedidos() {
    const s = this.jogo.save();
    const now = Date.now();
    const q = R.quadroDeAgora(s, now);
    const box = $('pedidos-lista');
    box.innerHTML = '';
    q.lista.forEach((p, k) => {
      const el = document.createElement('article');
      const aberto = R.pedidoAberto(p, now);
      const pode = aberto && R.podeEntregar(s, p);
      el.className = `pedido${pode ? ' aceito' : ''}${p.fim || !aberto ? ' fechado' : ''}`;
      const nivel = R.nivelDe(s.xp).nivel;
      const itens = p.itens
        .map(([id, n]) => {
          const c = R.CROP[id];
          const tem = Math.min(n, R.temNo(s, id));
          // o que falta no celeiro: quanto já cresce na horta e o atalho para plantar o resto
          let dica = '';
          if (!p.fim && aberto && tem < n) {
            const horta = R.naHorta(s, id);
            const planta = horta ? `${horta} na horta` : '';
            if (nivel < c.nivel) dica = `<small>libera no nível ${c.nivel}</small>`;
            else if (tem + horta >= n) dica = `<small>${planta}: já dá</small>`;
            else dica = `${planta ? `<small>${planta}</small>` : ''}<button class="plantar" data-plantar="${id}" aria-label="Plantar ${c.nome.toLowerCase()}">Plantar</button>`;
          }
          return `<li class="${p.fim || tem >= n ? 'ok' : ''}"><img src="${this.jogo.icones[id]}" alt=""><span><b>${p.fim ? n : `${tem}/${n}`}</b> ${n === 1 ? c.um : c.varios}${dica}</span></li>`;
        })
        .join('');
      const carta = p.carta ? `<span class="premio-carta" title="${R.CARTA[p.carta].nome}">+ ${ICONE[p.carta]}</span>` : '';
      let rodape = '';
      if (p.fim) rodape = '<p class="carimbo">Entregue</p>';
      else if (!aberto) rodape = '<p class="carimbo perdido">Venceu o prazo</p>';
      else
        rodape = `<p class="prazo">Vale por mais ${R.fmtTempo(Math.ceil(R.prazoRestante(p, now) / 1000))}</p>
          <button class="botao pequeno" data-k="${k}" ${pode ? '' : 'disabled'}>Entregar</button>`;
      el.innerHTML = `<h3>${R.QUEM[p.quem].replace(/^./, (x) => x.toUpperCase())}</h3><ul>${itens}</ul>
        <p class="paga">${MOEDA}<b>${R.recompensa(s, p)}</b><span>+${p.xp} xp</span>${carta}</p>${rodape}`;
      box.appendChild(el);
    });
    for (const b of box.querySelectorAll<HTMLButtonElement>('button[data-k]')) {
      b.onclick = () => {
        const k = Number(b.dataset.k);
        const r = R.entregarPedido(s, k, Date.now());
        if (this.falhou(r)) return;
        som.colher();
        track('pedido_entregue', { itens: s.pedidos!.lista[k].itens.length, carta: r.carta ?? '' });
        const carta = r.carta ? ` e a carta ${R.CARTA[r.carta].nome}` : '';
        this.jogo.aviso(`Pedido entregue: +${r.moedas} moedas, +${r.xp} xp${carta}.`, true);
        this.jogo.mudou();
        this.desenharPedidos();
      };
    }
    for (const b of box.querySelectorAll<HTMLButtonElement>('button[data-plantar]'))
      b.onclick = () => {
        const id = b.dataset.plantar as R.CropId;
        track('pedido_plantar', { crop: id });
        $('pedidos').hidden = true;
        this.jogo.plantar(id);
      };
    this.desenharEncomenda();
    const prox = (q.rodada + 1) * R.RODADA - now;
    $('pedidos-rodada').textContent = `As colheitas saem do celeiro. Pedidos novos em ${R.fmtTempo(Math.ceil(prox / 1000))}.`;
  }

  /** A encomenda grande do vizinho, em cima dos pedidos. */
  private desenharEncomenda() {
    const s = this.jogo.save();
    const now = Date.now();
    const box = $('encomenda');
    const e = R.encomendaDeAgora(s, now);
    box.hidden = !e;
    if (!e) return;
    const icone = (g: R.Guardado) => (R.ehItem(g) ? this.jogo.itemSvg(g) : `<img src="${this.jogo.icones[g]}" alt="">`);
    const linhas = e.itens
      .map(([g, n], k) => {
        const dado = e.dado[k];
        const tem = R.temNo(s, g);
        const falta = n - dado;
        const nome = R.nomeDe(g, n).replace(/^\d+ /, '');
        const planta = !tem && !R.ehItem(g) && R.nivelDe(s.xp).nivel >= R.CROP[g].nivel;
        const botao =
          e.fim || !falta
            ? ''
            : planta
              ? `<button class="botao pequeno" data-plantar="${g}">Plantar</button>`
              : `<button class="botao pequeno" data-levar="${k}" ${tem ? '' : 'disabled'}>${tem ? `Levar ${Math.min(tem, falta)}` : 'Falta no celeiro'}</button>`;
        return `<li class="${!falta ? 'ok' : ''}">${icone(g)}<span><b>${dado}/${n}</b> ${nome}<i class="barra"><i style="width:${(dado / n) * 100}%"></i></i></span>${botao}</li>`;
      })
      .join('');
    const resta = R.fimEncomenda(e.id) - now;
    box.innerHTML = `<div class="topo"><h3>Encomenda de ${R.VIZINHOS[e.quem]}</h3><span>${e.fim ? 'Entregue!' : `vale por mais ${R.fmtTempo(Math.ceil(resta / 1000))}`}</span></div>
      <p class="sub">Grande e sem pressa: leve aos poucos, do celeiro. Fechando tudo, paga ${MOEDA}<b>${R.pagaEncomenda(e).toLocaleString('pt-BR')}</b>, +${e.xp} xp e a carta ${ICONE[e.carta]} ${R.CARTA[e.carta].nome}. Se não fechar, o vizinho paga só o que chegou.</p>
      <ul>${linhas}</ul>`;
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-plantar]'))
      b.onclick = () => {
        const id = b.dataset.plantar as R.CropId;
        track('pedido_plantar', { crop: id, encomenda: 1 });
        $('pedidos').hidden = true;
        this.jogo.plantar(id);
      };
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-levar]'))
      b.onclick = () => {
        const r = R.levarEncomenda(s, Number(b.dataset.levar), Date.now());
        if (this.falhou(r)) return;
        som.colher();
        if (r.fechou) {
          track('encomenda_entregue', { moedas: r.moedas });
          this.jogo.aviso(`Encomenda entregue: +${r.moedas.toLocaleString('pt-BR')} moedas, +${r.xp} xp${r.carta ? ` e a carta ${R.CARTA[r.carta].nome}` : ''}.`, true);
        } else track('encomenda_levou', { n: r.n ?? 0 });
        this.jogo.mudou();
        this.desenharPedidos();
      };
  }

  // ---------- caderno ----------

  abrirCaderno() {
    som.clique();
    const s = this.jogo.save();
    R.estacaoDeAgora(s, Date.now());
    this.jogo.mudou();
    this.desenharCaderno();
    $('caderno').hidden = false;
    track('caderno_aberto');
  }

  private desenharCaderno() {
    const s = this.jogo.save();
    const now = Date.now();
    const est = R.estacaoDeAgora(s, now);
    const info = R.estacaoDe(now);
    const nivel = R.nivelDe(s.xp).nivel;
    const fim = R.fimDaSemana(est.id) - now;
    const dias = Math.ceil(fim / 86_400_000);
    const meta = est.feita
      ? `<p class="feita">Meta cumprida!${s.escolha ? ' <button class="link" id="btn-escolher">Escolher a ferramenta</button>' : ''}</p>`
      : `<div class="barra larga"><i style="width:${(est.prog / est.meta.alvo) * 100}%"></i></div><p class="sub">${est.prog.toLocaleString('pt-BR')} de ${est.meta.alvo.toLocaleString('pt-BR')} · prêmio: escolher 1 de 3 ferramentas</p>`;
    const rel = R.RELIQUIAS.map((r) => {
      const tem = s.rel.includes(r.id);
      return `<li class="${tem ? '' : 'falta'}" title="${tem ? r.texto : 'Ainda não'}">${REL_SVG[r.id]}<span><b>${tem ? r.nome : '?'}</b><small>${tem ? r.texto : 'Cumpra a meta de uma estação.'}</small></span></li>`;
    }).join('');
    const culturas = R.CROPS.map((c) => {
      const [n, g, d] = s.col[c.id] ?? [0, 0, 0];
      const tranca = nivel < c.nivel;
      const e = R.estrelas(s, c.id);
      const meta = R.metaEstrelas(c.id);
      const prox = e < 3 ? ` · próxima estrela com ${meta[e]}` : '';
      return `<li class="${tranca ? 'falta' : ''}"><img src="${this.jogo.icones[c.id]}" alt=""><span><b>${c.nome} ${tranca ? '' : estrelasHtml(e)}</b><small>${tranca ? `Libera no nível ${c.nivel}.` : c.dom}</small>
        ${tranca ? '' : `<em>${n} colhidas${g ? ` · ${g} gigante${g > 1 ? 's' : ''}` : ''}${d ? ` · ${d} dourada${d > 1 ? 's' : ''}` : ''}${prox}</em>${e ? `<small class="mestre">${R.TEXTO_ESTRELA[e - 1]}.</small>` : ''}`}</span></li>`;
    }).join('');
    const VISTOS: [string, string, string][] = [
      ['gigante', 'Colheita gigante', 'Vale o triplo. Morango do lado dobra a chance.'],
      ['dourada', 'Colheita dourada', 'Rara: vale cinco vezes.'],
      ['praga', 'Praga', `Toque na planta para tirar: em ${Math.round(R.pragaMata(s) / 60_000)} min ela mata a planta. Milho do lado e joaninhas (nas obras) protegem.`],
      ['corvo', 'Corvo', `Pousa numa planta crescida enquanto você joga. Toque nele em ${R.tempoDoCorvo(s) / 1000} s para espantar. Latas no espantalho (nas obras) afastam.`],
      ['geada', 'Geada', 'Nada cresce por meia hora. Toque na plaquinha da geada para cobrir as plantas com palha.'],
      ['visita', 'Viajante', 'Passa na porteira com uma carta barata.'],
    ];
    const vistos = VISTOS.map(([id, nome, txt]) => {
      const viu = s.vistos.includes(id);
      return `<li class="${viu ? '' : 'falta'}">${DESENHO[id as keyof typeof DESENHO]}<span><b>${viu ? nome : '?'}</b><small>${viu ? txt : 'Ainda não aconteceu no seu sítio.'}</small></span></li>`;
    }).join('');
    const seq = s.seq ? `<p class="sub">${s.seq.n === 1 ? 'Primeiro dia seguido jogando.' : `${s.seq.n} dias seguidos jogando.`} No 3º e no 7º dia vem carta de presente.</p>` : '';
    $('caderno-corpo').innerHTML = `
      <section class="estacao e-${info.id}">
        <div class="estacao-topo">${ESTACAO_SVG[info.id]}<div><h3>${info.nome}</h3><small>${info.texto}</small></div><span class="resta">${dias > 1 ? `mais ${dias} dias` : 'último dia'}</span></div>
        <p class="meta-txt">${R.textoMeta(est.meta)}</p>${meta}${seq}
      </section>
      ${this.jogadasHtml()}
      <h4>Ferramentas</h4><ul class="lista-caderno">${rel}</ul>
      ${this.expoHtml()}
      <h4>Culturas e vizinhança <small>cada estrela vem colhendo muito da mesma</small></h4><ul class="lista-caderno">${culturas}</ul>
      <h4>Acontecimentos <button class="link" id="btn-diario">ver o diário da roça</button></h4><ul class="lista-caderno">${vistos}</ul>`;
    const pr = document.getElementById('btn-prenda');
    if (pr)
      pr.onclick = () => {
        $('caderno').hidden = true;
        this.jogo.prenda?.();
      };
    const b = document.getElementById('btn-escolher');
    if (b) b.onclick = () => this.abrirEscolha();
    $('btn-diario').onclick = () => {
      $('caderno').hidden = true;
      this.abrirDiario();
    };
  }

  /** O livro de jogadas (a braçada): como se faz cada uma, as já feitas, o recorde, a jogada do dia e a prenda. */
  private jogadasHtml(): string {
    const s = this.jogo.save();
    const j = R.jogadasDeHoje(s, Date.now());
    const dobro = R.jogadaDoDia(s.sorte, j.dia);
    const meta = R.metaDaPrenda(j);
    const premio = (p: R.Recompensa) => `${MOEDA}${(p.moedas ?? 0).toLocaleString('pt-BR')}${p.carta ? ` e a carta ${R.CARTA[p.carta].nome.toLowerCase()}` : ''}`;
    const linhas = R.MARCOS.map((m) => {
      const feita = j.m.includes(m.id);
      return `<li class="${feita ? 'feita' : 'falta'}">${JOGADA_SVG[m.tipo]}<span><b>${m.nome}</b><small>${m.como}</small><em>${feita ? 'Feita' : premio(m.premio)}</em></span></li>`;
    }).join('');
    const rec = j.tot ? `Seu traço mais comprido: <b>${j.rec[0]}</b> · maior bônus: <b>+${j.rec[1]}%</b> · mais moedas num traço: <b>${j.rec[2].toLocaleString('pt-BR')}</b>` : 'Você ainda não fez nenhuma braçada.';
    const prenda = j.esc
      ? '<p class="prenda-linha"><button class="link" id="btn-prenda">Tem uma prenda para escolher</button></p>'
      : meta === null
        ? '<p class="prenda-linha">As três prendas de hoje já saíram. Amanhã tem mais.</p>'
        : `<p class="prenda-linha">Prenda ${j.pr + 1} de ${R.PRENDAS.length}<span class="barra"><i style="width:${Math.min(100, (j.pts / meta) * 100)}%"></i></span>${j.pts} de ${meta} de capricho</p>`;
    return `<section class="jogadas"><div class="estacao-topo">${JOGADA_SVG.fio}<div><h3>Livro de jogadas</h3>
      <small>Colha as plantas prontas coladas num traço só (vale a diagonal). Cada planta emendada dá +${R.FIO_PCT}% no lucro do traço; iguais em fila fazem carreira; culturas diferentes fazem sortida. Jogada boa junta capricho, que vira prenda: uma carta à sua escolha.</small></div><span class="resta">${j.m.length} de ${R.MARCOS.length}</span></div>
      <p class="meta-txt">Hoje vale o dobro: ${R.NOME_JOGADA[dobro].toLowerCase()}.</p><p class="sub">${rec}</p>${prenda}
      <ul class="lista-caderno">${linhas}</ul></section>`;
  }

  /** A exposição da semana (no caderno, do NIVEL_EXPO em diante). */
  private expoHtml(): string {
    const s = this.jogo.save();
    const now = Date.now();
    const e = R.expoDeAgora(s, now);
    if (!e) return '';
    const c = R.CROP[e.crop];
    const kg = (x: number) => `${x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
    const fita = R.fitaDe(e.crop, e.kg);
    const prox = R.proximaFita(e.crop, e.kg);
    const premio = (f: R.Fita) => {
      const p = R.PREMIO_FITA[f];
      return `${MOEDA}${p.moedas!.toLocaleString('pt-BR')}${p.carta ? ` e ${R.CARTA[p.carta].nome.toLowerCase()}` : ''}`;
    };
    const fitas = R.FITAS.map(([f, x]) => `<li class="fita f-${f}${fita === f ? ' ganha' : ''}">${FITA_SVG(f)}<span><b>Fita ${f}</b><small>${kg(Math.round(R.PESO_KG[e.crop] * x * 100) / 100)} · ${premio(f)}</small></span></li>`).reverse().join('');
    const dias = Math.ceil((R.fimDaSemana(e.sem) - now) / 86_400_000);
    return `<section class="expo"><div class="estacao-topo"><img src="${this.jogo.icones[c.id]}" alt=""><div><h3>Exposição da semana: ${c.nome.toLowerCase()}</h3>
      <small>Toda ${c.nome.toLowerCase()} colhida é pesada. Gigante pesa muito mais, e os bônus de venda (vizinhas, estação, estrelas) engordam.</small></div><span class="resta">${dias > 1 ? `mais ${dias} dias` : 'último dia'}</span></div>
      <p class="meta-txt">${e.kg ? `Seu recorde: <b>${kg(e.kg)}</b>${fita ? ` · fita ${fita}` : ''}` : 'Nenhuma pesada ainda.'}${prox ? ` · fita ${prox.fita} com ${kg(prox.kg)}` : ''}</p>
      <ul class="fitas">${fitas}</ul>
      <p class="sub" id="expo-ranking">${this.jogo.expoRanking?.() ?? 'A fita paga quando a semana vira.'}</p></section>`;
  }

  // ---------- escolha de ferramenta ----------

  abrirEscolha() {
    const s = this.jogo.save();
    if (!s.escolha) return;
    som.nivel();
    const box = $('escolha-cartas');
    box.innerHTML = '';
    s.escolha.forEach((id, k) => {
      const r = R.REL[id];
      const b = document.createElement('button');
      b.className = 'carta r-rara';
      b.innerHTML = `<span class="faixa">Ferramenta</span><span class="arte">${REL_SVG[id]}</span><b>${r.nome}</b><small>${r.texto}</small>`;
      b.onclick = () => {
        if (this.falhou(R.escolherReliquia(s, k))) return;
        som.comprar();
        track('reliquia_escolhida', { reliquia: id });
        $('escolha').hidden = true;
        $('caderno').hidden = true;
        this.jogo.aviso(`${r.nome}: ${r.texto}`, true);
        this.jogo.mudou();
      };
      box.appendChild(b);
    });
    $('escolha').hidden = false;
  }

  // ---------- diário da roça ----------

  /** O que aconteceu com as plantas (corvo, praga, geada) e como se proteger de cada coisa. */
  abrirDiario() {
    som.clique();
    const s = this.jogo.save();
    const now = Date.now();
    const visto = diarioVisto();
    const nome = (r: R.Registro) => (r.crop ? `${R.CROP[r.crop].g} ${R.CROP[r.crop].nome.toLowerCase()}` : 'uma planta');
    const linhas = [...(s.diario ?? [])]
      .filter((r) => r.t <= now || r.k === 'geada')
      .reverse()
      .slice(0, 6)
      .map((r) => {
        const [svg, titulo, txt] = (
          {
            corvo: [DESENHO.corvo, `Um corvo comeu ${nome(r)}`, 'Ninguém tocou nele a tempo. O canteiro ficou arado: é só plantar de novo.'],
            praga: [DESENHO.praga, `Praga n${nome(r)}`, 'Tocar na planta tira a praga.'],
            espalhou: [DESENHO.praga, `A praga passou para ${nome(r)}`, 'Ficou meia hora sem ninguém tirar da planta do lado.'],
            morreu: [DESENHO.praga, `A praga matou ${nome(r)}`, 'Ficou tempo demais com praga. A planta seca fica no canteiro até você arrancar.'],
            joaninha: [DESENHO.joaninha, 'As joaninhas comeram uma praga', 'Ela nem chegou nas plantas.'],
            geada: [DESENHO.geada, r.t > now ? 'Vem geada' : 'Geada', r.t > now ? 'Dá para cobrir as plantas antes.' : 'Enquanto ela dura nada cresce, mas nenhuma planta morre.'],
            cobriu: [DESENHO.palha, 'Você cobriu as plantas com palha', 'A geada não pegou.'],
          } as Record<R.Registro['k'], [string, string, string]>
        )[r.k];
        return `<li class="${R.perdeu(r) ? 'perda' : ''}${r.t > visto ? ' nova' : ''}">${svg}<span><time>${quando(r.t, now)}</time><b>${titulo}</b><small>${txt}</small></span></li>`;
      })
      .join('');
    const lv = (id: R.MelhoriaId) => {
      const n = R.nivelMelhoria(s, id);
      const m = R.MELHORIA[id];
      if (R.nivelDe(s.xp).nivel < m.nivel) return `${m.nome}: libera no nível ${m.nivel}.`;
      return n ? `${m.nome} no nível ${n}: ${m.efeito(n).replace(/^./, (c) => c.toLowerCase())}.` : `Você ainda não tem ${m.nome.toLowerCase()} (nas obras).`;
    };
    const estufa = s.rel.includes('estufa');
    const protecao = `
      <li>${DESENHO.corvo}<span><b>Corvo</b><small>Só vem enquanto você está mexendo no jogo. Pousa numa planta crescida e come em ${R.tempoDoCorvo(s) / 1000} s: toque nele para espantar. ${lv('latas')}</small></span></li>
      <li>${DESENHO.praga}<span><b>Praga</b><small>Toque na planta para tirar. Em 30 min passa para uma vizinha e em ${Math.round(R.pragaMata(s) / 60_000)} min mata. Planta com milho do lado nunca pega. ${lv('joaninha')}</small></span></li>
      <li>${DESENHO.geada}<span><b>Geada</b><small>${estufa ? 'Com a estufinha, a geada não pega no seu sítio.' : 'É avisada antes numa plaquinha azul: toque nela para cobrir as plantas com palha. Sem cobrir, nada cresce por meia hora, mas nenhuma planta morre.'}</small></span></li>`;
    $('diario-corpo').innerHTML = `
      ${linhas ? `<ul class="lista-caderno diario-lista">${linhas}</ul>` : '<p class="diario-vazio">Nada aconteceu com as suas plantas por enquanto.</p>'}
      <h4>Como se proteger</h4><ul class="lista-caderno diario-lista">${protecao}</ul>`;
    localStorage.setItem(DIARIO_VISTO, String(now));
    $('diario').hidden = false;
    track('diario_aberto');
    this.desenhar();
  }

  // ---------- acontecimentos ----------

  private abrirEvento(qual: 'geada' | 'visita' | 'coberta') {
    const s = this.jogo.save();
    const now = Date.now();
    this.evento = qual;
    som.clique();
    const corpo = $('evento-corpo');
    const btn = $<HTMLButtonElement>('btn-evento');
    btn.hidden = qual === 'coberta';
    if (qual === 'coberta') {
      const c = R.cobertas(s, now);
      if (!c) return;
      corpo.innerHTML = `<div class="evento-arte">${DESENHO.palha}</div><h2>Plantas cobertas</h2>
        <p>${c.ini > now ? `A geada chega às ${hora(c.ini)} e vai até as ${hora(c.fim)}` : `A geada vai até as ${hora(c.fim)}`}, mas a palha protege: tudo continua crescendo. Ela sai sozinha quando a geada passar.</p>`;
    } else if (qual === 'geada') {
      const g = R.geada(s, now);
      if (!g) return;
      const preco = R.precoCobrir(s);
      const agora = g.ini <= now;
      corpo.innerHTML = `<div class="evento-arte">${DESENHO.geada}</div><h2>${agora ? 'Geada!' : `Geada às ${hora(g.ini)}`}</h2>
        <p>${agora ? `Até as ${hora(g.fim)} nada cresce.` : `Das ${hora(g.ini)} às ${hora(g.fim)} nada vai crescer.`} Nenhuma planta morre de geada: ela só para o crescimento. Cobrindo as plantas com palha, a geada não pega.</p>`;
      btn.innerHTML = `Cobrir · ${MOEDA}${preco}`;
      btn.disabled = s.moedas < preco;
    } else {
      const v = s.visita;
      if (!v) return;
      const c = R.CARTA[v.carta];
      corpo.innerHTML = `<h2>Um viajante na porteira</h2><p>Vai embora em ${R.fmtTempo(Math.ceil((v.fim - now) / 1000))}. Vende barato:</p>
        <div class="carta grande r-${c.raridade}">${cartaHtml(v.carta)}<span class="preco-carta"><s>${c.preco}</s> ${MOEDA}${v.preco}</span></div>`;
      btn.innerHTML = 'Comprar';
      btn.disabled = s.moedas < v.preco;
    }
    $('evento').hidden = false;
  }

  private confirmarEvento() {
    const s = this.jogo.save();
    const now = Date.now();
    if (this.evento === 'geada') {
      const preco = R.precoCobrir(s);
      if (this.falhou(R.cobrir(s, now))) return;
      som.comprar();
      track('geada_coberta', { preco });
      this.jogo.aviso('Plantas cobertas com palha: a geada não vai pegar.', true);
    } else if (this.evento === 'visita') {
      const carta = s.visita?.carta;
      if (this.falhou(R.comprarVisita(s, now))) return;
      som.comprar();
      track('visita_compra', { carta: carta ?? '' });
      this.jogo.aviso('Carta guardada na mão.', true);
    }
    $('evento').hidden = true;
    this.jogo.mudou();
  }

  /** Plaquinhas que dá para tocar (geada, viajante, praga, ferramenta para escolher); cada meio segundo. */
  desenhar() {
    const s = this.jogo.save();
    const now = Date.now();
    const chips: { k: string; svg: string; txt: string; tipo: string; acao?: () => void }[] = [];
    // o que tem menos tempo vem primeiro: o corvo
    const resta = this.jogo.corvo();
    if (resta !== null) chips.push({ k: 'corvo', svg: DESENHO.corvo, tipo: 'ruim pulsa', txt: `corvo na roça · ${Math.max(0, Math.ceil(resta / 1000))} s`, acao: () => this.abrirDiario() });
    const perdas = (s.diario ?? []).filter((r) => R.perdeu(r) && r.t > diarioVisto() && r.t <= now).length;
    if (perdas) chips.push({ k: 'diario', svg: DESENHO.corvo, tipo: 'ruim', txt: `${perdas === 1 ? 'perdeu 1 planta' : `perdeu ${perdas} plantas`} · ver por quê`, acao: () => this.abrirDiario() });
    const cob = R.cobertas(s, now);
    if (cob) chips.push({ k: 'coberta', svg: DESENHO.palha, tipo: 'bom', txt: cob.ini > now ? `cobertas · geada às ${hora(cob.ini)}` : `cobertas · geada ${relogio(cob.fim - now)}`, acao: () => this.abrirEvento('coberta') });
    const g = R.geada(s, now);
    if (g) chips.push({ k: 'geada', svg: DESENHO.geada, tipo: 'frio', txt: g.ini <= now ? `geada · ${relogio(g.fim - now)} · cobrir` : `geada às ${hora(g.ini)} · cobrir`, acao: () => this.abrirEvento('geada') });
    if (s.visita && s.visita.fim > now) chips.push({ k: 'visita', svg: DESENHO.visita, tipo: '', txt: `viajante · ${relogio(s.visita.fim - now)}`, acao: () => this.abrirEvento('visita') });
    const comPraga = s.plots.filter((p): p is Extract<R.Plot, { k: 'plantado' }> => p.k === 'plantado' && p.praga !== undefined && !p.morta);
    const pragas = comPraga.length;
    // quanto falta para a primeira morrer: é o que dá pressa
    const mata = Math.max(0, Math.min(...comPraga.map((p) => p.praga! + R.pragaMata(s) - now)));
    if (pragas) chips.push({ k: 'praga', svg: DESENHO.praga, tipo: 'ruim', txt: `${pragas === 1 ? 'praga' : `praga em ${pragas}`} · mata em ${relogio(mata)}`, acao: () => this.abrirDiario() });
    if (s.jog.esc && this.jogo.prenda) chips.push({ k: 'prenda', svg: DESENHO.gigante, tipo: 'bom', txt: 'prenda para escolher', acao: () => this.jogo.prenda!() });
    if (s.escolha) chips.push({ k: 'escolha', svg: DESENHO.semana, tipo: 'bom', txt: 'escolher ferramenta', acao: () => this.abrirEscolha() });
    // a hora marcada (2026-12-15): quando a roça fica pronta, para quem vai sair saber quando voltar
    const ag = R.agenda(s, now);
    if (ag && ag.ultimo - now >= AGENDA_MIN) {
      const dia = (t: number) => (new Date(t).toDateString() === new Date(now).toDateString() ? '' : ' de amanhã');
      const txt = ag.ultimo - ag.primeiro < AGENDA_MIN ? `pronto às ${hora(ag.ultimo)}${dia(ag.ultimo)}` : `próxima ${hora(ag.primeiro)} · tudo ${hora(ag.ultimo)}${dia(ag.ultimo)}`;
      chips.push({ k: 'agenda', svg: DESENHO.relogio, tipo: '', txt, acao: this.jogo.lembrete ? () => this.jogo.lembrete!() : undefined });
    }
    const box = $('avisos-roca');
    const chaves = chips.map((c) => c.k).join(',');
    if (box.dataset.chaves !== chaves) {
      box.dataset.chaves = chaves;
      box.innerHTML = '';
      for (const c of chips) {
        const el = document.createElement(c.acao ? 'button' : 'div');
        el.className = `chip ${c.tipo}${c.acao ? ' clicavel' : ''}`;
        el.innerHTML = `${c.svg}<span></span>`;
        if (c.acao) el.onclick = c.acao;
        box.appendChild(el);
      }
    }
    chips.forEach((c, k) => {
      const span = box.children[k].querySelector('span')!;
      if (span.textContent !== c.txt) span.textContent = c.txt;
    });

    // bolinhas: pedido fechável ou quadro novo; escolha pendente no caderno
    const q = s.pedidos;
    const novo = !!q && q.lista.some((p) => R.pedidoAberto(p, now) && R.podeEntregar(s, p));
    $('btn-pedidos').classList.toggle('novidade', novo);
    $('btn-caderno').classList.toggle('novidade', !!s.escolha || !!s.jog.esc);
    // janelas abertas acompanham o relógio
    if (!$('pedidos').hidden) this.redesenharPedidosDevagar();
  }

  private ultimoPedidos = 0;
  private redesenharPedidosDevagar() {
    if (Date.now() - this.ultimoPedidos < 5000) return;
    this.ultimoPedidos = Date.now();
    this.desenharPedidos();
  }
}
