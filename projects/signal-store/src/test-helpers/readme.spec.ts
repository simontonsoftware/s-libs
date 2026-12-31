import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Injectable,
} from '@angular/core';
import { ComponentContext } from '@s-libs/ng-vitest';
import { RootStore } from '../lib/root-store';

describe('Readme code', () => {
  it('works for counter app', async () => {
    // app-state.ts
    class AppState {
      counter = 0;
    }

    // app-store.ts
    @Injectable({ providedIn: 'root' })
    class AppStore extends RootStore<AppState> {
      constructor() {
        super(new AppState());
      }
    }

    // my-app-component.ts
    @Component({
      selector: 'sl-my-app',
      standalone: true,
      template: `
        <button (click)="counter.state = counter.state + 1">Increment</button>
        <div>Current Count: {{ counter.state }}</div>
        <button (click)="counter.state = counter.state - 1">Decrement</button>

        <button (click)="counter.state = 0">Reset Counter</button>
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class MyAppComponent {
      protected counter = inject(AppStore)('counter');
    }

    // ^^ example is above here

    const ctx = new ComponentContext(MyAppComponent);
    await ctx.run(async () => {
      await expectCount(0);

      const buttons = ctx.fixture.nativeElement.querySelectorAll('button');
      buttons[0].click();
      await expectCount(1);

      buttons[1].click();
      buttons[1].click();
      await expectCount(-1);

      buttons[2].click();
      await expectCount(0);
    });

    async function expectCount(count: number): Promise<void> {
      await ctx.tick();
      expect(ctx.fixture.nativeElement.textContent).toContain(
        `Current Count: ${count}`,
      );
    }
  });
});
