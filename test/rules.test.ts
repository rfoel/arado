import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.ts';

test('ciclo completo: arar, plantar, esperar, colher', () => {
  const t0 = 1_000_000;
  const s = R.novoSitio(t0);
  const i = R.INICIAIS[0];
  assert.equal(R.acaoPara(s, i, t0), 'arar');
  assert.ok(R.arar(s, i).ok);
  assert.equal(R.acaoPara(s, i, t0), 'plantar');
  assert.ok(R.plantar(s, i, 'alface', t0).ok);
  assert.equal(s.moedas, R.MOEDAS_INICIAIS - 10);
  assert.equal(R.acaoPara(s, i, t0 + 10_000), 'esperar');
  assert.equal(R.colher(s, i, t0 + 10_000).ok, false);
  assert.equal(R.estagio(s.plots[i], t0 + 14_000), 2);
  assert.equal(R.acaoPara(s, i, t0 + 15_000), 'colher');
  const r = R.colher(s, i, t0 + 15_000, () => 0.99);
  assert.ok(r.ok);
  // colhida na hora: a alface vai para o celeiro e o bônus de fresquinha (+10%) vira moeda
  assert.equal(s.moedas, R.MOEDAS_INICIAIS - 10 + Math.round(16 * 1.1) - 16);
  assert.equal(R.temNo(s, 'alface'), 1);
  const antes = s.moedas;
  assert.ok(R.venderItem(s, 'alface', t0 + 15_000).ok);
  assert.equal(s.moedas, antes + R.precoAgora(s, 'alface', t0 + 15_000));
  assert.equal(s.plots[i].k, 'grama');
  assert.equal(s.xp, 2);
});

test('semente trancada e falta de moedas', () => {
  const s = R.novoSitio(0);
  const i = R.INICIAIS[0];
  R.arar(s, i);
  assert.equal(R.plantar(s, i, 'milho', 0).ok, false);
  s.moedas = 5;
  assert.equal(R.plantar(s, i, 'alface', 0).ok, false);
  assert.equal(s.plots[i].k, 'arado');
});

test('terreno fica mais caro a cada canteiro', () => {
  const s = R.novoSitio(0);
  s.moedas = 10_000;
  const a = R.precoTerreno(s);
  const mato = s.plots.findIndex((p) => p.k === 'mato');
  assert.ok(R.limpar(s, mato).ok);
  assert.ok(R.precoTerreno(s) > a);
  assert.equal(R.limpar(s, mato).ok, false);
});

test('nível sobe com o xp', () => {
  assert.equal(R.nivelDe(0).nivel, 1);
  assert.equal(R.nivelDe(R.xpDoNivel(1)).nivel, 2);
  assert.equal(R.nivelDe(R.xpDoNivel(1) + R.xpDoNivel(2)).nivel, 3);
});

test('validar recusa save quebrado', () => {
  assert.equal(R.validar(null), null);
  assert.equal(R.validar({ v: 1, plots: [] }), null);
  assert.ok(R.validar(JSON.parse(JSON.stringify(R.novoSitio(0)))));
});

test('ao entrar: fica o sítio mais adiantado', () => {
  const novo = R.novoSitio(5);
  const jogado = R.novoSitio(1);
  R.arar(jogado, R.INICIAIS[0]);
  assert.equal(R.escolherAoEntrar(jogado, null), 'local');
  assert.equal(R.escolherAoEntrar(novo, jogado), 'nuvem');
  assert.equal(R.escolherAoEntrar(jogado, novo), 'local');
  const mais = structuredClone(jogado);
  mais.xp += 5;
  assert.equal(R.escolherAoEntrar(jogado, mais), 'nuvem');
  assert.equal(R.escolherAoEntrar(mais, jogado), 'local');
  // mesmo xp: o mexido por último
  const depois = { ...structuredClone(jogado), visto: 99 };
  assert.equal(R.escolherAoEntrar(jogado, depois), 'nuvem');
  assert.equal(R.escolherAoEntrar(depois, jogado), 'local');
});

const MIN = 60_000;
function comAlface(t0 = 0) {
  const s = R.novoSitio(t0);
  const i = R.INICIAIS[0];
  R.arar(s, i);
  R.plantar(s, i, 'alface', t0);
  return { s, i, p: s.plots[i] };
}

test('chuva faz crescer mais rápido só enquanto chove', () => {
  const s = R.novoSitio(0);
  s.plots[0] = { k: 'plantado', crop: 'abobora', t: 0 }; // 15 min
  s.chuvas.push({ ini: 0, fim: 3 * MIN, mult: 2 });
  assert.equal(R.crescido(s.plots[0], 3 * MIN, s.chuvas), 6 * MIN);
  assert.equal(R.crescido(s.plots[0], 5 * MIN, s.chuvas), 8 * MIN);
  // faltam 15 - 6 = 9 min depois da chuva
  assert.equal(R.falta(s.plots[0], 3 * MIN, s.chuvas), 9 * 60);
  // no começo: 3 min de chuva valem 6, faltam mais 9: 12 min de relógio
  assert.equal(R.falta(s.plots[0], 0, s.chuvas), 12 * 60);
  assert.equal(R.pronta(s.plots[0], 12 * MIN, s.chuvas), true);
  assert.equal(R.pronta(s.plots[0], 12 * MIN - 1000), false);
  // planta pequena termina dentro da chuva
  s.plots[1] = { k: 'plantado', crop: 'milho', t: 0 }; // 2 min
  assert.equal(R.falta(s.plots[1], 0, s.chuvas), 60);
});

test('cartas da mão', () => {
  const { s, i } = comAlface();
  s.moedas = 1000;
  s.mao = ['chuva', 'chuva'];
  assert.ok(R.usarCarta(s, 0, 0).ok);
  assert.ok(R.chovendo(s, MIN));
  assert.equal(R.usarCarta(s, 0, MIN).ok, false); // já está chovendo: a carta fica na mão
  assert.deepEqual(s.mao, ['chuva']);
  assert.ok(R.usarCarta(s, 0, 4 * MIN).ok);

  s.mao = ['sementes', 'feira-boa', 'arco-iris'];
  for (let k = 0; k < 3; k++) assert.ok(R.usarCarta(s, 0, 0).ok);
  assert.deepEqual(s.efeitos, { venda: 5, gratis: 5, xp: 5 });
  // plantio grátis
  const j = R.INICIAIS[1];
  R.arar(s, j);
  const antes = s.moedas;
  assert.ok(R.plantar(s, j, 'alface', 0).ok);
  assert.equal(s.moedas, antes);
  assert.equal(s.efeitos.gratis, 4);
  // colheita com uma alface do lado (+10% e +1 xp): 16 * 1,1 = 18, * 1,5 = 27; 16 ficam no celeiro, 11 na hora; xp (1 + 1) * 2
  const r = R.colher(s, i, 10 * MIN, () => 0.99);
  assert.ok(r.ok);
  assert.equal(r.moedas, 27 - 16);
  assert.equal(r.xp, 4);

  // adubo precisa de um canteiro plantado e não pronto
  s.plots[0] = { k: 'plantado', crop: 'melancia', t: 20 * MIN }; // 2 h
  s.mao = ['adubo'];
  assert.equal(R.usarCarta(s, 0, 20 * MIN, R.INICIAIS[2]).ok, false);
  assert.ok(R.usarCarta(s, 0, 20 * MIN, 0).ok);
  assert.equal(R.falta(s.plots[0], 20 * MIN), (120 - R.ADUBO_MIN) * 60);
});

test('feira: mesma feira no mesmo dia, troca e compra', () => {
  const s = R.novoSitio(0);
  s.sorte = 42;
  s.moedas = 1000;
  const f = R.feiraDeHoje(s, '2026-12-14');
  assert.equal(f.cartas.length, 3);
  assert.equal(new Set(f.cartas).size, 3);
  assert.ok(f.cartas.every((c) => R.CARTA[c].nivel <= 1));
  assert.deepEqual(R.sortearFeira(42, '2026-12-14', 0, 1), R.sortearFeira(42, '2026-12-14', 0, 1));
  s.xp = 10_000;
  s.feira = null;
  const g = R.feiraDeHoje(s, '2026-12-14');
  assert.equal(g.cartas.length, 3);
  assert.ok(R.comprarCarta(s, '2026-12-14', 0).ok);
  assert.equal(R.comprarCarta(s, '2026-12-14', 0).ok, false);
  assert.deepEqual(s.mao, [g.cartas[0]]);
  assert.ok(R.trocarFeira(s, '2026-12-14').ok);
  assert.equal(R.precoTroca(s.feira!), 30);
  assert.deepEqual(s.feira!.vendidas, [false, false, false]);
  // virou o dia: feira nova
  assert.notEqual(R.feiraDeHoje(s, '2026-12-15').dia, '2026-12-14');
});

test('save antigo ganha os campos da feira', () => {
  const velho = JSON.parse(JSON.stringify(R.novoSitio(0)));
  for (const k of ['sorte', 'feira', 'mao', 'efeitos', 'chuvas']) delete velho[k];
  const s = R.validar(velho)!;
  assert.ok(s);
  assert.deepEqual(s.mao, []);
  assert.deepEqual(s.efeitos, { venda: 0, gratis: 0, xp: 0 });
  assert.equal(typeof s.sorte, 'number');
});

// ---------- vizinhança, sorte, pedidos, eventos, estações ----------

const HORA = 3600_000;
/** um instante numa semana de verão (sem bônus de crescimento) */
const VERAO = new Date(2026, 11, 15, 12).getTime();
const SEM_SORTE = () => 0.99;

function sitio(now = VERAO) {
  const s = R.novoSitio(now);
  s.sorte = 11; // fixa: com semente ao acaso, alguns testes de sorteio falhavam de vez em quando
  s.xp = 100_000; // tudo liberado
  s.moedas = 100_000;
  for (let i = 0; i < s.plots.length; i++) s.plots[i] = { k: 'grama' };
  estacao(s, now);
  return s;
}
const estacao = (s: R.Save, now: number) => R.estacaoDeAgora(s, now);
const planta = (s: R.Save, i: number, crop: R.CropId, t: number) => {
  s.plots[i] = { k: 'arado' };
  assert.ok(R.plantar(s, i, crop, t).ok);
};

test('estações: semana começa na segunda e roda as quatro', () => {
  assert.equal(R.estacaoDe(VERAO).id, 'verao');
  const seg = new Date(2026, 11, 14, 0, 0, 1).getTime();
  const dom = new Date(2026, 11, 13, 23, 59).getTime();
  assert.notEqual(R.semanaDe(seg), R.semanaDe(dom));
  assert.equal(R.fimDaSemana(R.semanaDe(seg)), new Date(2026, 11, 21).getTime());
  const ids = [0, 1, 2, 3].map((k) => R.estacaoDe(VERAO + k * 7 * 86_400_000).id);
  assert.deepEqual(ids, ['verao', 'outono', 'inverno', 'primavera']);
});

test('vizinhança: girassol, tomate com milho, abóbora sozinha, canteiro igual', () => {
  const s = sitio();
  const t = VERAO;
  planta(s, 12, 'tomate', t);
  planta(s, 13, 'milho', t);
  planta(s, 7, 'girassol', t);
  const b = R.bonusDe(s, 12, 'tomate', t);
  const soma = (bs: R.Bonus[]) => bs.reduce((a, x) => a + x.pct, 0);
  // girassol 25 + milho 30 + verão 20
  assert.equal(soma(b), 75);
  planta(s, 0, 'abobora', t);
  assert.ok(R.bonusDe(s, 0, 'abobora', t).some((x) => x.txt === 'sozinha'));
  planta(s, 1, 'alface', t);
  assert.ok(!R.bonusDe(s, 0, 'abobora', t).some((x) => x.txt === 'sozinha'));
  planta(s, 2, 'alface', t);
  assert.equal(soma(R.bonusDe(s, 1, 'alface', t)), 10);
});

