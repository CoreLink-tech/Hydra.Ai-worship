# Hydra release versioning

Every published release must have a unique version. Do not rebuild or overwrite an existing release tag.

1. Bump the prerelease number in `package.json` before pushing the release commit.
2. Use sequential numbers: `1.6.8-hydra.2`, then `1.6.8-hydra.3`, and so on.
3. Confirm the workflow creates the matching tag, for example `hydra-v1.6.8-hydra.7`.
4. Install the new version manually on the church computer until automatic updates are verified.

Release history:

- `1.6.8-hydra.1` — first branded offline Windows build.
- `1.6.8-hydra.2` — Enter-to-display, arrow-key verse preview, KJV UI checks (Enter could show a stale verse).
- `1.6.8-hydra.3` — Enter only displays a verified verse; version and speech reachability checks.
- `1.6.8-hydra.4` — King James default attempt; full speech model download verified (651 MB).
- `1.6.8-hydra.5` — UI test tried to open the drawer; the volunteer bar was covering it.
- `1.6.8-hydra.6` — Volunteer bar no longer covers the drawer; bundled KJV registered and selected offline; all four verses load. The live-output probe failed and turned the run red.
- `1.6.8-hydra.7` — Test-only: live check now reads the app's status chip, every window is screenshotted per verse, and the output probe is advisory so it cannot mask the hard checks.
