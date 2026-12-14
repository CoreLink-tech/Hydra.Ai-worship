
## 2026-12-14 — Alignment with the original offline AI directive

The offline AI implementation has been aligned with the original specification rather than treated as a standalone keyword parser. The retained Electron layer already supplies local Nemotron/sherpa speech recognition, model download and verification, microphone audio streaming, worker isolation, transcript confidence, and lifecycle controls. The retained Bible layer supplies offline Bible caches, deterministic reference detection, translation validation, ambiguity scoring, and passage presentation suggestions.

Hydra-owned code now adds `HydraRecognitionCoordinator`, which accepts final local transcripts through an injected detector, rejects low-confidence candidates, exposes recognition status, keeps ambiguous results pending for operator approval, supports configurable `ask`/`medium`/`high`/`highest` thresholds, and sends approved scripture candidates through an explicit presentation callback. It does not call a cloud API, require an LLM subscription, manipulate unrelated UI components, or silently replace a live presentation. The command engine continues to route navigation through the shared presentation controller.

The Hydra AI and presentation test set passes 11/11, and the expanded modules compile with strict TypeScript checking. The next integration task is to connect this coordinator to the existing transcript IPC path and BibleSearchDetector adapter, preserving the current operator suggestion UI while moving command delivery behind the Hydra-owned boundary.
