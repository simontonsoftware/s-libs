import type { Awaitable } from '../awaitable';

/**
 * A common interface for persistence classes in this project, making them interchangeable when your API declares it needs `ObjPersistence`.
 */
export interface ObjPersistence<T> {
  /**
   * Persists `obj`.
   */
  put: (obj: T) => Awaitable<void>;

  /**
   * Retrieves the most recently persisted object.
   */
  get: () => Awaitable<T | undefined>;

  /**
   * Clears/deletes/removes/forgets the persisted object.
   */
  clear: () => Awaitable<void>;
}
