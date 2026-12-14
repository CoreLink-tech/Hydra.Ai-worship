# Hydra Worship Technical Audit

## Current state

The repository contains a complete FreeShow-derived Electron/Svelte desktop application at the current `main` baseline. The upstream FreeShow history is recoverable through the `upstream` remote and the earlier `hydra-worship` branch. This branch does not delete or rewrite that baseline.

## FreeShow-derived areas

The existing root application shell, Electron entry point, renderer composition, stores, show model, slide rendering, output windows, stage system, media/audio providers, remote server, import/export converters, and most `src/electron` and `src/frontend` modules are inherited from FreeShow. The existing package manifest, build configuration, and many product strings also originated from FreeShow. The GPL-3.0 license and source notices remain in place.

## Hydra-specific work currently present

The first Hydra-owned implementation is under `src/hydra/`. It contains a presentation model, an editing/live-state controller, schema-validated JSON storage helpers, and focused unit tests. These modules do not import FreeShow components or types. Application identity has also been changed to Hydra Worship in the package and installer metadata, while the retained desktop infrastructure is being migrated incrementally.

## Infrastructure worth retaining

Electron, TypeScript, Svelte, Vite, Vitest, Electron Builder, local filesystem storage patterns, media decoding libraries, and operating-system display APIs are general-purpose tools. They can support Hydra without preserving the FreeShow application architecture. The existing native media and output integrations should be isolated behind Hydra-owned interfaces before they are treated as product APIs.

## Areas to reimplement or decouple

Hydra should own its presentation document model, slide editor state, live-output controller, resource library, Bible abstraction, audio-device abstraction, voice-command protocol, settings schema, and application navigation. The new presentation controller establishes the first boundary: editing operations modify a draft, while audience output receives an explicit `takeLive` command. Future mouse, keyboard, remote, and AI inputs should dispatch through that same controller rather than implementing separate navigation paths.

## Dependencies requiring review

The existing dependency graph contains provider-specific services and native integrations that may not be required by the first Hydra release, including NDI, OMT, Blackmagic, cloud synchronization, third-party planning providers, and FreeShow-specific slideshow packages. They should not be removed blindly; each will be classified as retained, optional, replaced, or retired as the new modules reach feature parity. The NDI SDK download is currently a known environment problem during local installation, so CI packaging must validate native dependencies on the target GitHub runner platforms.

## Architectural decision

Use the current Electron desktop foundation and build Hydra-owned modules beside it, then migrate the UI and services feature by feature. This avoids a destructive rewrite while ensuring that new product logic does not extend FreeShow's internal models. The migration is test-led: each new boundary gets unit tests before it becomes the source of truth for the desktop UI.
