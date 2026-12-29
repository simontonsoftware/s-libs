import { AsyncMethodController, staticTest } from '@s-libs/ng-vitest';
import { MockPersistence } from './mock-persistence';
import type { ObjPersistence } from './obj-persistence';

describe('MockPersistence', () => {
  it('is compatible with AsyncMethodController', () => {
    staticTest(() => {
      /* eslint-disable no-new -- testing constructor type compatibility */
      new AsyncMethodController(new MockPersistence<string>(), 'put');
      new AsyncMethodController(new MockPersistence<string>(), 'get');
      new AsyncMethodController(new MockPersistence<string>(), 'clear');
      /* eslint-enable no-new */
    });
  });

  it('implements ObjPersistence', () => {
    staticTest(() => {
      expectTypeOf<MockPersistence<string>>().toExtend<
        ObjPersistence<string>
      >();
    });
  });

  describe('constructor', () => {
    it('starts empty by default', async () => {
      const persistence = new MockPersistence<string>();
      expect(await persistence.get()).toBeUndefined();
    });

    it('accepts an initial value', async () => {
      const persistence = new MockPersistence('initial');
      expect(await persistence.get()).toBe('initial');
    });
  });

  describe('.put()', () => {
    it('saves and overwrites values', async () => {
      const persistence = new MockPersistence<string>();

      await persistence.put('first');
      expect(await persistence.get()).toBe('first');

      await persistence.put('second');
      expect(await persistence.get()).toBe('second');
    });
  });

  describe('.get()', () => {
    it('returns the persisted value', async () => {
      const persistence = new MockPersistence('hello');
      expect(await persistence.get()).toBe('hello');
    });

    it('returns `undefined` when nothing is persisted', async () => {
      const persistence = new MockPersistence<string>();
      expect(await persistence.get()).toBeUndefined();
    });
  });

  describe('.clear()', () => {
    it('removes the persisted value', async () => {
      const persistence = new MockPersistence('goodbye');
      await persistence.clear();
      expect(await persistence.get()).toBeUndefined();
    });
  });
});
