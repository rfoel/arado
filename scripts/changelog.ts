// Changelog de quem joga (src/changelog.ts) → CHANGELOG.md e notas dos Releases. Copiado da Retrucada, só em português.
// O semantic-release chama os modos com flag (release.config.js):
//   pnpm exec tsx scripts/changelog.ts                 → escreve o CHANGELOG.md (falha se o package.json não bater)
//   pnpm exec tsx scripts/changelog.ts --check-next    → falha se não houver entrada NEXT (versão sem texto para quem joga)
//   pnpm exec tsx scripts/changelog.ts --notes [X]     → imprime as notas da versão X, ou da NEXT se X ainda não está
//                                                        carimbada (o semantic-release pede as notas antes e depois do
//                                                        --release)
//   pnpm exec tsx scripts/changelog.ts --release X     → troca a NEXT pela versão X com a data de hoje e reescreve o
//                                                        CHANGELOG.md
//
// Mais de uma entrada NEXT (duas sessões deram push quase juntas e o semantic-release lança os commits numa versão só):
// --notes e --release juntam todas numa entrada, com o título da primeira (a do topo) e as mudanças de todas.
import { readFileSync, writeFileSync } from 'node:fs';
import { ENTRIES, NEXT, type Release } from '../src/changelog';
import { VERSION } from '../src/version';
import { notes } from './notes';

const SOURCE = new URL('../src/changelog.ts', import.meta.url);
const arg = (flag: string) => {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? (process.argv[i + 1] ?? '') : undefined;
};

function writeMarkdown(entries: Release[]) {
  const md = [
    '# Novidades do Arado',
    '',
    '_Gerado de `src/changelog.ts`: não edite à mão._',
    '',
    ...entries.map((r) => `## ${r.version} — ${r.date}\n\n${notes(r.version, entries)}`),
  ].join('\n');
  writeFileSync(new URL('../CHANGELOG.md', import.meta.url), md);
}

/** As entradas NEXT viram uma só, no lugar da primeira: título dela, mudanças de todas na ordem do arquivo. */
function mergeNext(entries: Release[]): Release[] {
  const next = entries.filter((r) => r.version === NEXT);
  if (next.length < 2) return entries;
  const merged: Release = { version: NEXT, date: '', title: next[0].title, changes: next.flatMap((r) => r.changes) };
  return entries.flatMap((r) => (r === next[0] ? [merged] : r.version === NEXT ? [] : [r]));
}

const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
/** Uma entrada escrita como no src/changelog.ts (para trocar várias NEXT pela entrada já juntada). */
function entrySource(r: Release): string {
  return `  {\n    version: ${q(r.version)},\n    date: ${q(r.date)},\n    title: ${q(r.title)},\n    changes: [\n${r.changes.map((c) => `      ${q(c)},\n`).join('')}    ],\n  },\n`;
}

/** Carimba a NEXT com a versão; se houver várias, elas viram uma entrada só, já carimbada. */
function stamp(src: string, version: string, date: string): string {
  const count = ENTRIES.filter((r) => r.version === NEXT).length;
  if (count < 2) return src.replace(/version: NEXT,(\s*)date: '[^']*'/, `version: '${version}',$1date: '${date}'`);
  const blocks = [...src.matchAll(/^  \{\n    version: NEXT,\n[\s\S]*?^  \},\n/gm)];
  if (blocks.length !== count) throw new Error(`achei ${blocks.length} blocos "version: NEXT" em src/changelog.ts, mas são ${count} entradas NEXT`);
  const merged = mergeNext(ENTRIES).find((r) => r.version === NEXT)!;
  let out = src;
  for (const [i, b] of [...blocks.entries()].reverse()) {
    const text = i === 0 ? entrySource({ ...merged, version, date }) : '';
    out = out.slice(0, b.index) + text + out.slice(b.index! + b[0].length);
  }
  return out;
}

const hasNext = ENTRIES.some((r) => r.version === NEXT);
const notesOf = arg('--notes');
const releaseAs = arg('--release');

if (process.argv.includes('--check-next')) {
  if (!hasNext) {
    console.error(
      `✕ Há commits feat:/fix: para lançar, mas src/changelog.ts não tem entrada com version NEXT.\n` +
        `  Escreva o que mudou para quem joga numa entrada NEXT no topo, ou use chore:/refactor: se nada mudou para quem joga.`,
    );
    process.exit(1);
  }
} else if (notesOf !== undefined) {
  process.stdout.write(notes(ENTRIES.some((r) => r.version === notesOf) ? notesOf : NEXT, mergeNext(ENTRIES)));
} else if (releaseAs !== undefined) {
  if (!/^\d+\.\d+\.\d+$/.test(releaseAs)) throw new Error(`versão inválida: ${releaseAs}`);
  // a data no fuso de quem joga (o Brasil), não em UTC: um lançamento às 22h não sai com a data de amanhã
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const src = readFileSync(SOURCE, 'utf8');
  const stamped = stamp(src, releaseAs, date);
  if (stamped === src) throw new Error('não achei a entrada "version: NEXT" em src/changelog.ts');
  writeFileSync(SOURCE, stamped);
  writeMarkdown(mergeNext(ENTRIES).map((r) => (r.version === NEXT ? { ...r, version: releaseAs, date } : r)));
  console.log(`✓ ${releaseAs} (${date}) no src/changelog.ts e no CHANGELOG.md`);
} else {
  const released = ENTRIES.filter((r) => r.version !== NEXT);
  if (released[0].version !== VERSION) {
    console.error(`✕ package.json está em ${VERSION}, mas a última versão lançada em src/changelog.ts é ${released[0].version}.`);
    process.exit(1);
  }
  writeMarkdown(released);
  console.log(`✓ CHANGELOG.md atualizado (versão ${VERSION})`);
}
