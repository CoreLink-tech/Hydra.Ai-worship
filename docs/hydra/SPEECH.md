# Offline speech to scripture

## Bundled components

The installer now includes the sherpa-onnx 2.0.1 Windows runtime and the Nemotron 3.5 ASR int8 streaming model. The model is approximately 682 MB. `LocalModelManager` checks the user model directory first, then falls back to the bundled `resources/ai/nemotron/models` directory.

The model licence is OpenMDW-1.1. See `THIRD_PARTY.md` for URLs and checksums.

## Verification status

- Model and runtime download with checksum verification: implemented in CI.
- Installer packaging: implemented in CI.
- Runtime transcription with real WAV files: not yet implemented. This is a blocker for claiming offline speech works.
- Scripture phrase resolution tests: inherited detector tests exist upstream, but the required Hydra phrases have not yet been added and run.
- RAM use on a Windows runner: unmeasured.
- CPU load on a Windows runner: unmeasured.
- End-of-speech to detection delay: unmeasured.
- False-trigger test with reference-free sermon text: not yet added.
- Accuracy on Nigerian English: **unmeasured** until recordings are supplied.

## Auto mode

Automatic preview/countdown/live behaviour is not implemented in this phase. Manual speech-to-scripture uses the inherited FreeShow flow.

## Rehearsal recorder

The dedicated `Documents\Hydra Recordings` recorder and clipping meter are not implemented yet. The inherited FreeShow recorder remains available.