test('sementes novas: rabanete com vizinhas diferentes, uva na cerca, abacaxi sem chuva, pimenta no pé', () => {
  const s = sitio();
  const t = VERAO;
  const tem = (bs: R.Bonus[], txt: string) => bs.find((x) => x.txt === txt)?.pct ?? 0;
  // rabanete: 10% por cultura diferente do lado (duas alfaces contam uma vez; outro rabanete não conta)
  planta(s, 12, 'rabanete', t);
  planta(s, 7, 'alface', t);
  planta(s, 17, 'alface', t);
  planta(s, 11, 'milho', t);
  planta(s, 13, 'rabanete', t);
  const rab = R.bonusDe(s, 12, 'rabanete', t);
  assert.equal(tem(rab, '2 vizinhas diferentes'), 20);
  assert.equal(tem(rab, 'rabanete do lado'), 10);
  // uva: só na volta de fora da horta
  assert.ok(R.naBeirada(0) && R.naBeirada(9) && R.naBeirada(22) && !R.naBeirada(12) && !R.naBeirada(6));
  assert.equal(tem(R.bonusDe(s, 4, 'uva', t), 'na cerca'), 25);
  assert.equal(tem(R.bonusDe(s, 18, 'uva', t), 'na cerca'), 0);
  // abacaxi: 75 min; com chuva no meio perde o bônus
  planta(s, 24, 'abacaxi', t);
  assert.equal(tem(R.bonusDe(s, 24, 'abacaxi', t + 80 * MIN), 'só sol'), 30);
  s.chuvas.push({ ini: t + 10 * MIN, fim: t + 20 * MIN, mult: 2 });
  assert.equal(tem(R.bonusDe(s, 24, 'abacaxi', t + 80 * MIN), 'só sol'), 0);
  s.chuvas = [];
  // pimenta: 25 min; nada de fresquinha, e +10% a cada 5 min no pé até +50%
  planta(s, 20, 'pimenta', t);
  const pim = (min: number) => R.bonusDe(s, 20, 'pimenta', t + min * MIN);
  assert.equal(tem(pim(26), 'ardida'), 0);
  assert.equal(tem(pim(26), 'fresquinha'), 0);
  assert.equal(tem(pim(36), 'ardida'), 20);
  assert.equal(tem(pim(300), 'ardida'), R.PIMENTA_MAX);
});

test('sementes novas: trigo sai dourado mais fácil e feijão se planta de novo', () => {
  const s = sitio();
  planta(s, 0, 'trigo', VERAO);
  planta(s, 1, 'milho', VERAO);
  planta(s, 2, 'feijao', VERAO);
  planta(s, 3, 'alface', VERAO);
  const pronto = VERAO + 10 * MIN;
  // 0,03: dourada só no trigo (4,5%); no milho é gigante (1,5% + 5%)
  const r = R.colher(s, 0, pronto, () => 0.03);
  assert.ok(r.ok && r.info?.sorte === 'dourada');
  const m = R.colher(s, 1, pronto, () => 0.03);
  assert.ok(m.ok && m.info?.sorte === 'gigante');
  // 0,2: semente extra só no feijão (25%)
  const f = R.colher(s, 2, pronto, () => 0.2);
  assert.ok(f.ok && f.info?.replantou);
  const a = R.colher(s, 3, pronto, () => 0.2);
  assert.ok(a.ok && !a.info?.replantou);
  assert.ok(R.chanceSorte(s, 2, pronto) > 0);
  assert.equal(R.chanceSorte(s, 3, pronto), 0);
});

test('toda cultura tem receita ou pedido que a use, e as tarefas explicam como se faz', () => {
  for (const c of R.CROPS) assert.ok(c.dom && c.um && c.varios, c.id);
  for (const r of R.RECEITAS) for (const [id] of r.crops) assert.ok(R.CROP[id].nivel <= r.nivel, `${r.id} pede ${id} antes de liberar`);
  const tipos: R.Feito[] = ['colher', 'vender', 'moedas', 'pedido', 'ovo', 'laranja', 'prato', 'comprar-carta', 'usar-carta', 'limpar', 'sorte', 'obra'];
  for (const tipo of tipos) assert.ok(R.dicaTarefa({ tipo, alvo: 1 }).length > 10, tipo);
  assert.match(R.dicaTarefa({ tipo: 'sorte', alvo: 1 }), /qualquer colheita/);
  assert.match(R.textoTarefa({ tipo: 'sorte', alvo: 1 }), /gigante ou dourada/);
  assert.match(R.dicaTarefa({ tipo: 'colher', alvo: 6, crop: 'pimenta' }), /pimenta.*pronta em 25 min/);
  assert.doesNotMatch(R.dicaTarefa({ tipo: 'sorte', alvo: 1 }, 3), /Morango|trigo/);
  assert.match(R.dicaTarefa({ tipo: 'sorte', alvo: 1 }, 5), /Morango.*trigo/);
  assert.equal(R.notaTarefa({ tipo: 'sorte' }), 'É sorte: vale qualquer planta');
  assert.deepEqual([15, 75, 240, 7200, 4500].map(R.fmtCurto), ['15s', '1m15', '4min', '2h', '1h15']);
});

test('procuradas: pedido que o celeiro não cobre, tarefa do dia e meta da estação', () => {
  const s = sitio();
  s.guia = { k: R.OBJETIVOS.length, p: 0 };
  s.pedidos = { rodada: R.rodadaDe(VERAO), lista: [{ quem: 0, itens: [['milho', 4], ['uva', 1]], moedas: 1, xp: 1, carta: null, criado: VERAO, prazo: HORA, fim: 0 }] };
  s.estoque = { milho: 1, uva: 1 };
  s.dia = { dia: R.chaveDoDia(VERAO), lista: [{ tipo: 'colher', crop: 'trigo', alvo: 6, p: 2, moedas: 1, xp: 1, pago: 0 }], bau: 0 };
  s.est = { id: R.semanaDe(VERAO), meta: { tipo: 'colher', crop: 'trigo', alvo: 16 }, prog: 0, feita: false };
  assert.deepEqual(R.procuradas(s, VERAO), {
    milho: ['Pedido: plante mais 3 espigas de milho'],
    trigo: ['Tarefa do dia: colher mais 4', 'Meta da estação: colher mais 16'],
  });
  // o que está crescendo desconta; pé morto não conta
  s.plots[0] = { k: 'plantado', crop: 'milho', t: VERAO };
  s.plots[1] = { k: 'plantado', crop: 'milho', t: VERAO, morta: 1 };
  assert.equal(R.naHorta(s, 'milho'), 1);
  assert.deepEqual(R.procuradas(s, VERAO).milho, ['Pedido: plante mais 2 espigas de milho']);
  // pedido vencido e tarefa de outro dia não contam
  assert.deepEqual(R.procuradas(s, VERAO + 30 * HORA), { trigo: ['Meta da estação: colher mais 16'] });
});

test('cenoura do lado e primavera adiantam o plantio', () => {
  const prim = VERAO + 3 * 7 * 86_400_000;
  const s = sitio(prim);
  planta(s, 0, 'cenoura', prim);
  planta(s, 1, 'abobora', prim); // 15 min; +10% cenoura +10% primavera = 3 min de adianto
  assert.equal(R.falta(s.plots[1], prim), 12 * 60);
});

test('sorte na colheita: gigante, dourada e semente extra', () => {
  const s = sitio();
  planta(s, 0, 'milho', VERAO);
  const pronto = VERAO + 6 * 60_000;
  const base = R.previaColheita(s, 0, pronto).venda - R.CROP.milho.venda;
  const seq = [0.03, 0.01]; // gigante; semente extra
  const r = R.colher(s, 0, pronto, () => seq.shift()!);
  assert.ok(r.ok && r.info);
  assert.equal(r.info.sorte, 'gigante');
  assert.equal(r.moedas, base * 3);
  assert.equal(r.info.guardou, 3);
  assert.equal(R.temNo(s, 'milho'), 3);
  assert.equal(r.info.replantou, true);
  assert.equal(s.plots[0].k, 'plantado');
  assert.deepEqual(s.col.milho, [1, 1, 0]);
  const r2 = R.colher(s, 0, pronto + 6 * 60_000, () => 0.001);
  assert.ok(r2.ok && r2.info?.sorte === 'dourada');
  assert.deepEqual(s.col.milho, [2, 1, 1]);
  assert.equal(R.temNo(s, 'milho'), 8);
});

test('celeiro: guarda até a capacidade, vende o resto, amplia', () => {
  const s = sitio();
  s.estoque = { ovo: R.CELEIRO_BASE - 1 };
  planta(s, 0, 'milho', VERAO);
  const r = R.colher(s, 0, VERAO + 6 * 60_000, () => 0.03); // gigante: 3, só cabe 1
  assert.ok(r.ok && r.info);
  assert.equal(r.info.guardou, 1);
  assert.equal(r.info.vendeu, 2);
  assert.equal(R.ocupado(s), R.capacidade(s));
  s.moedas = 10_000;
  assert.ok(R.ampliarCeleiro(s).ok);
  assert.equal(R.capacidade(s), R.CELEIRO_BASE + R.CELEIRO_MAIS);
  assert.equal(s.moedas, 10_000 - R.PRECO_CELEIRO[0]);
  const m = s.moedas;
  assert.ok(R.venderTudo(s, VERAO).ok);
  assert.equal(s.moedas, m + (R.CELEIRO_BASE - 1) * R.precoAgora(s, 'ovo', VERAO) + R.precoAgora(s, 'milho', VERAO));
  assert.equal(R.ocupado(s), 0);
  assert.equal(R.venderTudo(s, VERAO).ok, false);
});

test('pedidos: entregar com o que está no celeiro e receber o prêmio', () => {
  const s = sitio();
  const q = R.quadroDeAgora(s, VERAO);
  assert.equal(q.lista.length, 3);
  assert.deepEqual(R.gerarPedido(1, 2, 0, 5), R.gerarPedido(1, 2, 0, 5));
  q.lista[0] = { quem: 0, itens: [['alface', 2]], moedas: 50, xp: 3, carta: 'temporal', criado: VERAO, prazo: HORA, fim: 0 };
  s.mao = [];
  s.estoque = { alface: 1 };
  assert.equal(R.podeEntregar(s, q.lista[0]), false);
  assert.equal(R.entregarPedido(s, 0, VERAO).ok, false);
  s.estoque.alface = 3;
  const m = s.moedas;
  const r = R.entregarPedido(s, 0, VERAO + 1000);
  assert.ok(r.ok);
  assert.equal(r.carta, 'temporal');
  assert.deepEqual(s.mao, ['temporal']);
  assert.equal(s.moedas - m, 32 + 50);
  assert.equal(R.temNo(s, 'alface'), 1);
  assert.equal(s.pedidos!.lista[0].fim, 1);
  assert.equal(R.entregarPedido(s, 0, VERAO + 1000).ok, false);
});

