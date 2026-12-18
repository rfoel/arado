// O próximo passo sempre na tela: a etiqueta do objetivo (o guia do começo, um objetivo de cada vez) e, acabado o
// guia, as tarefas do dia (janela #tarefas-dia: a de abrir a roça, que já vem feita, mais três, e o baú). O prêmio entra quando a pessoa toca para
// receber. Regras em src/rules.ts (OBJETIVOS, tarefasDeHoje).
import { track } from './analytics';
import { som } from './audio';
import { ICONE } from './cartas';
import { DESENHO, JOGADA_SVG, MOEDA, REL_SVG } from './painel';
import * as R from './rules';
import { CELEIRO_SVG, ITEM_SVG, PANELA_SVG } from './tarefas';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const T = 'stroke="#3a2a20" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const BAU = `<svg viewBox="0 0 24 24"><path d="M3.5 11h17v8.5h-17z" fill="#a26f42" ${T}/><path d="M3.5 11c0-4 2.5-6.5 5-6.5h7c2.5 0 5 2.5 5 6.500z" fill="#cd9a5e" ${T}/><path d="M8 4.700V19.500M16 4.700V19.5" ${T} stroke-width="1.5"/><path d="M10.2 9.500h3.600v4.200h-3.600z" fill="#f2b632" ${T} stroke-width="1.6"/></svg>`;
const ALVO = `<svg viewBox="0 0 24 24"><path d="M6 21V3.5" ${T} stroke-width="2.4"/><path d="M6 4.500c4-2 6 2 12 0v8.500c-6 2-8-2-12 0z" fill="#cb4a31" ${T}/></svg>`;

const PRANCHETA = `<svg viewBox="0 0 24 24"><path d="M5.500 4.500h13v16.500h-13z" fill="#dcb078" ${T}/><path d="M7.500 7h9v12h-9z" fill="#fffaf0" ${T} stroke-width="1.5"/><path d="M9.500 3h5v3h-5z" fill="#9aa7b8" ${T} stroke-width="1.6"/><path d="M9.500 10.500h5M9.500 13.500h5M9.500 16.500h3" ${T} stroke-width="1.4"/></svg>`;

/** A miniatura da tarefa: a cultura pedida, ou o desenho do que se faz. */
export function iconeTarefa(t: Pick<R.Tarefa, 'tipo' | 'crop'>, icones: Record<string, string>): string {
  if (t.crop) return `<img src="${icones[t.crop]}" alt="">`;
  switch (t.tipo) {
    case 'colher':
      return REL_SVG.cesto;
    case 'moedas':
      return MOEDA;
    case 'pedido':
      return PRANCHETA;
    case 'ovo':
      return ITEM_SVG.ovo;
    case 'laranja':
      return ITEM_SVG.laranja;
    case 'prato':
      return PANELA_SVG;
    case 'usar-carta':
    case 'comprar-carta':
      return ICONE.chuva;
    case 'sorte':
      return DESENHO.gigante;
    case 'vender':
      return CELEIRO_SVG;
    case 'fio':
      return JOGADA_SVG.fio;
    default:
      return ALVO;
  }
}

export interface Jogo {
  /** ícones (data url) das culturas */
  icones: Record<string, string>;
  save(): R.Save;
  /** salvar, redesenhar a roça e o topo */
  mudou(): void;
  aviso(txt: string, bom?: boolean): void;
}

/** O prêmio desenhado: moeda com o número, xp, o ícone da carta. */
export function premioHtml(p: R.Recompensa): string {
  const out: string[] = [];
  if (p.moedas) out.push(`<span class="pm">${MOEDA}${p.moedas.toLocaleString('pt-BR')}</span>`);
  if (p.xp) out.push(`<span class="pm">+${p.xp} xp</span>`);
  if (p.carta) out.push(`<span class="pm" title="${R.CARTA[p.carta].nome}">${ICONE[p.carta]}</span>`);
  return out.join('');
}

/** O prêmio por extenso: "+30 moedas, +5 xp e a carta Chuva". */
export function premioTexto(p: R.Recompensa): string {
  const out: string[] = [];
  if (p.moedas) out.push(`+${p.moedas.toLocaleString('pt-BR')} moedas`);
  if (p.xp) out.push(`+${p.xp} xp`);
  if (p.carta) out.push(`a carta ${R.CARTA[p.carta].nome}`);
  return out.length > 1 ? `${out.slice(0, -1).join(', ')} e ${out[out.length - 1]}` : (out[0] ?? '');
}

const num = (n: number) => n.toLocaleString('pt-BR');

export class Objetivos {
  /** o que a etiqueta mostra agora (só redesenha quando muda) */
  private chave = '';

  constructor(private jogo: Jogo) {
    $('objetivo').onclick = () => this.tocar();
  }

