import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTRIES, NEXT } from '../src/changelog.ts';
import { VERSION } from '../src/version.ts';

test('changelog: entradas bem formadas, NEXT só no topo, a última lançada é a do package.json', () => {
  let lancou = false;
  for (const r of ENTRIES) {
    if (r.version === NEXT) {
      assert.equal(lancou, false, 'entrada NEXT depois de uma lançada');
      assert.equal(r.date, '');
    } else {
      lancou = true;
      assert.match(r.version, /^\d+\.\d+\.\d+$/);
      assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/);
    }
    assert.ok(r.title.trim(), `título vazio em ${r.version}`);
    assert.ok(r.changes.length && r.changes.every((c) => c.trim()), `mudanças vazias em ${r.version}`);
  }
  assert.equal(ENTRIES.find((r) => r.version !== NEXT)?.version, VERSION);
});
