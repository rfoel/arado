// Página pública de novidades (arado.cc/novidades) e o feed RSS (arado.cc/novidades.xml, que o widget do Pegada lê),
// gerados no build a partir de src/changelog.ts: a mesma fonte das Novidades dentro do jogo, do CHANGELOG.md e dos
// Releases. A NEXT (ainda não lançada) só aparece no `pnpm dev`.
import { ENTRIES, NEXT, type Release } from '../src/changelog';

const SITE = 'https://arado.cc';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Âncora de cada versão (arado.cc/novidades#v0.1.0): o link de cada item do feed vai direto nela. */
const ancora = (r: Release) => `v${r.version}`;
export const dataLonga = (d: string) => {
  const [y, m, dia] = d.split('-').map(Number);
  return y ? `${dia} de ${MESES[m - 1]} de ${y}` : '';
};

export function newsPage({ dev = false } = {}): string {
  const entries = ENTRIES.filter((r) => dev || r.version !== NEXT);
  const items = entries
    .map(
      (r) => `<article id="${esc(ancora(r))}">
  <p class="meta"><a href="#${esc(ancora(r))}">${r.version === NEXT ? 'Próxima versão' : `Versão ${esc(r.version)} · <time datetime="${esc(r.date)}">${dataLonga(r.date)}</time>`}</a></p>
  <h2>${esc(r.title)}</h2>
  <ul>${r.changes.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
</article>`,
    )
    .join('\n');
  const desc = 'O que mudou no Arado, a fazendinha 3D no navegador: sementes, cartas, clima e melhorias, versão por versão.';
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Novidades · Arado</title>
<meta name="description" content="${desc}" />
<link rel="canonical" href="${SITE}/novidades" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="alternate" type="application/rss+xml" title="Novidades do Arado" href="${SITE}/novidades.xml" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Arado" />
<meta property="og:title" content="Novidades · Arado" />
<meta property="og:description" content="${desc}" />
<meta property="og:url" content="${SITE}/novidades" />
<meta name="theme-color" content="#3f8f3a" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@700;800&display=swap" rel="stylesheet" />
<style>
  :root { --tinta: #2b2118; --kraft: #f1e3c3; --kraft-escuro: #e2cfa4; --folha: #3f8f3a; --apagado: #7a6a55; }
  * { box-sizing: border-box; }
  body { margin: 0; background: linear-gradient(#7cc3e8, #b9e0ef 240px, #e6f0d8 480px); background-attachment: fixed; color: var(--tinta); font: 700 17px/1.55 Nunito, system-ui, sans-serif; padding: 28px 16px 60px; }
  main { max-width: 720px; margin: 0 auto; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .marca { display: flex; align-items: center; gap: 10px; color: var(--folha); text-decoration: none; font: 44px/1 'Lilita One', sans-serif; -webkit-text-stroke: 6px var(--tinta); paint-order: stroke fill; }
  .marca img { width: 56px; height: 56px; }
  .jogar { background: var(--folha); color: #fff; text-decoration: none; font: 22px 'Lilita One', sans-serif; padding: 10px 22px 9px; border-radius: 12px; box-shadow: inset 0 0 0 2.5px var(--tinta), 0 4px 0 var(--tinta); }
  h1 { font: 36px/1.15 'Lilita One', sans-serif; font-weight: 400; margin: 10px 0 18px; }
  article { background: var(--kraft); border-radius: 16px; box-shadow: 0 0 0 3px var(--tinta), 0 5px 0 rgba(43, 33, 24, 0.3); padding: 18px 22px; margin: 0 0 22px; scroll-margin-top: 16px; }
  article:target { box-shadow: 0 0 0 3px var(--tinta), 0 0 0 6px var(--folha), 0 5px 0 rgba(43, 33, 24, 0.3); }
  .meta { margin: 0; color: var(--apagado); font-weight: 800; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
  .meta a { color: inherit; text-decoration: none; }
  .meta a:hover { text-decoration: underline; }
  h2 { font: 26px/1.2 'Lilita One', sans-serif; font-weight: 400; margin: 4px 0 8px; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  @media (max-width: 480px) { .marca { font-size: 34px; } .marca img { width: 44px; height: 44px; } h1 { font-size: 30px; } article { padding: 16px; } }
</style>
</head>
<body>
<main>
  <header>
    <a class="marca" href="/"><img src="/favicon.svg" alt="" />Arado</a>
    <a class="jogar" href="/">Jogar</a>
  </header>
  <h1>Novidades</h1>
  ${items}
</main>
</body>
</html>
`;
}

/** Feed RSS das novidades (leitores de feed e o widget de novidades do Pegada). */
export function newsFeed(): string {
  const entries = ENTRIES.filter((r) => r.version !== NEXT);
  const item = (r: Release) => `<item>
  <title>${esc(`${r.version}: ${r.title}`)}</title>
  <link>${SITE}/novidades#${esc(ancora(r))}</link>
  <guid isPermaLink="false">arado-${esc(r.version)}</guid>
  <pubDate>${new Date(`${r.date}T12:00:00Z`).toUTCString()}</pubDate>
  <description>${esc(r.changes.join(' '))}</description>
</item>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Novidades do Arado</title>
<link>${SITE}/novidades</link>
<description>O que mudou no Arado, versão por versão.</description>
<language>pt-BR</language>
${entries.map(item).join('\n')}
</channel></rss>
`;
}
