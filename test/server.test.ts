import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../server/api.ts';
import { createApp, type Mailer } from '../server/app.ts';
import { MemoryStore } from '../server/memory-store.ts';
import * as R from '../src/rules.ts';

function setup() {
  let t = 1_000_000;
  const sent: { email: string; code: string }[] = [];
  const mailer: Mailer = { sendLoginCode: async (email, code) => void sent.push({ email, code }) };
  let signups = 0;
  const app = createApp({ store: new MemoryStore(), mailer, now: () => t, onSignup: async () => void signups++ });
  const api = createApi(app);
  const call = async (method: string, path: string, body?: unknown, session?: string) => {
    const r = await api.http({ method, path, query: {}, headers: session ? { authorization: `Bearer ${session}` } : {}, body: body ? JSON.stringify(body) : null });
    return { status: r.status, data: JSON.parse(r.body || 'null') };
  };
  return { call, sent, signups: () => signups, passar: (ms: number) => (t += ms) };
}

async function entrar(s: ReturnType<typeof setup>, email = 'Ana@Exemplo.com') {
  assert.equal((await s.call('POST', '/v1/login/code', { email })).status, 200);
  const r = await s.call('POST', '/v1/login', { email, code: s.sent.at(-1)!.code });
  assert.equal(r.status, 200);
  return r.data as { session: string; user: { email: string }; save: R.Save | null };
}

test('login por código: cria a conta uma vez e abre sessão', async () => {
  const s = setup();
  const a = await entrar(s);
  assert.equal(a.user.email, 'ana@exemplo.com');
  assert.equal(a.save, null);
  assert.equal((await s.call('GET', '/v1/me', undefined, a.session)).data.user.email, 'ana@exemplo.com');
  s.passar(60_000);
  await entrar(s, 'ana@exemplo.com');
  assert.equal(s.signups(), 1);
  await s.call('POST', '/v1/logout', undefined, a.session);
  assert.equal((await s.call('GET', '/v1/me', undefined, a.session)).data.user, null);
});

test('código errado, vencido, reenvio cedo e tentativas demais', async () => {
  const s = setup();
  assert.equal((await s.call('POST', '/v1/login/code', { email: 'nada' })).data.error, 'bad-email');
  await s.call('POST', '/v1/login/code', { email: 'b@x.com' });
  assert.equal((await s.call('POST', '/v1/login/code', { email: 'b@x.com' })).data.error, 'wait-to-resend');
  const bom = s.sent.at(-1)!.code;
  const errado = bom === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await s.call('POST', '/v1/login', { email: 'b@x.com', code: errado })).data.error, 'bad-code');
  assert.equal((await s.call('POST', '/v1/login', { email: 'b@x.com', code: bom })).data.error, 'too-many-attempts');
  s.passar(11 * 60_000);
  assert.equal((await s.call('POST', '/v1/login', { email: 'b@x.com', code: bom })).data.error, 'code-expired');
});

test('o sítio fica guardado na conta', async () => {
  const s = setup();
  const a = await entrar(s);
  assert.equal((await s.call('GET', '/v1/save')).status, 401);
  const sitio = R.novoSitio(5);
  R.arar(sitio, R.INICIAIS[0]);
  assert.equal((await s.call('PUT', '/v1/save', { save: sitio }, a.session)).status, 200);
  assert.deepEqual((await s.call('GET', '/v1/save', undefined, a.session)).data.save, sitio);
  assert.equal((await s.call('PUT', '/v1/save', { save: { v: 1, plots: [] } }, a.session)).data.error, 'bad-save');
  // no outro aparelho, o login já traz o sítio
  s.passar(60_000);
  assert.deepEqual((await entrar(s)).save, sitio);
});

