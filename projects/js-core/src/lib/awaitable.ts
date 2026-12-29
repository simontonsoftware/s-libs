/**
 * A value or `PromiseLike` that can be passed to `await` to yield `T`. Useful when defining an asynchronous API without forcing users to wrap their synchronous values in a `Promise`.
 *
 * ```ts
 * async function save(getValue: () => Awaitable<string>): Promise<void> {
 *   const value = await getValue();
 * }
 *
 * await save(getFromCache); // () => string
 * await save(fetchFromServer); // () => Promise<string>
 * ```
 */
export type Awaitable<T> = T | PromiseLike<T>;
