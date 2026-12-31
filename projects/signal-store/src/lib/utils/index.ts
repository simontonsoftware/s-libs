import type { PersistenceCodec as JsCorePersistenceCodec } from '@s-libs/js-core';

export { PersistentStore } from './persistent-store';
export {
  providePersistentStore,
  type PersistentStoreConfig,
} from './provide-persistent-store';
export { pushToArrayStore } from './push-to-array-store';
// eslint-disable-next-line @typescript-eslint/no-deprecated
export { spreadArrayStore, spreadArrayStoreNew } from './spread-array-store';
// eslint-disable-next-line @typescript-eslint/no-deprecated
export { spreadArrayStoreSignal } from './spread-array-store-signal';
export { UndoManagerSuperclass } from './undo-manager-superclass';

/**
 * @deprecated Import `PersistenceCodec` from `@s-libs/js-core` instead.
 */
export type PersistenceCodec<State, Persisted> = JsCorePersistenceCodec<
  State,
  Persisted
>;
