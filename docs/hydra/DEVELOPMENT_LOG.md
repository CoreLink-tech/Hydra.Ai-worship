# Hydra Worship Development Log

## 2026-12-15 — Phase 3 volunteer operator mode

- Added simple mode, enabled by default and stored locally.
- Added a persistent volunteer toolbar with Scripture, Songs, Media, Previous, Next, BLANK, and LIVE/BLANK/CLEARED status.
- Added F8 blank handling before the text-field shortcut guard.
- Hidden the advanced menu bar behind the Advanced mode switch without deleting inherited features.
- Added a unit test for blank/live/cleared transitions.
- Added `docs/hydra/VOLUNTEER.md`.

### Untested

- Physical projector reconnect.
- Projector-resolution layout.
- Real hymnbook paste with the church's formatting.
- End-to-end image/video playback on the church PC.

## 2026-12-15 — Phase 2 offline KJV

- Added a CI download using the pinned `eng-kjv2006_usfm.zip` SHA-256.
- Added a USFM-to-FreeShow `.fsb` converter.
- Added CI checks for 66 books, 31,102 verses, and exact KJV reference text.
- Added installer-time seeding to `Documents\FreeShow\Bibles\KJV.fsb`.
- Added `docs/hydra/BIBLES.md`.

## 2026-12-15 — Phase 1 branding and offline release

- Rebranded package identity to Hydra.AI Worship (`app.hydra.worship`).
- Set version to `1.6.8-hydra.1`.
- Added the GPL credit and original Hydra mark.
- Disabled analytics, upstream update checks, and renderer Sentry initialization.
- Added automatic unsigned Windows release CI and disabled upstream publishing.

## 2026-12-14 — Stage 1 baseline

- Forked FreeShow v1.6.8 (`e0364b8d`) into `CoreLink-tech/Hydra.Ai-worship` on branch `hydra-worship`.
- Baseline unit tests passed: 198 tests. The desktop build was blocked by the NDI SDK download in `grandiose`.
