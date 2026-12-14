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
  const desc = 'O que mudou no arado, o jogo de fazenda de plantar hoje e colher amanhã: sementes, cartas, clima e melhorias, versão por versão.';
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Novidades · arado</title>
<meta name="description" content="${desc}" />
<link rel="canonical" href="${SITE}/novidades" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="alternate" type="application/rss+xml" title="Novidades do arado" href="${SITE}/novidades.xml" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="arado" />
<meta property="og:locale" content="pt_BR" />
<meta property="og:title" content="Novidades · arado" />
<meta property="og:description" content="${desc}" />
<meta property="og:url" content="${SITE}/novidades" />
<meta property="og:image" content="${SITE}/og.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="theme-color" content="#f5d57a" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Londrina+Solid:wght@900&family=Fredoka:wght@500;600&display=swap" rel="stylesheet" />
<style>
  /* o mesmo papel e a mesma tinta do jogo (src/style.css) */
  :root { --tinta: #3a2a20; --kraft: #fbf1d8; --kraft-escuro: #ecd9a8; --folha: #4b9a46; --apagado: #857058; --titulo: 'Londrina Solid', 'Arial Narrow', sans-serif; }
  * { box-sizing: border-box; }
  body { margin: 0; background: linear-gradient(#f5d57a, #f8dd91 240px, #fbe8ae 480px); background-attachment: fixed; color: var(--tinta); font: 500 17px/1.55 Fredoka, system-ui, sans-serif; padding: 28px 16px 60px; }
  main { max-width: 720px; margin: 0 auto; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .marca { display: flex; align-items: center; gap: 12px; color: var(--folha); text-decoration: none; font: 900 54px/1 var(--titulo); letter-spacing: 1.5px; -webkit-text-stroke: 7px var(--tinta); paint-order: stroke fill; text-shadow: 3px 4px 0 var(--tinta); transform: rotate(-2deg); }
  .marca img { width: 56px; height: 56px; }
  .jogar { background: var(--folha); color: #fff; text-decoration: none; font: 900 26px var(--titulo); letter-spacing: 0.5px; -webkit-text-stroke: 4px var(--tinta); paint-order: stroke fill; padding: 8px 24px 9px; border: 3px solid var(--tinta); border-radius: 12px 9px 13px 10px; box-shadow: 3px 4px 0 var(--tinta); transform: rotate(1.5deg); }
  h1 { font: 900 42px/1.15 var(--titulo); margin: 10px 0 18px; }
  article { background: var(--kraft); border: 3px solid var(--tinta); border-radius: 15px 11px 16px 10px / 11px 15px 10px 16px; box-shadow: 4px 5px 0 var(--tinta); padding: 18px 22px; margin: 0 0 24px; scroll-margin-top: 16px; }
  article:nth-of-type(odd) { transform: rotate(-0.4deg); }
  article:nth-of-type(even) { transform: rotate(0.35deg); }
  article:target { box-shadow: 0 0 0 4px var(--folha), 0 0 0 7px var(--tinta), 4px 5px 0 7px var(--tinta); }
  .meta { margin: 0; color: var(--apagado); font-weight: 600; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
  .meta a { color: inherit; text-decoration: none; }
  .meta a:hover { text-decoration: underline wavy; text-underline-offset: 3px; }
  h2 { font: 900 30px/1.15 var(--titulo); margin: 4px 0 8px; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  @media (max-width: 480px) { .marca { font-size: 42px; } .marca img { width: 44px; height: 44px; } h1 { font-size: 34px; } article { padding: 16px; } }
</style>
</head>
<body>
<main>
  <header>
    <a class="marca" href="/"><img src="/favicon.svg" alt="" />arado</a>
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
<title>Novidades do arado</title>
<link>${SITE}/novidades</link>
<description>O que mudou no arado, versão por versão.</description>
<language>pt-BR</language>
${entries.map(item).join('\n')}
</channel></rss>
`;
}
