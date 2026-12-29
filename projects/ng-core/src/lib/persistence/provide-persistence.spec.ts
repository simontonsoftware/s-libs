import {
  ApplicationConfig,
  EnvironmentProviders,
  ErrorHandler,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideBrowserGlobalErrorListeners,
  Provider,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import {
  Deferred,
  IndexedDBPersistence,
  Migrations,
  MockPersistence,
  Persistence,
  PersistenceCodec,
  VersionedObject,
} from '@s-libs/js-core';
import { identity, last, noop } from '@s-libs/micro-dash';
import {
  AngularContext,
  AsyncMethodController,
  expectSingleCallAndReset,
  staticTest,
} from '@s-libs/ng-vitest';
import { expectTypeOf } from 'expect-type';
import {
  PersistenceConfig,
  provideMockDefaultPersistenceBackend,
  providePersistence,
} from './provide-persistence';

describe('providePersistence()', () => {
  class CounterState {
    _version = 1;

    constructor(public count = 0) {}
  }

  class CounterContext extends AngularContext {
    persistence = new MockPersistence<CounterState>();

    // eslint-disable-next-line @angular-eslint/prefer-signals -- init is delayed
    signal!: WritableSignal<CounterState>;

    constructor(
      config: Partial<PersistenceConfig<CounterState, CounterState>> = {},
      providers: Array<Provider | EnvironmentProviders> = [],
    ) {
      const fullConfig: PersistenceConfig<CounterState, CounterState> = {
        backend: () => this.persistence,
        freshState: new CounterState(),
        hydrate: (initialState) => (this.signal = signal(initialState)),
        ...config,
      };
      super({ providers: [providePersistence(fullConfig), ...providers] });
    }

    async setCount(value: number): Promise<void> {
      this.signal.set(new CounterState(value));
      await this.tick();
    }

    protected override async init(): Promise<void> {
      await super.init();
      await this.tick();
    }
  }

  describe('persistence', () => {
    // I went back & forth on whether to save the initial state. I think it's useful so that callers can use `freshState()` as an indication that it's a brand-new user who has never visited the page before.
    it('persists changes, including initial state', async () => {
      const ctx = new CounterContext();
      await ctx.run(async () => {
        expect(await ctx.persistence.get()).toEqual(new CounterState());

        await ctx.setCount(1);
        expect(await ctx.persistence.get()).toEqual(new CounterState(1));
      });
    });

    it('debounces saves while the previous one is pending', async () => {
      const ctx = new CounterContext();
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');

        await ctx.setCount(1);
        const call = put.expectOne([new CounterState(1)]);

        await ctx.setCount(2);
        await ctx.setCount(3);
        put.verify();

        await call.flush();
        put.expectOne([new CounterState(3)]);
        put.verify();
      });
    });
  });

  describe('config.backend', () => {
    it('will accept non-async persistence', async () => {
      const key = 'ls key';
      localStorage.setItem(key, JSON.stringify(new CounterState(1)));
      const backend = new Persistence<CounterState>(key);
      const ctx = new CounterContext({ backend });
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual(new CounterState(1));

        await ctx.setCount(2);
        expect(JSON.parse(localStorage.getItem(key)!)).toEqual(
          new CounterState(2),
        );
      });
      localStorage.removeItem(key);
    });

    it('is resolved with #resolve()', async () => {
      const backend = new MockPersistence<CounterState>();
      await backend.put(new CounterState(1));
      const ctx = new CounterContext({
        backend: async (): Promise<MockPersistence<CounterState>> => backend,
      });
      await ctx.run(() => {
        expect(ctx.signal()).toEqual(new CounterState(1));
      });
    });

    it('defaults to IndexedDB when omitted', async () => {
      const defaultDb = new IndexedDBPersistence<CounterState>(
        's-libs-default-persistence-backend',
      );
      await defaultDb.put(new CounterState(7));
      try {
        const ctx = new CounterContext({ backend: undefined });
        await ctx.run(() => {
          expect(ctx.signal()).toEqual(new CounterState(7));
        });
      } finally {
        await defaultDb.clear();
      }
    });

    it('throws when omitted in multiple providePersistence() calls', async () => {
      const ctx = new CounterContext({ backend: undefined }, [
        providePersistence({ freshState: new CounterState(), hydrate: signal }),
        provideMockDefaultPersistenceBackend(),
      ]);
      await expect(ctx.run(noop)).rejects.toThrow(
        'Default persistence backend is already in use',
      );
    });

    it('allows multiple providePersistence() calls with distinct backends', async () => {
      let secondSignal!: WritableSignal<CounterState>;
      const ctx = new CounterContext({ freshState: new CounterState(1) }, [
        providePersistence({
          freshState: new CounterState(2),
          hydrate: (initialState) => (secondSignal = signal(initialState)),
        }),
        provideMockDefaultPersistenceBackend(),
      ]);
      await ctx.run(() => {
        expect(ctx.signal()).toEqual(new CounterState(1));
        expect(secondSignal()).toEqual(new CounterState(2));
      });
    });
  });

  describe('config.freshState', () => {
    it('used when nothing is saved', async () => {
      const ctx = new CounterContext();
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual(new CounterState());
      });
    });

    it('not called when something is persisted', async () => {
      const freshState = vi.fn();
      const ctx = new CounterContext({ freshState });
      await ctx.persistence.put(new CounterState());
      await ctx.run(async () => {
        expect(freshState).not.toHaveBeenCalled();
      });
    });

    it('is resolved with #resolve()', async () => {
      const state = new CounterState(1);
      const ctx = new CounterContext({
        freshState: async (): Promise<CounterState> => state,
      });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(state);
      });
    });
  });

  describe('config.hydrate', () => {
    it('receives the persisted state', async () => {
      const ctx = new CounterContext();
      const initialState = new CounterState();
      await ctx.persistence.put(initialState);
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual(initialState);
      });
    });

    it('can inject dependencies', async () => {
      const ctx = new CounterContext({
        hydrate: (): Signal<CounterState> => {
          expect(inject(PLATFORM_ID)).toBeDefined();
          return signal(new CounterState());
        },
      });
      await ctx.run(noop);
    });

    it('can be async', async () => {
      const ctx = new CounterContext({
        hydrate: async (initialState): Promise<Signal<CounterState>> =>
          (ctx.signal = signal(initialState)),
      });
      await ctx.run(() => {
        expect(ctx.signal()).toEqual(new CounterState());
      });
    });
  });

  describe('config.migrations', () => {
    let migrations: Migrations<CounterState>;
    beforeEach(() => {
      migrations = new Migrations<CounterState>(2);
      migrations.register(1, (state) => {
        const next = new CounterState(state.count);
        next._version = 2;
        return next;
      });
    });

    it('run when needed', async () => {
      const ctx = new CounterContext({ migrations });
      await ctx.persistence.put(new CounterState());
      await ctx.run(async () => {
        expect(ctx.signal()._version).toBe(2);
      });
    });

    it('is OK with no persisted state', async () => {
      const ctx = new CounterContext({ migrations });
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual(new CounterState());
      });
    });

    it('is resolved with #resolve()', async () => {
      const ctx = new CounterContext({
        migrations: async (): Promise<Migrations<CounterState>> => migrations,
      });
      await ctx.persistence.put(new CounterState());
      await ctx.run(() => {
        expect(ctx.signal()._version).toBe(2);
      });
    });
  });

  describe('config.codec', () => {
    interface Persisted {
      _version: number;
      COUNT: number;
    }

    class CodecContext extends AngularContext {
      persistence = new MockPersistence<Persisted>();

      // eslint-disable-next-line @angular-eslint/prefer-signals -- init is delayed
      signal!: WritableSignal<CounterState>;

      constructor(config: {
        codec: NonNullable<PersistenceConfig<CounterState, Persisted>['codec']>;
      }) {
        super({
          providers: [
            providePersistence({
              backend: () => this.persistence,
              freshState: new CounterState(),
              hydrate: (initialState) => (this.signal = signal(initialState)),
              ...config,
            }),
          ],
        });
      }

      protected override async init(): Promise<void> {
        await super.init();
        await this.tick();
      }
    }

    let codec: PersistenceCodec<CounterState, Persisted>;
    beforeEach(() => {
      codec = {
        encode: (state: CounterState): Persisted => ({
          _version: state._version,
          COUNT: state.count,
        }),
        decode: (persisted: Persisted): CounterState => ({
          _version: persisted._version,
          count: persisted.COUNT,
        }),
      };
    });

    it('encodes', async () => {
      const ctx = new CodecContext({ codec });
      await ctx.run(async () => {
        ctx.signal.set({ _version: 1, count: 1 });
        await ctx.tick();
        expect(await ctx.persistence.get()).toEqual({ _version: 1, COUNT: 1 });
      });
    });

    it('decodes', async () => {
      const ctx = new CodecContext({ codec });
      await ctx.persistence.put({ _version: 1, COUNT: 1 });
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual({ _version: 1, count: 1 });
      });
    });

    it('is OK with no persisted state', async () => {
      const ctx = new CodecContext({ codec });
      await ctx.run(async () => {
        expect(ctx.signal()).toEqual(new CounterState());
      });
    });

    it('is resolved with #resolve()', async () => {
      const ctx = new CodecContext({
        codec: async (): Promise<PersistenceCodec<CounterState, Persisted>> =>
          codec,
      });
      await ctx.persistence.put({ _version: 1, COUNT: 1 });
      await ctx.run(() => {
        expect(ctx.signal()).toEqual({ _version: 1, count: 1 });
      });
    });
  });

  describe('config.onLoadError', () => {
    class ErrorContext extends CounterContext {
      migrationError = new Error();
      readonly initialState = new CounterState(-1);

      constructor(
        config: Partial<PersistenceConfig<CounterState, CounterState>>,
        providers?: Array<Provider | EnvironmentProviders>,
      ) {
        const migrations = new Migrations<CounterState>(2);
        migrations.register(1, () => {
          throw this.migrationError;
        });
        super({ migrations, ...config }, providers);
      }

      protected override async init(): Promise<void> {
        await this.persistence.put(this.initialState);
        await super.init();
      }
    }

    it('when undefined, passes to error handler and uses default', async () => {
      const handleError = vi.fn();
      const ctx = new ErrorContext({}, [
        { provide: ErrorHandler, useValue: { handleError } },
      ]);
      await ctx.run(async () => {
        expectSingleCallAndReset(handleError, ctx.migrationError);
        expect(ctx.signal()).toEqual(new CounterState());
      });
    });

    it('receives the thrown error and persisted object', async () => {
      const onLoadError = vi.fn();
      const ctx = new ErrorContext({ onLoadError });
      await ctx.run(async () => {
        expectSingleCallAndReset(
          onLoadError,
          ctx.migrationError,
          ctx.initialState,
        );
      });
    });

    it('can be overridden to return the new final state', async () => {
      const newState = new CounterState(3);
      const ctx = new ErrorContext({
        onLoadError: (): CounterState => newState,
      });
      await ctx.run(async () => {
        expect(ctx.signal()).toBe(newState);
      });
    });

    it('has no effect when there is no error', async () => {
      const onLoadError = vi.fn();
      const ctx = new ErrorContext({ onLoadError, migrations: undefined });
      await ctx.run(async () => {
        expect(onLoadError).not.toHaveBeenCalled();
      });
    });

    it('can inject dependencies', async () => {
      let platformId: unknown;
      const ctx = new ErrorContext({
        onLoadError: (): CounterState => {
          platformId = inject(PLATFORM_ID);
          return new CounterState();
        },
      });
      await ctx.run(async () => {
        expect(platformId).toBeDefined();
      });
    });

    it('can be async', async () => {
      const newState = new CounterState(3);
      const ctx = new ErrorContext({
        onLoadError: async (): Promise<CounterState> => newState,
      });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(newState);
      });
    });

    it('handles errors from backend.get()', async () => {
      const error = new Error();
      const onLoadError = vi.fn(() => new CounterState());
      const ctx = new CounterContext({ onLoadError });
      vi.spyOn(ctx.persistence, 'get').mockRejectedValue(error);
      await ctx.run(() => {
        expectSingleCallAndReset(onLoadError, error, undefined);
      });
    });

    it('handles errors from codec.decode()', async () => {
      const error = new Error('decode failed');
      const persisted = new CounterState(-1);
      const onLoadError = vi.fn(() => new CounterState());
      const ctx = new CounterContext({
        codec: {
          encode: identity,
          decode: (): CounterState => {
            throw error;
          },
        },
        onLoadError,
      });
      await ctx.persistence.put(persisted);
      await ctx.run(() => {
        expectSingleCallAndReset(onLoadError, error, persisted);
      });
    });

    // `freshState` throwing isn't a load error (and shouldn't fall back to `freshState` again).
    it('does not handle errors from freshState', async () => {
      const error = new Error('freshState failed');
      const onLoadError = vi.fn();
      const ctx = new CounterContext({
        freshState: (): CounterState => {
          throw error;
        },
        onLoadError,
      });
      await expect(ctx.run(noop)).rejects.toBe(error);
      expect(onLoadError).not.toHaveBeenCalled();
    });

    it('aborts initialization on error (like rethrowing)', async () => {
      const ctx = new ErrorContext({
        onLoadError: (err): never => {
          throw err;
        },
      });
      await expect(ctx.run(noop)).rejects.toBe(ctx.migrationError);
      expect(await ctx.persistence.get()).toEqual(ctx.initialState);
    });
  });

  describe('config.onSaveError', () => {
    const onUnhandledRejection = vi.fn<(e: PromiseRejectionEvent) => void>();
    beforeEach(() => {
      window.addEventListener('unhandledrejection', onUnhandledRejection);
    });
    afterEach(() => {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    });

    it('receives errors during save', async () => {
      const onSaveError = vi.fn(noop);
      const ctx = new CounterContext({ onSaveError });
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');
        const theError = new Error('unique message');

        await ctx.setCount(1);
        await put.expectOne([new CounterState(1)]).error(theError);

        expect(onSaveError).toHaveBeenCalledWith(theError, expect.anything());
      });
    });

    it('handles errors from codec.encode()', async () => {
      const error = new Error();
      const onSaveError = vi.fn(noop);
      const ctx = new CounterContext({
        codec: {
          encode: (): CounterState => {
            throw error;
          },
          decode: identity,
        },
        onSaveError,
      });
      await ctx.run(() => {
        expectSingleCallAndReset(onSaveError, error, expect.anything());
      });
    });

    it('can (optionally) halt persistence', async () => {
      const onSaveError =
        vi.fn<NonNullable<PersistenceConfig<CounterState>['onSaveError']>>();
      const ctx = new CounterContext({ onSaveError });
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');

        await ctx.setCount(1);
        await put.expectOne([new CounterState(1)]).error('');

        await ctx.setCount(2);
        put.expectOne([new CounterState(2)]);

        const effectRef = last(onSaveError.mock.calls)[1];
        effectRef.destroy();
        await ctx.setCount(3);
        put.verify();
      });
    });

    it('halts and rethrows by default', async () => {
      const ctx = new CounterContext();
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');
        const theError = new Error('unique message');

        await ctx.setCount(1);
        await put.expectOne([new CounterState(1)]).error(theError);
        expect(onUnhandledRejection).toHaveBeenCalledWith(
          expect.objectContaining({ reason: theError }),
        );

        await ctx.setCount(2);
        put.verify();
      });
    });

    it('can inject dependencies', async () => {
      let platformId: unknown;
      const ctx = new CounterContext({
        onSaveError: (): void => {
          platformId = inject(PLATFORM_ID);
        },
      });
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');

        await ctx.setCount(1);
        await put.expectOne([new CounterState(1)]).error('blah');

        expect(platformId).toBeDefined();
      });
    });

    it('pauses saves during async handling', async () => {
      // this prevents e.g. multiple save dialogs piling up, or causes saves to wait while the handler does some kind of recovery
      const deferred = new Deferred<void>();
      const ctx = new CounterContext({
        onSaveError: async (): Promise<void> => deferred.promise,
      });
      await ctx.run(async () => {
        const put = new AsyncMethodController(ctx.persistence, 'put');

        await ctx.setCount(1);
        await put.expectOne([new CounterState(1)]).error('blah');

        await ctx.setCount(2);
        put.verify();

        deferred.resolve();
        await ctx.tick();
        put.expectOne([new CounterState(2)]);
      });
    });
  });

  describe('#resolve()', () => {
    it('resolves a direct value', async () => {
      const state = new CounterState(1);
      const ctx = new CounterContext({ freshState: state });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(state);
      });
    });

    it('resolves a promise', async () => {
      const state = new CounterState(1);
      const ctx = new CounterContext({ freshState: Promise.resolve(state) });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(state);
      });
    });

    it('resolves a factory', async () => {
      const state = new CounterState(1);
      const ctx = new CounterContext({ freshState: (): CounterState => state });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(state);
      });
    });

    it('resolves an async factory', async () => {
      const state = new CounterState(1);
      const ctx = new CounterContext({
        freshState: async (): Promise<CounterState> => state,
      });
      await ctx.run(() => {
        expect(ctx.signal()).toBe(state);
      });
    });

    it('runs factories in an injection context', async () => {
      let platformId: unknown;
      const ctx = new CounterContext({
        freshState: (): CounterState => {
          platformId = inject(PLATFORM_ID);
          return new CounterState();
        },
      });
      await ctx.run(() => {
        expect(platformId).toBeDefined();
      });
    });
  });

  it('works for the example in the docs', async () => {
    class MyState implements VersionedObject {
      _version = 1;
      counter = 0;
    }

    // vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv begin example
    const STATE = new InjectionToken<Signal<MyState>>('My State');

    function provideState(): EnvironmentProviders {
      let state: Signal<MyState>;
      return makeEnvironmentProviders([
        providePersistence({
          freshState: () => new MyState(),
          hydrate: (initialState) => (state = signal(initialState)),
        }),
        { provide: STATE, useFactory: () => state },
      ]);
    }

    const appConfig: ApplicationConfig = {
      providers: [provideBrowserGlobalErrorListeners(), provideState()],
    };
    // ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ end example

    const ctx = new AngularContext({
      providers: [appConfig.providers, provideMockDefaultPersistenceBackend()],
    });
    await ctx.run(async () => {
      const state = ctx.inject(STATE);
      expect(state()).toBeInstanceOf(MyState);
    });
  });

  describe('typing', () => {
    interface OtherState extends VersionedObject {
      label: string;
    }

    interface PersistedCounter extends VersionedObject {
      COUNT: number;
    }

    it('enforces S extends VersionedObject and P = S when codec is omitted', () => {
      staticTest(() => {
        providePersistence({
          freshState: new CounterState(),
          hydrate: (initialState) => {
            expectTypeOf(initialState).toEqualTypeOf<CounterState>();
            return signal(initialState);
          },
          onLoadError: (_err, persistedState) => {
            expectTypeOf(persistedState).toEqualTypeOf<
              CounterState | undefined
            >();
            return new CounterState();
          },
        });

        // @ts-expect-error -- state must extend VersionedObject when codec is omitted
        providePersistence({ freshState: { count: 0 }, hydrate: signal });

        // @ts-expect-error -- backend type must match freshState when codec is omitted
        providePersistence({
          freshState: new CounterState(),
          backend: new MockPersistence<OtherState>(),
          hydrate: signal,
        });

        // @ts-expect-error -- migrations type must match freshState when codec is omitted
        providePersistence({
          freshState: new CounterState(),
          migrations: new Migrations<OtherState>(2),
          hydrate: signal,
        });
      });
    });

    it('allows unversioned S when codec is provided with P extends VersionedObject', () => {
      staticTest(() => {
        providePersistence({
          freshState: { count: 0 },
          hydrate: (initialState) => {
            expectTypeOf(initialState).toEqualTypeOf<{ count: number }>();
            return signal(initialState);
          },
          codec: {
            encode: (s): PersistedCounter => ({ _version: 1, COUNT: s.count }),
            decode: (p) => ({ count: p.COUNT }),
          },
          onLoadError: (_err, persistedState) => {
            expectTypeOf(persistedState).toEqualTypeOf<
              PersistedCounter | undefined
            >();
            return { count: 0 };
          },
        });

        providePersistence({
          freshState: { count: 0 },
          hydrate: signal,
          // @ts-expect-error -- persisted type P must still extend VersionedObject
          codec: { encode: () => ({ count: 0 }), decode: () => ({ count: 0 }) },
        });
      });
    });
  });
});

