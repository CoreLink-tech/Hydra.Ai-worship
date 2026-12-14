# Hydra Worship Development Log

## 2026-12-14 — Stage 1 baseline

### Completed

- Located and authenticated to the `CoreLink-tech/Hydra.Ai-worship` GitHub repository.
- Confirmed the repository was initially empty.
- Cloned the official `ChurchApps/FreeShow` repository at v1.6.8 (`e0364b8d`).
- Created and pushed the `hydra-worship` branch in the Hydra repository from the FreeShow upstream `main` branch.
- Preserved the `upstream` remote pointing to `https://github.com/ChurchApps/FreeShow.git`.
- Inspected the Electron/Svelte/TypeScript structure, build scripts, GPL-3.0 license, Bible features, speech-to-text, local model management, and output/presentation paths.
- Identified that the baseline already includes offline Bible caching/search, deterministic reference parsing, local speech-to-text integration, confidence settings, and presentation output infrastructure.
- Added `docs/hydra/ARCHITECTURE.md` with integration boundaries and licensing notes.

### Files created

- `docs/hydra/ARCHITECTURE.md`
- `docs/hydra/DEVELOPMENT_LOG.md`

### Dependency/build status

- Node.js: v22.23.4
- npm: v10.9.9
- `npm ci`: blocked during the `grandiose` postinstall script while downloading the NDI SDK; the remote server aborted the request.
- No application source build or runtime claim is made until dependencies install successfully.

### Known blocker

The native NDI SDK download used by `grandiose` is currently unreliable in this environment. Retry the install or use a documented local NDI SDK/cache before validating the full Electron runtime.

### Next tasks

1. Complete the dependency installation and run the original FreeShow baseline checks.
2. Add Hydra application identity with an explicit modified-source notice while preserving FreeShow functionality and GPL notices.
3. Extract or formalize the scripture command/event boundary so voice recognition cannot directly manipulate UI state.
4. Add focused parser and command tests before changing live presentation behavior.

## Validation results

The scripts-disabled dependency installation completed successfully, installing 1,049 packages. The existing unit suite passed with 15 test files and 198 tests passing. The formatting check failed on 47 existing files. `svelte-check` completed but reported 201 errors, 60 warnings, and 236 hints in the upstream baseline, including TypeScript nullability errors in `src/server/remote/components/show/Textbox.svelte` and `src/frontend/components/main/popups/export/Export.svelte`, among other existing diagnostics. These baseline issues were not rewritten as part of the Hydra acquisition checkpoint.
