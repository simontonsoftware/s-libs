# Preferences

## Communication & Pacing

- Keep replies concise (aim for ≤ 4 short paragraphs).
- Treat questions as chat discussion, not a trigger for actions. Wait for an explicit request before taking actions beyond read-only lookups.
- Work one phase at a time; avoid jumping ahead to implementation unless executing an approved multi-step plan.
- When proposing a next step, phrase it as a single yes/no question (avoid "A, or B?" phrasing so the user can just reply "yes"). But don't force a next-step proposal during open-ended discussion.

## Interactive Dev Loop

- During edits, skip test suites, linters, and full builds unless asked; stick to fast checks (like `tsc --noEmit`), and stop running a check between edits if it takes more than a few seconds.
- Before committing, run the relevant linters, builds, and test suites for affected projects.
- Avoid unnecessary command-approval prompts: keep shell commands simple and unchained (no `&&`, `;`, or `$(...)`) so prefix-based "always allow" rules match.
