# Hydra Worship Development Log

## 2026-12-15 — Phase 4 first-launch speech setup

- Changed speech distribution from bundled model files to a one-time first-launch download.
- Added a prominent **Install speech to scripture** prompt immediately after installation.
- Added progress, skip, and retry behaviour using the inherited model manager.
- Kept checksum verification and OpenMDW-1.1 licence documentation.
- Removed speech files from the installer to keep releases small.

### Still incomplete

- Real WAV transcription test.
- Required phrase-resolution tests.
- RAM, CPU, and latency measurements.
- Auto-preview countdown and undo.
- Local detection log.
- Dedicated rehearsal recorder and clipping meter.

## 2026-12-15 — Phase 3 volunteer operator mode

- Added simple mode, persistent volunteer bar, F8 blank toggle, status badge, and advanced-mode switch.
- Added blank-state unit tests and `VOLUNTEER.md`.

## 2026-12-15 — Phase 2 offline KJV

- Added pinned KJV download, conversion, installer seeding, and exact-text CI checks.
- Added `BIBLES.md`.

## 2026-12-15 — Phase 1 branding and offline release

- Rebranded the app, added GPL credit, disabled telemetry/update checks, and added automatic unsigned Windows release CI.

## 2026-12-14 — Stage 1 baseline

- Forked FreeShow v1.6.8 and preserved GPL-3.0 history.
