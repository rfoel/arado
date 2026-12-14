/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Email com o código de login, no papel e na tinta do jogo: creme, tinta marrom, verde da folha, céu amarelo.
// A Londrina Solid e a Fredoka vêm do Google Fonts onde o cliente deixa (Apple Mail, iOS); nos outros cai nas do sistema.
// O código fica num texto só (espaçado com letter-spacing), para copiar inteiro de uma vez.
import { Body, Container, Font, Head, Heading, Html, Link, Preview, Section, Text } from 'react-email';

const TINTA = '#3a2a20';
const KRAFT = '#fbf1d8';
const KRAFT_ESCURO = '#ecd9a8';
const FOLHA = '#4b9a46';
const APAGADO = '#857058';
const CEU = '#f8dd91';
const TITULO = "'Londrina Solid', 'Arial Narrow', 'Arial Rounded MT Bold', 'Helvetica Neue', Arial, sans-serif";
const TEXTO = "'Fredoka', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export interface LoginCodeProps {
  code: string;
  /** Endereço do site, para o link do rodapé. Vazio: sem link. */
  siteUrl: string;
}

export function LoginCodeEmail({ code, siteUrl }: LoginCodeProps) {
  return (
    <Html lang="pt-BR">
      <Head>
        <Font fontFamily="Londrina Solid" fallbackFontFamily="Helvetica" fontWeight={900} webFont={{ url: 'https://fonts.gstatic.com/s/londrinasolid/v19/flUiRq6sw40kQEJxWNgkLuudGfvdDwYzlZzKTacK.woff2', format: 'woff2' }} />
        <Font fontFamily="Fredoka" fallbackFontFamily="Helvetica" fontWeight={600} webFont={{ url: 'https://fonts.gstatic.com/s/fredoka/v17/X7n64b87HvSqjb_WIi2yDCRwoQ_k7367_DWu89XgHPyh.woff2', format: 'woff2' }} />
      </Head>
      <Preview>{`Seu código do arado: ${code}`}</Preview>
      <Body style={{ margin: 0, padding: '32px 12px', backgroundColor: CEU, fontFamily: TEXTO, color: TINTA }}>
        <Container style={{ maxWidth: 380, margin: '0 auto', backgroundColor: KRAFT, border: `3px solid ${TINTA}`, borderRadius: 14, overflow: 'hidden', boxShadow: `4px 5px 0 ${TINTA}` }}>
          {/* a dobra de cima do pacotinho */}
          <Section style={{ height: 10, backgroundColor: KRAFT_ESCURO, borderBottom: `2px dashed ${APAGADO}` }} />
          <Section style={{ padding: '22px 26px 24px', textAlign: 'center' }}>
            <Heading as="h1" style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 54, lineHeight: '54px', margin: 0, color: FOLHA, letterSpacing: 1.5 }}>
              arado
            </Heading>
            <Text style={{ fontFamily: TEXTO, fontWeight: 600, fontSize: 15, color: APAGADO, margin: '2px 0 18px' }}>Seu código para entrar</Text>
            <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: '0 auto' }}>
              <tbody>
                <tr>
                  <td
                    style={{
                      padding: '10px 8px 10px 20px', // o letter-spacing sobra depois do último dígito: compensa à esquerda
                      fontFamily: TITULO,
                      fontWeight: 900,
                      fontSize: 42,
                      lineHeight: '46px',
                      letterSpacing: 10,
                      color: TINTA,
                      backgroundColor: '#fffaf0',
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
            <Text style={{ fontFamily: TEXTO, fontWeight: 600, fontSize: 13, color: APAGADO, margin: '14px 0 0' }}>Vale por 10 minutos.</Text>
            <Text style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 13, lineHeight: '20px', color: APAGADO, margin: '18px 0 0', paddingTop: 16, borderTop: `2px dashed ${KRAFT_ESCURO}` }}>
              Se não foi você que pediu, é só ignorar este email: ninguém entra no seu sítio sem o código.
            </Text>
            {siteUrl ? (
              <Text style={{ fontFamily: TEXTO, fontWeight: 600, fontSize: 13, margin: '14px 0 0' }}>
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
  `arado\n\nSeu código para entrar: ${code}\n\nVale por 10 minutos. Se não foi você que pediu, é só ignorar este email: ninguém entra no seu sítio sem o código.${siteUrl ? `\n\n${siteUrl}` : ''}`;

LoginCodeEmail.PreviewProps = { code: '483920', siteUrl: 'https://arado.cc' } satisfies LoginCodeProps;

export default LoginCodeEmail;
