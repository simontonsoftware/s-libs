---
name: code-review
description: Run an interactive code review on a branch, PR, or commit series and apply approved fixes.
---

# Interactive Code Review

## Workflow

1. **Review the diff:** Inspect the target diff, group findings by priority, and present concise recommendations and open questions in chat.
2. **Apply approved fixes one at a time:** Apply small fixes directly; for larger or slower fixes, consider delegating to a background subagent (one at a time so edits don't collide, reusing it while its context and prompt cache are warm) so we can keep discussing remaining findings in chat.
3. **Surface diffs in the editor:** Leave each fix as unstaged working-tree edits for editor review, and share only a brief summary in chat (no pasted diffs).
4. **Commit once approved:** Keep review fixes separate from earlier feature commits by creating one review commit for the first approved fix and `--amend`ing later fixes into it, unless a fix warrants its own commit.
5. **Verify before finalizing:** Run the relevant linters, builds, and tests before finalizing the commit—skip them on intermediate commits that will be `--amend`ed to keep iterations fast.
