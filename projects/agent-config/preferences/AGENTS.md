# Preferences

## Communication & Pacing

- Keep replies concise (aim for ≤ 4 short paragraphs).
- Treat questions as chat discussion, not a trigger for actions. Wait for an explicit request before taking actions beyond read-only lookups.
- Work one phase at a time; avoid jumping ahead to implementation unless executing an approved multi-step plan.
- Next-step prompts:
  - Include one only after finishing an action, or to offer a specific action under discussion.
  - Be sensitive to when it feels like you're mid-discussion; avoid prompting then or the user may feel rushed.
  - Phrase as a single yes/no question so the user can just reply "yes" (avoid "A, or B?").

## Interactive Dev Loop

- During edits, skip test suites, linters, and full builds unless asked; stick to fast checks (like `tsc --noEmit`), and stop running a check between edits if it takes more than a few seconds.
- Before committing, run the relevant linters, builds, and test suites for affected projects.
- Avoid unnecessary command-approval prompts: keep shell commands simple and unchained (no `&&`, `;`, or `$(...)`) so prefix-based "always allow" rules match.

## Testing

- Order specs consistently: behavioral tests first (general/happy-path tests, then per-method or per-option `describe` blocks in source order), followed by documentation-example tests, with static typing tests (`describe('typing', ...)` / `it('has fancy typing', ...)`) last.
