/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Email com o código de login, no papel de pacotinho de semente do jogo: kraft, tinta marrom, verde da folha.
// A Lilita One e a Nunito vêm do Google Fonts onde o cliente deixa (Apple Mail, iOS); nos outros cai nas do sistema.
// O código fica num texto só (espaçado com letter-spacing), para copiar inteiro de uma vez.
import { Body, Container, Font, Head, Heading, Html, Link, Preview, Section, Text } from 'react-email';

const TINTA = '#2b2118';
const KRAFT = '#f1e3c3';
const KRAFT_ESCURO = '#e2cfa4';
const FOLHA = '#3f8f3a';
const APAGADO = '#7a6a55';
const CEU = '#e6f0d8';
const TITULO = "'Lilita One', 'Arial Rounded MT Bold', 'Helvetica Neue', Arial, sans-serif";
const TEXTO = "'Nunito', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export interface LoginCodeProps {
  code: string;
  /** Endereço do site, para o link do rodapé. Vazio: sem link. */
  siteUrl: string;
}

export function LoginCodeEmail({ code, siteUrl }: LoginCodeProps) {
  return (
    <Html lang="pt-BR">
      <Head>
        <Font fontFamily="Lilita One" fallbackFontFamily="Helvetica" webFont={{ url: 'https://fonts.gstatic.com/s/lilitaone/v17/i7dPIFZ9Zz-WBtRtedDbYEF8RXi4EwQ.woff2', format: 'woff2' }} />
        <Font fontFamily="Nunito" fallbackFontFamily="Helvetica" fontWeight={800} webFont={{ url: 'https://fonts.gstatic.com/s/nunito/v32/XRXI3I6Li01BKofiOc5wtlZ2di8HDDsmdTQ3j6zbXWjgeg.woff2', format: 'woff2' }} />
      </Head>
      <Preview>{`Seu código do Arado: ${code}`}</Preview>
      <Body style={{ margin: 0, padding: '32px 12px', backgroundColor: CEU, fontFamily: TEXTO, color: TINTA }}>
        <Container style={{ maxWidth: 380, margin: '0 auto', backgroundColor: KRAFT, border: `3px solid ${TINTA}`, borderRadius: 16, overflow: 'hidden' }}>
          {/* a dobra de cima do pacotinho */}
          <Section style={{ height: 10, backgroundColor: KRAFT_ESCURO, borderBottom: `2px dashed ${APAGADO}` }} />
          <Section style={{ padding: '22px 26px 24px', textAlign: 'center' }}>
            <Heading as="h1" style={{ fontFamily: TITULO, fontWeight: 400, fontSize: 44, lineHeight: '48px', margin: 0, color: FOLHA, letterSpacing: 1 }}>
              Arado
            </Heading>
            <Text style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 15, color: APAGADO, margin: '2px 0 18px' }}>Seu código para entrar</Text>
            <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: '0 auto' }}>
              <tbody>
                <tr>
                  <td
                    style={{
                      padding: '10px 8px 10px 20px', // o letter-spacing sobra depois do último dígito: compensa à esquerda
                      fontFamily: TITULO,
                      fontWeight: 400,
                      fontSize: 38,
                      lineHeight: '46px',
                      letterSpacing: 10,
                      color: TINTA,
                      backgroundColor: '#fff8e6',
                      border: `2.5px solid ${TINTA}`,
                      borderRadius: 12,
                      whiteSpace: 'nowrap',
                      userSelect: 'all',
                      WebkitUserSelect: 'all',
                    }}
                  >
                    {code}
                  </td>
                </tr>
              </tbody>
            </table>
            <Text style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 13, color: APAGADO, margin: '14px 0 0' }}>Vale por 10 minutos.</Text>
            <Text style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 13, lineHeight: '20px', color: APAGADO, margin: '18px 0 0', paddingTop: 16, borderTop: `2px dashed ${KRAFT_ESCURO}` }}>
              Se não foi você que pediu, é só ignorar este email: ninguém entra no seu sítio sem o código.
            </Text>
            {siteUrl ? (
              <Text style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 13, margin: '14px 0 0' }}>
                <Link href={siteUrl} style={{ color: FOLHA, textDecoration: 'none' }}>
                  {siteUrl.replace(/^https?:\/\//, '')}
                </Link>
              </Text>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** A versão em texto simples (o código inteiro numa linha). */
export const loginCodeText = ({ code, siteUrl }: LoginCodeProps) =>
  `Arado\n\nSeu código para entrar: ${code}\n\nVale por 10 minutos. Se não foi você que pediu, é só ignorar este email: ninguém entra no seu sítio sem o código.${siteUrl ? `\n\n${siteUrl}` : ''}`;

LoginCodeEmail.PreviewProps = { code: '483920', siteUrl: 'https://arado.cc' } satisfies LoginCodeProps;

export default LoginCodeEmail;
