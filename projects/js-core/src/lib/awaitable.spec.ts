import { staticTest } from '@s-libs/ng-vitest';
import { expectTypeOf } from 'expect-type';
import type { Awaitable } from './awaitable';

describe('Awaitable', () => {
  function accept(_value: Awaitable<string>): void {
    // static type test helper
  }

  it('accepts a synchronous value', () => {
    staticTest(() => {
      accept('sync');
    });
  });

  it('accepts a Promise', () => {
    staticTest(() => {
      accept(Promise.resolve('async'));
    });
  });

  it('accepts a PromiseLike', () => {
    staticTest(() => {
      const thenable: PromiseLike<string> = Promise.resolve('thenable');
      accept(thenable);
    });
  });

  it('resolves to T when awaited', () => {
    staticTest(async () => {
      const value = 'hi' as Awaitable<string>;
      expectTypeOf(await value).toEqualTypeOf<string>();
    });
  });
});
