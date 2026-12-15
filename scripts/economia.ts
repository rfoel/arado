// Tabela da economia (pnpm economia): quanto cada cultura rende por toque e por hora num canteiro, sem bônus nem sorte.
// Serve para ver o que domina o jogo antes de mexer em tempo ou preço (2026-12-15). Por hora conta replantar na hora
// em que fica pronta, o que só quem está jogando consegue; para quem sai, o que vale é o "por toque".
import { CROPS, CULTURA_LONGA, RECEITAS, fmtTempo } from '../src/rules.ts';

const num = (n: number) => Math.round(n).toLocaleString('pt-BR');
const linha = (cols: (string | number)[], larg: number[]) => cols.map((c, k) => String(c).padStart(larg[k])).join('  ');

const larg = [10, 5, 11, 6, 6, 8, 8, 6, 7];
console.log('\nCulturas (por canteiro, sem bônus):\n');
console.log(linha(['cultura', 'nív', 'tempo', 'custo', 'venda', 'lucro/t', 'lucro/h', 'xp/t', 'xp/h'], larg));
for (const c of CROPS) {
  const lucro = c.venda - c.custo;
  const h = c.tempo / 3600;
  console.log(linha([c.id + (c.tempo >= CULTURA_LONGA ? '*' : ''), c.nivel, fmtTempo(c.tempo), c.custo, c.venda, num(lucro), num(lucro / h), c.xp, num(c.xp / h)], larg));
}
console.log('\n* de plantar e sair (CULTURA_LONGA): ficam fora dos pedidos e das tarefas do dia.');

console.log('\nCozinha (por panela, fora os ingredientes):\n');
const larg2 = [16, 5, 11, 6, 6, 8];
console.log(linha(['receita', 'nív', 'tempo', 'venda', 'xp', 'venda/h'], larg2));
for (const r of RECEITAS) console.log(linha([r.id, r.nivel, fmtTempo(r.tempo), r.venda, r.xp, num(r.venda / (r.tempo / 3600))], larg2));
console.log('');
