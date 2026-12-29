import {
  EffectRef,
  EnvironmentProviders,
  ErrorHandler,
  inject,
  InjectionToken,
  Injector,
  makeEnvironmentProviders,
  provideAppInitializer,
  runInInjectionContext,
  Signal,
} from '@angular/core';
import {
  assert,
  Awaitable,
  IndexedDBPersistence,
  Migrations,
  MockPersistence,
  ObjPersistence,
  PersistenceCodec,
  VersionedObject,
} from '@s-libs/js-core';
import { identity } from '@s-libs/micro-dash';
import { debounceWhileHandling } from '../debounce-while-handling';

/**
 * Keeps your app's state persisted as it changes, and hydrates it during app init.
 *
 * ```ts
 * const STATE = new InjectionToken<Signal<MyState>>('My State');
 *
 * function provideState(): EnvironmentProviders {
 *   let state: Signal<MyState>;
 *   return makeEnvironmentProviders([
 *     providePersistence({
 *       freshState: () => new MyState(),
 *       hydrate: (initialState) => (state = signal(initialState)),
 *     }),
 *     { provide: STATE, useFactory: () => state },
 *   ]);
 * }
 *
 * const appConfig: ApplicationConfig = {
 *   providers: [provideBrowserGlobalErrorListeners(), provideState()],
 * };
 * ```
 */
export function providePersistence<S extends VersionedObject>(
  config: PersistenceConfig<S, S>,
): EnvironmentProviders;
export function providePersistence<S, P extends VersionedObject>(
  config: PersistenceConfig<S, P> & {
    codec: MaybeLazy<PersistenceCodec<S, P>>;
  },
): EnvironmentProviders;
export function providePersistence<S, P extends VersionedObject>(
  config: PersistenceConfig<S, P>,
): EnvironmentProviders {
  return provideAppInitializer(async () => {
    const p = new Persister<S, P>(config);
    await p.init();
    const signal = await p.hydrate();
    p.persist(signal);
  });
}

/**
 * Replaces the default IndexedDB backend used by {@linkcode providePersistence} with an in-memory `MockPersistence` for testing. Inject `MockPersistence` to inspect or control the persisted state.
 */
export function provideMockDefaultPersistenceBackend(
  initialState: () => unknown = () => undefined,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: MockPersistence,
      useFactory: () => new MockPersistence(initialState()),
    },
    {
      provide: DEFAULT_PERSISTENCE_BACKEND,
      useExisting: MockPersistence,
    },
  ]);
}

const DEFAULT_PERSISTENCE_BACKEND = new InjectionToken<ObjPersistence<any>>(
  'DEFAULT_PERSISTENCE_BACKEND',
  {
    providedIn: 'root',
    factory: (): ObjPersistence<any> =>
      new IndexedDBPersistence('s-libs-default-persistence-backend'),
  },
);

const activeBackends = new WeakSet();

/**
 * Configures the behavior of {@linkcode providePersistence}.
 */
export interface PersistenceConfig<
  S,
  P extends VersionedObject = VersionedObject,
