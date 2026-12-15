// API HTTP do site (/v1), igual no Node local e na Lambda. O navegador manda a sessão em "Authorization: Bearer as_...".
//
//   GET  /v1/me                       → { user: { email } | null }
//   POST /v1/login/code  {email}      → { ok, devCode? }          manda o código por email
//   POST /v1/login       {email,code} → { session, user, save }   save: o sítio guardado na conta (ou null)
//   POST /v1/logout
//   GET  /v1/save                     → { save }                  o sítio guardado (ou null)
//   PUT  /v1/save        {save}       → { ok }                    guarda o sítio (e o recorde da exposição no ranking)
//   GET  /v1/expo                     → { expo }                  { sem, pos, total, nota, melhor } ou null
//   GET  /v1/push                     → { chave }                 a chave pública (VAPID) do push, ou null (desligado)
//   PUT  /v1/push        {sub,aviso}  → { ok }                    marca o aviso deste navegador (aviso null: nenhum)
//   POST /v1/push/sair   {sub}        → { ok }                    desliga os avisos deste navegador
import type { App } from './app';

export interface HttpIn {
  method: string;
  path: string;
  headers: Record<string, string | undefined>;
  query: Record<string, string | undefined>;
  body: string | null;
}
export interface HttpOut {
  status: number;
  headers: Record<string, string>;
  body: string;
}

/** O site (arado.cc) chama a API em outro domínio (api.arado.cc): precisa de CORS. Quem responde é a Lambda, não o
 * API Gateway (ver sst.config.ts). */
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-max-age': '86400',
};

const json = (status: number, data: unknown): HttpOut => ({
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' },
  body: JSON.stringify(data),
});

const STATUS: Record<string, number> = {
  'need-login': 401,
  'wait-to-resend': 429,
  'too-many-attempts': 429,
  'email-failed': 502,
  'too-big': 413,
  'no-push': 404,
};
const fail = (error: string) => json(STATUS[error] ?? 400, { error });

export function createApi(app: App) {
  async function http(req: HttpIn): Promise<HttpOut> {
    // preflight do navegador: a rota $default do API Gateway manda o OPTIONS para cá também, e ele precisa de 2xx
    if (req.method === 'OPTIONS') return { status: 204, headers: CORS, body: '' };
    if (req.body && req.body.length > 64_000) return fail('too-big');
    let body: Record<string, unknown> = {};
    if (req.body) {
      try {
        body = JSON.parse(req.body);
      } catch {
        return fail('bad-json');
      }
    }
    const auth = req.headers.authorization ?? req.headers.Authorization ?? '';
    const session = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    const user = await app.userOfSession(session);
    const { method, path } = req;

    if (method === 'GET' && path === '/v1/me') return json(200, { user: user ? app.profile(user) : null });
    if (method === 'POST' && path === '/v1/login/code') {
      const r = await app.sendCode(body.email);
      return 'error' in r ? fail(r.error) : json(200, { ok: true, devCode: r.devCode });
    }
    if (method === 'POST' && path === '/v1/login') {
      const r = await app.login(body.email, body.code);
      return 'error' in r ? fail(r.error) : json(200, { session: r.session, user: app.profile(r.user), save: await app.getSave(r.user) });
    }
    if (method === 'POST' && path === '/v1/logout') {
      await app.logout(session);
      return json(200, { ok: true });
    }
    if (path === '/v1/save' && (method === 'GET' || method === 'PUT')) {
      if (!user) return fail('need-login');
      if (method === 'GET') return json(200, { save: await app.getSave(user) });
      const r = await app.putSave(user, body.save);
      return 'error' in r ? fail(r.error) : json(200, r);
    }
    if (method === 'GET' && path === '/v1/expo') {
      if (!user) return fail('need-login');
      return json(200, { expo: await app.getExpo(user) });
    }
    if (method === 'GET' && path === '/v1/push') return json(200, { chave: app.chavePush() });
    if (method === 'PUT' && path === '/v1/push') {
      const r = await app.marcarAviso(body.sub, body.aviso);
      return 'error' in r ? fail(r.error) : json(200, r);
    }
    if (method === 'POST' && path === '/v1/push/sair') {
      await app.desligarAviso(body.sub);
      return json(200, { ok: true });
    }
    return json(404, { error: 'not-found' });
  }
  return { http };
}
