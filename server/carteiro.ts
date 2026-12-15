// Quem entrega o aviso no celular: web-push com as chaves VAPID (secrets VapidPublic e VapidPrivate do
// sst.config.ts; no dev, VAPID_PUBLIC e VAPID_PRIVATE no ambiente). Sem as chaves, o push fica desligado.
import webpush from 'web-push';
import type { Aviso, Carteiro, Inscricao } from './app';

const vazio = (x: string | undefined) => !x || x === 'unset';

export function carteiroWeb(pub: string | undefined, priv: string | undefined, contato = 'https://arado.cc'): Carteiro | undefined {
  if (vazio(pub) || vazio(priv)) return undefined;
  return {
    chave: pub!,
    async mandar(sub: Inscricao, aviso: Aviso) {
      try {
        // TTL: se o celular estiver desligado, o aviso espera até 6 horas
        await webpush.sendNotification(sub, JSON.stringify(aviso), { TTL: 6 * 3600, vapidDetails: { subject: contato, publicKey: pub!, privateKey: priv! } });
        return true;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // 404 e 410: a inscrição morreu (a pessoa desligou ou desinstalou)
        if (status === 404 || status === 410) return false;
        throw e;
      }
    },
  };
}