test('exposição: o recorde entra no ranking da semana e só sobe', async () => {
  const s = setup();
  const sem = R.semanaDe(1_000_000);
  const a = await entrar(s, 'a@x.com');
  s.passar(60_000);
  const b = await entrar(s, 'b@x.com');
  const sitio = (kg: number) => ({ ...R.novoSitio(5), expo: { sem, crop: 'abobora' as R.CropId, kg } });
  assert.equal((await s.call('GET', '/v1/expo')).status, 401);
  await s.call('PUT', '/v1/save', { save: sitio(16) }, a.session);
  await s.call('PUT', '/v1/save', { save: sitio(24) }, b.session);
  let e = (await s.call('GET', '/v1/expo', undefined, a.session)).data.expo;
  assert.deepEqual(e, { sem, pos: 2, total: 2, nota: 2, melhor: 3 });
  // recorde menor não desce a nota
  await s.call('PUT', '/v1/save', { save: sitio(8) }, b.session);
  await s.call('PUT', '/v1/save', { save: sitio(40) }, a.session);
  e = (await s.call('GET', '/v1/expo', undefined, a.session)).data.expo;
  assert.equal(e.pos, 1);
  assert.equal((await s.call('GET', '/v1/expo', undefined, b.session)).data.expo.nota, 3);
});

test('avisos no celular: marca, troca, manda na hora certa e esquece a inscrição morta', async () => {
  let t = 1_000_000;
  const saiu: { endpoint: string; titulo: string }[] = [];
  const mortos = new Set<string>();
  const app = createApp({
    store: new MemoryStore(),
    mailer: { sendLoginCode: async () => {} },
    now: () => t,
    carteiro: {
      chave: 'chave-publica',
      mandar: async (sub, aviso) => {
        if (mortos.has(sub.endpoint)) return false;
        saiu.push({ endpoint: sub.endpoint, titulo: aviso.titulo });
        return true;
      },
    },
  });
  const api = createApi(app);
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await api.http({ method, path, query: {}, headers: {}, body: body ? JSON.stringify(body) : null });
    return { status: r.status, data: JSON.parse(r.body || 'null') };
  };
  const sub = (n: number) => ({ endpoint: `https://push.exemplo/${n}`, keys: { p256dh: 'p', auth: 'a' } });
  const MIN = 60_000;
  assert.equal((await call('GET', '/v1/push')).data.chave, 'chave-publica');
  assert.equal((await call('PUT', '/v1/push', { sub: { endpoint: 'http://x' }, aviso: null })).data.error, 'bad-push');
  assert.equal((await call('PUT', '/v1/push', { sub: sub(1), aviso: { quando: t + 4 * 24 * 60 * MIN, titulo: 'x', corpo: 'y' } })).data.error, 'bad-push');
  // marca para daqui a 30 min e troca para 60: só o segundo sai, uma vez
  await call('PUT', '/v1/push', { sub: sub(1), aviso: { quando: t + 30 * MIN, titulo: 'primeiro', corpo: '' } });
  await call('PUT', '/v1/push', { sub: sub(1), aviso: { quando: t + 60 * MIN, titulo: 'segundo', corpo: '' } });
  await call('PUT', '/v1/push', { sub: sub(2), aviso: { quando: t + 40 * MIN, titulo: 'outro', corpo: '' } });
  t += 35 * MIN;
  assert.equal(await app.mandarAvisos(), 0);
  t += 10 * MIN;
  assert.equal(await app.mandarAvisos(), 1);
  t += 20 * MIN;
  assert.equal(await app.mandarAvisos(), 1);
  assert.equal(await app.mandarAvisos(), 0);
  assert.deepEqual(saiu.map((x) => x.titulo), ['outro', 'segundo']);
  // inscrição morta: some; desligar também
  mortos.add(sub(2).endpoint);
  await call('PUT', '/v1/push', { sub: sub(2), aviso: { quando: t + 30 * MIN, titulo: 'nunca', corpo: '' } });
  await call('PUT', '/v1/push', { sub: sub(1), aviso: { quando: t + 30 * MIN, titulo: 'desligado', corpo: '' } });
  await call('POST', '/v1/push/sair', { sub: sub(1) });
  t += 31 * MIN;
  assert.equal(await app.mandarAvisos(), 0);
  assert.equal(saiu.length, 2);
});

test('sem as chaves do push, a API diz que não tem', async () => {
  const s = setup();
  assert.equal((await s.call('GET', '/v1/push')).data.chave, null);
  assert.equal((await s.call('PUT', '/v1/push', { sub: { endpoint: 'https://x', keys: { p256dh: 'p', auth: 'a' } }, aviso: null })).status, 404);
});
