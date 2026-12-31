import {
  computed,
  EnvironmentProviders,
  makeEnvironmentProviders,
  Signal,
  Type,
} from '@angular/core';
import { assert, VersionedObject } from '@s-libs/js-core';
import { PersistenceConfig, providePersistence } from '@s-libs/ng-core';
import { Store } from '../store';

/**
 * Provides a {@linkcode RootStore} subclass that is hydrated during app initialization and automatically persisted as its state changes via `providePersistence()`.
 *
 * Note that `config.type` cannot be injected during app initialization (before hydration completes).
 *
 * ```ts
 * class MyState implements VersionedObject {
 *   _version = 1;
 *   count = 0;
 * }
 *
 * class MyStore extends RootStore<MyState> {}
 *
 * const appConfig: ApplicationConfig = {
 *   providers: [
 *     providePersistentStore({
 *       type: MyStore,
 *       freshState: () => new MyState(),
 *     }),
 *   ],
 * };
 * ```
 */
export function providePersistentStore<S extends VersionedObject>(
  config: PersistentStoreConfig<S, S>,
): EnvironmentProviders;
export function providePersistentStore<S, P extends VersionedObject>(
  config: PersistentStoreConfig<S, P> & {
    codec: NonNullable<PersistenceConfig<S, P>['codec']>;
  },
): EnvironmentProviders;
export function providePersistentStore<S, P extends VersionedObject>(
  config: PersistentStoreConfig<S, P>,
): EnvironmentProviders {
  let store: Store<S> | undefined;
  return makeEnvironmentProviders([
    providePersistence({
      ...(config as PersistentStoreConfig<any>),
      hydrate: (state: S): Signal<S> => {
        const created = new config.type(state);
        store = created;
        return computed(() => created.state);
      },
    }),
    {
      provide: config.type,
      useFactory: (): Store<S> => {
        assert(
          store,
          `${config.type.name} cannot be injected before app initialization completes`,
        );
        return store;
      },
    },
  ]);
}

/**
 * Configures the behavior of {@linkcode providePersistentStore}.
 */
export interface PersistentStoreConfig<
  S,
  P extends VersionedObject = VersionedObject,
> extends Omit<PersistenceConfig<S, P>, 'hydrate'> {
  /**
   * The {@linkcode Store} subclass (typically extending {@linkcode RootStore}) to instantiate and provide via dependency injection.
   */
  type: Type<Store<S>>;
}
