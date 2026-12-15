// Base do servidor, igual no Node local (server/index.ts) e na Lambda (server/lambda.ts): contas (login por código no
// email), sessões e o sítio de cada conta guardado na nuvem. Mesmo desenho do Gatobu (../gatobu/server/app.ts).
//
// Tudo num armazenamento chave/valor no formato da tabela do DynamoDB (single-table, pk/sk):
//   usuário     USER#<id>              USER     email, createdAt
//   email       EMAIL#<email>          EMAIL    userId (um usuário por email)
//   login       LOGIN#<email>          LOGIN    codeHash, attempts, sentAt, expiresAt (código de 10 min)
//   sessão      SESSION#<hash>         SESSION  userId, expiresAt (o token em si fica só no navegador)
//   sítio       SAVE#<userId>          SAVE     data (o Save de src/rules.ts em JSON), updatedAt
//   exposição   EXPO#<semana>          EXPO     notas: { userId: quantas vezes o peso comum } (o ranking da semana;
//                                               um item só por semana, cabe uns milhares de sítios)
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { PESO_KG, type Save, semanaDe, validar } from '../src/rules';

export interface Item {
  pk: string;
  sk: string;
  [field: string]: unknown;
}

/** Condição de escrita: o item não existe ou existe. */
export type Cond = { absent: true } | { exists: true };

export interface Store {
  get(pk: string, sk: string): Promise<Item | null>;
  /** false = a condição não bateu (nada foi gravado). */
  put(item: Item, cond?: Cond): Promise<boolean>;
  remove(pk: string, sk: string): Promise<void>;
  /** Soma num campo número. */
  add(pk: string, sk: string, field: string, n: number): Promise<void>;
}

export interface Mailer {
  sendLoginCode(email: string, code: string): Promise<void>;
}

export interface Backend {
  store: Store;
  mailer: Mailer;
  /** Só no servidor local de desenvolvimento: devolve o código de login na resposta. */
  devCodes?: boolean;
  /** Avisa de uma conta nova (analytics, server/analytics.ts). */
  onSignup?: () => Promise<void>;
  now?: () => number;
}

export type ErrorCode = 'bad-email' | 'wait-to-resend' | 'email-failed' | 'code-expired' | 'too-many-attempts' | 'bad-code' | 'need-login' | 'bad-save';

const K = {
  user: (id: string) => ({ pk: `USER#${id}`, sk: 'USER' }),
  email: (email: string) => ({ pk: `EMAIL#${email}`, sk: 'EMAIL' }),
  login: (email: string) => ({ pk: `LOGIN#${email}`, sk: 'LOGIN' }),
  session: (hash: string) => ({ pk: `SESSION#${hash}`, sk: 'SESSION' }),
  save: (userId: string) => ({ pk: `SAVE#${userId}`, sk: 'SAVE' }),
  expo: (sem: number) => ({ pk: `EXPO#${sem}`, sk: 'EXPO' }),
};

/** Nota da exposição: o recorde em vezes o peso comum da cultura (cada sítio tem a sua cultura na semana). */
export const notaExpo = (s: Save) => (s.expo && s.expo.kg > 0 ? Math.min(12, Math.round((s.expo.kg / PESO_KG[s.expo.crop]) * 100) / 100) : 0);

/** Sessão do navegador: "as_" + 32 bytes. */
export const SESSION_RE = /^as_[\w-]{43}$/;

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
export const CODE_TTL = 10 * MIN;
export const RESEND_AFTER = 30_000;
export const MAX_ATTEMPTS = 5;
const SESSION_TTL = 365 * DAY;
/** Um save tem uns 2 KB; isso é folga de sobra. */
export const MAX_SAVE_BYTES = 32_000;

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
/** expiresAt em segundos (é o que o TTL do DynamoDB usa). */
const ttl = (now: number, ms: number) => Math.floor((now + ms) / 1000);
const expired = (item: Item | null, now: number) => !item || (typeof item.expiresAt === 'number' && item.expiresAt * 1000 < now);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normEmail = (e: unknown) =>
  String(e ?? '')
    .trim()
    .toLowerCase();

export interface User extends Item {
  id: string;
  email: string;
  createdAt: number;
}

