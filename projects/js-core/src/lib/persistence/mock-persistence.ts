import type { ObjPersistence } from './obj-persistence';

/**
 * A mock implementation of {@linkcode ObjPersistence} that stores the value in memory. Useful for testing.
 */
export class MockPersistence<T> implements ObjPersistence<T> {
  #value?: T;

  constructor(initialValue?: T) {
    this.#value = initialValue;
  }

  async put(obj: T): Promise<void> {
    this.#value = obj;
  }

  async get(): Promise<T | undefined> {
    return this.#value;
  }

  async clear(): Promise<void> {
    this.#value = undefined;
  }
}
