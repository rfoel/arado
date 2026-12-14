// Emails do Arado (react-email). O servidor (server/email.ts) só chama as funções daqui: assunto, HTML e texto.
// Para ver e mexer nos modelos: `pnpm --filter @arado/emails dev` (http://localhost:3001).
import { render } from '@react-email/render';
import { LoginCodeEmail, loginCodeText } from './emails/login-code';

export interface Email {
  subject: string;
  html: string;
  text: string;
}

/** Email com o código de login. siteUrl: o endereço do site (link do rodapé), ou vazio. */
export async function loginCodeEmail(code: string, siteUrl = ''): Promise<Email> {
  const props = { code, siteUrl: siteUrl.replace(/\/$/, '') };
  return { subject: `Seu código do Arado: ${code}`, html: await render(LoginCodeEmail(props)), text: loginCodeText(props) };
}
