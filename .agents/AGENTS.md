@[standards](../projects/agent-config/standards/AGENTS.md)

# s-libs Contributor Rules

## API Design

- Keep public APIs minimal for the common case while still providing escape hatches for advanced use.
- Prefer `provide*()` functions over exposing raw `InjectionToken`s for test overrides.
- Avoid unnecessary proxy or wrapper classes when Angular DI can inject a class token directly (e.g., `useFactory` + `useExisting`).
- Use inline object types for small option bags; when a config/options object warrants a named interface or type that appears in a public signature, export it from the library's public API.

## Public-Facing Documentation (TSDoc)

- TypeDoc builds each library separately: use `{@linkcode Symbol}` for intra-library references and plain backticks (`` `Symbol` ``) for cross-library references.
- Omit `@param` tags unless a parameter's behavior is non-obvious.
- Include a code example on public APIs, verify it in a test (e.g., `it('works for the example in the docs', ...)`), mark the exact example lines with comments, and keep it in sync when editing those tests.

## Testing & Verification

- Pass `--sourceMap` when running `tsc --noEmit` against a library's `tsconfig.lib.json` (required because `inlineSources` is enabled).
- Use nested `describe` blocks per method (including `constructor`), and split unrelated assertions into separate `it` blocks.
- In Angular Vitest specs, prefer `@s-libs/ng-vitest` helpers (`AngularContext`, `expectSingleCallAndReset`, `expectCallsAndReset`).
- Update `projects/integration/src/app/api-tests/<lib>.spec.ts` whenever a library's public API changes, and verify it with `ng test integration --watch=false --include=**/<lib>.spec.ts`.

## Commits

- Use Conventional Commits with the package name as scope (e.g., `feat(ng-core):`) so `standard-version` generates accurate changelogs and version bumps.
