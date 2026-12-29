import {
  PersistenceCodec,
  PersistentStore,
  pushToStoreArray,
  RootStore,
  spreadArrayStore$,
  spreadObjectStore$,
  Store,
  UndoManager,
} from '@s-libs/app-state';
import { staticTest } from '@s-libs/ng-jasmine';
import { expectTypeOf } from 'expect-type';

describe('app-state', () => {
  it('has PersistenceCodec', () => {
    staticTest(() => {
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      expectTypeOf<PersistenceCodec<number, string>>();
    });
  });

  it('has PersistentStore', () => {
    expect(PersistentStore).toBeDefined();
  });

  it('has RootStore', () => {
    expect(RootStore).toBeDefined();
  });

  it('has Store', () => {
    expect(Store).toBeDefined();
  });

  it('has UndoManager', () => {
    expect(UndoManager).toBeDefined();
  });

  it('has pushToStoreArray', () => {
    expect(pushToStoreArray).toBeDefined();
  });

  it('has spreadArrayStore$', () => {
    expect(spreadArrayStore$).toBeDefined();
  });

  it('has spreadObjectStore$', () => {
    expect(spreadObjectStore$).toBeDefined();
  });
});
