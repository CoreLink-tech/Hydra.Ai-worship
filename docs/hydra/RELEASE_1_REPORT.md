# Release 1 Report — Hydra.AI Worship

Date: 16 December 2026 (Africa/Lagos)
Version: 1.6.8-hydra.1
Branch: hydra-worship

## Purpose

First unsigned offline Windows release for church evaluation in Benin City. Based on FreeShow 1.6.8 by ChurchApps, GPL-3.0.

## What changed

- Added Hydra.AI Worship product metadata and installer naming.
- Added offline KJV Bible packaging with checksum verification.
- Added volunteer operator shortcuts and the Hydra volunteer bar.
- Added the speech-to-scripture foundation with a first-launch model installer.
- Fixed production packaging: `npm run build` now runs `scripts/postBuild.js` so the installed HTML loads `build/bundle.js` instead of the missing development entry `src/frontend/main.ts`.
- Replaced the visible FreeShow title/header/splash with Hydra.AI Worship.
- Made the speech model prompt non-blocking, positioned in the lower-right corner, with **Skip for now and continue** as the primary action.

## Verified in CI

- Windows installer builds and installs silently.
- KJV file is installed and contains 66 books and 31,102 verses.
- Four required passages resolve exactly.
- The installed app launches and remains running during the smoke test.
- Playwright reaches the main window and records the full interface, confirming the production bundle executes.
- The main window shows Show, Edit, Stage, project sidebar, scripture panel, clock, and the Hydra speech setup card.

## Not verified

- Physical projector, stage display, audio output, or NDI hardware.
- KJV browsing and projection inside the installed UI.
- Volunteer bar behaviour with the operator window focused and unfocused.
- Speech model download, checksum verification, transcription accuracy, and Nigerian English accuracy.
- The five required speech phrase assertions and the performance benchmark.
- Auto-preview, cancel, undo, local detection log, recorder meter, and clipping warning.
- Outbound network blocking during normal operation.
- Replacement application icons.

## Known issues

- Windows title bar still uses the inherited FreeShow product name on some surfaces.
- One non-blocking HTTP 403 resource was logged at startup; the URL was not captured.
- The stage output window did not produce a screenshot in CI, though the app did not crash.
- Lint remains advisory because of inherited upstream errors.
- `store.ts` temporarily uses `@ts-nocheck`.

## Rollback

Revert the release commit and rebuild from the previous green commit. The installer is unsigned, so Windows SmartScreen may warn.

## Church test focus

1. Open the app and confirm it passes the splash screen.
2. Browse to Scripture and open KJV.
3. Project Romans 8:1, John 3:16, Psalm 119, and 1 John 1:9.
4. Test F8 blanking with the operator window focused.
5. Confirm the speech setup card does not block normal operation.
6. Record every failure with the time and the exact screen.
