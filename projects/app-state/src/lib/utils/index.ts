import type { PersistenceCodec as JsCorePersistenceCodec } from '@s-libs/js-core';

export { PersistentStore } from './persistent-store';
export { pushToStoreArray } from './push-to-store-array';
export { spreadArrayStore$ } from './spread-array-store';
export { spreadObjectStore$ } from './spread-object-store';
export { UndoManager } from './undo-manager';

/**
 * @deprecated Import `PersistenceCodec` from `@s-libs/js-core` instead. Will be removed in a future major release.
 */
export type PersistenceCodec<State, Persisted> = JsCorePersistenceCodec<
  State,
  Persisted
>;
