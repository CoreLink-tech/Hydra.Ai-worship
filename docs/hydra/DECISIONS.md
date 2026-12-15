# Decisions

## 2026-12-15 — Phase 1 scope

- Keep the FreeShow presentation, media, Bible, and speech code rather than rewriting it.
- Use a plain original Hydra.AI Worship letter mark in the About and loading screens. Binary `.ico`, `.icns`, and `.png` replacement is deferred because the GitHub file tool cannot safely write binary assets; the existing packaged icon remains until replaced through a binary-capable commit.
- Disable telemetry and update checks by replacing their implementations with no-ops instead of removing their call sites. This is reversible and keeps imports stable.
- Use `hydra-worship` as the working branch. Release builds are produced only by GitHub Actions.
- Disable upstream publishing by making `release.yml` and `winget.yml` manual-only and permanently skipped.
- Keep the build unsigned. No Azure or code-signing secrets are referenced.
