# Hydra Worship Architecture Notes

## Baseline

Hydra Worship is based on FreeShow v1.6.8 (`e0364b8d`), licensed under GPL-3.0. The upstream repository is preserved as the `upstream` Git remote and the Hydra implementation branch is `hydra-worship`.

The application is an Electron desktop application with a Svelte frontend and TypeScript Electron services. The existing presentation engine, output management, media handling, keyboard controls, stage/output support, and project persistence remain the baseline rather than being replaced.

## Existing integration points

- **Offline Bible data and lookup:** `src/frontend/components/drawer/bible/scripture.ts` and `src/frontend/ai/scripture/BibleCacheManager.ts`.
- **Deterministic scripture recognition:** `src/frontend/ai/scripture/BibleSearchDetector.ts`, `referenceDictionary.ts`, `references.ts`, `numbers.ts`, and `mishearings.ts`.
- **Offline speech recognition:** `src/electron/ai/stt/SpeechToTextManager.ts` and `src/electron/ai/stt/models/NemotronTranscriber.ts`.
- **Local model lifecycle:** `src/electron/ai/setup/LocalModelManager.ts` and the model setup modules under `src/electron/ai/setup/`.
- **Operator controls:** `src/frontend/ai/components/settings/AutoScriptureOptions.svelte` and the AI stores/types.
- **Presentation and audience output:** `src/electron/output/`, `src/frontend/MainOutput.svelte`, and the live/output drawer components.
- **Electron IPC boundary:** `src/electron/IPC/`, preload code, and the typed IPC enums under `src/types/IPC/`.

## Recommended Hydra boundaries

1. Keep audio capture and speech recognition in Electron/background services.
2. Keep scripture parsing and Bible validation deterministic and testable in a frontend-independent module where possible.
3. Send recognized text, candidate references, confidence, and approval requests across the existing typed IPC/event boundary.
4. Reuse the existing presentation controller for slide loading and navigation; do not create a second navigation system.
5. Keep model availability optional: ordinary presentation must continue when a local speech model or native audio dependency is unavailable.

## Licensing requirements

The upstream GPL-3.0 license and notices must remain in the repository. Hydra changes must be marked as modifications with dates in the relevant project documentation, and distributed derivative builds must continue to satisfy GPL-3.0 source and notice requirements.

## Current environment blocker

`npm ci` reached the native `grandiose` dependency and failed while downloading the NDI SDK because the remote server aborted the request. Node.js is available at v22.23.4, satisfying the package's `>=22.12.0` requirement. The failure is environmental/network-related and does not indicate a TypeScript or application-source failure.
