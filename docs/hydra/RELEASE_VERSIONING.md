# Hydra release versioning

Every published release must have a unique version. Do not rebuild or overwrite an existing release tag.

1. Bump the prerelease number in `package.json` before pushing the release commit.
2. Use sequential numbers: `1.6.8-hydra.2`, then `1.6.8-hydra.3`, and so on.
3. Confirm the workflow creates the matching tag, for example `hydra-v1.6.8-hydra.4`.
4. Install the new version manually on the church computer until automatic updates are verified.

Release history:

- `1.6.8-hydra.1` — first branded offline Windows build.
- `1.6.8-hydra.2` — Enter-to-display, arrow-key verse preview, KJV UI checks (Enter could show a stale verse).
- `1.6.8-hydra.3` — Enter only displays a verified verse; version and speech reachability checks. UI test was blocked by the quick start overlay.
- `1.6.8-hydra.4` — King James opens by default; UI test dismisses overlays and retries the Scripture tab; full speech model download with per-file byte checks.
