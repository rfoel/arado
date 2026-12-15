// Cron dos avisos no celular (sst.config.ts, de 5 em 5 min): manda os que venceram. Layout das chaves em server/app.ts.
import { Resource } from 'sst';
import { createApp } from './app';
import { carteiroWeb } from './carteiro';
import { DynamoStore } from './dynamo-store';
import { consoleMailer } from './email';

const env = Resource as unknown as { Table: { name: string } };
const app = createApp({
  store: new DynamoStore(env.Table.name),
  mailer: consoleMailer,
  carteiro: carteiroWeb(process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE),
});

export async function handler() {
  const n = await app.mandarAvisos();
  if (n) console.log(`${n} avisos mandados`);
  return { n };
}
