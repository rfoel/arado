/// <reference path="./.sst/platform/config.d.ts" />

// Infra do Arado (SST v4, AWS sa-east-1, serverless), no mesmo molde do Gatobu e da Retrucada:
// - site estático (S3 + CloudFront) em arado.cc (www redireciona)
// - API HTTP (/v1: contas e o sítio guardado) em API Gateway + Lambda (server/lambda.ts), em api.arado.cc
// - uma tabela DynamoDB (layout das chaves em server/app.ts), com TTL em expiresAt
// - email de login pelo Amazon SES, de noreply@arado.cc (modelo em packages/emails)
// - cron de 5 em 5 min que manda os avisos no celular (web push, server/avisos.ts)
//
// Zona do arado.cc no Route 53 desta conta (Z02059032M0DTF5VT0N8B). Com DOMAIN = '', tudo volta para os endereços
// da AWS e o login não manda email (o código só aparece no log da Lambda).
const DOMAIN = 'arado.cc';
// Id do site no Pegada (pegada.dev, analytics). Vazio: o site sobe sem o script.
const PEGADA_SITE = 'aknxts7j';

export default $config({
  app(input) {
    return {
      name: 'arado',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      protect: input?.stage === 'production',
      home: 'aws',
      providers: {
        aws: { region: 'sa-east-1', profile: process.env.GITHUB_ACTIONS ? undefined : 'default' },
      },
    };
  },
  async run() {
    const isProd = $app.stage === 'production';

    const table = new sst.aws.Dynamo('Table', {
      fields: { pk: 'string', sk: 'string' },
      primaryIndex: { hashKey: 'pk', rangeKey: 'sk' },
      ttl: 'expiresAt',
    });

    // a identidade do SES (com DKIM no Route 53) nasce na produção; os outros estágios usam a mesma
    const email = DOMAIN ? (isProd ? new sst.aws.Email('Email', { sender: DOMAIN }) : sst.aws.Email.get('Email', DOMAIN)) : null;

    // chave de servidor do Pegada: `pnpm exec sst secret set PegadaKey pgd_sk_... --stage production`
    const pegadaKey = new sst.Secret('PegadaKey', 'unset');
    // avisos no celular (web push): `npx web-push generate-vapid-keys` e depois
    // `pnpm exec sst secret set VapidPublic ... --stage production` (e VapidPrivate). Sem elas, o push fica desligado.
    const vapidPublic = new sst.Secret('VapidPublic', 'unset');
    const vapidPrivate = new sst.Secret('VapidPrivate', 'unset');
    const vapid = { VAPID_PUBLIC: vapidPublic.value, VAPID_PRIVATE: vapidPrivate.value };

    // sem o CORS do API Gateway: a Lambda manda os cabeçalhos (server/api.ts) e responde o OPTIONS pela rota
    // $default. Não basta `cors: false`: o SST manda um CORS vazio, e com qualquer CORS ligado o API Gateway joga fora
    // os cabeçalhos da Lambda. Por isso o transform tira o bloco todo.
    const api = new sst.aws.ApiGatewayV2('Api', {
      domain: isProd && DOMAIN ? `api.${DOMAIN}` : undefined,
      transform: {
        api: (args) => {
          delete args.corsConfiguration;
        },
      },
    });
    api.route('$default', {
      handler: 'server/lambda.handler',
      runtime: 'nodejs22.x',
      memory: '512 MB',
      timeout: '10 seconds',
      link: [table, ...(email ? [email] : [])],
      environment: {
        ...vapid,
        PEGADA_KEY: pegadaKey.value,
        ...(DOMAIN ? { MAIL_FROM: `Arado <noreply@${DOMAIN}>`, SITE_URL: `https://${DOMAIN}` } : {}),
      },
    });

    // os avisos que venceram saem de 5 em 5 minutos (server/avisos.ts)
    new sst.aws.CronV2('Avisos', {
      schedule: 'rate(5 minutes)',
      function: { handler: 'server/avisos.handler', runtime: 'nodejs22.x', memory: '256 MB', timeout: '60 seconds', link: [table], environment: vapid },
    });

    const site = new sst.aws.StaticSite('Web', {
      build: { command: 'pnpm build:web', output: 'dist' },
      domain: isProd && DOMAIN ? { name: DOMAIN, redirects: [`www.${DOMAIN}`] } : undefined,
      environment: { VITE_API_URL: api.url, VITE_PEGADA_SITE: PEGADA_SITE },
    });

    // Deploy pelo GitHub Actions (OIDC, .github/workflows/deploy.yml): só jobs no environment "production" do
    // rfoel/arado (repositório privado). O sub tem os ids do dono e do repositório (o GitHub manda assim).
    let deployRole: aws.iam.Role | undefined;
    if (isProd) {
      const github = aws.iam.getOpenIdConnectProviderOutput({ url: 'https://token.actions.githubusercontent.com' });
      deployRole = new aws.iam.Role('DeployRole', {
        description: 'Arado production deploys (GitHub Actions, rfoel/arado, production environment)',
        maxSessionDuration: 3600,
        assumeRolePolicy: github.arn.apply((arn) =>
          JSON.stringify({
            Version: '2012-10-17',
            Statement: [
              {
                Effect: 'Allow',
                Principal: { Federated: arn },
                Action: 'sts:AssumeRoleWithWebIdentity',
                Condition: {
                  StringEquals: {
                    'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                    'token.actions.githubusercontent.com:sub': 'repo:rfoel@19496473/arado@1496569238:environment:production',
                  },
                },
              },
            ],
          }),
        ),
      });
      new aws.iam.RolePolicyAttachment('DeployAdmin', { role: deployRole.name, policyArn: 'arn:aws:iam::aws:policy/AdministratorAccess' });
    }

    return { site: site.url, api: api.url, deployRole: deployRole?.arn };
  },
});