test('celeiro: vender a sobra guarda o que os pedidos abertos pedem', () => {
  const s = sitio();
  const q = R.quadroDeAgora(s, VERAO);
  q.lista = [
    { quem: 0, itens: [['alface', 2]], moedas: 50, xp: 3, carta: null, criado: VERAO, prazo: HORA, fim: 0 },
    { quem: 1, itens: [['alface', 1], ['milho', 4]], moedas: 50, xp: 3, carta: null, criado: VERAO, prazo: HORA, fim: 0 },
    { quem: 2, itens: [['cenoura', 2]], moedas: 50, xp: 3, carta: null, criado: VERAO, prazo: HORA, fim: 1 },
  ];
  s.estoque = { alface: 5, milho: 2, cenoura: 2, ovo: 3 };
  assert.deepEqual(R.paraPedidos(s, VERAO), { alface: 3, milho: 4 });
  assert.equal(R.sobraDe(s, 'alface', VERAO), 2);
  assert.equal(R.sobraDe(s, 'milho', VERAO), 0);
  const m = s.moedas;
  assert.ok(R.venderTudo(s, VERAO, true).ok);
  assert.deepEqual(s.estoque, { alface: 3, milho: 2 });
  assert.equal(s.moedas - m, 2 * R.precoAgora(s, 'alface', VERAO) + 2 * R.precoAgora(s, 'cenoura', VERAO) + 3 * R.precoAgora(s, 'ovo', VERAO));
  assert.equal(R.venderTudo(s, VERAO, true).ok, false);
  // vencido o prazo, nada fica guardado
  assert.deepEqual(R.paraPedidos(s, VERAO + HORA + 1), {});
});

test('pedido vencido não se entrega e dá lugar a um novo', () => {
  const s = sitio();
  const q = R.quadroDeAgora(s, VERAO);
  q.lista[1] = { quem: 1, itens: [['cenoura', 3]], moedas: 40, xp: 2, carta: null, criado: VERAO, prazo: HORA, fim: 0 };
  s.estoque = { cenoura: 3 };
  assert.equal(R.prazoRestante(q.lista[1], VERAO + HORA + 1) < 0, true);
  R.atualizar(s, VERAO + HORA + 1);
  assert.equal(s.pedidos!.lista[1].criado, VERAO + HORA + 1);
  assert.equal(s.pedidos!.lista[1].fim, 0);
});

test('save de antes do estoque: pedido aceito e panela juntando devolvem para o celeiro', () => {
  const velho = JSON.parse(JSON.stringify(R.novoSitio(VERAO)));
  velho.estoque = { ovo: 2, laranja: 1 };
  delete velho.celeiro;
  velho.pedidos = { rodada: R.rodadaDe(VERAO), lista: [{ quem: 0, itens: [['cenoura', 3]], feito: [2], moedas: 40, xp: 2, carta: null, prazo: HORA, aceito: VERAO, fim: 0 }] };
  velho.fogao = [{ r: 'bolo', feito: [1], ini: 0 }, { r: 'suco', feito: [], ini: VERAO }];
  const s = R.validar(velho)!;
  assert.ok(s);
  assert.equal(s.pedidos, null);
  assert.deepEqual(s.estoque, { ovo: 4, laranja: 1, cenoura: 3 });
  assert.equal(s.celeiro, 0);
  assert.deepEqual(s.fogao, [null, { r: 'suco', ini: VERAO }]);
});

test('praga: para de crescer, tratar devolve o crescimento, milho protege, espalha', () => {
  const s = sitio();
  planta(s, 12, 'melancia', VERAO); // 2 h
  const p = s.plots[12] as Extract<R.Plot, { k: 'plantado' }>;
  p.praga = VERAO + HORA;
  assert.equal(R.crescido(p, VERAO + 2 * HORA), HORA);
  assert.equal(R.acaoPara(s, 12, VERAO + 2 * HORA), 'tratar');
  assert.equal(R.falta(p, VERAO + 2 * HORA), Infinity);
  assert.ok(R.tratar(s, 12, VERAO + 2 * HORA).ok);
  assert.equal(R.crescido(p, VERAO + 2 * HORA), HORA);
  assert.equal(R.falta(p, VERAO + 2 * HORA), 3600);

  // espalha para a vizinha sem milho do lado
  planta(s, 0, 'girassol', VERAO);
  planta(s, 1, 'girassol', VERAO);
  planta(s, 5, 'girassol', VERAO);
  planta(s, 10, 'milho', VERAO); // protege a 5
  s.ev = Math.floor((VERAO + 10 * HORA) / R.JANELA_EV); // sem eventos sorteados no meio
  (s.plots[0] as { praga?: number }).praga = VERAO;
  const { novidades } = R.atualizar(s, VERAO + R.PRAGA_ESPALHA + 1);
  assert.deepEqual(novidades.filter((n) => n.tipo === 'espalhou'), [{ tipo: 'espalhou', i: 1 }]);
  assert.equal((s.plots[5] as { praga?: number }).praga, undefined);
});

test('geada para o crescimento, cobrir evita', () => {
  const s = sitio();
  planta(s, 0, 'melancia', VERAO); // 2 h
  s.chuvas.push({ ini: VERAO + HORA, fim: VERAO + 2 * HORA, mult: 0, geada: 1 });
  assert.equal(R.crescido(s.plots[0], VERAO + 2 * HORA, s.chuvas), HORA);
  assert.equal(R.falta(s.plots[0], VERAO, s.chuvas), 3 * 3600);
  assert.equal(R.chovendo(s, VERAO + 1.5 * HORA), null);
  assert.ok(R.geada(s, VERAO));
  assert.ok(R.cobrir(s, VERAO).ok);
  assert.equal(R.geada(s, VERAO), null);
  assert.equal(R.falta(s.plots[0], VERAO, s.chuvas), 2 * 3600);
});

test('eventos sorteados: mesma sorte, mesmos eventos; nada antes do nível 3', () => {
  const a = R.eventoDaJanela(7, 1000);
  assert.deepEqual(a, R.eventoDaJanela(7, 1000));
  const s = R.novoSitio(VERAO);
  s.ev = 0;
  R.atualizar(s, VERAO);
  assert.equal(s.ev, Math.floor(VERAO / R.JANELA_EV));
  assert.equal(s.visita, null);
  // em muitas janelas aparece de tudo
  const tipos = new Set<string>();
  for (let w = 0; w < 400; w++) tipos.add(R.eventoDaJanela(3, w)?.tipo ?? 'nada');
  assert.deepEqual([...tipos].sort(), ['geada', 'nada', 'praga', 'visita']);
});

test('meta da estação dá relíquia para escolher', () => {
  const s = sitio();
  s.est!.meta = { tipo: 'colher', crop: 'alface', alvo: 2 };
  planta(s, 0, 'alface', VERAO);
  planta(s, 4, 'alface', VERAO);
  R.colher(s, 0, VERAO + HORA, SEM_SORTE);
  assert.equal(s.escolha, null);
  R.colher(s, 4, VERAO + HORA, SEM_SORTE);
  assert.ok(s.est!.feita);
  assert.equal(s.escolha!.length, 3);
  const id = s.escolha![1];
  assert.ok(R.escolherReliquia(s, 1).ok);
  assert.deepEqual(s.rel, [id]);
  assert.equal(s.escolha, null);
});

test('relíquias: bolsa aumenta a mão, regador alonga a chuva, estufa barra a geada', () => {
  const s = sitio();
  s.rel = ['bolsa', 'regador'];
  assert.equal(R.maoMax(s), 8);
  s.mao = ['chuva'];
  R.usarCarta(s, 0, VERAO);
  assert.equal(s.chuvas[0].fim - s.chuvas[0].ini, R.CHUVA_MIN * 1.5 * 60_000);
});

test('dias seguidos: sobe, perder um dia volta um degrau, carta no 3º', () => {
  const s = R.novoSitio(0);
  s.mao = [];
  const dia = (d: number) => new Date(2026, 11, d, 10).getTime();
  assert.equal(R.visitar(s, dia(1))!.n, 1);
  assert.equal(R.visitar(s, dia(1) + HORA), null);
  assert.equal(R.visitar(s, dia(2))!.n, 2);
  const p3 = R.visitar(s, dia(3))!;
  assert.equal(p3.n, 3);
  assert.ok(p3.carta);
  assert.equal(s.mao.length, 1);
  assert.equal(R.visitar(s, dia(6))!.n, 2);
  assert.equal(R.diaAnterior('2027-01-01'), '2026-12-31');
});

test('save antigo ganha os campos novos', () => {
  const velho = JSON.parse(JSON.stringify(R.novoSitio(0)));
  for (const k of ['pedidos', 'ev', 'visita', 'est', 'escolha', 'rel', 'seq', 'col', 'vistos']) delete velho[k];
  const s = R.validar(velho)!;
  assert.ok(s);
  assert.deepEqual(s.rel, []);
  assert.deepEqual(s.col, {});
  assert.equal(typeof s.ev, 'number');
  assert.ok(R.atualizar(s, VERAO));
});

test('nomes no plural e pedidos de gente diferente', () => {
  assert.equal(R.quantas('alface', 1), '1 alface');
  assert.equal(R.quantas('alface', 8), '8 alfaces');
  assert.equal(R.quantas('girassol', 3), '3 girassóis');
  assert.equal(R.quantas('milho', 2), '2 espigas de milho');
  for (let sorte = 0; sorte < 50; sorte++) {
    const s = R.novoSitio(0);
    s.sorte = sorte;
    const q = R.quadroDeAgora(s, VERAO);
    assert.equal(new Set(q.lista.map((p) => p.quem)).size, 3);
  }
});

test('ninho: ovos enquanto as galinhas estão acordadas, até encher; recolher guarda no celeiro', () => {
  const s = sitio();
  s.colheitas = 10;
  // começo de uma manhã do jogo (hora ACORDA)
  const dia = Math.ceil(VERAO / R.DIA_DO_JOGO) * R.DIA_DO_JOGO;
  const manha = dia + (R.ACORDA - 0.3 + 1) * R.DIA_DO_JOGO;
  assert.ok(!R.dormindo(manha + 1000));
  assert.ok(R.dormindo(manha - 1000));
  const um = R.OVO_GALINHA / R.GALINHAS_INICIAIS; // um ovo das 4 juntas
  s.ninho = manha;
  s.ovosP = 0;
  assert.equal(R.ovosNoNinho(s, manha + um * 2.5), 2);
  assert.ok(R.recolherOvos(s, manha + um * 2.5).ok);
  assert.equal(R.temNo(s, 'ovo'), 2);
  // o meio ovo que estava vindo continua vindo
  assert.equal(R.ovosNoNinho(s, manha + um * 3), 1);
  // de noite ninguém bota: do pôr ao nascer, nada muda
  const noite = manha + (R.DORME - R.ACORDA) * R.DIA_DO_JOGO;
  assert.ok(R.dormindo(noite + 1000));
  assert.equal(R.acordadas(noite, noite + (1 - R.DORME + R.ACORDA) * R.DIA_DO_JOGO), 0);
  assert.equal(R.ovosNoNinho(s, manha + R.DIA_DO_JOGO * 5), R.ninhoMax(s));
  assert.ok(R.recolherOvos(s, manha + R.DIA_DO_JOGO * 5).ok);
  assert.equal(R.ovosNoNinho(s, manha + R.DIA_DO_JOGO * 5), 0);
  assert.equal(R.recolherOvos(s, manha + R.DIA_DO_JOGO * 5).ok, false);
  // sitio novo: o ninho só abre depois das primeiras colheitas
  const novo = R.novoSitio(0);
  assert.equal(R.ovosNoNinho(novo, R.DIA_DO_JOGO * 10), 0);
});

