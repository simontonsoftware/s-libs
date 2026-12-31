---
name: release-s-libs
description: Cut and publish a new @s-libs/* release and clean up consumer to-replace/ shims.
---

# Release `s-libs`

1. **Pre-release checks:** Confirm a clean working tree on `master`, pushed to `origin`, with GitHub Actions passing.
2. **Release:** Follow `scripts/README.md` for full vs. prerelease steps, automating every step except two pauses:
   - Pause at `Inspect CHANGELOG.md` for the user to review and approve it before continuing.
   - Pause at `npm-publish` (which prompts for an npm 2FA OTP), give the user the exact command to run, and resume to run the final `git push` once they confirm it succeeded.
3. **Post-release consumer cleanup:** Ask which sibling repo(s) (if any) to update to the new release; for each, bump `@s-libs/*`, replace any `to-replace/` shims with `@s-libs/<pkg>` imports, delete the temporary files, and verify build and tests.
