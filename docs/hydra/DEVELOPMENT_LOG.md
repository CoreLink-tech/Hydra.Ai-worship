
## 2026-12-14 — Hydra-owned presentation foundation and GitHub automation

The repository now identifies the desktop product as Hydra Worship while retaining the existing Electron/Svelte foundation for incremental migration. New Hydra-owned code under `src/hydra/presentation/` provides a schema-versioned presentation model, separate draft and live slide state, slide insertion/editing/removal/reordering, explicit live-take and next/previous navigation commands, and JSON serialization/validation. The new code does not import FreeShow components or types.

GitHub Actions now include unit/static quality checks on pushes and pull requests to `main`, CodeQL JavaScript/TypeScript analysis, pull-request dependency review, and cross-platform Windows/macOS/Linux installer builds for `v*.*.*` tags. Release artifacts are uploaded to a generated GitHub Release. Packaging remains unsigned until platform signing secrets are configured.

Validation completed: Hydra presentation tests passed 3/3; the full unit suite passed 201/201 across 16 files; the new Hydra modules compile with `tsc --skipLibCheck`; `git diff --check` passed. A direct type-check without `skipLibCheck` is blocked by unrelated existing third-party declaration conflicts. Existing repository-wide formatting and Svelte diagnostics remain documented baseline debt rather than being masked as fixed.