test('galinheiro: mais galinhas, mais ovos e ninho maior', () => {
  const s = sitio();
  s.colheitas = 10;
  s.moedas = 5000;
  const dia = Math.ceil(VERAO / R.DIA_DO_JOGO) * R.DIA_DO_JOGO;
  const manha = dia + (R.ACORDA - 0.3 + 1) * R.DIA_DO_JOGO;
  s.ninho = manha;
  assert.equal(R.comprarGalinha(s, manha).ok, false); // sem galinheiro
  s.xp = 0;
  assert.equal(R.construirGalinheiro(s).ok, false); // nível baixo
  s.xp = 5000;
  assert.ok(R.construirGalinheiro(s).ok);
  assert.equal(s.moedas, 5000 - R.PRECO_GALINHEIRO);
  // 4 galinhas por um tempo, depois 8: o que já estava vindo não se perde
  const t = R.OVO_GALINHA / 4; // 1 ovo com 4
  for (let k = 0; k < 4; k++) assert.ok(R.comprarGalinha(s, manha + t).ok);
  assert.equal(s.galinhas, 8);
  assert.equal(R.ovosNoNinho(s, manha + t), 1);
  assert.equal(R.ovosNoNinho(s, manha + t * 2), 3);
  assert.equal(R.ninhoMax(s), 12);
  while (s.galinhas < R.GALINHAS_MAX) assert.ok(R.comprarGalinha(s, manha).ok);
  assert.equal(R.comprarGalinha(s, manha).ok, false);
  // save antigo ganha as 4 galinhas
  const velho = JSON.parse(JSON.stringify(R.novoSitio(0)));
  delete velho.galinhas;
  delete velho.galinheiro;
  delete velho.ovosP;
  const v = R.validar(velho)!;
  assert.equal(v.galinhas, 4);
  assert.equal(v.galinheiro, 0);
});

test('laranjeiras dão fruta de tempos em tempos', () => {
  const s = sitio();
  assert.ok(R.arvorePronta(s, 0, VERAO));
  assert.ok(R.colherArvore(s, 0, VERAO).ok);
  assert.equal(s.estoque.laranja, R.FRUTAS_POR_ARVORE);
  assert.equal(R.colherArvore(s, 0, VERAO + 1000).ok, false);
  assert.ok(R.colherArvore(s, 0, VERAO + R.FRUTA_TEMPO).ok);
  assert.ok(R.venderItem(s, 'laranja', VERAO).ok);
  assert.equal(R.temNo(s, 'laranja'), 0);
});

test('cozinha: só começa com tudo no celeiro, cozinha e serve', () => {
  const s = sitio();
  s.estoque = { ovo: 2 };
  assert.equal(R.cozinhar(s, 0, 'mexidos', VERAO).ok, false); // falta ovo
  assert.deepEqual(R.faltaPara(s, R.RECEITA.bolo), ['3 cenouras']);
  assert.equal(R.cozinhar(s, 0, 'bolo', VERAO).ok, false);
  s.estoque.cenoura = 4;
  assert.ok(R.cozinhar(s, 0, 'bolo', VERAO).ok);
  assert.deepEqual(s.estoque, { cenoura: 1 });
  const p = s.fogao[0]!;
  assert.equal(R.estadoPanela(p, VERAO + 1000), 'cozinhando');
  assert.equal(R.servir(s, 0, VERAO + 1000).ok, false);
  const m = s.moedas;
  assert.ok(R.servir(s, 0, VERAO + R.RECEITA.bolo.tempo * 1000).ok);
  assert.equal(s.moedas, m + R.RECEITA.bolo.venda);
  assert.equal(s.fogao[0], null);
  // começa com um fogão; o segundo se compra
  assert.equal(s.fogao.length, 1);
  assert.equal(R.cozinhar(s, 1, 'mexidos', VERAO).ok, false);
  const antes = s.moedas;
  assert.ok(R.comprarFogao(s).ok);
  assert.equal(s.moedas, antes - R.PRECO_FOGAO[0]);
  assert.equal(R.precoFogao(s), R.PRECO_FOGAO[1]);
  assert.ok(R.comprarFogao(s).ok);
  assert.equal(R.precoFogao(s), null);
  assert.equal(R.comprarFogao(s).ok, false);
  // save da 0.9.0, com 2 fogões, fica com 2
  const velho = JSON.parse(JSON.stringify(R.novoSitio(0)));
  velho.fogao = [null, null];
  assert.equal(R.validar(velho)!.fogao.length, 2);
  delete velho.fogao;
  assert.equal(R.validar(velho)!.fogao.length, 1);
});

test('mercado: o preço muda a cada hora, uma coisa paga o dobro e outra a metade', () => {
  const s = sitio();
  const h = R.horaDoMercado(VERAO);
  const m = R.mercado(s, h);
  assert.notEqual(m.alta, m.baixa);
  assert.deepEqual(R.mercado(s, h), m); // o mesmo na mesma hora
  assert.equal(R.precoAgora(s, m.alta, VERAO), R.precoDe(m.alta) * R.ALTA);
  assert.equal(R.precoAgora(s, m.baixa, VERAO), Math.max(1, Math.round(R.precoDe(m.baixa) * R.BAIXA)));
  for (const f of Object.values(m.fator)) assert.ok(f! >= R.BAIXA && f! <= R.ALTA);
  // ao longo do dia a alta passa por várias coisas
  const altas = new Set(Array.from({ length: 24 }, (_, k) => R.mercado(s, h + k).alta));
  assert.ok(altas.size >= 4);
  assert.equal(R.fimDoMercado(VERAO), (h + 1) * R.HORA_MERCADO);
  // vender na alta paga o dobro
  s.estoque = { [m.alta]: 3 };
  const antes = s.moedas;
  assert.ok(R.venderItem(s, m.alta, VERAO).ok);
  assert.equal(s.moedas - antes, 3 * R.precoDe(m.alta) * R.ALTA);
  // no começo só entra no sorteio o que já dá para ter
  const novo = R.novoSitio(VERAO);
  for (let k = 0; k < 30; k++) {
    const mm = R.mercado(novo, h + k);
    assert.ok(['alface', 'cenoura'].includes(mm.alta));
  }
});

test('melhorias: cada nível custa mais e deixa o sítio mais forte', () => {
  const s = sitio();
  s.moedas = 1_000_000;
  // regador: só nas plantas plantadas depois
  planta(s, 0, 'milho', VERAO);
  const m0 = s.moedas;
  assert.ok(R.melhorar(s, 'regador', VERAO).ok);
  assert.equal(s.moedas, m0 - R.MELHORIA.regador.precos[0]);
  planta(s, 1, 'milho', VERAO);
  const t = R.CROP.milho.tempo * 1000;
  assert.equal(R.pronta(s.plots[1], VERAO + t / 1.1 + 10), true);
  assert.equal(R.pronta(s.plots[0], VERAO + t / 1.1 + 10), false);
  assert.equal(R.falta(s.plots[1], VERAO), Math.ceil(t / 1.1 / 1000));
  // até o máximo, e não passa
  for (let k = 1; k < R.MELHORIA.regador.precos.length; k++) assert.ok(R.melhorar(s, 'regador', VERAO).ok);
  assert.equal(R.melhorar(s, 'regador', VERAO).ok, false);
  assert.equal(R.precoMelhoria(s, 'regador'), null);
  // adubo no máximo: sempre uma a mais
  for (const _ of R.MELHORIA.adubo.precos) assert.ok(R.melhorar(s, 'adubo', VERAO).ok);
  s.estoque = {};
  planta(s, 2, 'alface', VERAO);
  assert.ok(R.colher(s, 2, VERAO + 60_000, () => 0.5).ok);
  assert.equal(R.temNo(s, 'alface'), 2);
  // banca: vende mais caro
  const antes = R.precoAgora(s, 'alface', VERAO);
  assert.ok(R.melhorar(s, 'banca', VERAO).ok);
  assert.ok(R.precoAgora(s, 'alface', VERAO) >= antes);
  assert.equal(R.precoAgora(s, 'melancia', VERAO), Math.round(R.precoDe('melancia') * (R.mercado(s, R.horaDoMercado(VERAO)).fator.melancia ?? 1) * 1.05));
  // panelas de ferro: o prato que entra no fogo depois sai mais rápido e mais caro
  assert.ok(R.melhorar(s, 'panela', VERAO).ok);
  s.estoque = { ovo: 3 };
  assert.ok(R.cozinhar(s, 0, 'mexidos', VERAO).ok);
  const r = R.RECEITA.mexidos;
  assert.equal(R.estadoPanela(s.fogao[0]!, VERAO + r.tempo * 900), 'pronta');
  const sv = R.servir(s, 0, VERAO + r.tempo * 900);
  assert.ok(sv.ok && sv.moedas === Math.round(r.venda * 1.1));
  // nível baixo não deixa
  const novo = R.novoSitio(VERAO);
  novo.moedas = 100_000;
  assert.equal(R.melhorar(novo, 'banca', VERAO).ok, false);
});

test('trato: galinhas botam mais rápido; o que já estava vindo não muda', () => {
  const s = sitio();
  s.colheitas = 10;
  const dia = Math.ceil(VERAO / R.DIA_DO_JOGO) * R.DIA_DO_JOGO;
  const manha = dia + (R.ACORDA - 0.3 + 1) * R.DIA_DO_JOGO;
  s.ninho = manha;
  s.ovosP = 0;
  const um = R.OVO_GALINHA / R.GALINHAS_INICIAIS;
  assert.ok(R.melhorar(s, 'trato', manha + um * 0.5).ok); // meio ovo vindo
  assert.equal(R.ovosNoNinho(s, manha + um * 0.5 + (um * 0.5) / 1.15 + 5), 1);
});

test('curral e apiário: constrói, produz com o tempo até encher, recolhe para o celeiro, compra mais bichos', () => {
  const s = sitio();
  s.moedas = 100_000;
  const c = R.CRIACAO.vaca;
  assert.equal(R.recolherCriacao(s, 'vaca', VERAO).ok, false);
  assert.equal(R.comprarBicho(s, 'vaca', VERAO).ok, false);
  assert.ok(R.construirCriacao(s, 'vaca', VERAO).ok);
  assert.equal(s.moedas, 100_000 - c.preco);
  assert.equal(R.construirCriacao(s, 'vaca', VERAO).ok, false);
  assert.equal(R.prontosNaCriacao(s, 'vaca', VERAO + c.tempo - 1), 0);
  assert.equal(R.proximoDaCriacao(s, 'vaca', VERAO), c.tempo);
  assert.equal(R.prontosNaCriacao(s, 'vaca', VERAO + c.tempo * 2.5), 2);
  // comprar outra vaca não perde o meio litro que estava vindo
  const m = s.moedas;
  assert.ok(R.comprarBicho(s, 'vaca', VERAO + c.tempo * 2.5).ok);
  assert.equal(s.moedas, m - c.mais(1));
  assert.equal(R.prontosNaCriacao(s, 'vaca', VERAO + c.tempo * 2.75), 3);
  assert.ok(R.recolherCriacao(s, 'vaca', VERAO + c.tempo * 2.75).ok);
  assert.equal(R.temNo(s, 'leite'), 3);
  // enche e para
  assert.equal(R.prontosNaCriacao(s, 'vaca', VERAO + c.tempo * 100), c.cabe * 2);
  assert.equal(R.proximoDaCriacao(s, 'vaca', VERAO + c.tempo * 100), 0);
  // até o máximo
  while (R.precoBicho(s, 'vaca') !== null) assert.ok(R.comprarBicho(s, 'vaca', VERAO).ok);
  assert.equal(R.bichos(s, 'vaca'), c.max);
  // o leite entra no mercado e nas receitas
  assert.ok([...Array(48)].some((_, k) => R.mercado(s, R.horaDoMercado(VERAO) + k).alta === 'leite'));
  s.estoque = { leite: 6 };
  assert.ok(R.cozinhar(s, 0, 'queijo', VERAO).ok);
  // apiário: nível 6
  const novo = R.novoSitio(VERAO);
  novo.moedas = 100_000;
  assert.equal(R.construirCriacao(novo, 'abelha', VERAO).ok, false);
});

