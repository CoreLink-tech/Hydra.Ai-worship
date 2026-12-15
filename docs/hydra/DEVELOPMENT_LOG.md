# Hydra Worship Development Log

## 2026-12-15 — Phase 2 offline KJV

- Added a CI download using the pinned `eng-kjv2006_usfm.zip` SHA-256.
- Added a USFM-to-FreeShow `.fsb` converter.
- Added CI checks for 66 books, 31,102 verses, and exact KJV reference text.
- Added installer-time seeding to `Documents\FreeShow\Bibles\KJV.fsb`.
- Added `docs/hydra/BIBLES.md`.

### Untested

- A clean Windows install has not yet been observed by me.
- The exact default-translation setting on a fresh profile is not confirmed; the KJV is installed automatically but may need to be selected if FreeShow does not choose the only available Bible.

## 2026-12-15 — Phase 1 branding and offline release

- Rebranded package metadata and installer identity to Hydra.AI Worship (`app.hydra.worship`).
- Set version to `1.6.8-hydra.1` and artifact name to `HydraAIWorship-Setup-${version}.exe`.
- Rewrote README and About screen with the required GPL credit.
- Replaced the About logo and loading screen with an original Hydra letter mark.
- Disabled Google Analytics, upstream update checks, and renderer Sentry initialization.
- Added the unsigned Windows release workflow and disabled upstream publishing.
- Added `NETWORK.md`, `SATURDAY.md`, and `DECISIONS.md`.

## 2026-12-14 — Stage 1 baseline

- Forked FreeShow v1.6.8 (`e0364b8d`) into `CoreLink-tech/Hydra.Ai-worship` on branch `hydra-worship`.
- Preserved GPL-3.0 licensing and upstream source history.
- Baseline unit tests passed: 198 tests. The desktop build was blocked by the NDI SDK download in `grandiose`.
