// Avisos no celular (web push, 2026-12-15: o gatilho de fora do jogo). O navegador se inscreve (public/sw.js) e,
// cada vez que a pessoa sai do jogo, marca no servidor a hora em que a roça fica pronta (R.avisoDaRoca: fora da
// madrugada, só o que demora). O servidor manda nessa hora (server/app.ts). Sem conta: a inscrição é do navegador.
// No iPhone o push só existe com o arado na Tela de Início (estado 'iphone').
import { track } from './analytics';
import { api } from './net';
import * as R from './rules';

const LIGADO = 'arado:aviso';
const ULTIMO = 'arado:aviso-ultimo';
const NAO = 'arado:aviso-nao';
/** Depois de um "agora não", o convite volta só depois disso (ms). */
const ESPERA_NAO = 3 * 24 * 3600_000;

export type EstadoAviso = 'ligado' | 'pode' | 'negado' | 'iphone' | 'sem';

let chave: string | null = null;

const ler = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const gravar = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};

const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function bytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(s.length));
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const mesmaChave = (a: ArrayBuffer | null, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

export const avisos = {
  /** Pergunta ao servidor se tem push (a chave pública). */
  async iniciar() {
    try {
      chave = (await api.chavePush()).chave;
    } catch {
      chave = null;
    }
  },

  estado(): EstadoAviso {
    if (!chave) return 'sem';
    if (!temPush()) return ios() && !instalado() ? 'iphone' : 'sem';
    if (Notification.permission === 'denied') return 'negado';
    if (Notification.permission === 'granted' && ler(LIGADO)) return 'ligado';
    return 'pode';
  },

  /** Vale convidar agora? (dá para ligar e não disse "agora não" há pouco) */
  convidar(): boolean {
    const e = this.estado();
    return (e === 'pode' || e === 'iphone') && Date.now() - Number(ler(NAO) ?? 0) > ESPERA_NAO;
  },
  agoraNao() {
    gravar(NAO, String(Date.now()));
    track('aviso_agora_nao');
  },

  /** Pede a permissão e inscreve o navegador. false: a pessoa não deixou (ou não deu). */
  async ligar(): Promise<boolean> {
    if (!chave || !temPush()) return false;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      if ((await Notification.requestPermission()) !== 'granted') {
        track('aviso_negado');
        return false;
      }
      const k = bytes(chave);
      let sub = await reg.pushManager.getSubscription();
      // inscrito com outra chave (o servidor trocou): inscreve de novo
      if (sub && !mesmaChave(sub.options.applicationServerKey, k)) {
        await sub.unsubscribe();
        sub = null;
      }
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
      gravar(LIGADO, '1');
      gravar(ULTIMO, null);
      track('aviso_ligado');
      return true;
    } catch (e) {
      console.warn('push', e);
      return false;
    }
  },

  async desligar() {
    gravar(LIGADO, null);
    gravar(ULTIMO, null);
    track('aviso_desligado');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (!sub) return;
      await api.desligarAviso(sub.toJSON()).catch(() => {});
      await sub.unsubscribe();
    } catch {}
  },

  /** Marca no servidor o aviso da roça como ela está agora (só manda se mudou). keepalive: a aba pode estar fechando. */
  async marcar(s: R.Save, keepalive = false) {
    if (this.estado() !== 'ligado') return;
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (!sub) {
        gravar(LIGADO, null);
        return;
      }
      const aviso = R.avisoDaRoca(s, Date.now());
      // de minuto em minuto: o relógio anda, mas o aviso é o mesmo
      const k = JSON.stringify([sub.endpoint, aviso ? Math.round(aviso.quando / 60_000) : null, aviso?.titulo, aviso?.corpo]);
      if (k === ler(ULTIMO)) return;
      await api.marcarAviso(sub.toJSON(), aviso, keepalive);
      gravar(ULTIMO, k);
    } catch {}
  },
};