test('save de antes das melhorias e criações abre sem nada disso; lixo é descartado', () => {
  const s = sitio() as unknown as Record<string, unknown>;
  delete s.melhorias;
  delete s.criacao;
  const v = R.validar(JSON.parse(JSON.stringify(s)))!;
  assert.deepEqual(v.melhorias, {});
  assert.deepEqual(v.criacao, {});
  const w = R.validar(JSON.parse(JSON.stringify({ ...s, melhorias: { regador: 99, foo: 2 }, criacao: { vaca: { n: 9, t: 5, p: 1 }, gato: { n: 1 } } })))!;
  assert.deepEqual(w.melhorias, { regador: R.MELHORIA.regador.precos.length });
  assert.deepEqual(w.criacao, { vaca: { n: R.CRIACAO.vaca.max, t: 5, p: 1 } });
});

test('guia: um objetivo de cada vez, o prêmio só entra ao receber', () => {
  const s = R.novoSitio(VERAO);
  assert.equal(R.objetivoAtual(s)!.id, 'colher');
  assert.equal(R.receberObjetivo(s, VERAO).ok, false);
  for (let k = 0; k < 3; k++) {
    s.plots[1] = { k: 'plantado', crop: 'alface', t: VERAO - MIN };
    assert.ok(R.colher(s, 1, VERAO, SEM_SORTE).ok);
  }
  assert.equal(R.progressoObjetivo(s), 3);
  assert.ok(R.objetivoFeito(s));
  const antes = s.moedas;
  const r = R.receberObjetivo(s, VERAO);
  assert.ok(r.ok && r.premio.moedas === 30);
  assert.equal(s.moedas, antes + 30);
  // o que foi feito antes da vez não conta: o próximo começa do zero
  assert.equal(R.objetivoAtual(s)!.id, 'ovos');
  assert.equal(R.progressoObjetivo(s), 0);
  // objetivo de nível olha o sítio, não um contador
  s.guia = { k: R.OBJETIVOS.findIndex((o) => o.id === 'nivel2'), p: 0 };
  assert.equal(R.objetivoFeito(s), false);
  s.xp = R.xpDoNivel(1);
  assert.ok(R.objetivoFeito(s));
  s.mao = [];
  const c = R.receberObjetivo(s, VERAO);
  assert.ok(c.ok && c.premio.carta === 'chuva');
  assert.deepEqual(s.mao, ['chuva']);
  // mão cheia: a carta vira moedas
  s.guia = { k: R.OBJETIVOS.findIndex((o) => o.id === 'nivel2'), p: 0 };
  s.mao = Array(R.maoMax(s)).fill('adubo');
  const m = R.receberObjetivo(s, VERAO);
  assert.ok(m.ok && !m.premio.carta && m.premio.moedas === R.CARTA.chuva.preco);
});

test('todo objetivo do guia dá para cumprir no nível em que aparece', () => {
  const ids = new Set(R.OBJETIVOS.map((o) => o.id));
  assert.equal(ids.size, R.OBJETIVOS.length);
  for (const o of R.OBJETIVOS) {
    assert.ok(o.alvo > 0 && o.txt && o.dica, o.id);
    if (o.premio.carta) assert.ok(R.CARTA[o.premio.carta], o.id);
  }
  // as cartas de prêmio vêm depois do nível em que a carta existe
  const nivelAte = (k: number) => Math.max(1, ...R.OBJETIVOS.slice(0, k + 1).filter((o) => o.tipo === 'nivel').map((o) => o.alvo));
  R.OBJETIVOS.forEach((o, k) => {
    if (o.premio.carta) assert.ok(R.CARTA[o.premio.carta].nivel <= nivelAte(k), o.id);
  });
});

test('tarefas do dia: só depois do guia, três diferentes, as mesmas no mesmo dia, baú no fim', () => {
  const s = sitio();
  s.guia = { k: 0, p: 0 };
  assert.equal(R.tarefasDeHoje(s, VERAO), null);
  s.guia = { k: R.OBJETIVOS.length, p: 0 };
  const d = R.tarefasDeHoje(s, VERAO)!;
  // a primeira (abrir a roça) já vem feita; as outras três são diferentes
  assert.equal(d.lista.length, 4);
  assert.equal(d.lista[0].tipo, 'abrir');
  assert.ok(R.tarefaFeita(d.lista[0]));
  assert.equal(new Set(d.lista.map((t) => t.tipo)).size, 4);
  assert.deepEqual(R.sortearTarefas(s.sorte, d.dia, 20), R.sortearTarefas(s.sorte, d.dia, 20));
  for (const t of d.lista) assert.ok(R.textoTarefa(t).length > 5);
  assert.equal(R.receberTarefa(s, 1, VERAO).ok, false);
  assert.equal(R.abrirBau(s, VERAO).ok, false);
  for (const t of d.lista) t.p = t.alvo;
  assert.equal(R.tarefasParaReceber(s), 4);
  const antes = s.moedas;
  for (let k = 0; k < 4; k++) assert.ok(R.receberTarefa(s, k, VERAO).ok);
  assert.equal(s.moedas, antes + d.lista.reduce((a, t) => a + t.moedas, 0));
  assert.equal(R.receberTarefa(s, 0, VERAO).ok, false);
  assert.equal(R.tarefasParaReceber(s), 1);
  s.mao = [];
  const b = R.abrirBau(s, VERAO);
  assert.ok(b.ok && b.premio.carta && b.premio.moedas);
  assert.equal(s.mao.length, 1);
  assert.equal(R.abrirBau(s, VERAO).ok, false);
  assert.equal(R.tarefasParaReceber(s), 0);
});

test('tarefas do dia: contam o que se faz e, virando o dia, a feita e não recebida paga sozinha', () => {
  const s = sitio();
  s.guia = { k: R.OBJETIVOS.length, p: 0 };
  R.tarefasDeHoje(s, VERAO);
  s.dia!.lista = [
    { tipo: 'colher', crop: 'cenoura', alvo: 2, p: 0, moedas: 100, xp: 5, pago: 0 },
    { tipo: 'colher', alvo: 3, p: 0, moedas: 100, xp: 5, pago: 0 },
    { tipo: 'moedas', alvo: 50, p: 0, moedas: 100, xp: 5, pago: 0 },
  ];
  const colhe = (crop: R.CropId) => {
    s.plots[12] = { k: 'plantado', crop, t: VERAO - HORA * 3 };
    assert.ok(R.colher(s, 12, VERAO, SEM_SORTE).ok);
  };
  colhe('alface');
  assert.deepEqual(s.dia!.lista.map((t) => t.p), [0, 1, 0]);
  colhe('cenoura');
  colhe('cenoura');
  assert.deepEqual(s.dia!.lista.map((t) => t.p), [2, 3, 0]);
  assert.ok(R.venderTudo(s, VERAO).ok);
  assert.equal(s.dia!.lista[2].p, 50);
  // save vai e volta inteiro
  const volta = R.validar(JSON.parse(JSON.stringify(s)))!;
  assert.deepEqual(volta.dia, s.dia);
  assert.deepEqual(volta.guia, s.guia);
  const antes = s.moedas;
  const amanha = VERAO + 24 * HORA;
  const novo = R.tarefasDeHoje(s, amanha)!;
  assert.equal(s.moedas, antes + 300);
  assert.equal(novo.dia, R.chaveDoDia(amanha));
  assert.ok(novo.lista.slice(1).every((t) => t.p === 0 && !t.pago));
  assert.ok(R.tarefaFeita(novo.lista[0]) && !novo.lista[0].pago);
});

test('save de antes do guia: quem está no começo ganha o guia, quem já passou do nível 4 vai direto às tarefas', () => {
  const novato = JSON.parse(JSON.stringify(R.novoSitio(0)));
  delete novato.guia;
  delete novato.dia;
  assert.deepEqual(R.validar(novato)!.guia, { k: 0, p: 0 });
  const velho = JSON.parse(JSON.stringify(sitio()));
  delete velho.guia;
  velho.dia = { dia: 'x', lista: [{ tipo: 'nada' }] };
  const s = R.validar(velho)!;
  assert.ok(R.guiaAcabou(s));
  assert.equal(s.dia, null);
  assert.ok(R.tarefasDeHoje(s, VERAO));
});

test('colheita em série, o que cada nível libera e o resumo de quem volta', () => {
  assert.equal(R.xpDaSerie(4), 0);
  assert.equal(R.xpDaSerie(5), 2);
  assert.equal(R.xpDaSerie(14), 4);
  assert.ok(R.novidadesDoNivel(2).some((x) => /milho/.test(x)));
  assert.ok(R.novidadesDoNivel(2).some((x) => /Cozinha/.test(x)));
  assert.ok(R.novidadesDoNivel(4).some((x) => /curral/.test(x)));
  // do 11 em diante todo nível tem pelo menos o prêmio
  assert.deepEqual(R.novidadesDoNivel(40), [`Prêmio: ${(6000).toLocaleString('pt-BR')} moedas e uma carta rara`]);
  assert.equal(R.proximaNovidade(6)!.nivel, 7);
  assert.ok(R.novidadesDoNivel(7).some((x) => /pimenta/.test(x)));
  assert.equal(R.proximaNovidade(30)!.nivel, 31);
  const v = sitio();
  v.plots[0] = { k: 'plantado', crop: 'alface', t: VERAO - MIN };
  v.plots[1] = { k: 'plantado', crop: 'melancia', t: VERAO - MIN };
  v.arvores = [VERAO - R.FRUTA_TEMPO, VERAO, VERAO];
  const p = R.prontos(v, VERAO);
  assert.equal(p.canteiros, 1);
  assert.equal(p.arvores, 1);
  assert.ok(R.totalProntos(p) >= 2);
  assert.ok(R.resumoDaVolta(p).includes('1 canteiro pronto'));
  assert.ok(R.resumoDaVolta(p).includes('1 laranjeira carregada'));
});

test('enxada: arranca o que está crescendo, deixa arado e não mexe na que está pronta', () => {
  const s = sitio();
  planta(s, 0, 'melancia', VERAO);
  assert.equal(R.acaoPara(s, 0, VERAO + 1000), 'esperar');
  assert.equal(R.acaoPara(s, 0, VERAO + 1000, true), 'arrancar');
  const moedas = s.moedas;
  assert.ok(R.arrancar(s, 0, VERAO + 1000).ok);
  assert.deepEqual(s.plots[0], { k: 'arado' });
  assert.equal(s.moedas, moedas);
  // pronta: com a enxada na mão o toque ainda colhe
  planta(s, 1, 'alface', VERAO);
  assert.equal(R.acaoPara(s, 1, VERAO + HORA, true), 'colher');
  assert.equal(R.arrancar(s, 1, VERAO + HORA).ok, false);
  assert.equal(R.arrancar(s, 2, VERAO).ok, false);
});

