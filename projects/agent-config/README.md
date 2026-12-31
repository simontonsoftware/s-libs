# @s-libs/agent-config

This project provides reusable rules and skills you can use to customize AI coding agents across projects.

## Layout

- **`standards/`** — Rules and skills that govern committed artifacts (code style, skill authoring, etc.), meant to be imported by projects so every contributor stays consistent.
- **`preferences/`** — Personal interaction, pacing, and workflow rules and skills, meant to be wired globally for your own sessions without forcing them on every contributor.

Each bundle contains an `AGENTS.md` (always-on rules) and a `skills/` directory (`<name>/SKILL.md`).

## Installation

- **With npm:**
  - **Per project:** Run `npm install -D @s-libs/agent-config` so anyone who clones your project gets `standards/` automatically.
  - **Globally:** Run `npm install -g @s-libs/agent-config` to use `preferences/` in your global agent config (installed at `<npm root -g>/@s-libs/agent-config`).
- **Without npm:** Clone [`s-libs`](https://github.com/simontonsoftware/s-libs) if you want to avoid npm, or to iterate on local edits across repos without publishing a release.

## Using with Antigravity

- **Per project:** Import `standards/` into your project's `.agents/` directory. The paths below assume an npm install; adjust them if you cloned the repository.

  In `.agents/AGENTS.md`:

  ```markdown
  @[standards](../node_modules/@s-libs/agent-config/standards/AGENTS.md)
  ```

  In `.agents/skills.json`:

  ```json
  {
    "entries": [
      {
        "path": "node_modules/@s-libs/agent-config/standards/skills"
      }
    ]
  }
  ```

- **Globally:** Wire `preferences/` into `~/.gemini/config/`, replacing `<path-to-agent-config>` with `<npm root -g>/@s-libs/agent-config` or `<s-libs-clone>/projects/agent-config`.

  In `~/.gemini/config/AGENTS.md`:

  ```markdown
  @[preferences](<path-to-agent-config>/preferences/AGENTS.md)
  ```

  In `~/.gemini/config/skills.json`:

  ```json
  {
    "entries": [
      {
        "path": "<path-to-agent-config>/preferences/skills"
      }
    ]
  }
  ```

Use `include_only` or `exclude` with skill directory names in `skills.json` if you want to cherry-pick.

## Using with Other Harnesses

All rules use plain Markdown (`AGENTS.md`) and all skills use standard `skills/<name>/SKILL.md` with YAML `name`/`description` frontmatter. Point your harness's rules or skills config directly at `standards/` and/or `preferences/`.
