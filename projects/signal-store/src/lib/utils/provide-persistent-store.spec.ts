import { ApplicationConfig } from '@angular/core';
import { Migrations, MockPersistence, VersionedObject } from '@s-libs/js-core';
import { noop } from '@s-libs/micro-dash';
import { provideMockDefaultPersistenceBackend } from '@s-libs/ng-core';
import { AngularContext, staticTest } from '@s-libs/ng-vitest';
import { expectTypeOf } from 'expect-type';
import { RootStore } from '../root-store';
import { providePersistentStore } from './provide-persistent-store';

describe('providePersistentStore()', () => {
  class CounterState implements VersionedObject {
    constructor(
      public count = 0,
      public _version = 1,
    ) {}
  }

  class CounterStore extends RootStore<CounterState> {}

  it('hydrates and persists the provided store', async () => {
    const backend = new MockPersistence(new CounterState(5));
    const ctx = new AngularContext({
      providers: [
        providePersistentStore({
          type: CounterStore,
          backend,
          freshState: () => new CounterState(),
        }),
      ],
    });
    await ctx.run(async () => {
      const store = ctx.inject(CounterStore);
      expect(store.state.count).toBe(5);

      store('count').state = 6;
      await ctx.tick();
      expect(await backend.get()).toEqual({ count: 6, _version: 1 });
    });
  });

  it('throws a helpful error if injected before app initialization completes', async () => {
    const ctx = new AngularContext({
      providers: [
        provideMockDefaultPersistenceBackend(),
        providePersistentStore({
          type: CounterStore,
          freshState: () => new CounterState(),
        }),
      ],
    });
    expect(() => ctx.inject(CounterStore)).toThrow(
      'CounterStore cannot be injected before app initialization completes',
    );
    await ctx.run(noop);
  });

  it('works for the example in the docs', async () => {
    // vvvv example below
    class MyState implements VersionedObject {
      _version = 1;
      count = 0;
    }

    class MyStore extends RootStore<MyState> {}

    const appConfig: ApplicationConfig = {
      providers: [
        providePersistentStore({
          type: MyStore,
          freshState: () => new MyState(),
        }),
      ],
    };
    // ^^^^ example above

    const ctx = new AngularContext({
      providers: [
        provideMockDefaultPersistenceBackend(),
        ...appConfig.providers,
      ],
    });
    await ctx.run(async () => {
      const store = ctx.inject(MyStore);
      const backend = ctx.inject(MockPersistence);

      store('count').state = 1;
      await ctx.tick();
      expect(await backend.get()).toEqual({ _version: 1, count: 1 });
    });
  });

  describe('typing', () => {
    interface OtherState extends VersionedObject {
      label: string;
    }

    interface PersistedState extends VersionedObject {
      COUNT: number;
    }

    class OtherStore extends RootStore<OtherState> {}
    class UnversionedStore extends RootStore<{ count: number }> {}

    it('enforces S extends VersionedObject and P = S when codec is omitted', () => {
      staticTest(() => {
        providePersistentStore({
          type: CounterStore,
          freshState: new CounterState(),
          onLoadError: (_err, persistedState) => {
            expectTypeOf(persistedState).toEqualTypeOf<
              CounterState | undefined
            >();
            return new CounterState();
          },
        });

        // @ts-expect-error -- state must extend VersionedObject when codec is omitted
        providePersistentStore({
          type: UnversionedStore,
          freshState: { count: 0 },
        });

        providePersistentStore({
          type: OtherStore,
          // @ts-expect-error -- store type must match state type
          freshState: new CounterState(),
        });

        // @ts-expect-error -- backend type must match freshState when codec is omitted
        providePersistentStore({
          type: CounterStore,
          freshState: new CounterState(),
          backend: new MockPersistence<OtherState>(),
        });

        // @ts-expect-error -- migrations type must match freshState when codec is omitted
        providePersistentStore({
          type: CounterStore,
          freshState: new CounterState(),
          migrations: new Migrations<OtherState>(2),
        });
      });
    });

    it('allows unversioned S when codec is provided with P extends VersionedObject', () => {
      staticTest(() => {
        providePersistentStore({
          type: UnversionedStore,
          freshState: { count: 0 },
          codec: {
            encode: (s): PersistedState => ({ _version: 1, COUNT: s.count }),
            decode: (p) => ({ count: p.COUNT }),
          },
          onLoadError: (_err, persistedState) => {
            expectTypeOf(persistedState).toEqualTypeOf<
              PersistedState | undefined
            >();
            return { count: 0 };
          },
        });

        providePersistentStore({
          type: UnversionedStore,
          freshState: { count: 0 },
          // @ts-expect-error -- persisted type P must still extend VersionedObject
          codec: { encode: () => ({ count: 0 }), decode: () => ({ count: 0 }) },
        });
      });
    });
  });
});
