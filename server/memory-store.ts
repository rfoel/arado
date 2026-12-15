// Store em memória para o servidor Node (server/index.ts) e os testes. Mesmo comportamento do DynamoDB, inclusive as
// condições de escrita. Reiniciar o servidor apaga tudo.
import type { Cond, Item, Store } from './app';

const keyOf = (pk: string, sk: string) => `${pk}\u0000${sk}`;

export class MemoryStore implements Store {
  private items = new Map<string, Item>();

  async get(pk: string, sk: string) {
    const it = this.items.get(keyOf(pk, sk));
    return it ? structuredClone(it) : null;
  }

  async put(item: Item, cond?: Cond) {
    const k = keyOf(item.pk, item.sk);
    const cur = this.items.get(k);
    if (cond && ('absent' in cond ? !!cur : !cur)) return false;
    this.items.set(k, structuredClone(item));
    return true;
  }

  async remove(pk: string, sk: string) {
    this.items.delete(keyOf(pk, sk));
  }

  async query(pk: string) {
    return [...this.items.values()].filter((it) => it.pk === pk).map((it) => structuredClone(it));
  }

  async add(pk: string, sk: string, field: string, n: number) {
    const it = this.items.get(keyOf(pk, sk)) ?? { pk, sk };
    it[field] = ((it[field] as number) ?? 0) + n;
    this.items.set(keyOf(pk, sk), it);
  }
}