export function createApp(b: Backend) {
  const { store } = b;
  const now = b.now ?? Date.now;

  async function getUser(id: string) {
    return (await store.get(K.user(id).pk, 'USER')) as User | null;
  }

  async function userOfSession(session: unknown): Promise<User | null> {
    if (typeof session !== 'string' || !SESSION_RE.test(session)) return null;
    const s = await store.get(K.session(sha256(session)).pk, 'SESSION');
    if (expired(s, now())) return null;
    return getUser(s!.userId as string);
  }

  async function sendCode(rawEmail: unknown): Promise<{ email: string; devCode?: string } | { error: ErrorCode }> {
    const email = normEmail(rawEmail);
    if (!EMAIL_RE.test(email) || email.length > 254) return { error: 'bad-email' };
    const key = K.login(email);
    const prev = await store.get(key.pk, key.sk);
    if (!expired(prev, now()) && now() - (prev!.sentAt as number) < RESEND_AFTER) return { error: 'wait-to-resend' };
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await store.put({ ...key, codeHash: sha256(`${email}:${code}`), attempts: 0, sentAt: now(), expiresAt: ttl(now(), CODE_TTL) });
    try {
      await b.mailer.sendLoginCode(email, code);
    } catch (e) {
      console.error('falha ao mandar email', e);
      await store.remove(key.pk, key.sk);
      return { error: 'email-failed' };
    }
    return { email, devCode: b.devCodes ? code : undefined };
  }

  /** Confere o código, cria a conta se for a primeira vez e abre uma sessão. */
  async function login(rawEmail: unknown, rawCode: unknown): Promise<{ session: string; user: User; created: boolean } | { error: ErrorCode }> {
    const email = normEmail(rawEmail);
    const code = String(rawCode ?? '').replace(/\D/g, '');
    const key = K.login(email);
    const item = await store.get(key.pk, key.sk);
    if (expired(item, now())) return { error: 'code-expired' };
    if ((item!.attempts as number) >= MAX_ATTEMPTS) return { error: 'too-many-attempts' };
    if (item!.codeHash !== sha256(`${email}:${code}`)) {
      await store.add(key.pk, key.sk, 'attempts', 1);
      return { error: 'bad-code' };
    }
    await store.remove(key.pk, key.sk);
    let user: User | null = null;
    let created = false;
    const link = await store.get(K.email(email).pk, 'EMAIL');
    if (link) user = await getUser(link.userId as string);
    if (!user) {
      const id = randomUUID();
      if (await store.put({ ...K.email(email), userId: id }, { absent: true })) {
        user = { ...K.user(id), id, email, createdAt: now() };
        await store.put(user);
        created = true;
        await b.onSignup?.();
      } else {
        // outro login com o mesmo email criou a conta no meio tempo
        user = await getUser((await store.get(K.email(email).pk, 'EMAIL'))!.userId as string);
      }
    }
    const session = `as_${randomBytes(32).toString('base64url')}`;
    await store.put({ ...K.session(sha256(session)), userId: user!.id, expiresAt: ttl(now(), SESSION_TTL) });
    return { session, user: user!, created };
  }

  async function logout(session: unknown) {
    if (typeof session === 'string' && SESSION_RE.test(session)) await store.remove(K.session(sha256(session)).pk, 'SESSION');
  }

  /** O sítio guardado da conta (null se ainda não tem). */
  async function getSave(user: User): Promise<Save | null> {
    const it = await store.get(K.save(user.id).pk, 'SAVE');
    if (!it) return null;
    try {
      return validar(JSON.parse(it.data as string));
    } catch {
      return null;
    }
  }

  /** Guarda o sítio (o último a mandar vale; o navegador decide o que mandar, ver src/conta.ts). */
  async function putSave(user: User, raw: unknown): Promise<{ ok: true } | { error: ErrorCode }> {
    const save = validar(structuredClone(raw));
    if (!save) return { error: 'bad-save' };
    const data = JSON.stringify(save);
    if (data.length > MAX_SAVE_BYTES) return { error: 'bad-save' };
    await store.put({ ...K.save(user.id), data, updatedAt: now() });
    await notarExpo(user, save);
    return { ok: true };
  }

  /** Põe o recorde da exposição no ranking da semana (só sobe; semana do fuso de quem joga: aceita a vizinha). */
  async function notarExpo(user: User, save: Save) {
    const nota = notaExpo(save);
    if (!nota || Math.abs(save.expo!.sem - semanaDe(now())) > 1) return;
    const key = K.expo(save.expo!.sem);
    const it = await store.get(key.pk, key.sk);
    const notas = { ...((it?.notas as Record<string, number> | undefined) ?? {}) };
    if ((notas[user.id] ?? 0) >= nota) return;
    notas[user.id] = nota;
    await store.put({ ...key, notas, expiresAt: ttl(now(), 60 * DAY) });
  }

  /** Onde o sítio está no ranking da exposição da semana dele. */
  async function getExpo(user: User): Promise<{ sem: number; pos: number; total: number; nota: number; melhor: number } | null> {
    const save = await getSave(user);
    if (!save?.expo) return null;
    const it = await store.get(K.expo(save.expo.sem).pk, 'EXPO');
    const notas = Object.values((it?.notas as Record<string, number> | undefined) ?? {});
    const nota = ((it?.notas as Record<string, number> | undefined) ?? {})[user.id] ?? 0;
    if (!nota) return { sem: save.expo.sem, pos: 0, total: notas.length, nota: 0, melhor: Math.max(0, ...notas) };
    return { sem: save.expo.sem, pos: 1 + notas.filter((x) => x > nota).length, total: notas.length, nota, melhor: Math.max(...notas) };
  }

  /** O que o site mostra da conta. */
  const profile = (user: User) => ({ email: user.email });

  return { userOfSession, sendCode, login, logout, getSave, putSave, getExpo, profile };
}

export type App = ReturnType<typeof createApp>;