  private tocar() {
    const s = this.jogo.save();
    const o = R.objetivoAtual(s);
    if (!o) {
      this.abrirTarefas();
      return;
    }
    const r = R.receberObjetivo(s, Date.now());
    if (!r.ok) {
      // ainda por fazer: a dica de como se faz
      som.clique();
      this.jogo.aviso(r.motivo, true);
      return;
    }
    som.nivel();
    track('objetivo_recebido', { objetivo: o.id });
    const prox = R.objetivoAtual(s);
    this.jogo.aviso(prox ? `${premioTexto(r.premio)}. Próximo: ${prox.txt.toLowerCase()}.` : `${premioTexto(r.premio)}. Guia completo! Agora tem tarefas novas todo dia.`, true);
    if (!prox) track('guia_completo');
    this.jogo.mudou();
    this.desenhar();
  }

  // ---------- tarefas do dia ----------

  private abrirTarefas() {
    som.clique();
    this.desenharTarefas();
    $('tarefas-dia').hidden = false;
    track('tarefas_abertas');
  }

  private desenharTarefas() {
    const s = this.jogo.save();
    const now = Date.now();
    const d = R.tarefasDeHoje(s, now);
    if (!d) return;
    this.desenharSequencia();
    const box = $('tarefas-lista');
    box.innerHTML = '';
    d.lista.forEach((t, k) => {
      const el = document.createElement('article');
      const feita = R.tarefaFeita(t);
      el.className = `tarefa${t.pago ? ' paga' : feita ? ' feita' : ''}`;
      el.innerHTML = `<span class="ico">${iconeTarefa(t, this.jogo.icones)}</span><div><b>${R.textoTarefa(t)}</b>
          <small class="como">${R.dicaTarefa(t, R.nivelDe(s.xp).nivel)}</small>
          <div class="barra larga"><i style="width:${(t.p / t.alvo) * 100}%"></i></div>
          <p class="paga-linha"><span>${num(t.p)} de ${num(t.alvo)}</span>${premioHtml({ moedas: t.moedas, xp: t.xp })}</p></div>
        ${t.pago ? '<p class="carimbo">Recebido</p>' : `<button class="botao pequeno" data-k="${k}" ${feita ? '' : 'disabled'}>Receber</button>`}`;
      box.appendChild(el);
    });
    const todas = d.lista.every((t) => t.pago);
    const bau = document.createElement('article');
    bau.className = `tarefa bau${d.bau ? ' paga' : todas ? ' feita' : ''}`;
    const premio = R.premioDoBau(s, d.dia);
    bau.innerHTML = `${BAU}<div><b>Baú do dia</b>
        <p class="paga-linha"><span>${d.bau ? 'Aberto' : 'Para quem recebe todas as tarefas'}</span>${premioHtml({ moedas: premio.moedas })}<span class="pm">+ uma carta</span></p></div>
      ${d.bau ? '<p class="carimbo">Aberto</p>' : `<button class="botao pequeno" data-bau ${todas ? '' : 'disabled'}>Abrir</button>`}`;
    box.appendChild(bau);
    for (const b of box.querySelectorAll<HTMLButtonElement>('button[data-k]')) b.onclick = () => this.receber(Number(b.dataset.k));
    const abrir = box.querySelector<HTMLButtonElement>('button[data-bau]');
    if (abrir) abrir.onclick = () => this.abrirBau();
    $('tarefas-rodape').textContent = `Jogada do dia: ${R.NOME_JOGADA[R.jogadaDoDia(s.sorte, R.chaveDoDia(now))].toLowerCase()} vale o dobro na braçada. Tarefas novas em ${R.fmtTempo(Math.ceil((meiaNoite(now) - now) / 1000))}.`;
  }

  /** Os dias seguidos: a semana de visitas em bolinhas (carta no 3º e no 7º) e o que vem amanhã. */
  private desenharSequencia() {
    const s = this.jogo.save();
    const box = $('sequencia');
    if (!s.seq) {
      box.innerHTML = '';
      return;
    }
    const n = s.seq.n;
    const passo = ((n - 1) % 7) + 1;
    const ini = n - passo;
    let html = '';
    for (let k = 1; k <= 7; k++) {
      const c = R.premioDaSequencia(ini + k).carta;
      html += `<span class="dia${k <= passo ? ' feito' : ''}${c ? ` carta ${c}` : ''}" title="${c ? `carta ${c}` : `${R.premioDaSequencia(ini + k).moedas} moedas`}">${k <= passo ? '' : ini + k}</span>`;
    }
    const prox = R.proximaCartaDaSequencia(n);
    const folga = R.folgaLivre(s, R.chaveDoDia(Date.now())) ? 'Faltar um dia por semana não quebra a sequência.' : 'A folga desta semana já foi usada.';
    html += `<p><b>${n}º dia seguido.</b> ${prox.dias === 1 ? `Amanhã tem carta ${prox.carta}.` : `Carta ${prox.carta} em ${prox.dias} dias.`} ${folga}</p>`;
    box.innerHTML = html;
  }

