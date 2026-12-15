# Network behaviour

Hydra.AI Worship is designed to start and present without an internet connection.

## Disabled at startup

- Google Analytics event delivery: removed from `src/frontend/utils/analytics.ts`.
- Upstream FreeShow update check: removed from `src/electron/utils/updater.ts`.
- Sentry renderer error reporting: removed from `src/frontend/main.ts`.
- Upstream release and WinGet publishing workflows: disabled.

## Remaining outbound calls

These are user-initiated features inherited from FreeShow and are not required for normal offline presentation:

- Bible API/content downloads when the operator explicitly requests an online translation or imports content.
- Lyrics search when explicitly requested.
- Media or model downloads when explicitly requested.
- ChurchApps cloud/content-provider calls when a user explicitly connects an account.
- External links opened from About or settings in the system browser.

No claim is made that every optional user-initiated integration has been removed. The Phase 1 acceptance target is that a fresh start and ordinary local presentation do not require or initiate outbound traffic.

## Verification status

The automated no-outbound-request test is not yet implemented. CI will run the app after installation and fail if it exits, but that smoke test does not yet capture Windows network traffic. This remains an untested item for Release 1.
