---
name: migrate-to-vitest
description: Migrate an Angular project from Karma/Jasmine to Vitest.
---

# Migrate to Vitest

## General Angular Steps

1. **Start clean:** Confirm a clean, committed working tree so schematic diffs are easy to inspect.
2. **Follow the official Angular guide:** Check https://angular.dev/guide/testing/migrating-to-vitest and follow its current steps for installing dependencies, running the migration schematic, and updating `angular.json` and `tsconfig.spec.json`, applying these project choices:
   - Use Playwright browser mode (`"browsers": ["chromium"]`), not `jsdom`.
   - Remove any obsolete `"testRunner": "karma"` schematic default in `angular.json`.
3. **Generate `vitest-base.config.ts`:** Run `npx ng g config vitest` (pass `--project=<project>` in multi-project workspaces).
4. **Stage schematic output:** Run `git add -A` so manual edits show up separately in the unstaged diff.
5. **Configure `vitest-base.config.ts`:** Enable `restoreMocks: true`, `unstubGlobals: true`, and `unstubEnvs: true` under `test`.
6. **Review the schematic diff and resolve any TODOs it leaves, watching for these traps:**
   - Replace `spy.calls.reset()` with `spy.mockClear()` (not `mockReset()`, which also wipes mock return values and implementations).
   - Replace `fakeAsync` / `tick()` / `flush()` from `@angular/core/testing` (which fail once `zone.js` polyfills are removed) with `@s-libs/ng-vitest`'s `AngularContext` (`await ctx.tick(ms)`) or raw Vitest fake timers (`vi.useFakeTimers()` + `vi.useRealTimers()` cleanup, since `restoreMocks: true` does not reset fake timers). Avoid mixing `AngularContext` and `TestBed` in the same test—prefer raw `vi.useFakeTimers()` when staying consistent with a `TestBed`-based spec or keeping a doc example free of test-harness boilerplate.
7. **Check repo-level test scripts:** If the workspace tracks Vitest vs. Karma projects in a custom runner script (e.g., `vitestProjects` in `scripts/test-all.ts`), add the migrated project there.

## If Using `@s-libs/ng-jasmine`

8. **Switch imports from `@s-libs/ng-jasmine` to `@s-libs/ng-vitest`:**
   - `await` every `ctx.run(...)`, `ctx.tick(...)`, and `ctx.assignInputs(...)` call, making enclosing `it(...)` callbacks and spec helpers `async`.
   - Use `expectSingleCallAndReset` / `expectCallsAndReset` where appropriate.

## Verification

- Run the unit tests with `--watch=false --headless`.
- Run the project's build (or typecheck) and linter.