test('praga mata em PRAGA_MATA: a planta fica morta até arrancar e não é vizinha de ninguém', () => {
  const s = sitio();
  s.rel.push('espantalho'); // sem passar para a vizinha
  s.ev = Math.floor((VERAO + 10 * HORA) / R.JANELA_EV); // sem eventos sorteados no meio
  planta(s, 0, 'milho', VERAO);
  planta(s, 1, 'tomate', VERAO);
  (s.plots[0] as { praga?: number }).praga = VERAO + 1000;
  assert.deepEqual(R.atualizar(s, VERAO + R.PRAGA_MATA).novidades.filter((n) => n.tipo === 'morreu'), []);
  const { novidades } = R.atualizar(s, VERAO + 1000 + R.PRAGA_MATA);
  assert.deepEqual(novidades.filter((n) => n.tipo === 'morreu'), [{ tipo: 'morreu', i: 0, crop: 'milho' }]);
  const depois = VERAO + 2 * HORA;
  assert.equal(R.acaoPara(s, 0, depois), 'arrancar');
  assert.equal(R.tratar(s, 0, depois).ok, false);
  assert.equal(R.pronta(s.plots[0], depois, s.chuvas), false);
  // milho morto não ajuda o tomate
  assert.equal(R.bonusDe(s, 1, 'tomate', depois).some((b) => b.txt === 'milho do lado'), false);
  const p = R.prontos(s, depois);
  assert.equal(p.pragas, 0);
  assert.equal(p.mortas, 1);
  // sobrevive ao save
  const v = R.validar(JSON.parse(JSON.stringify(s)))!;
  assert.equal((v.plots[0] as { morta?: number }).morta, 1);
  assert.ok(R.arrancar(s, 0, depois).ok);
  assert.deepEqual(s.plots[0], { k: 'arado' });
});

test('praga pega planta pronta, em duas na roça grande, e a que recebeu não passa adiante', () => {
  // acha uma janela de praga para a sorte 3
  let w = 0;
  while (R.eventoDaJanela(3, w)?.tipo !== 'praga') w++;
  const ev = R.eventoDaJanela(3, w)!;
  const s = sitio(ev.quando - HORA);
  s.sorte = 3;
  s.ev = w - 1;
  for (let i = 0; i < R.PRAGA_DUPLA; i++) planta(s, i, 'alface', ev.quando - HORA); // todas prontas há tempo
  const { novidades } = R.atualizar(s, ev.quando + 1);
  assert.equal(novidades.filter((n) => n.tipo === 'praga').length, 2);
  const com = () => s.plots.filter((p) => p.k === 'plantado' && p.praga !== undefined).length;
  assert.equal(com(), 2);
  // com praga não se colhe: primeiro tira
  const i = s.plots.findIndex((p) => p.k === 'plantado' && p.praga !== undefined);
  assert.equal(R.acaoPara(s, i, ev.quando + 2), 'tratar');
  // muito tempo depois: cada uma passou para uma vizinha só (no máximo 4), e as quatro morreram
  s.ev = w + 100;
  R.atualizar(s, ev.quando + 10 * HORA);
  assert.ok(com() <= 4);
  assert.equal(s.plots.filter((p) => p.k === 'plantado' && p.morta).length, com());
});

test('corvo: só no nível certo, pousa em planta crescida, espantar dá xp, senão come', () => {
  const novo = R.novoSitio(VERAO);
  assert.equal(R.pousarCorvo(novo, VERAO, () => 0), -1);
  const s = sitio();
  planta(s, 3, 'melancia', VERAO); // 2 h
  planta(s, 4, 'melancia', VERAO);
  (s.plots[4] as { praga?: number }).praga = VERAO;
  assert.equal(R.pousarCorvo(s, VERAO + 60_000, () => 0), -1); // ainda é broto
  const t = VERAO + 1.5 * HORA;
  assert.equal(R.pousarCorvo(s, t, () => 0.99), 3); // a com praga ele não quer
  assert.ok(s.vistos.includes('corvo'));
  const xp = s.xp;
  assert.ok(R.espantar(s).ok);
  assert.equal(s.xp, xp + R.XP_CORVO);
  assert.equal(s.plots[3].k, 'plantado');
  assert.ok(R.corvoComeu(s, 3, t).ok);
  assert.deepEqual(s.plots[3], { k: 'arado' });
  assert.equal(R.corvoComeu(s, 3, t).ok, false);
  // o espantalho dobra a espera
  const semEle = R.esperaDoCorvo(s, () => 0.5);
  s.rel.push('espantalho');
  assert.equal(R.esperaDoCorvo(s, () => 0.5), semEle * 2);
});

test('diário da roça: corvo, praga morta e geada coberta ficam anotados; coberta dura até a geada passar', () => {
  const s = sitio();
  s.ev = Math.floor((VERAO + 10 * HORA) / R.JANELA_EV);
  s.moedas = 1000;
  planta(s, 3, 'melancia', VERAO);
  planta(s, 0, 'milho', VERAO);
  const t = VERAO + 1.5 * HORA;
  assert.ok(R.corvoComeu(s, 3, t).ok);
  assert.deepEqual(s.diario, [{ t, k: 'corvo', crop: 'melancia' }]);
  (s.plots[0] as { praga?: number }).praga = t;
  R.atualizar(s, t + R.PRAGA_MATA + 1);
  assert.deepEqual(s.diario!.at(-1), { t: t + R.PRAGA_MATA, k: 'morreu', crop: 'milho' });
  assert.equal(s.diario!.filter(R.perdeu).length, 2);
  // geada anunciada: cobrir tira a geada do crescimento, mas a tela ainda sabe que está geando e coberto
  const ini = t + 3 * HORA;
  s.chuvas.push({ ini, fim: ini + R.GEADA_DURA, mult: 0, geada: 1 });
  assert.equal(R.cobertas(s, ini - 1000), null);
  assert.ok(R.cobrir(s, ini - 1000).ok);
  assert.equal(R.geada(s, ini - 1000), null);
  assert.deepEqual(R.cobertas(s, ini - 1000), { ini, fim: ini + R.GEADA_DURA });
  assert.equal(R.geando(s, ini - 1000), null);
  assert.equal(R.geando(s, ini + 1000), ini + R.GEADA_DURA);
  assert.equal(s.diario!.at(-1)!.k, 'cobriu');
  R.atualizar(s, ini + R.GEADA_DURA + 1);
  assert.equal(s.coberta, null);
  assert.equal(R.geando(s, ini + R.GEADA_DURA + 1), null);
  // passa pela validação (vai e volta da nuvem)
  const v = R.validar(JSON.parse(JSON.stringify(s)))!;
  assert.deepEqual(v.diario, s.diario);
  // o diário não cresce sem fim
  for (let k = 0; k < 40; k++) {
    s.plots[3] = { k: 'plantado', crop: 'melancia', t: VERAO };
    R.corvoComeu(s, 3, ini + k);
  }
  assert.equal(s.diario!.length, R.DIARIO_MAX);
});

test('proteções das obras: latas no espantalho afastam o corvo, joaninhas seguram a praga', () => {
  const s = sitio();
  const espera = R.esperaDoCorvo(s, () => 0.5);
  assert.equal(R.tempoDoCorvo(s), R.CORVO_COME);
  assert.equal(R.pragaMata(s), R.PRAGA_MATA);
  s.melhorias.latas = 2;
  assert.equal(R.esperaDoCorvo(s, () => 0.5), Math.round(espera * (1 + 2 * R.LATAS_ESPERA)));
  assert.equal(R.tempoDoCorvo(s), R.CORVO_COME + 2 * R.LATAS_TEMPO);
  s.melhorias.joaninha = 3;
  assert.equal(R.pragaMata(s), R.PRAGA_MATA + 3 * R.JOANINHA_TEMPO);
  // com joaninhas a planta com praga dura mais
  s.rel.push('espantalho');
  s.ev = Math.floor((VERAO + 10 * HORA) / R.JANELA_EV);
  planta(s, 0, 'milho', VERAO);
  (s.plots[0] as { praga?: number }).praga = VERAO;
  assert.deepEqual(R.atualizar(s, VERAO + R.PRAGA_MATA + 1000).novidades, []);
  assert.equal(R.atualizar(s, VERAO + R.pragaMata(s) + 1000).novidades[0].tipo, 'morreu');
  // e, no máximo, barra mais da metade das pragas sorteadas
  const com = R.novoSitio(VERAO);
  com.xp = 99999;
  com.melhorias.joaninha = 5;
  let pragas = 0;
  let evitadas = 0;
  for (let w = 0; w < 400; w++) {
    const jan = Math.floor(VERAO / R.JANELA_EV) + w;
    com.plots[0] = { k: 'plantado', crop: 'alface', t: jan * R.JANELA_EV - 5 * HORA };
    com.ev = jan - 1;
    const { novidades } = R.atualizar(com, (jan + 1) * R.JANELA_EV - 1);
    pragas += novidades.filter((n) => n.tipo === 'praga').length;
    evitadas += novidades.filter((n) => n.tipo === 'joaninha').length;
  }
  assert.ok(evitadas > pragas, `${evitadas} evitadas, ${pragas} pragas`);
  assert.ok(pragas > 0);
});

test('adubo: a colheita a mais vai para o celeiro e não conta como vendida por celeiro cheio', () => {
  const s = sitio();
  s.melhorias.adubo = 5; // 100% de chance
  planta(s, 0, 'alface', VERAO);
  const r = R.colher(s, 0, VERAO + HORA, () => 0.99);
  assert.ok(r.ok && r.info);
  assert.equal(r.info.guardou, 2);
  assert.equal(r.info.vendeu, 0);
  // com o celeiro cheio de verdade, as duas são vendidas
  s.estoque.alface = R.capacidade(s);
  planta(s, 0, 'alface', VERAO);
  const c = R.colher(s, 0, VERAO + HORA, () => 0.99);
  assert.ok(c.ok && c.info);
  assert.equal(c.info.guardou, 0);
  assert.equal(c.info.vendeu, 2);
});

// ---------- depois do nível 10 (2026-12-15) ----------

test('maestria: estrelas pela quantidade colhida, com bônus de venda, de crescimento e de dourada', () => {
  const s = sitio();
  const [a, b, c] = R.metaEstrelas('alface');
  assert.equal(R.estrelas(s, 'alface'), 0);
  s.col.alface = [a - 1, 0, 0];
  planta(s, 12, 'alface', VERAO);
  const r = R.colher(s, 12, VERAO + 15_000, () => 0.99);
  assert.ok(r.ok && r.info?.estrela === 1);
  assert.equal(R.estrelas(s, 'alface'), 1);
  assert.ok(R.bonusDe(s, 12, 'alface', VERAO).some((x) => x.txt === '1 estrela' && x.pct === 10));
  assert.ok(!R.adiantoPlantio(s, 12, VERAO, 'alface').some((x) => x.txt === 'maestria'));
  s.col.alface = [b, 0, 0];
  assert.ok(R.adiantoPlantio(s, 12, VERAO, 'alface').some((x) => x.txt === 'maestria'));
  assert.equal(R.chanceDourada('alface', s), R.DOURADA);
  s.col.alface = [c, 0, 0];
  assert.equal(R.estrelas(s, 'alface'), 3);
  assert.equal(R.chanceDourada('alface', s), R.DOURADA * 2);
});

test('a cana rebrota sozinha depois de cortada', () => {
  const s = sitio();
  planta(s, 12, 'cana', VERAO);
  const t = VERAO + R.CROP.cana.tempo * 1000;
  const r = R.colher(s, 12, t, () => 0.99);
  assert.ok(r.ok && r.info?.replantou);
  const p = s.plots[12];
  assert.ok(p.k === 'plantado' && p.crop === 'cana' && p.t === t);
});

