# Hydra release versioning

Every published release must have a unique version. Do not rebuild or overwrite an existing release tag.

1. Bump the prerelease number in `package.json` before pushing the release commit.
2. Use sequential numbers: `1.6.8-hydra.2`, then `1.6.8-hydra.3`, and so on.
3. Confirm the workflow creates the matching tag, for example `hydra-v1.6.8-hydra.5`.
4. Install the new version manually on the church computer until automatic updates are verified.

Release history:

- `1.6.8-hydra.1` — first branded offline Windows build.
- `1.6.8-hydra.2` — Enter-to-display, arrow-key verse preview, KJV UI checks (Enter could show a stale verse).
- `1.6.8-hydra.3` — Enter only displays a verified verse; version and speech reachability checks. UI test was blocked by the quick start overlay.
- `1.6.8-hydra.4` — King James default attempt; full speech model download verified (651 MB). Scripture drawer stayed collapsed so the UI checks failed.
- `1.6.8-hydra.5` — UI test opens the collapsed drawer, clicks King James, and uses the search button instead of Ctrl+F.
