// Eventos do servidor no Pegada (o que o navegador não vê com certeza: conta nova). Os do site ficam em
// src/analytics.ts.
//
// Chave em PEGADA_KEY (sst.config.ts: `pnpm exec sst secret set PegadaKey pgd_sk_... --stage production`). Sem chave
// (dev, testes) nada é enviado. Nada de dado pessoal nas props: nem email.
// O ip e o user agent de quem pediu ligam o evento à visita dele; o Pegada não guarda nenhum dos dois. O envio é
// esperado antes de responder, porque a Lambda congela depois da resposta. O SDK nunca lança erro e desiste em 2 s.
import { createPegada, type Props } from 'pegada';

const key = process.env.PEGADA_KEY;
const pegada = createPegada({
  // sem o secret definido, o SST passa o valor de exemplo: só uma chave de verdade liga o envio
  key: key?.startsWith('pgd_') ? key : undefined,
  onError: (e) => console.warn('Pegada:', e instanceof Error ? e.message : e),
});

export interface Visitor {
  ip?: string;
  userAgent?: string;
}

export function track(name: string, props: Props, visitor: Visitor): Promise<void> {
  return pegada.track(name, props, visitor);
}
