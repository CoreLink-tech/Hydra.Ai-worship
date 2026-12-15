# Hydra Worship Development Log

## 2026-12-15 — Phase 4 offline speech foundation

- Added CI download and SHA-256 verification for the Nemotron int8 model, VAD, and sherpa-onnx 2.0.1 Windows runtime.
- Packaged the speech runtime and model under `resources/ai`.
- Added bundled-model fallback to `LocalModelManager`.
- Recorded the OpenMDW-1.1 model licence, URLs, and checksums in `THIRD_PARTY.md`.
- Documented measured and unmeasured speech behaviour in `SPEECH.md`.

### Not implemented yet

- Real WAV transcription test in CI.
- Required phrase-resolution tests.
- RAM/CPU/latency measurements.
- Auto-preview countdown and undo.
- Local detection log.
- Dedicated rehearsal recorder with clipping meter.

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
