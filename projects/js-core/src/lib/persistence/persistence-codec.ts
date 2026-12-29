/**
 * Defines how to encode and decode state when persisting and restoring it.
 */
export interface PersistenceCodec<State, Persisted> {
  /**
   * Converts from the in-memory `State` format used by your app to the `Persisted` format stored by a persistence backend.
   */
  encode: (state: State) => Persisted;

  /**
   * Converts from the `Persisted` format stored by a persistence backend to the in-memory `State` format used by your app.
   */
  decode: (persisted: Persisted) => State;
}
