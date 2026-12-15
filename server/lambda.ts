// Lambda da API (API Gateway HTTP API → aqui): a mesma API do servidor local, com DynamoDB, SES e o Pegada.
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { Resource } from 'sst';
import { track } from './analytics';
import { createApi } from './api';
import { createApp } from './app';
import { carteiroWeb } from './carteiro';
import { DynamoStore } from './dynamo-store';
import { consoleMailer, sesMailer } from './email';

const env = Resource as unknown as { Table: { name: string } };
/** Quem fez o pedido de agora (a Lambda atende um pedido por vez). */
let visitor: { ip?: string; userAgent?: string } = {};
const app = createApp({
  store: new DynamoStore(env.Table.name),
  mailer: process.env.MAIL_FROM ? sesMailer(process.env.MAIL_FROM) : consoleMailer,
  carteiro: carteiroWeb(process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE),
  onSignup: () => track('conta_criada', {}, visitor),
});
const api = createApi(app);

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  visitor = { ip: event.requestContext.http.sourceIp, userAgent: event.requestContext.http.userAgent };
  const body = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body) : null;
  const out = await api.http({
    method: event.requestContext.http.method,
    path: event.rawPath,
    headers: { ...event.headers } as Record<string, string | undefined>,
    query: (event.queryStringParameters ?? {}) as Record<string, string | undefined>,
    body,
  });
  return { statusCode: out.status, headers: out.headers, body: out.body };
}
