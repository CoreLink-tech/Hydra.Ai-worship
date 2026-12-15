# Hydra Worship Development Log

## 2026-12-15 — Phase 1 branding and offline release

### Changes

- Rebranded package metadata and installer identity to Hydra.AI Worship (`app.hydra.worship`).
- Set version to `1.6.8-hydra.1` and artifact name to `HydraAIWorship-Setup-${version}.exe`.
- Rewrote README and About screen with the required GPL credit: “Based on FreeShow by ChurchApps (GPL-3.0)”.
- Replaced the FreeShow About logo and loading screen with an original Hydra.AI Worship letter mark.
- Disabled Google Analytics delivery, upstream update checks, and renderer Sentry initialization.
- Added an unsigned Windows GitHub Actions release workflow triggered manually and by `hydra-v*` tags.
- Disabled upstream FreeShow release and WinGet publishing workflows.
- Added `NETWORK.md`, `SATURDAY.md`, and `DECISIONS.md`.

### Files changed

- `package.json`, `config/building/electron-builder.yaml`, `README.md`
- `src/frontend/utils/analytics.ts`, `src/electron/utils/updater.ts`, `src/frontend/main.ts`
- `src/frontend/components/main/popups/About.svelte`
- `public/loading.html`, `public/hydra-mark.svg`
- `.github/workflows/hydra-release.yml`, `.github/workflows/release.yml`, `.github/workflows/winget.yml`
- `docs/hydra/NETWORK.md`, `docs/hydra/SATURDAY.md`, `docs/hydra/DECISIONS.md`

### Validation status

- No CI run has completed for this change set yet.
- The release workflow includes lint, unit tests, production build, NSIS packaging, a silent install/launch smoke test, and prerelease upload.
- Not yet verified: clean Windows install, projector output, mixer audio, 6 GB RAM performance, and the no-outbound-request acceptance test.

## 2026-12-14 — Stage 1 baseline

- Forked FreeShow v1.6.8 (`e0364b8d`) into `CoreLink-tech/Hydra.Ai-worship` on branch `hydra-worship`.
- Preserved GPL-3.0 licensing and upstream source history.
- Added architecture notes and initial development log.
- Baseline unit suite passed locally: 198 tests. Full desktop build was blocked by the NDI SDK download in `grandiose`.
