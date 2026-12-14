
## 2026-12-14 — Offline AI command boundary

Hydra now has an independently owned deterministic voice-command layer under `src/hydra/ai/`. `voiceCommands.ts` parses spoken scripture references, spoken numbers, book aliases, and presentation/navigation commands without network access or an LLM subscription. `commandEngine.ts` routes navigation through the shared presentation controller and sends scripture references to an explicit callback, keeping recognition separate from UI and Bible presentation concerns.

The existing repository still provides retained local speech-to-text and model lifecycle infrastructure under `src/electron/ai/`; the next integration step is to feed its transcript events into `HydraCommandEngine` behind a typed adapter. Focused offline AI and presentation tests pass 8/8, and the new modules compile with strict TypeScript checking.
