// Servidor local (pnpm dev): só a API (/v1), na porta 8790; o Vite repassa /v1 para cá.
// Tudo em memória: reiniciar apaga as contas. Sem email: o código de login aparece no terminal (e, com
// DEV_LOGIN_CODES=1, também na resposta, para a tela já vir preenchida).
import { createServer, type IncomingMessage } from 'node:http';
import webpush from 'web-push';
import { createApi } from './api';
import { createApp } from './app';
import { carteiroWeb } from './carteiro';
import { consoleMailer } from './email';
import { MemoryStore } from './memory-store';

const PORT = Number(process.env.PORT) || 8790;
// avisos no celular: com VAPID_PUBLIC e VAPID_PRIVATE no ambiente, usa essas; sem elas, gera um par na hora (o push
// funciona de verdade no localhost; reiniciar troca o par, e a tela inscreve o navegador de novo)
const par = process.env.VAPID_PUBLIC ? { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE } : webpush.generateVAPIDKeys();
const carteiro = carteiroWeb(par.publicKey, par.privateKey);
const app = createApp({ store: new MemoryStore(), mailer: consoleMailer, devCodes: process.env.DEV_LOGIN_CODES === '1', carteiro });
const api = createApi(app);
// o cron da produção, aqui de 30 em 30 s
setInterval(() => void app.mandarAvisos().catch((e) => console.error(e)), 30_000);

async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return chunks.length ? Buffer.concat(chunks).toString('utf8') : null;
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  try {
    const out = await api.http({
      method: req.method ?? 'GET',
      path: url.pathname,
      headers: req.headers as Record<string, string | undefined>,
      query: Object.fromEntries(url.searchParams),
      body: await readBody(req),
    });
    res.writeHead(out.status, out.headers).end(out.body);
  } catch (e) {
    console.error(e);
    res.writeHead(500).end();
  }
}).listen(PORT, () => console.log(`API do Arado em http://localhost:${PORT}/v1`));
