# Standards

- Use newspaper / stepdown ordering for functions and methods: public or high-level logic at the top, helpers below in the order they are called.
- Test logic once in the function or unit that owns it rather than duplicating its test cases across callers.
- Prefer a targeted lint-disable comment with a brief reason over adding pointless code to appease a linter.
- Do not hard-wrap Markdown prose; keep each paragraph or bullet on a single line for editor soft-wrapping and clean diffs.