  private receber(k: number) {
    const s = this.jogo.save();
    const t = s.dia?.lista[k];
    const r = R.receberTarefa(s, k, Date.now());
    if (!r.ok) {
      som.erro();
      this.jogo.aviso(r.motivo);
      return;
    }
    som.comprar();
    track('tarefa_recebida', { tipo: t?.tipo ?? '' });
    this.jogo.aviso(`Tarefa feita: ${premioTexto(r.premio)}.`, true);
    this.jogo.mudou();
    this.desenharTarefas();
    this.desenhar();
  }

  private abrirBau() {
    const s = this.jogo.save();
    const r = R.abrirBau(s, Date.now());
    if (!r.ok) {
      som.erro();
      this.jogo.aviso(r.motivo);
      return;
    }
    som.nivel();
    track('bau_aberto', { carta: r.premio.carta ?? '' });
    this.jogo.aviso(`Baú aberto: ${premioTexto(r.premio)}.`, true);
    this.jogo.mudou();
    this.desenharTarefas();
    this.desenhar();
  }

  /** A etiqueta; chamada a cada meio segundo. */
  desenhar() {
    const s = this.jogo.save();
    const now = Date.now();
    const el = $('objetivo');
    const o = R.objetivoAtual(s);
    let html = '';
    let pronto = false;
    let calmo = false;
    let icone = o ? ALVO : BAU;
    if (o) {
      const p = R.progressoObjetivo(s);
      pronto = p >= o.alvo;
      html = pronto
        ? `<small>Objetivo cumprido</small><b>${o.txt}</b><span class="linha-premio">Toque para receber ${premioHtml(o.premio)}</span>`
        : `<small>Objetivo ${s.guia.k + 1} de ${R.OBJETIVOS.length}</small><b>${o.txt}</b>
           <span class="linha-premio"><span class="barra"><i style="width:${(p / o.alvo) * 100}%"></i></span>${o.alvo > 1 ? `<span>${num(p)}/${num(o.alvo)}</span>` : ''}${premioHtml(o.premio)}</span>`;
    } else {
      const d = R.tarefasDeHoje(s, now);
      if (d) {
        const receber = R.tarefasParaReceber(s);
        const pagas = d.lista.filter((t) => t.pago).length;
        // a mais perto de acabar (o que ficou pela metade puxa de volta)
        const prox = d.lista.filter((t) => !R.tarefaFeita(t)).sort((a, b) => b.p / b.alvo - a.p / a.alvo)[0];
        const quase = R.quaseLa(s, now);
        pronto = receber > 0;
        if (pronto) html = `<small>Tarefas do dia</small><b>${receber === 1 ? 'Prêmio para receber' : `${receber} prêmios para receber`}</b><span class="linha-premio">Toque para ver</span>`;
        else if (prox) {
          icone = `<span class="ico">${iconeTarefa(prox, this.jogo.icones)}</span>`;
          html = `<small>Tarefas do dia · ${pagas} de ${d.lista.length}</small><b>${R.textoTarefa(prox)}</b>${R.notaTarefa(prox) ? `<em>${R.notaTarefa(prox)}</em>` : ''}
            <span class="linha-premio"><span class="barra"><i style="width:${(prox.p / prox.alvo) * 100}%"></i></span><span>${num(prox.p)}/${num(prox.alvo)}</span></span>`;
        } else if (quase) {
          // tarefas feitas: mostra o que está quase lá (meta da estação, encomenda, estrela)
          calmo = true;
          html = `<small>Tarefas de hoje feitas · quase lá</small><b>${quase.txt}</b>
            <span class="linha-premio"><span class="barra"><i style="width:${(quase.p / quase.alvo) * 100}%"></i></span><span>${num(quase.p)}/${num(quase.alvo)}</span></span>`;
        } else {
          calmo = true;
          // de minuto em minuto, para a etiqueta não piscar
          html = `<small>Tarefas de hoje feitas</small><span class="linha-premio">Novas em ${R.fmtTempo(Math.ceil((meiaNoite(now) - now) / 60_000) * 60)}</span>`;
        }
        if (!$('tarefas-dia').hidden && d.dia !== this.diaNaJanela) this.desenharTarefas();
        this.diaNaJanela = d.dia;
      }
    }
    const chave = `${pronto}|${calmo}|${html}`;
    if (chave === this.chave) return;
    this.chave = chave;
    el.hidden = !html;
    el.classList.toggle('pronto', pronto);
    el.classList.toggle('calmo', calmo);
    el.innerHTML = `${icone}<span class="corpo">${html}</span>`;
  }
  private diaNaJanela = '';
}

/** A próxima meia-noite local (quando as tarefas trocam). */
function meiaNoite(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}
