// Conversa com a API (server/api.ts). No dev o Vite repassa /v1 para o servidor local; em produção o endereço vem de
// VITE_API_URL. A sessão fica no navegador (localStorage).
import type { Save } from './rules';

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');
const KEY = 'arado:sessao';

export interface Perfil {
  email: string;
}

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function sessao(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function setSessao(s: string | null) {
  try {
    if (s) localStorage.setItem(KEY, s);
    else localStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento: a sessão dura até fechar a aba */
  }
}

async function call<T>(method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown, keepalive = false): Promise<T> {
  const s = sessao();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(s ? { authorization: `Bearer ${s}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      keepalive,
    });
  } catch {
    throw new ApiError('offline');
  }
  if (!(res.headers.get('content-type') ?? '').includes('application/json')) throw new ApiError('offline');
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error ?? 'error');
  return data as T;
}

export const api = {
  get logado() {
    return !!sessao();
  },
  me: () => call<{ user: Perfil | null }>('GET', '/v1/me'),
  mandarCodigo: (email: string) => call<{ ok: true; devCode?: string }>('POST', '/v1/login/code', { email }),
  async entrar(email: string, code: string) {
    const r = await call<{ session: string; user: Perfil; save: Save | null }>('POST', '/v1/login', { email, code });
    setSessao(r.session);
    return r;
  },
  async sair() {
    await call('POST', '/v1/logout').catch(() => {});
    setSessao(null);
  },
  pegarSitio: () => call<{ save: Save | null }>('GET', '/v1/save'),
  /** keepalive: o envio termina mesmo se a aba fechar (até 64 KB; um sítio tem uns 2). */
  guardarSitio: (save: Save, keepalive = false) => call<{ ok: true }>('PUT', '/v1/save', { save }, keepalive),
  esquecer: () => setSessao(null),
  /** onde o sítio está no ranking da exposição da semana */
  expo: () => call<{ expo: { sem: number; pos: number; total: number; nota: number; melhor: number } | null }>('GET', '/v1/expo'),
  /** a chave pública do push (null: o servidor não tem push) */
  chavePush: () => call<{ chave: string | null }>('GET', '/v1/push'),
  /** marca o aviso deste navegador (aviso null: nenhum) */
  marcarAviso: (sub: PushSubscriptionJSON, aviso: { quando: number; titulo: string; corpo: string } | null, keepalive = false) => call<{ ok: true }>('PUT', '/v1/push', { sub, aviso }, keepalive),
  desligarAviso: (sub: PushSubscriptionJSON) => call<{ ok: true }>('POST', '/v1/push/sair', { sub }),
};

/** Mensagem para a pessoa a partir do código de erro da API. */
export function textoDoErro(code: string): string {
  return (
    {
      offline: 'Sem conexão com o servidor. Tente de novo daqui a pouco.',
      'bad-email': 'Esse email não parece certo.',
      'wait-to-resend': 'Espere uns segundos antes de pedir outro código.',
      'email-failed': 'Não deu para mandar o email agora. Tente de novo.',
      'code-expired': 'O código venceu. Peça outro.',
      'too-many-attempts': 'Muitas tentativas. Peça outro código.',
      'bad-code': 'Código errado.',
      'need-login': 'Entre de novo.',
    } as Record<string, string>
  )[code] ?? 'Algo deu errado. Tente de novo.';
}
