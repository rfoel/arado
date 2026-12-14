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
  // colhida na hora: fresquinha, +10%
  assert.equal(s.moedas, R.MOEDAS_INICIAIS - 10 + Math.round(16 * 1.1));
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
  // colheita com uma alface do lado (+10% e +1 xp): 16 * 1,1 = 18, * 1,5 = 27 moedas; xp (1 + 1) * 2
  const r = R.colher(s, i, 10 * MIN, () => 0.99);
  assert.ok(r.ok);
  assert.equal(r.moedas, 27);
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
  const base = R.previaColheita(s, 0, pronto).venda;
  const seq = [0.03, 0.01]; // gigante; semente extra
  const r = R.colher(s, 0, pronto, () => seq.shift()!);
  assert.ok(r.ok && r.info);
  assert.equal(r.info.sorte, 'gigante');
  assert.equal(r.moedas, base * 3);
  assert.equal(r.info.replantou, true);
  assert.equal(s.plots[0].k, 'plantado');
  assert.deepEqual(s.col.milho, [1, 1, 0]);
  const r2 = R.colher(s, 0, pronto + 6 * 60_000, () => 0.001);
  assert.ok(r2.ok && r2.info?.sorte === 'dourada');
  assert.deepEqual(s.col.milho, [2, 1, 1]);
});

test('pedidos: aceitar, entregar colhendo e receber o prêmio', () => {
  const s = sitio();
  const q = R.quadroDeAgora(s, VERAO);
  assert.equal(q.lista.length, 3);
  assert.deepEqual(R.gerarPedido(1, 2, 0, 5), R.gerarPedido(1, 2, 0, 5));
  q.lista[0] = { quem: 0, itens: [['alface', 2]], feito: [0], moedas: 50, xp: 3, carta: 'temporal', prazo: HORA, aceito: 0, fim: 0 };
  // sem aceitar, a colheita é vendida
  planta(s, 0, 'alface', VERAO);
  const r0 = R.colher(s, 0, VERAO + 31_000, SEM_SORTE);
  assert.ok(r0.ok && !r0.info?.pedido);
  assert.ok(R.aceitarPedido(s, 0, VERAO).ok);
  planta(s, 0, 'alface', VERAO);
  planta(s, 10, 'alface', VERAO);
  const moedas = s.moedas;
  s.mao = [];
  const r1 = R.colher(s, 0, VERAO + 31_000, SEM_SORTE);
  assert.ok(r1.ok && r1.info?.pedido && !r1.info.pedido.completo);
  const r2 = R.colher(s, 10, VERAO + 31_000, SEM_SORTE);
  assert.ok(r2.ok && r2.info?.pedido?.completo);
  assert.equal(r2.info!.carta, 'temporal');
  assert.deepEqual(s.mao, ['temporal']);
  assert.equal(s.pedidos!.lista[0].fim, 1);
  // ganhou o bônus de fresquinha das duas e o prêmio (valor das alfaces + 50)
  assert.equal(s.moedas - moedas, 2 + 2 + (32 + 50));
});

test('pedido vencido devolve o valor do que foi entregue', () => {
  const s = sitio();
  const q = R.quadroDeAgora(s, VERAO);
  q.lista[1] = { quem: 1, itens: [['cenoura', 3]], feito: [2], moedas: 40, xp: 2, carta: null, prazo: HORA, aceito: VERAO, fim: 0 };
  const m = s.moedas;
  const { novidades } = R.atualizar(s, VERAO + HORA + 1);
  assert.ok(novidades.some((n) => n.tipo === 'pedido-perdido' && n.moedas === 60));
  assert.equal(s.moedas, m + 60);
  assert.equal(s.pedidos!.lista[1].fim, 2);
  // na rodada seguinte o quadro troca o perdido por um novo
  R.atualizar(s, VERAO + R.RODADA * 2);
  assert.equal(s.pedidos!.lista[1].fim, 0);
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

test('ninho: ovos a cada OVO_TEMPO, até encher; recolher guarda no celeiro', () => {
  const s = sitio();
  s.colheitas = 10;
  s.ninho = VERAO;
  assert.equal(R.ovosNoNinho(s, VERAO + R.OVO_TEMPO * 2.5), 2);
  assert.ok(R.recolherOvos(s, VERAO + R.OVO_TEMPO * 2.5).ok);
  assert.equal(s.estoque.ovo, 2);
  // o meio ovo que estava vindo continua vindo
  assert.equal(R.ovosNoNinho(s, VERAO + R.OVO_TEMPO * 3), 1);
  assert.equal(R.ovosNoNinho(s, VERAO + R.OVO_TEMPO * 100), R.NINHO_MAX);
  assert.ok(R.recolherOvos(s, VERAO + R.OVO_TEMPO * 100).ok);
  assert.equal(R.ovosNoNinho(s, VERAO + R.OVO_TEMPO * 100), 0);
  assert.equal(R.recolherOvos(s, VERAO + R.OVO_TEMPO * 100).ok, false);
  // sitio novo: o ninho só abre depois das primeiras colheitas
  const novo = R.novoSitio(0);
  assert.equal(R.ovosNoNinho(novo, R.OVO_TEMPO * 10), 0);
});

test('laranjeiras dão fruta de tempos em tempos', () => {
  const s = sitio();
  assert.ok(R.arvorePronta(s, 0, VERAO));
  assert.ok(R.colherArvore(s, 0, VERAO).ok);
  assert.equal(s.estoque.laranja, R.FRUTAS_POR_ARVORE);
  assert.equal(R.colherArvore(s, 0, VERAO + 1000).ok, false);
  assert.ok(R.colherArvore(s, 0, VERAO + R.FRUTA_TEMPO).ok);
  assert.ok(R.venderItem(s, 'laranja').ok);
  assert.equal(s.estoque.laranja, 0);
});

test('cozinha: junta as colheitas, cozinha e serve', () => {
  const s = sitio();
  s.estoque = { ovo: 2, laranja: 0 };
  assert.equal(R.cozinhar(s, 0, 'mexidos', VERAO).ok, false); // falta ovo
  assert.ok(R.cozinhar(s, 0, 'bolo', VERAO).ok);
  assert.equal(s.estoque.ovo, 0);
  assert.equal(R.estadoPanela(s.fogao[0]!, VERAO), 'juntando');
  assert.deepEqual(R.faltaNaPanela(s.fogao[0]!), ['3 cenouras']);
  for (const i of [0, 2, 4]) planta(s, i, 'cenoura', VERAO);
  let r: R.Resultado | null = null;
  for (const i of [0, 2, 4]) r = R.colher(s, i, VERAO + 60_000, SEM_SORTE);
  assert.ok(r?.ok && r.info?.panela?.completo);
  const p = s.fogao[0]!;
  assert.equal(R.estadoPanela(p, VERAO + 60_000), 'cozinhando');
  assert.equal(R.servir(s, 0, VERAO + 61_000).ok, false);
  const m = s.moedas;
  assert.ok(R.servir(s, 0, VERAO + 60_000 + R.RECEITA.bolo.tempo * 1000).ok);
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
  // desistir devolve ovos e vende o que juntou
  s.estoque.ovo = 2;
  R.cozinhar(s, 1, 'bolo', VERAO);
  s.fogao[1]!.feito = [1];
  assert.ok(R.desistirPanela(s, 1).ok);
  assert.equal(s.estoque.ovo, 2);
});
