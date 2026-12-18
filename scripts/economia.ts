// Tabela da economia (pnpm economia): quanto cada cultura rende por toque e por hora num canteiro, sem bônus nem sorte.
// Serve para ver o que domina o jogo antes de mexer em tempo ou preço (2026-12-15). Por hora conta replantar na hora
// em que fica pronta, o que só quem está jogando consegue; para quem sai, o que vale é o "por toque".
import { CROPS, CULTURA_LONGA, RECEITAS, avaliarBracada, caprichoDe, fmtTempo, type CropId } from '../src/rules.ts';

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

// A braçada (2026-12-18): o bônus incide no lucro das plantas do traço. Traços de exemplo, em zigue-zague pela horta.
console.log('Braçada (bônus em cima do lucro do traço, sem a jogada do dia):\n');
const larg3 = [34, 4, 7, 8, 9];
console.log(linha(['traço', 'n', 'bônus', 'moedas', 'capricho'], larg3));
const traco = (nome: string, crops: CropId[]) => {
  const a = avaliarBracada(crops.map((crop, i) => ({ i, crop })));
  console.log(linha([nome, a.n, `+${a.pct}%`, num((a.base * a.pct) / 100), caprichoDe(a.n, a.pct)], larg3));
};
const rep = (c: CropId, n: number): CropId[] => Array(n).fill(c);
traco('6 alfaces (sítio novo)', rep('alface', 6));
traco('3 milhos, 3 tomates, 2 cenouras', [...rep('milho', 3), ...rep('tomate', 3), ...rep('cenoura', 2)]);
traco('25 alfaces', rep('alface', 25));
traco('5 de cada: milho a abóbora', (['milho', 'tomate', 'morango', 'trigo', 'abobora'] as CropId[]).flatMap((c) => rep(c, 5)));
traco('25 girassóis', rep('girassol', 25));
console.log('');
