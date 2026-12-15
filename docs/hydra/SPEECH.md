# Offline speech to scripture

## First-run installation

The installer does not contain the speech model. Immediately after installation, Hydra.AI Worship opens **Install speech to scripture** on first launch.

The operator clicks **Download and install**. Hydra downloads the pinned sherpa-onnx runtime and Nemotron 3.5 int8 model, verifies every file hash, and keeps them in the local application data folder. The model is about 682 MB. Internet is required only for this one-time step; recognition then runs locally.

The operator can choose **Skip for now** and install later from the AI model settings.

The model licence is OpenMDW-1.1. See `THIRD_PARTY.md` for URLs and checksums.

## Verification status

- First-launch download prompt: implemented.
- Runtime and model download with checksum verification: inherited FreeShow code.
- Real WAV transcription in CI: not implemented.
- Required phrase-resolution tests: not implemented.
- RAM use on a Windows runner: unmeasured.
- CPU load on a Windows runner: unmeasured.
- End-of-speech to detection delay: unmeasured.
- False-trigger test with reference-free sermon text: not implemented.
- Accuracy on Nigerian English: **unmeasured** until recordings are supplied.

## Auto mode

Automatic preview/countdown/live behaviour is not implemented. Manual speech-to-scripture uses the inherited FreeShow flow.

## Rehearsal recorder

The dedicated `Documents\Hydra Recordings` recorder and clipping meter are not implemented. The inherited FreeShow recorder remains available.