> {
  /**
   * The initial state to use when there is nothing persisted. If provided as a function, it will only be called when nothing is persisted.
   */
  freshState: MaybeLazy<S>;

  /**
   * Called during app initialization with the persisted or fresh state. Each emission from the returned signal will be saved to {@linkcode backend}, so that the most recent state will be hydrated the next time the app starts.
   */
  hydrate: (initialState: S) => Awaitable<Signal<S>>;

  /**
   * State will be read/written from/to here. Find implementations in `@s-libs/js-core` such as `IndexedDBPersistence` and `MockPersistence`. Defaults to a single `IndexedDBPersistence` instance; provide your own `backend` if you call {@linkcode providePersistence} more than once.
   */
  backend?: MaybeLazy<ObjPersistence<P>>;

  /**
   * Used on persisted state before it is passed to {@linkcode hydrate}. This allows you to define migrations that transform old versions of the persisted state into the current format.
   */
  migrations?: MaybeLazy<Migrations<P>>;

  /**
   * Converts between the state format used in the app (i.e. passed to/from {@linkcode hydrate}) and the format used for persistence (i.e. passed to/from {@linkcode backend}).
   */
  codec?: MaybeLazy<PersistenceCodec<S, P>>;

  /**
   * Called when an error occurs while loading, migrating, or decoding the persisted state. Allows you to provide a fallback state to use instead. If not provided, the error will be passed to the global `ErrorHandler` and hydration will proceed with {@linkcode freshState}.
   */
  onLoadError?: (err: unknown, persistedState?: P) => Awaitable<S>;

  /**
   * Called when an error occurs while encoding or saving the state to {@linkcode backend}. If not provided, persistence will be halted and the error will propagate unhandled.
   *
   * @param effectRef Call `destroy()` on this reference to halt persistence.
   */
  onSaveError?: (err: unknown, effectRef: EffectRef) => Awaitable<void>;
}

type MaybeLazy<T> = Awaitable<T> | (() => Awaitable<T>);

class Persister<S, P extends VersionedObject> {
  #injector = inject(Injector);
  #backend!: ObjPersistence<P>;
  #codec!: PersistenceCodec<S, P>;

  constructor(private config: PersistenceConfig<S, P>) {}

  async init(): Promise<void> {
    if (this.config.backend) {
      this.#backend = await this.#resolve(this.config.backend);
    } else {
      this.#backend = this.#injector.get(DEFAULT_PERSISTENCE_BACKEND);
      assert(
        !activeBackends.has(this.#backend),
        'Default persistence backend is already in use. Provide a custom `backend` when calling `providePersistence()` more than once.',
      );
      activeBackends.add(this.#backend);
    }
    if (this.config.codec) {
      this.#codec = await this.#resolve(this.config.codec);
    } else {
      this.#codec = identityCodec;
    }
  }

  async hydrate(): Promise<Signal<S>> {
    const initialState = await this.#loadInitialState();
    return this.#withInjection(() => this.config.hydrate(initialState));
  }

  persist(signal: Signal<S>): void {
    this.#withInjection(() => {
      const effectRef = debounceWhileHandling(signal, async (state) => {
        try {
          await this.#backend.put(this.#codec.encode(state));
        } catch (e) {
          const { onSaveError } = this.config;
          if (onSaveError) {
            await this.#withInjection(() => onSaveError(e, effectRef));
          } else {
            effectRef.destroy();
            throw e;
          }
        }
      });
    });
  }

  async #loadInitialState(): Promise<S> {
    let persisted: P | undefined;
    try {
      persisted = await this.#backend.get();

      if (persisted && this.config.migrations) {
        const migrations = await this.#resolve(this.config.migrations);
        persisted = migrations.run(persisted);
      }
      if (persisted) {
        return this.#codec.decode(persisted);
      }
    } catch (e) {
      const { onLoadError } = this.config;
      if (onLoadError) {
        return this.#withInjection(() => onLoadError(e, persisted));
      }
      this.#withInjection(() => {
        inject(ErrorHandler).handleError(e);
      });
    }
    return this.#resolve(this.config.freshState);
  }

  async #resolve<T>(maybeLazy: MaybeLazy<T>): Promise<T> {
    if (isFactory(maybeLazy)) {
      return this.#withInjection(maybeLazy);
    } else {
      return maybeLazy;
    }
  }

  #withInjection<T>(fn: () => T): T {
    return runInInjectionContext(this.#injector, fn);
  }
}

function isFactory<T>(
  maybeLazy: MaybeLazy<T>,
): maybeLazy is () => Awaitable<T> {
  return typeof maybeLazy === 'function';
}

const identityCodec: PersistenceCodec<any, any> = {
  decode: identity,
  encode: identity,
};
