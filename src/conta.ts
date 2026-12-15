// Conta (opcional): entrar com email e código, e o sítio guardado na nuvem para jogar em qualquer aparelho.
// Sem servidor (offline, dev só com o Vite), o jogo segue só no localStorage e a parte da conta some.
//
// Sincronização, o último a mexer vale:
// - ao entrar: fica o sítio mais adiantado entre o deste aparelho e o da conta (R.escolherAoEntrar);
// - a cada mudança, manda o sítio uns segundos depois (e na hora, quando a aba some);
// - quando a aba volta, puxa o da conta e troca se ele foi mexido depois (em outro aparelho).
import { track } from './analytics';
import { ApiError, api, textoDoErro } from './net';
import * as R from './rules';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const ESPERA = 4000;

export class Conta {
  /** O servidor respondeu. */
  online = false;
  email: string | null = null;
  private timer = 0;
  private pendente = false;

  constructor(
    private sitio: () => R.Save,
    private trocar: (s: R.Save, motivo: 'entrar' | 'outro-aparelho') => void,
  ) {
    this.ligarJanela();
    $('btn-entrar').onclick = () => this.abrir('ajustes');
    $('btn-abertura-entrar').onclick = () => this.abrir('abertura');
    $('btn-sair').onclick = async () => {
      await this.enviar();
      await api.sair();
      this.email = null;
      track('logout');
      this.desenhar();
    };
    addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.puxar();
    });
  }

  async init() {
    try {
      this.email = (await api.me()).user?.email ?? null;
      this.online = true;
      if (!this.email && api.logado) api.esquecer();
    } catch {
      this.online = false;
    }
    this.desenhar();
    if (this.email) await this.puxar();
    void this.buscarExpo();
  }

  /** O sítio mudou (chamado a cada salvar). */
  mudou() {
    if (!this.email) return;
    this.pendente = true;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.enviar(), ESPERA);
  }

  /** Manda agora o que estiver pendente. keepalive: a aba pode estar fechando. */
  async enviar(keepalive = false) {
    clearTimeout(this.timer);
    if (!this.email || !this.pendente) return;
    this.pendente = false;
    try {
      await api.guardarSitio(this.sitio(), keepalive);
      if (!keepalive) void this.buscarExpo();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'need-login') this.caiu();
      else this.pendente = true; // tenta de novo na próxima mudança
    }
  }

  private expo: { sem: number; pos: number; total: number; nota: number } | null = null;
  private expoEm = 0;
  /** Atualiza a posição no ranking da exposição (no máximo uma vez por minuto). */
  private async buscarExpo() {
    if (!this.email || !R.expoAberta(this.sitio()) || Date.now() - this.expoEm < 60_000) return;
    this.expoEm = Date.now();
    try {
      this.expo = (await api.expo()).expo;
    } catch {
      /* sem ranking agora; fica o de antes */
    }
  }
  /** A linha do ranking da exposição para o caderno. */
  expoRanking(): string | null {
    const s = this.sitio();
    if (!this.online) return null;
    if (!this.email) return 'Entre na conta para o seu recorde entrar no ranking dos sítios. A fita paga quando a semana vira.';
    const e = this.expo;
    if (!e || e.sem !== s.expo?.sem || !e.pos) return 'Seu recorde entra no ranking dos sítios. A fita paga quando a semana vira.';
    const vezes = e.nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    return `Ranking dos sítios: ${e.pos}º de ${e.total} (${vezes} vezes o peso comum). A fita paga quando a semana vira.`;
  }

  /** Puxa o sítio da conta; troca se ele foi mexido depois do deste aparelho. */
  private async puxar() {
    if (!this.email || this.pendente) return;
    try {
      const { save } = await api.pegarSitio();
      if (save && !this.pendente && save.visto > this.sitio().visto) this.trocar(save, 'outro-aparelho');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'need-login') this.caiu();
    }
  }

  /** A sessão venceu ou saiu em outro lugar. */
  private caiu() {
    api.esquecer();
    this.email = null;
    this.desenhar();
  }

  private desenhar() {
    $('conta').hidden = !this.online;
    $('conta-fora').hidden = !!this.email;
    $('conta-dentro').hidden = !this.email;
    $('conta-email').textContent = this.email ?? '';
    $('btn-abertura-entrar').hidden = !this.online || !!this.email;
  }

  // ---------- janela de entrar ----------

  private origem = 'ajustes';

  abrir(origem: 'ajustes' | 'abertura') {
    this.origem = origem;
    track('login_aberto', { origem });
    $('ajustes').hidden = true;
    this.passo('email');
    $('entrar').hidden = false;
  }

  private passo(qual: 'email' | 'codigo') {
    $('entrar-email').hidden = qual !== 'email';
    $('entrar-codigo').hidden = qual !== 'codigo';
    $('entrar-erro').hidden = true;
    const input = $(`entrar-${qual}`).querySelector('input');
    setTimeout(() => input?.focus(), 30);
  }

  private erro(code: string) {
    $('entrar-erro').textContent = textoDoErro(code);
    $('entrar-erro').hidden = false;
  }

  private ligarJanela() {
    let email = '';
    const formEmail = $<HTMLFormElement>('entrar-email');
    const formCodigo = $<HTMLFormElement>('entrar-codigo');
    const campo = (f: HTMLFormElement, nome: string) => f.elements.namedItem(nome) as HTMLInputElement;
    const enviar = (form: HTMLFormElement, fn: () => Promise<void>) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const b = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
        b.disabled = true;
        try {
          await fn();
        } catch (err) {
          this.erro(err instanceof ApiError ? err.code : 'error');
        } finally {
          b.disabled = false;
        }
      });
    };
    enviar(formEmail, async () => {
      email = campo(formEmail, 'email').value.trim();
      const r = await api.mandarCodigo(email);
      track('codigo_enviado');
      $('entrar-para').textContent = email;
      campo(formCodigo, 'code').value = r.devCode ?? '';
      this.passo('codigo');
    });
    enviar(formCodigo, async () => {
      const r = await api.entrar(email, campo(formCodigo, 'code').value);
      this.email = r.user.email;
      const fica = R.escolherAoEntrar(this.sitio(), r.save);
      if (fica === 'nuvem') this.trocar(r.save!, 'entrar');
      else {
        this.pendente = true;
        await this.enviar();
      }
      track('login_concluido', { origem: this.origem, sitio: fica });
      $('entrar').hidden = true;
      this.desenhar();
    });
    $('entrar-voltar').onclick = () => this.passo('email');
    // o código só tem números: cola "483 920" ou "483-920" sem sujeira
    campo(formCodigo, 'code').addEventListener('input', (e) => {
      const i = e.target as HTMLInputElement;
      i.value = i.value.replace(/\D/g, '').slice(0, 6);
    });
  }
}