describe('provideMockDefaultPersistenceBackend()', () => {
  class CounterState {
    _version = 1;

    constructor(public count = 0) {}
  }

  it('replaces the default backend with an empty MockPersistence', async () => {
    let state!: WritableSignal<CounterState>;
    const ctx = new AngularContext({
      providers: [
        providePersistence({
          freshState: () => new CounterState(),
          hydrate: (initialState) => (state = signal(initialState)),
        }),
        provideMockDefaultPersistenceBackend(),
      ],
    });
    await ctx.run(async () => {
      expect(state()).toEqual(new CounterState(0));

      state.set(new CounterState(5));
      await ctx.tick();
      const mock = ctx.inject<MockPersistence<CounterState>>(MockPersistence);
      expect(await mock.get()).toEqual(new CounterState(5));
    });
  });

  it('seeds initial state from the provided factory', async () => {
    let state!: WritableSignal<CounterState>;
    const ctx = new AngularContext({
      providers: [
        providePersistence({
          freshState: () => new CounterState(),
          hydrate: (initialState) => (state = signal(initialState)),
        }),
        provideMockDefaultPersistenceBackend(() => new CounterState(42)),
      ],
    });
    await ctx.run(() => {
      expect(state()).toEqual(new CounterState(42));
    });
  });
});
