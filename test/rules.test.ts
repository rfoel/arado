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
  assert.equal(R.estagio(s.plots[i], t0 + 29_000), 2);
  assert.equal(R.acaoPara(s, i, t0 + 30_000), 'colher');
  const r = R.colher(s, i, t0 + 30_000);
  assert.ok(r.ok);
  assert.equal(s.moedas, R.MOEDAS_INICIAIS - 10 + 16);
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
  s.plots[0] = { k: 'plantado', crop: 'tomate', t: 0 }; // 15 min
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
  s.plots[1] = { k: 'plantado', crop: 'cenoura', t: 0 }; // 2 min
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
  // colheita: 16 * 1,5 = 24 moedas, xp 1 * 2
  const r = R.colher(s, i, 10 * MIN);
  assert.deepEqual(r, { ok: true, moedas: 24, xp: 2 });

  // adubo precisa de um canteiro plantado e não pronto
  s.plots[0] = { k: 'plantado', crop: 'abobora', t: 20 * MIN }; // 60 min
  s.mao = ['adubo'];
  assert.equal(R.usarCarta(s, 0, 20 * MIN, R.INICIAIS[2]).ok, false);
  assert.ok(R.usarCarta(s, 0, 20 * MIN, 0).ok);
  assert.equal(R.falta(s.plots[0], 20 * MIN), 30 * 60);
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
