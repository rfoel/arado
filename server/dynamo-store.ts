// Store no DynamoDB (Lambda). Tabela única pk/sk com TTL em expiresAt (ver sst.config.ts).
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { Cond, Item, Store } from './app';

export class DynamoStore implements Store {
  private db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });

  constructor(private table: string) {}

  async get(pk: string, sk: string) {
    const r = await this.db.send(new GetCommand({ TableName: this.table, Key: { pk, sk }, ConsistentRead: true }));
    return (r.Item as Item) ?? null;
  }

  async put(item: Item, cond?: Cond) {
    const ConditionExpression = !cond ? undefined : 'absent' in cond ? 'attribute_not_exists(pk)' : 'attribute_exists(pk)';
    try {
      await this.db.send(new PutCommand({ TableName: this.table, Item: item, ConditionExpression }));
      return true;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return false;
      throw e;
    }
  }

  async remove(pk: string, sk: string) {
    await this.db.send(new DeleteCommand({ TableName: this.table, Key: { pk, sk } }));
  }

  async add(pk: string, sk: string, field: string, n: number) {
    await this.db.send(
      new UpdateCommand({
        TableName: this.table,
        Key: { pk, sk },
        UpdateExpression: 'ADD #f :n',
        ExpressionAttributeNames: { '#f': field },
        ExpressionAttributeValues: { ':n': n },
      }),
    );
  }
}