test('prêmio de nível: do 11 em diante, e o save antigo recebe os que já passou', () => {
  assert.equal(R.premioDoNivel(1, 10), null);
  assert.ok(R.premioDoNivel(1, 11)?.carta);
  assert.ok(R.novidadesDoNivel(11).length > 0);
  assert.ok(R.novidadesDoNivel(20).length > 0);
  const velho = JSON.parse(JSON.stringify(R.novoSitio(0)));
  delete velho.niv;
  velho.xp = [...Array(19)].reduce((a, _, k) => a + R.xpDoNivel(k + 1), 0); // nível 20
  const s = R.validar(velho)!;
  assert.equal(R.nivelDe(s.xp).nivel, 20);
  assert.deepEqual(R.niveisParaReceber(s), [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  const antes = s.moedas;
  const r = R.receberNivel(s);
  assert.ok(r.ok);
  assert.ok(s.moedas > antes);
  assert.equal(s.mao.length, R.maoMax(s));
  assert.deepEqual(R.niveisParaReceber(s), []);
  assert.equal(R.receberNivel(s).ok, false);
  // sítio novo: só quando chegar no 11
  assert.deepEqual(R.niveisParaReceber(R.novoSitio(0)), []);
});

test('moinho: constrói, mói o trigo e o saco de farinha vai para o celeiro', () => {
  const s = sitio();
  assert.equal(R.produzir(s, 'moinho', 0, 'farinha', VERAO).ok, false);
  assert.ok(R.construirFabrica(s, 'moinho').ok);
  assert.equal(R.construirFabrica(s, 'moinho').ok, false);
  assert.equal(R.produzir(s, 'moinho', 0, 'farinha', VERAO).ok, false); // sem trigo
  s.estoque.trigo = 5;
  assert.equal(R.produzir(s, 'moinho', 0, 'rapadura', VERAO).ok, false); // rapadura é do engenho
  assert.ok(R.produzir(s, 'moinho', 0, 'farinha', VERAO).ok);
  assert.equal(R.temNo(s, 'trigo'), 3);
  assert.equal(R.produzir(s, 'moinho', 0, 'farinha', VERAO).ok, false); // vaga ocupada
  assert.ok(R.comprarVaga(s, 'moinho').ok);
  assert.ok(R.produzir(s, 'moinho', 1, 'farinha', VERAO).ok);
  assert.equal(R.recolherFabrica(s, 'moinho', VERAO + 1000).ok, false);
  const t = VERAO + R.PRODUTO.farinha.tempo * 1000;
  assert.equal(R.prontosNaFabrica(s, 'moinho', t), 2);
  const r = R.recolherFabrica(s, 'moinho', t);
  assert.ok(r.ok);
  assert.equal(R.temNo(s, 'farinha'), 2);
  assert.deepEqual(s.fabrica.moinho, [null, null]);
  // a farinha entra na receita
  s.estoque.morango = 3;
  s.estoque.ovo = 2;
  assert.ok(R.cozinhar(s, 0, 'torta', t).ok);
  const v = R.validar(JSON.parse(JSON.stringify(s)))!;
  assert.equal(v.fabrica.moinho?.length, 2);
});

test('encomenda do vizinho: leva aos poucos, fecha e paga; a vencida paga o que chegou', () => {
  const s = sitio();
  const e = R.encomendaDeAgora(s, VERAO)!;
  assert.ok(e.itens.length >= 3);
  assert.ok(e.itens.every(([g]) => R.precoDe(g) > 0));
  const [g0, n0] = e.itens[0];
  s.estoque[g0] = n0 - 1;
  const r1 = R.levarEncomenda(s, 0, VERAO);
  assert.ok(r1.ok && !r1.fechou);
  assert.equal(e.dado[0], n0 - 1);
  assert.equal(R.levarEncomenda(s, 0, VERAO).ok, false); // acabou no celeiro
  for (const [g, n] of e.itens) s.estoque[g] = (s.estoque[g] ?? 0) + n;
  for (let k = 1; k < e.itens.length; k++) assert.ok(R.levarEncomenda(s, k, VERAO).ok);
  const antes = s.moedas;
  const r = R.levarEncomenda(s, 0, VERAO);
  assert.ok(r.ok && r.fechou);
  assert.ok(s.moedas >= antes + R.pagaEncomenda(e));
  assert.equal(R.levarEncomenda(s, 0, VERAO).ok, false);
  // outra janela: encomenda nova; a velha (aberta, com algo levado) paga o que chegou
  const depois = VERAO + R.ENCOMENDA_DIAS * 86_400_000;
  const nova = R.encomendaDeAgora(s, depois)!;
  assert.notEqual(nova.id, e.id);
  const [g1] = nova.itens[0];
  s.estoque[g1] = 1;
  R.levarEncomenda(s, 0, depois);
  const m = s.moedas;
  R.encomendaDeAgora(s, depois + R.ENCOMENDA_DIAS * 86_400_000);
  assert.equal(s.moedas, m + R.precoDe(g1));
});

test('enfeites: compra uma vez, com nível e moedas', () => {
  const s = sitio();
  assert.ok(R.comprarEnfeite(s, 'flores').ok);
  assert.equal(R.comprarEnfeite(s, 'flores').ok, false);
  const pobre = R.novoSitio(0);
  assert.equal(R.comprarEnfeite(pobre, 'catavento').ok, false);
  assert.deepEqual(R.validar(JSON.parse(JSON.stringify(s)))!.enf, ['flores']);
});

test('exposição: pesa a cultura da semana, guarda o recorde e paga a fita quando a semana vira', () => {
  const s = sitio();
  const e = R.expoDeAgora(s, VERAO)!;
  const crop = e.crop;
  planta(s, 12, crop, VERAO);
  const t = VERAO + R.CROP[crop].tempo * 1000 + 1;
  // gigante: x entre a chance de dourada e a de gigante
  const seq = [R.chanceDourada(crop, s) + 0.001, 0.99, 0.99, 0.99];
  const r = R.colher(s, 12, t, () => seq.shift() ?? 0.99);
  assert.ok(r.ok && r.info?.sorte === 'gigante' && r.info.expo?.recorde);
  assert.equal(s.expo!.kg, r.info!.expo!.kg);
  assert.ok(R.fitaDe(crop, s.expo!.kg));
  const antes = s.moedas;
  R.expoDeAgora(s, VERAO + 7 * 86_400_000);
  assert.ok(s.moedas > antes);
  assert.equal(s.expo!.kg, 0);
});

// ---------- voltar depois (2026-12-15) ----------

test('culturas de voltar depois: mandioca aguenta praga e geada, café vale mais de manhã, algodão na hora certa', () => {
  const s = sitio();
  // mandioca: a geada não para, a praga não pega
  planta(s, 0, 'mandioca', VERAO);
  planta(s, 2, 'tomate', VERAO);
  s.chuvas.push({ ini: VERAO + HORA, fim: VERAO + 2 * HORA, mult: 0, geada: 1 });
  assert.equal(R.crescido(s.plots[0], VERAO + 3 * HORA, s.chuvas), 3 * HORA);
  assert.equal(R.falta(s.plots[0], VERAO, s.chuvas), 8 * 3600);
  assert.ok(R.crescido(s.plots[2], VERAO + 3 * HORA, s.chuvas) < 3 * HORA);
  // praga: entre a mandioca e o tomate, só o tomate pode pegar
  for (let w = 0; w < 200; w++) {
    const t = R.atualizar(s, VERAO + w * HORA);
    if (t.novidades.some((n) => n.tipo === 'praga')) break;
  }
  assert.equal((s.plots[0] as { praga?: number }).praga, undefined);
  // café: das 5h às 11h vende o dobro
  const cedo = new Date(2026, 11, 16, 7).getTime();
  const tarde = new Date(2026, 11, 16, 15).getTime();
  const c = sitio(cedo);
  c.plots[12] = { k: 'plantado', crop: 'cafe', t: cedo - 13 * HORA };
  assert.ok(R.bonusDe(c, 12, 'cafe', cedo).some((b) => b.txt === 'de manhã' && b.pct === 100));
  assert.ok(!R.bonusDe(c, 12, 'cafe', tarde).some((b) => b.txt === 'de manhã'));
  // algodão: até 2 h depois de pronto, o dobro
  const a = sitio();
  a.plots[12] = { k: 'plantado', crop: 'algodao', t: VERAO - 24 * HORA - 30 * 60_000 };
  assert.ok(R.bonusDe(a, 12, 'algodao', VERAO).some((b) => b.txt === 'capulho aberto'));
  assert.ok(!R.bonusDe(a, 12, 'algodao', VERAO + 2 * HORA).some((b) => b.txt === 'capulho aberto'));
});

test('as culturas de voltar depois não aparecem nos pedidos de uma hora nem nas tarefas do dia', () => {
  for (let r = 0; r < 300; r++) {
    const p = R.gerarPedido(7, r, r % 3, 30, 25);
    assert.ok(p.itens.every(([id]) => R.CROP[id].tempo < R.CULTURA_LONGA), JSON.stringify(p.itens));
  }
  for (let d = 1; d <= 28; d++) for (const t of R.sortearTarefas(7, `2026-12-${String(d).padStart(2, '0')}`, 30)) assert.ok(!t.crop || R.CROP[t.crop].tempo < R.CULTURA_LONGA);
});

test('dias seguidos: faltar um dia por semana não quebra; o segundo na mesma semana volta um degrau', () => {
  const s = sitio();
  const dia = (d: number) => new Date(2026, 11, d, 10).getTime();
  assert.equal(R.visitar(s, dia(1))!.n, 1);
  assert.equal(R.visitar(s, dia(2))!.n, 2);
  // faltou o dia 3
  const f = R.visitar(s, dia(4))!;
  assert.deepEqual([f.n, f.folga], [3, true]);
  assert.equal(R.premioDaSequencia(3).carta, 'boa');
  // faltou o 5: a folga já foi usada
  const g = R.visitar(s, dia(6))!;
  assert.deepEqual([g.n, g.folga], [2, false]);
  // uma semana depois da folga, vale de novo
  R.visitar(s, dia(10));
  const h = R.visitar(s, dia(12))!;
  assert.equal(h.folga, true);
  assert.deepEqual(R.proximaCartaDaSequencia(6), { dias: 1, carta: 'rara' });
  // o save guarda a folga
  assert.equal(R.validar(JSON.parse(JSON.stringify(s)))!.seq!.f, s.seq!.f);
});

test('presente da volta: só para quem ficou fora umas horas, e entra no toque', () => {
  const s = sitio();
  s.colheitas = 10;
  assert.equal(R.presenteDaVolta(s, 30 * 60_000, () => 0), null);
  assert.equal(R.presenteDaVolta(s, 10 * HORA, () => 0.99), null);
  const seq = [0, 0.1, 0.2, 0.3];
  const p = R.presenteDaVolta(s, 10 * HORA, () => seq.shift() ?? 0)!;
  assert.equal(p.k, 'cesto');
  // um de cada vez
  assert.equal(R.presenteDaVolta(s, 10 * HORA, () => 0), null);
  assert.ok(R.textoPresente(p).titulo.length > 10);
  assert.deepEqual(R.validar(JSON.parse(JSON.stringify(s)))!.pres, p);
  const antes = R.temNo(s, (p as { crop: R.CropId }).crop);
  assert.ok(R.receberPresente(s, VERAO).ok);
  assert.equal(R.temNo(s, (p as { crop: R.CropId }).crop), antes + (p as { n: number }).n);
  assert.equal(s.pres, null);
  assert.equal(R.receberPresente(s, VERAO).ok, false);
  // carta e moedas
  const m = sitio();
  m.colheitas = 10;
  const mo = R.presenteDaVolta(m, 30 * HORA, ((x) => () => x.shift() ?? 0)([0, 0.5, 0]))!;
  assert.equal(mo.k, 'moedas');
  const antesM = m.moedas;
  R.receberPresente(m, VERAO);
  assert.equal(m.moedas, antesM + (mo as { n: number }).n);
});

test('hora marcada: agenda, aviso fora da madrugada e o que está quase lá', () => {
  const dez = new Date(2026, 11, 15, 10).getTime();
  const s = sitio(dez);
  assert.equal(R.agenda(s, dez), null);
  assert.equal(R.avisoDaRoca(s, dez), null);
  planta(s, 0, 'alface', dez);
  // só alface (15 s): nada que valha aviso
  assert.equal(R.avisoDaRoca(s, dez), null);
  planta(s, 4, 'uva', dez);
  planta(s, 20, 'uva', dez);
  const ag = R.agenda(s, dez)!;
  assert.equal(ag.n, 3);
  assert.equal(ag.ultimo, dez + 4 * HORA);
  const av = R.avisoDaRoca(s, dez)!;
  assert.equal(av.quando, dez + 4 * HORA);
  assert.equal(av.titulo, '3 canteiros prontos');
  // plantou às 21h uma de 4 h: o aviso espera as 8h
  const noite = new Date(2026, 11, 15, 21).getTime();
  const n = sitio(noite);
  planta(n, 4, 'uva', noite);
  assert.equal(R.avisoDaRoca(n, noite)!.quando, new Date(2026, 11, 16, 8).getTime());
  assert.equal(R.foraDoSilencio(new Date(2026, 11, 16, 3).getTime()), new Date(2026, 11, 16, 8).getTime());
  assert.equal(R.foraDoSilencio(new Date(2026, 11, 16, 15).getTime()), new Date(2026, 11, 16, 15).getTime());
  // quase lá: a estrela mais perto
  const q = sitio();
  q.col = { alface: [50, 0, 0] };
  const x = R.quaseLa(q, VERAO);
  assert.ok(x && x.txt.startsWith('Alface') && x.p === 50 && x.alvo === 60);
  q.col = { alface: [10, 0, 0] };
  assert.equal(R.quaseLa(q, VERAO)?.txt.startsWith('Alface') ?? false, false);
});

test('sítio novo já vem com alfaces prontas e continua intocado', () => {
  const s = R.comecoPronto(R.novoSitio(VERAO), VERAO);
  assert.equal(R.prontos(s, VERAO).canteiros, 3);
  assert.ok(R.intocado(s));
  assert.ok(R.validar(JSON.parse(JSON.stringify(s))));
});

// ---------- a braçada ----------

const elos = (lista: [number, R.CropId][]): R.Elo[] => lista.map(([i, crop]) => ({ i, crop }));

test('braçada: o que emenda (vale a diagonal) e o que cada jogada rende', () => {
  assert.ok(R.colados(0, 1));
  assert.ok(R.colados(0, 6));
  assert.equal(R.colados(0, 2), false);
  // a ponta de uma fileira não cola no começo da outra
  assert.equal(R.colados(4, 5), false);
  assert.equal(R.colados(3, 3), false);

  // uma planta só não é jogada
  assert.deepEqual(R.avaliarBracada(elos([[0, 'milho']])).jogadas, []);
  // fio de 2: +3% do lucro das duas
  const dois = R.avaliarBracada(elos([[0, 'milho'], [1, 'tomate']]));
  assert.equal(dois.pct, R.FIO_PCT);
  assert.equal(dois.base, 30 + 55);
  // carreira: iguais em fila no traço (a quebrada no meio não conta)
  const car = R.avaliarBracada(elos([[0, 'milho'], [1, 'milho'], [2, 'milho'], [3, 'milho']]));
  assert.deepEqual(car.jogadas.map((j) => j.nome), ['Fio de 4', 'Carreira de 4']);
  assert.equal(car.pct, 3 * R.FIO_PCT + R.CARREIRA_PCT[1]);
  const quebrada = R.avaliarBracada(elos([[0, 'milho'], [1, 'milho'], [2, 'tomate'], [3, 'milho']]));
  assert.equal(quebrada.jogadas.some((j) => j.tipo === 'carreira'), false);
  // sortida: culturas diferentes no mesmo traço
  const sor = R.avaliarBracada(elos([[0, 'milho'], [1, 'tomate'], [2, 'alface'], [3, 'cenoura'], [4, 'trigo']]));
  assert.deepEqual(sor.jogadas.map((j) => j.nome), ['Braçada de 5', 'Sortida de 5']);
  assert.equal(sor.pct, 4 * R.FIO_PCT + 3 * R.SORTIDA_PCT);
  // a jogada do dia vale o dobro; gigante e dourada pesam no lucro
  assert.equal(R.avaliarBracada(elos([[0, 'milho'], [1, 'tomate']]), 'fio').pct, 2 * R.FIO_PCT);
  assert.equal(R.avaliarBracada([{ i: 0, crop: 'milho', sorte: 'gigante' }, { i: 1, crop: 'milho', sorte: 'dourada' }]).base, 30 * 3 + 30 * 5);
  // a carreira para de crescer em 5: monocultura sozinha não é a melhor jogada
  const seis = R.avaliarBracada(elos([0, 1, 2, 3, 4, 9].map((i) => [i, 'alface'])));
  assert.equal(seis.jogadas.find((j) => j.tipo === 'carreira')!.pct, R.CARREIRA_PCT[2]);
});

test('braçada: fecha pagando o bônus, carimba o livro uma vez só e guarda o recorde', () => {
  const s = sitio();
  s.moedas = 0;
  s.xp = 0;
  s.mao = [];
  const dobro = R.jogadaDoDia(s.sorte, R.chaveDoDia(VERAO));
  const traco = elos([[0, 'milho'], [1, 'milho'], [2, 'milho'], [7, 'tomate'], [12, 'alface']]);
  const a = R.avaliarBracada(traco, dobro);
  const r = R.fecharBracada(s, traco, VERAO);
  assert.ok(r.ok);
  assert.equal(r.moedas, Math.round((a.base * a.pct) / 100));
  assert.equal(r.xp, 2);
  // primeira vez: fio de 3 e de 5, carreira e sortida entram no livro e pagam
  assert.deepEqual(r.marcos.map((m) => m.id), ['fio3', 'fio5', 'car3', 'sor3']);
  assert.equal(s.moedas, r.moedas + 20 + 60 + 40 + 50);
  assert.deepEqual(s.jog.m, ['fio3', 'fio5', 'car3', 'sor3']);
  assert.equal(s.jog.rec[0], 5);
  assert.equal(r.recorde, false);
  // de novo: paga o bônus, não o livro
  const antes = s.moedas;
  const r2 = R.fecharBracada(s, traco, VERAO);
  assert.ok(r2.ok && r2.marcos.length === 0);
  assert.equal(s.moedas, antes + r.moedas);
  // traço que não está colado, repetido ou de uma planta só não fecha
  assert.equal(R.fecharBracada(s, elos([[0, 'milho'], [2, 'milho']]), VERAO).ok, false);
  assert.equal(R.fecharBracada(s, elos([[0, 'milho'], [1, 'milho'], [0, 'milho']]), VERAO).ok, false);
  assert.equal(R.fecharBracada(s, elos([[0, 'milho']]), VERAO).ok, false);
  // um traço mais comprido é recorde
  const maior = R.fecharBracada(s, elos([0, 1, 2, 3, 4, 9].map((i) => [i, 'milho'])), VERAO);
  assert.ok(maior.ok && maior.recorde);
});

test('braçada: o capricho enche a prenda, três por dia, e a escolha dá uma carta', () => {
  const s = sitio();
  s.mao = [];
  // a roça inteira num traço em zigue-zague
  const cobra = Array.from({ length: 25 }, (_, k) => {
    const r = Math.floor(k / 5);
    return r * 5 + (r % 2 ? 4 - (k % 5) : k % 5);
  });
  const traco = elos(cobra.map((i) => [i, 'alface']));
  const r = R.fecharBracada(s, traco, VERAO);
  assert.ok(r.ok);
  assert.ok(r.jogadas.some((j) => j.tipo === 'roca'));
  assert.ok(r.marcos.some((m) => m.id === 'roca'));
  assert.ok(r.pontos >= R.PRENDAS[0]);
  assert.ok(r.prenda);
  assert.equal(s.jog.esc?.length, 3);
  assert.equal(new Set(s.jog.esc).size, 3);
  assert.equal(s.jog.pr, 1);
  // com uma prenda esperando, a próxima não abre
  const r2 = R.fecharBracada(s, traco, VERAO);
  assert.ok(r2.ok && !r2.prenda);
  const carta = s.jog.esc![1];
  const mao = s.mao.length;
  assert.ok(R.escolherPrenda(s, 1).ok);
  assert.equal(s.mao.length, mao + 1);
  assert.equal(s.mao[s.mao.length - 1], carta);
  // os pontos guardados já abriram a segunda
  assert.equal(s.jog.pr, 2);
  assert.ok(s.jog.esc);
  // no máximo três por dia; no dia seguinte a conta zera
  R.escolherPrenda(s, 0);
  for (let k = 0; k < 6; k++) {
    R.fecharBracada(s, traco, VERAO);
    if (s.jog.esc) R.escolherPrenda(s, 0);
  }
  assert.equal(s.jog.pr, 3);
  assert.equal(R.metaDaPrenda(s.jog), null);
  const amanha = R.jogadasDeHoje(s, VERAO + 86_400_000);
  assert.equal(amanha.pr, 0);
  assert.equal(amanha.pts, 0);
  // o livro não some com o dia
  assert.ok(amanha.m.includes('roca'));
});

test('braçada: conta para o guia e a tarefa do dia pelo traço mais comprido, e o save antigo ganha o livro', () => {
  const s = R.novoSitio(VERAO);
  s.guia = { k: R.OBJETIVOS.findIndex((o) => o.id === 'fio'), p: 0 };
  R.fecharBracada(s, elos([[0, 'alface'], [1, 'alface'], [2, 'alface']]), VERAO);
  assert.equal(s.guia.p, 3);
  // um traço menor depois não desfaz
  R.fecharBracada(s, elos([[0, 'alface'], [1, 'alface']]), VERAO);
  assert.equal(s.guia.p, 3);
  R.fecharBracada(s, elos([0, 1, 2, 3, 4].map((i) => [i, 'alface'])), VERAO);
  assert.ok(R.objetivoFeito(s));
  assert.equal(R.textoTarefa({ tipo: 'fio', alvo: 6 }), 'Emende 6 colheitas num traço só');

  const velho = JSON.parse(JSON.stringify(R.novoSitio(VERAO)));
  delete velho.jog;
  assert.deepEqual(R.validar(velho)!.jog, R.jogadasNovas());
  velho.jog = { m: ['fio3', 'nada'], rec: [4, 20, 'x'], pr: 9, esc: ['chuva', 'bobagem'] };
  const v = R.validar(velho)!.jog;
  assert.deepEqual(v.m, ['fio3']);
  assert.deepEqual(v.rec, [0, 0, 0]);
  assert.equal(v.pr, R.PRENDAS.length);
  assert.equal(v.esc, null);
});

test('braçada: o que dá para emendar e o que amadurece junto', () => {
  const s = sitio();
  const pronta = (i: number, crop: R.CropId) => (s.plots[i] = { k: 'plantado', crop, t: VERAO - R.CROP[crop].tempo * 1000 - 1000 });
  pronta(0, 'milho');
  pronta(1, 'tomate');
  pronta(7, 'alface');
  pronta(4, 'milho');
  assert.equal(R.emendaveis(s, 0, VERAO), 3);
  assert.equal(R.emendaveis(s, 4, VERAO), 1);
  assert.equal(R.emendaveis(s, 12, VERAO), 0);
  // alface plantada agora ao lado de alface plantada agora: amadurecem juntas; ao lado de mandioca, não
  s.plots[20] = { k: 'plantado', crop: 'alface', t: VERAO };
  s.plots[22] = { k: 'plantado', crop: 'mandioca', t: VERAO };
  assert.equal(R.prontasJunto(s, 21, 'alface', VERAO), 1);
});
