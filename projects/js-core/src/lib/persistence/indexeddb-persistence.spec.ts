import { noop } from '@s-libs/micro-dash';
import { staticTest } from '@s-libs/ng-vitest';
import type { ObjPersistence } from './obj-persistence';
import { IndexedDBPersistence, getCompletion } from './indexeddb-persistence';

const storeName = 's-libs/AsyncPersistence';

describe('IndexedDBPersistence', () => {
  const DB_NAME = 'test-db';
  afterEach(async () => {
    await new IndexedDBPersistence(DB_NAME).clear();
  });

  it('passes along errors from opening the db', async () => {
    const mockRequest: IDBOpenDBRequest = {} as any;
    const spy = vi.spyOn(indexedDB, 'open').mockReturnValue(mockRequest);
    const persistence = new IndexedDBPersistence<string>(DB_NAME);
    mockRequest.onerror!(new Event('bad user!'));

    try {
      await persistence.put('sorry');
      throw new Error('this was supposed to throw an error');
    } catch (e: any) {
      expect(e.type).toBe('bad user!');
    }
    spy.mockRestore();
  });

  it('passes along errors from individual calls', async () => {
    const persistence = new IndexedDBPersistence<VoidFunction>(DB_NAME);

    try {
      await persistence.put(noop);
      throw new Error('this was supposed to throw an error');
    } catch (e: any) {
      expect(e.name).toBe('DataCloneError');
    }
  });

  it('implements ObjPersistence', () => {
    staticTest(() => {
      expectTypeOf<IndexedDBPersistence<Date>>().toExtend<
        ObjPersistence<Date>
      >();
    });
  });

  describe('.put()', () => {
    it('overwrites previous values', async () => {
      const persistence = new IndexedDBPersistence<string>(DB_NAME);

      await persistence.put('first');
      await persistence.put('second');

      expect(await persistence.get()).toBe('second');
      const keys = await getAllKeys(DB_NAME);
      expect(keys.length).toBe(1);
    });
  });

  describe('.get()', () => {
    it('returns `undefined` when the object is not persisted', async () => {
      const persistence = new IndexedDBPersistence<string>(DB_NAME);
      await persistence.clear();
      expect(await persistence.get()).toBe(undefined);
    });
  });

  describe('.clear()', () => {
    it('removes the persisted object', async () => {
      const persistence = new IndexedDBPersistence<string>(DB_NAME);
      await persistence.put('goodbye');

      await persistence.clear();

      expect(await persistence.get()).toBe(undefined);
    });
  });

  describe('.close()', () => {
    it('closes the database connection', async () => {
      const persistence = new IndexedDBPersistence<string>(DB_NAME);
      await persistence.close();

      await expect(persistence.get()).rejects.toThrow();
    });
  });

  describe('.delete()', () => {
    it('deletes the database', async () => {
      const dbName = 'test-db-to-delete';
      const persistence = new IndexedDBPersistence<string>(dbName);
      await persistence.put('goodbye');

      await persistence.delete();

      const dbs = await indexedDB.databases();
      expect(dbs.some((db) => db.name === dbName)).toBe(false);
    });
  });

  it('works for the example in the docs', async () => {
    // if `DB_NAME` has never been used before
    const persistence = new IndexedDBPersistence(DB_NAME);
    expect(await persistence.get()).toBeUndefined();

    // now you set it
    await persistence.put({ name: 'Robert' });

    // this will work even after the app reloads (e.g. the next week)
    expect(await persistence.get()).toEqual({ name: 'Robert' });
  });
});

async function getAllKeys(dbName: string): Promise<IDBValidKey[]> {
  const db = await getCompletion(indexedDB.open(dbName));
  return getCompletion(
    db.transaction(storeName).objectStore(storeName).getAllKeys(),
  );
}
