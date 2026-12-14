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
