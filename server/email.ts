// Envio do email com o código de login. O modelo fica no pacote @arado/emails (packages/emails, react-email).
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { loginCodeEmail } from '@arado/emails';
import type { Mailer } from './app';

/** O site (link no rodapé do email). */
const SITE = process.env.SITE_URL ?? '';

/** Amazon SES (produção). from: "Arado <noreply@arado.cc>". */
export function sesMailer(from: string): Mailer {
  const ses = new SESv2Client({});
  return {
    async sendLoginCode(email, code) {
      const m = await loginCodeEmail(code, SITE);
      await ses.send(
        new SendEmailCommand({
          FromEmailAddress: from,
          Destination: { ToAddresses: [email] },
          Content: {
            Simple: {
              Subject: { Data: m.subject, Charset: 'UTF-8' },
              Body: { Html: { Data: m.html, Charset: 'UTF-8' }, Text: { Data: m.text, Charset: 'UTF-8' } },
            },
          },
        }),
      );
    },
  };
}

/** Servidor local: não manda email, só mostra o código no terminal. */
export const consoleMailer: Mailer = {
  async sendLoginCode(email, code) {
    console.log(`código de login para ${email}: ${code}`);
  },
};
