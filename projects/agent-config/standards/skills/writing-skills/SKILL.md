---
name: writing-skills
description: Author, review, or revise agent skills and rules (e.g., SKILL.md, AGENTS.md).
---

# Writing Skills & Rules

## Choose the Right Home

- **Always-on rules:** Guidance that matters on nearly every turn. Keep them minimal—every session pays for their context.
- **On-demand skills:** Specialized or multi-step workflows.
- **Docs & scripts** (READMEs, code docs, CLI generators): Reference material and deterministic steps. Link to them from a skill instead of copying them, and fix unclear repo docs directly rather than working around them in a skill.

## Authoring Principles

- **Be succinct:** Only add words that meaningfully improve output or efficiency. Use plain, direct language without invented jargon or gratuitous emphasis.
- **Give a brief "why":** State the goal or stake briefly so the agent can handle edge cases; use `e.g.` when an example is a default rather than a rigid requirement.
- **Focus on what's non-obvious:** Omit generic advice models already know; capture workflow-specific details (e.g., agent-specific guidance, opinionated choices, preconditions, and silent traps).
- **Codify proven patterns:** Avoid speculative steps or elaborate workflows; start simple and only add complexity once it has proven itself in practice.
- **Stay reusable:** Avoid tying wording to a specific tool, harness, or repo layout unless the skill or rule is inherently specific to it.
- **Name skills consistently:** Use descriptive, lower kebab-case matching the directory name. Prefer imperative for procedures (e.g., `migrate-to-vitest`), gerund for guidelines (e.g., `writing-skills`), or an established activity noun when more natural (e.g., `code-review`).
- **Keep frontmatter minimal:** Put `description` on a single line that clearly signals when to trigger (omit a separate "Use when..." sentence when the trigger is already obvious).

## Revising After a Mistake

- Find the missing principle or unclear boundary and tighten the existing wording instead of piling on extra rules, repetition, or emphasis.
