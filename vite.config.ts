import { defineConfig, type Plugin } from 'vite';
import { newsFeed, newsPage } from './scripts/news-page';

/** /novidades e o feed novidades.xml, de src/changelog.ts: gerados no build; no dev, servidos na hora (com a NEXT). */
function novidades(): Plugin {
  const files = (dev: boolean): Record<string, [string, string]> => ({
    'novidades.html': ['text/html; charset=utf-8', newsPage({ dev })],
    'novidades.xml': ['application/rss+xml; charset=utf-8', newsFeed()],
  });
  return {
    name: 'arado-novidades',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0].replace(/^\//, '');
        const f = files(true)[path === 'novidades' ? 'novidades.html' : path];
        if (!f) return next();
        res.setHeader('content-type', f[0]);
        res.end(f[1]);
      });
    },
    generateBundle() {
      for (const [fileName, [, source]] of Object.entries(files(false))) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

export default defineConfig({
  plugins: [novidades()],
  server: {
    port: 5190,
    watch: { ignored: ['**/.sst/**'] },
    // em desenvolvimento a API roda à parte (pnpm dev sobe os dois): o Vite repassa /v1 para ela
    proxy: { '/v1': { target: 'http://localhost:8790' } },
  },
});
